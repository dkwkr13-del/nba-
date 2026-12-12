import { test, expect } from '@playwright/test'
test('첫 화면과 진행 화면 레이아웃', async ({ page }, testInfo) => {
  await page.goto('/')
  await expect(page.getByLabel('선수 이름')).toBeVisible()
  for (const width of [1440, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode()))
    })
    await page.screenshot({ path: testInfo.outputPath('start' + width + '.png'), fullPage: true })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(1)
  }
  await page.getByRole('button', { name: '커리어 시작' }).click()
  await expect(page.getByRole('heading', { name: '홈', exact: true })).toBeVisible()
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.screenshot({ path: testInfo.outputPath('home' + width + '.png'), fullPage: true })
  }
})
