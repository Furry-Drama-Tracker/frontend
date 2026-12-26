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

const SETTINGS_KEYS_TO_KEEP = [
  'siteName',
  'navLogo',
  'welcomeTitle',
  'welcomeSubtitle',
  'favicon',
  'browserTitle',
  'siteNameEn',
  'welcomeTitleEn',
  'welcomeSubtitleEn',
  'browserTitleEn',
  'pwaName',
  'pwaShortName',
  'pwaDescription',
  'pwaIcon192',
  'pwaIcon512',
  'pwaMaskableIcon',
  'pwaBackgroundColor',
  'pwaThemeColor',
]

const ABOUT_KEYS_TO_KEEP = [
  'banner',
  'logo',
  'description',
  'version',
  'icp',
  'policeRecord',
  'aiDisclaimer',
  'copyright',
  'descriptionEn',
  'aiDisclaimerEn',
  'copyrightEn',
]

const normalizeUpdates = (updates) => (Array.isArray(updates) ? updates : []).map((item) => (
  typeof item === 'string'
    ? { content: item, date: '' }
    : { content: item?.content || '', date: item?.date || '' }
))

const parseI18n = (raw) => {
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && ('zh' in parsed || 'en' in parsed)) {
      return { zh: parsed.zh || '', en: parsed.en || '' }
    }
  } catch {
    // Fall through to the legacy plain-text shape.
  }
  return { zh: raw || '', en: '' }
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const context = await openRoleContext(browser, 'SUPER')
  const page = await context.newPage()
  const diagnostics = attachPageDiagnostics(page, {
    ignore: [/\/api\/translate/],
  })

  try {
    const beforeContents = await apiRequest(context, 'GET', '/api/site-content/')
    const settingsBeforeDoc = beforeContents.body.find((item) => item.key === 'settings')
    const settingsBefore = JSON.parse(settingsBeforeDoc.content)

    // Site content: settings card -> Arco Form -> save without changing values.
    await page.goto(`${BASE_URL}/admin-ng/site-content`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content', { timeout: 15000 })
    await page.waitForTimeout(700)
    check((await page.locator('.arco-card').count()) > 0, 'site content list renders Arco cards')
    await page.locator('.arco-card').filter({ hasText: '站点设置' }).first().click()
    await page.waitForSelector('.arco-form', { timeout: 10000 })
    check(
      (await page.locator('.arco-form input').first().inputValue()).length > 0,
      'site content editor uses an Arco Form with prefilled title',
    )

    const saveSettingsResponse = page.waitForResponse(
      (response) =>
        response.url().includes('/api/site-content/settings') &&
        response.request().method() === 'PUT',
      { timeout: 15000 },
    )
    await page.getByRole('button', { name: '保存', exact: true }).click()
    await waitForStatus(saveSettingsResponse)
    await page.waitForTimeout(700)
    check(
      (await page.locator('.admin-content').innerText()).includes('保存成功'),
      'site content save shows success alert',
    )

    const afterContents = await apiRequest(context, 'GET', '/api/site-content/')
    const settingsAfterDoc = afterContents.body.find((item) => item.key === 'settings')
    const settingsAfter = JSON.parse(settingsAfterDoc.content)
    const missingKeys = SETTINGS_KEYS_TO_KEEP.filter(
      (key) => (settingsAfter[key] ?? '') !== (settingsBefore[key] ?? ''),
    )
    check(
      missingKeys.length === 0,
      `site settings save preserves existing fields (${missingKeys.join(', ')})`,
    )

    await page.locator('.arco-tabs-header-title', { hasText: 'English' }).first().click()
    await page.waitForTimeout(400)
    check(
      (await page.locator('.arco-form').count()) > 0,
      'site content language tab switches inside Arco Form',
    )

    // About editor: save without edits and verify fields/changelog survive.
    const aboutBeforeDoc = beforeContents.body.find((item) => item.key === 'about')
    const aboutBefore = JSON.parse(aboutBeforeDoc.content)
    await page.getByRole('button', { name: '返回列表', exact: true }).click()
    await page.waitForSelector('.arco-card', { timeout: 10000 })
    await page.locator('.arco-card').filter({ hasText: '关于我们' }).first().click()
    await page.waitForSelector('.arco-form', { timeout: 10000 })
    const saveAboutResponse = page.waitForResponse(
      (response) =>
        response.url().includes('/api/site-content/about') &&
        response.request().method() === 'PUT',
      { timeout: 15000 },
    )
    await page.getByRole('button', { name: '保存', exact: true }).click()
    await waitForStatus(saveAboutResponse)
    await page.waitForTimeout(700)
    check(
      (await page.locator('.admin-content').innerText()).includes('保存成功'),
      'about editor saves through Arco Form',
    )
    const afterAboutContents = await apiRequest(context, 'GET', '/api/site-content/')
    const aboutAfter = JSON.parse(afterAboutContents.body.find((item) => item.key === 'about').content)
    const aboutDiffs = ABOUT_KEYS_TO_KEEP.filter(
      (key) => (aboutAfter[key] ?? '') !== (aboutBefore[key] ?? ''),
    )
    check(
      aboutDiffs.length === 0,
      `about save preserves existing fields (${aboutDiffs.join(', ')})`,
    )
    check(
      JSON.stringify(normalizeUpdates(aboutAfter.updates)) ===
        JSON.stringify(normalizeUpdates(aboutBefore.updates)) &&
        JSON.stringify(aboutAfter.changelog || []) === JSON.stringify(aboutBefore.changelog || []),
      'about save preserves updates and changelog',
    )

    // i18n content editor: save without edits and verify {zh,en} survives.
    const privacyDoc = beforeContents.body.find((item) => item.key === 'privacy')
    if (privacyDoc) {
      await page.getByRole('button', { name: '返回列表', exact: true }).click()
      await page.waitForSelector('.arco-card', { timeout: 10000 })
      await page.locator('.arco-card').filter({ hasText: privacyDoc.title }).first().click()
      await page.waitForSelector('.arco-form', { timeout: 10000 })
      const savePrivacyResponse = page.waitForResponse(
        (response) =>
          response.url().includes(`/api/site-content/${privacyDoc.key}`) &&
          response.request().method() === 'PUT',
        { timeout: 15000 },
      )
      await page.getByRole('button', { name: '保存', exact: true }).click()
      await waitForStatus(savePrivacyResponse)
      await page.waitForTimeout(700)
      const afterI18nContents = await apiRequest(context, 'GET', '/api/site-content/')
      const privacyAfter = afterI18nContents.body.find((item) => item.key === privacyDoc.key)
      check(
        JSON.stringify(parseI18n(privacyAfter.content)) ===
          JSON.stringify(parseI18n(privacyDoc.content)),
        'i18n content editor preserves zh/en content',
      )
    }

    // Email settings: Arco Form + password input.
    await page.goto(`${BASE_URL}/admin-ng/email-settings`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content', { timeout: 15000 })
    await page.waitForTimeout(600)
    check((await page.locator('.arco-form').count()) > 0, 'email settings renders an Arco Form')
    check(
      (await page.locator('.arco-form input[type="password"]').count()) > 0,
      'email settings uses a password input',
    )
    check(
      (await page.getByRole('button', { name: /测试发送/ }).count()) > 0,
      'email settings exposes the Arco test-send button',
    )

    // Creator profile: Form and dynamic social links list.
    await page.goto(`${BASE_URL}/admin-ng/creator-profile`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content', { timeout: 15000 })
    await page.waitForTimeout(800)
    check((await page.locator('.arco-form').count()) > 0, 'creator profile renders an Arco Form')
    const displayNameValue = await page
      .locator('.arco-form input')
      .first()
      .inputValue()
    check(displayNameValue.length > 0, 'creator profile form is prefilled from profile')

    const avatarUrl = `${BASE_URL}/icon-512x512.png`
    await page.locator('input[placeholder="输入图片URL地址"]').fill(avatarUrl)
    await page.getByRole('button', { name: '裁剪', exact: true }).click()
    await page.getByRole('button', { name: '使用原图', exact: true }).click()
    await page.waitForTimeout(300)
    check(
      (await page.locator('img[src*="icon-512x512.png"]').count()) > 0,
      'creator profile avatar uploader is bound to the Arco Form',
    )

    const platformInputCount = await page
      .locator('input[placeholder^="平台名称"]')
      .count()
    await page.getByRole('button', { name: /添加社交链接/ }).click()
    await page.waitForTimeout(300)
    check(
      (await page.locator('input[placeholder^="平台名称"]').count()) === platformInputCount + 1,
      'creator profile adds a social link row',
    )
    await page.locator('.admin-content').getByRole('button', { name: '删除', exact: true }).last().click()
    await page.waitForTimeout(300)
    check(
      (await page.locator('input[placeholder^="平台名称"]').count()) === platformInputCount,
      'creator profile removes a social link row',
    )

    // Backup: Arco controls remain present after the UI migration.
    await page.goto(`${BASE_URL}/admin-ng/backup`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.admin-content', { timeout: 15000 })
    await page.waitForTimeout(500)
    check(
      (await page.getByRole('button', { name: /导出数据/ }).count()) > 0 &&
        (await page.getByRole('button', { name: /选择备份文件/ }).count()) > 0,
      'backup page uses Arco action buttons',
    )
    check(
      (await page.getByText('覆盖现有数据', { exact: true }).count()) > 0,
      'backup page keeps the overwrite control',
    )
  } finally {
    // Remove test categories left by any earlier test run, if any.
    const categories = await apiRequest(context, 'GET', '/api/categories')
    if (categories.status === 200 && Array.isArray(categories.body)) {
      for (const category of categories.body) {
        if (String(category.name).startsWith('E2E分类-')) {
          await apiRequest(context, 'DELETE', `/api/categories/${category._id}`)
        }
      }
    }
  }

  check(
    diagnostics.pageErrors.length === 0,
    `no page errors (${diagnostics.pageErrors.slice(0, 3).join('; ')})`,
  )
  check(
    diagnostics.failedRequests.length === 0,
    `no unexpected API failures (${diagnostics.failedRequests.slice(0, 5).join('; ')})`,
  )

  await browser.close()
  if (failures.length > 0) {
    console.error(`\n${failures.length} form check(s) failed.`)
    process.exit(1)
  }
  console.log('\nAdmin-ng form checks passed.')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
