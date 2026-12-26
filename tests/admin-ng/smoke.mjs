import { chromium } from 'playwright'
import {
  BASE_URL,
  apiRequest,
  attachPageDiagnostics,
  openRoleContext,
  waitForStatus,
} from './helpers.mjs'

const ROUTES = [
  'dashboard',
  'episodes',
  'episode-trash',
  'categories',
  'banners',
  'announcements',
  'site-content',
  'friend-links',
  'review',
  'reports',
  'feedback',
  'users',
  'creator-profiles',
  'creator-profile',
  'sessions',
  'themes',
  'theme-review',
  'analytics',
  'stats',
  'api-usage',
  'audit-logs',
  'email-settings',
  'backup',
]

const failures = []
function check(condition, message) {
  console.log(`${condition ? 'PASS' : 'FAIL'} ${message}`)
  if (!condition) failures.push(message)
}

async function waitForApiPage(page, path, method = 'GET') {
  return page.waitForResponse(
    (response) =>
      response.url().includes(path) && response.request().method() === method,
    { timeout: 15000 },
  )
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const context = await openRoleContext(browser, 'SUPER')
  const page = await context.newPage()
  const diagnostics = attachPageDiagnostics(page, {
    ignore: [/\/api\/translate/],
  })

  try {
    for (const route of ROUTES) {
      await page.goto(`${BASE_URL}/admin-ng/${route}`, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('.admin-content', { timeout: 15000 })
      await page.waitForTimeout(500)
      const gateCount = await page.locator('.admin-ng-gate').count()
      const text = (await page.locator('.admin-content').innerText()).trim()
      check(gateCount === 0 && text.length > 0, `route /${route} renders`)
    }

    await page.goto(`${BASE_URL}/admin-ng/analytics`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content')
    const analyticsResponse = waitForApiPage(page, '/api/stats/overview?period=30d')
    await page.getByRole('button', { name: '30天', exact: true }).click()
    await waitForStatus(analyticsResponse)
    check(true, 'analytics period switches to 30d')

    await page.goto(`${BASE_URL}/admin-ng/api-usage`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content')
    const usageResponse = waitForApiPage(page, '/api/rss/api-usage?days=30')
    await page.getByRole('button', { name: '近 30 天', exact: true }).click()
    await waitForStatus(usageResponse)
    check(true, 'API usage switches to 30 days')

    await page.goto(`${BASE_URL}/admin-ng/themes`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content')
    const wallpaperResponse = page.waitForResponse(
      (response) => response.url().endsWith('/api/wallpapers/system'),
      { timeout: 10000 },
    )
    const personalWallpaperResponse = page.waitForResponse(
      (response) => response.url().includes('/api/wallpapers/personal'),
      { timeout: 10000 },
    )
    await page.getByRole('button', { name: /新建主题/ }).click()
    await waitForStatus(wallpaperResponse)
    await waitForStatus(personalWallpaperResponse)
    check(
      (await page.locator('body').innerText()).includes('新建系统主题'),
      'theme editor opens and loads wallpapers',
    )

    await page.goto(`${BASE_URL}/admin-ng/backup`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content')
    const exportResponse = waitForApiPage(page, '/api/backup/export')
    await page.getByRole('button', { name: /导出数据/ }).click()
    await waitForStatus(exportResponse)
    await page.waitForTimeout(500)
    check(
      (await page.locator('.admin-content').innerText()).includes('导出成功'),
      'backup export downloads successfully',
    )

    // Representative CRUD slice: categories.
    const stamp = Date.now()
    const categoryName = `E2E分类-${stamp}`
    const editedCategoryName = `${categoryName}-改`
    await page.goto(`${BASE_URL}/admin-ng/categories`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content')
    await page.getByRole('button', { name: '添加分类', exact: true }).click()
    await page.waitForSelector('.arco-modal')
    await page.getByPlaceholder('输入分类名称').fill(categoryName)
    const createCategoryResponse = waitForApiPage(page, '/api/categories', 'POST')
    await page.locator('.arco-modal').getByRole('button', { name: '添加', exact: true }).click()
    await waitForStatus(createCategoryResponse)
    await page.waitForTimeout(600)
    check(await page.locator('tr', { hasText: categoryName }).count() > 0, 'category appears after create')

    const categoryRow = page.locator('tr', { hasText: categoryName }).first()
    await categoryRow.getByRole('button', { name: '编辑', exact: true }).click()
    await page.waitForSelector('.arco-modal')
    await page.getByPlaceholder('输入分类名称').fill(editedCategoryName)
    const updateCategoryResponse = waitForApiPage(page, '/api/categories/', 'PUT')
    await page.locator('.arco-modal').getByRole('button', { name: '保存', exact: true }).click()
    await waitForStatus(updateCategoryResponse)
    await page.waitForTimeout(600)
    check(await page.locator('tr', { hasText: editedCategoryName }).count() > 0, 'category updates after edit')

    const editedRow = page.locator('tr', { hasText: editedCategoryName }).first()
    await editedRow.getByRole('button', { name: '删除', exact: true }).click()
    await page.waitForSelector('.arco-popconfirm')
    const deleteCategoryResponse = waitForApiPage(page, '/api/categories/', 'DELETE')
    await page.locator('.arco-popconfirm .arco-btn-primary').click()
    await waitForStatus(deleteCategoryResponse)
    await page.waitForTimeout(500)
    check(await page.locator('tr', { hasText: editedCategoryName }).count() === 0, 'category disappears after delete')
  } finally {
    // Remove any test category left by a failed UI step.
    const categories = await apiRequest(context, 'GET', '/api/categories')
    if (categories.status === 200 && Array.isArray(categories.body)) {
      for (const category of categories.body) {
        if (String(category.name).startsWith('E2E分类-')) {
          await apiRequest(context, 'DELETE', `/api/categories/${category._id}`)
        }
      }
    }
  }

  check(diagnostics.pageErrors.length === 0, `no page errors (${diagnostics.pageErrors.slice(0, 3).join('; ')})`)
  check(
    diagnostics.failedRequests.length === 0,
    `no unexpected API failures (${diagnostics.failedRequests.slice(0, 5).join('; ')})`,
  )

  await browser.close()
  if (failures.length > 0) {
    console.error(`\n${failures.length} smoke check(s) failed.`)
    process.exit(1)
  }
  console.log('\nAdmin-ng smoke passed.')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
