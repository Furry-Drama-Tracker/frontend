import { chromium } from 'playwright'
import {
  BASE_URL,
  apiRequest,
  attachPageDiagnostics,
  openRoleContext,
  waitForStatus,
} from './helpers.mjs'

const failures = []
function check(condition, message) {
  console.log(`${condition ? 'PASS' : 'FAIL'} ${message}`)
  if (!condition) failures.push(message)
}

function waitForApiPage(page, predicate, method) {
  return page.waitForResponse(
    (response) =>
      predicate(response.url()) &&
      (!method || response.request().method() === method),
    { timeout: 20000 },
  )
}

const stamp = Date.now()
const adminTitle = `E2E-flow-admin-${stamp}`
const editedAdminTitle = `${adminTitle}-edited`
const creatorTitle = `E2E-flow-review-${stamp}`

const basePayload = (title) => ({
  title,
  titleEn: 'E2E flow',
  description: 'E2E data-layer regression flow',
  descriptionEn: '',
  coverImage: `${BASE_URL}/icon-512x512.png`,
  totalEpisodes: 2,
  currentEpisodes: 0,
  status: 'ongoing',
  category: [],
  tags: [],
  updateDay: '',
  premiereDate: null,
  hideCreator: false,
  customAuthors: [],
  qqGroupLink: '',
  qqGroupNumber: '',
})

async function main() {
  const browser = await chromium.launch({ headless: true })
  const superContext = await openRoleContext(browser, 'SUPER')
  const creatorContext = await openRoleContext(browser, 'CREATOR')
  const page = await superContext.newPage()
  const creatorPage = await creatorContext.newPage()
  const diagnostics = attachPageDiagnostics(page)
  const creatorDiagnostics = attachPageDiagnostics(creatorPage)

  let adminEpisodeId = null
  let creatorEpisodeId = null

  try {
    // Creator route guard + accessible route.
    await creatorPage.goto(`${BASE_URL}/admin-ng/users`, { waitUntil: 'domcontentloaded' })
    await creatorPage.waitForSelector('.admin-content', { timeout: 15000 })
    await creatorPage.waitForTimeout(500)
    check(
      creatorPage.url().endsWith('/admin-ng/dashboard'),
      'creator is redirected away from /admin-ng/users',
    )
    await creatorPage.goto(`${BASE_URL}/admin-ng/episodes`, { waitUntil: 'domcontentloaded' })
    await creatorPage.waitForSelector('.admin-content', { timeout: 15000 })
    await creatorPage.waitForTimeout(500)
    check(
      creatorPage.url().endsWith('/admin-ng/episodes') &&
        (await creatorPage.locator('.admin-ng-gate').count()) === 0,
      'creator can open /admin-ng/episodes',
    )

    const adminCreate = await apiRequest(superContext, 'POST', '/api/episodes', basePayload(adminTitle))
    check(adminCreate.status === 201, 'seed approved episode via API')
    adminEpisodeId = adminCreate.body._id

    const creatorCreate = await apiRequest(
      creatorContext,
      'POST',
      '/api/episodes',
      basePayload(creatorTitle),
    )
    check(creatorCreate.status === 201, 'seed pending creator episode via API')
    creatorEpisodeId = creatorCreate.body._id

    // Admin episode edit + single episode add/delete.
    await page.goto(`${BASE_URL}/admin-ng/episodes`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content', { timeout: 15000 })
    await page.waitForTimeout(1000)
    const adminRow = page.locator('tr', { hasText: adminTitle }).first()
    check((await adminRow.count()) > 0, 'seeded episode appears in admin list')
    await adminRow.getByRole('button', { name: '编辑' }).first().click()
    await page.waitForFunction(
      () => document.querySelector('.admin-page-title')?.textContent?.includes('编辑剧集'),
      null,
      { timeout: 10000 },
    )
    await page.waitForSelector('text=单集管理', { timeout: 10000 })

    await page.locator('.admin-panel input.arco-input').first().fill(editedAdminTitle)
    const updateResponse = waitForApiPage(
      page,
      (url) => url.includes(`/api/episodes/${adminEpisodeId}`),
      'PUT',
    )
    await page.getByRole('button', { name: '更新剧集信息', exact: true }).click()
    await waitForStatus(updateResponse)
    const detail = await apiRequest(
      superContext,
      'GET',
      `/api/episodes/${adminEpisodeId}?manage=1`,
    )
    check(detail.body.title === editedAdminTitle, 'episode title updated and invalidated')

    await page.getByRole('button', { name: '添加单集', exact: true }).click()
    await page.waitForSelector('input[placeholder="填写视频标题"]', { timeout: 5000 })
    await page.locator('input[placeholder="填写视频标题"]').fill('E2E单集')
    await page.getByRole('button', { name: '+ 添加平台链接', exact: true }).click()
    await page.locator('input[placeholder^="平台名称"]').fill('B站')
    await page.locator('input[placeholder^="链接地址"]').fill('https://example.com/e2e-video')
    const createSingleResponse = waitForApiPage(
      page,
      (url) => url.includes(`/api/episodes/${adminEpisodeId}/episodes`),
      'POST',
    )
    await page.getByRole('button', { name: '添加', exact: true }).click()
    await waitForStatus(createSingleResponse, 201)
    await page.waitForSelector('tr:has-text("E2E单集")', { timeout: 10000 })

    const singleRow = page.locator('tr', { hasText: 'E2E单集' }).first()
    const deleteSingleResponse = waitForApiPage(
      page,
      (url) => url.includes('/api/episodes/single/'),
      'DELETE',
    )
    await singleRow.getByRole('button', { name: '删除', exact: true }).click()
    await waitForStatus(deleteSingleResponse)
    await page.waitForTimeout(500)
    const detailAfterSingleDelete = await apiRequest(
      superContext,
      'GET',
      `/api/episodes/${adminEpisodeId}?manage=1`,
    )
    check(detailAfterSingleDelete.body.episodes?.length === 0, 'single episode added then deleted')

    await page.getByRole('button', { name: '返回', exact: true }).click()
    await page.waitForSelector('text=剧集列表', { timeout: 10000 })
    await page.waitForTimeout(900)
    check(
      (await page.locator('tr', { hasText: editedAdminTitle }).count()) > 0,
      'edited title appears after returning to list',
    )

    const editedRow = page.locator('tr', { hasText: editedAdminTitle }).first()
    const deleteEpisodeResponse = waitForApiPage(
      page,
      (url) => url.endsWith(`/api/episodes/${adminEpisodeId}`),
      'DELETE',
    )
    await editedRow.getByRole('button', { name: '删除', exact: true }).click()
    await waitForStatus(deleteEpisodeResponse)
    await page.waitForTimeout(700)
    const afterDeleteList = await apiRequest(
      superContext,
      'GET',
      `/api/episodes?search=${encodeURIComponent(editedAdminTitle)}&page=1&limit=20`,
    )
    check(
      !afterDeleteList.body.episodes?.some((episode) => episode._id === adminEpisodeId),
      'deleted episode leaves admin list',
    )
    const afterDeleteTrash = await apiRequest(superContext, 'GET', '/api/episode-trash?page=1&limit=20')
    check(
      afterDeleteTrash.body.list?.some((episode) => episode._id === adminEpisodeId),
      'deleted episode enters trash',
    )

    // Review approve flow for the creator's pending episode.
    await page.goto(`${BASE_URL}/admin-ng/review`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content', { timeout: 15000 })
    await page.waitForTimeout(1300)
    const pendingRow = page.locator('tr', { hasText: creatorTitle }).first()
    check((await pendingRow.count()) > 0, 'pending creator episode appears in review')
    const approveResponse = waitForApiPage(
      page,
      (url) => url.includes(`/api/review/approve/${creatorEpisodeId}`),
      'PUT',
    )
    await pendingRow.getByRole('button', { name: '通过', exact: true }).click()
    await waitForStatus(approveResponse)
    await page.waitForTimeout(600)
    const approvedDetail = await apiRequest(
      superContext,
      'GET',
      `/api/episodes/${creatorEpisodeId}?manage=1`,
    )
    check(approvedDetail.body.reviewStatus === 'approved', 'review approve updates reviewStatus')

    // Trash restore for the admin episode.
    await page.goto(`${BASE_URL}/admin-ng/episode-trash`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content', { timeout: 15000 })
    await page.waitForTimeout(1000)
    const trashRow = page.locator('tr', { hasText: editedAdminTitle }).first()
    check((await trashRow.count()) > 0, 'trash lists deleted episode')
    const restoreResponse = waitForApiPage(
      page,
      (url) => url.includes(`/api/episode-trash/${adminEpisodeId}/restore`),
      'PUT',
    )
    await trashRow.getByRole('button', { name: '恢复', exact: true }).click()
    await page.waitForSelector('.arco-popconfirm')
    await page.locator('.arco-popconfirm .arco-btn-primary').click()
    await waitForStatus(restoreResponse)
    await page.waitForTimeout(800)
    const restoredList = await apiRequest(
      superContext,
      'GET',
      `/api/episodes?search=${encodeURIComponent(editedAdminTitle)}&page=1&limit=20`,
    )
    check(
      restoredList.body.episodes?.some((episode) => episode._id === adminEpisodeId),
      'restored episode returns to admin list',
    )

    // Delete the approved creator episode and purge it from trash.
    await apiRequest(superContext, 'DELETE', `/api/episodes/${creatorEpisodeId}`)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content', { timeout: 15000 })
    await page.waitForTimeout(900)
    const purgeRow = page.locator('tr', { hasText: creatorTitle }).first()
    check((await purgeRow.count()) > 0, 'trash lists episode to purge')
    const purgeResponse = waitForApiPage(
      page,
      (url) => url.endsWith(`/api/episode-trash/${creatorEpisodeId}`),
      'DELETE',
    )
    await purgeRow.getByRole('button', { name: '彻底删除', exact: true }).click()
    await page.waitForSelector('.arco-popconfirm')
    await page.locator('.arco-popconfirm .arco-btn-primary').click()
    await waitForStatus(purgeResponse)
    await page.waitForTimeout(700)
    const afterPurge = await apiRequest(superContext, 'GET', '/api/episode-trash?page=1&limit=20')
    check(
      !afterPurge.body.list?.some((episode) => episode._id === creatorEpisodeId),
      'purged episode disappears from trash',
    )
  } finally {
    // Remove any seeded episodes still present, including after a failed UI step.
    const titles = [adminTitle, editedAdminTitle, creatorTitle]
    const trash = await apiRequest(superContext, 'GET', '/api/episode-trash?page=1&limit=50')
    if (trash.status === 200) {
      for (const item of trash.body.list || []) {
        if (titles.some((title) => String(item.title).startsWith(title))) {
          await apiRequest(superContext, 'DELETE', `/api/episode-trash/${item._id}`)
        }
      }
    }
    for (const title of titles) {
      const list = await apiRequest(
        superContext,
        'GET',
        `/api/episodes?search=${encodeURIComponent(title)}&page=1&limit=20`,
      )
      for (const item of list.body.episodes || []) {
        if (titles.some((known) => String(item.title).startsWith(known))) {
          await apiRequest(superContext, 'DELETE', `/api/episodes/${item._id}`)
          await apiRequest(superContext, 'DELETE', `/api/episode-trash/${item._id}`)
        }
      }
    }
  }

  check(diagnostics.pageErrors.length === 0, `no superadmin page errors (${diagnostics.pageErrors.slice(0, 2).join('; ')})`)
  check(
    diagnostics.failedRequests.length === 0,
    `no superadmin API failures (${diagnostics.failedRequests.slice(0, 5).join('; ')})`,
  )
  check(creatorDiagnostics.pageErrors.length === 0, 'no creator page errors')
  check(
    creatorDiagnostics.failedRequests.length === 0,
    `no creator API failures (${creatorDiagnostics.failedRequests.slice(0, 3).join('; ')})`,
  )

  await browser.close()
  if (failures.length > 0) {
    console.error(`\n${failures.length} flow check(s) failed.`)
    process.exit(1)
  }
  console.log('\nAdmin-ng flows passed.')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
