import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'
const file = resolve(process.env.OFFLINE_FILE || 'dist/offline/index.html')
test('다운로드한 단일 HTML에서 오프라인 시작, 진행, 재접속', async ({ page }, info) => {
  test.skip(!existsSync(file), 'npm run standalone으로 단일 파일을 빌드하세요.')
  await page.context().setOffline(true)
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 240))
  })
  // Managed Chromium may prohibit file: navigation. Feed just the downloaded HTML on
  // an isolated test origin and fail all network requests, including asset requests.
  const local = 'http://127.0.0.1:4381/download.html'
  const requests: string[] = []
  if (!process.env.TEST_FILE_PROTOCOL)
    await page.route('**/*', (route) => {
      if (route.request().url() === local) return route.fulfill({ path: file, contentType: 'text/html' })
      requests.push(route.request().url())
      return route.abort()
    })
  await page.goto(process.env.TEST_FILE_PROTOCOL ? pathToFileURL(file).href : local)
  await expect(page.getByLabel('국적')).toHaveValue('미국')
  const original = await page.getByLabel('선수 이름').inputValue()
  await page.getByRole('button', { name: '랜덤 프로필' }).click()
  await expect(page.getByLabel('선수 이름')).not.toHaveValue(original)
  await page.getByRole('button', { name: '고등학교', exact: true }).click()
  await page.getByRole('button', { name: '신체 조건', exact: true }).click()
  await page.getByLabel('농구 경험').selectOption('엘리트')
  await page.getByRole('button', { name: '커리어 시작', exact: true }).click({ timeout: 8000 })
  await expect(page.getByRole('heading', { name: '홈', exact: true })).toBeVisible({ timeout: 5000 })
  await page.getByRole('button', { name: '다음 경기까지', exact: true }).first().click()
  await page.getByLabel('경기 진행 방식').selectOption('직접')
  await page.getByRole('button', { name: '경기 시작', exact: true }).click()
  await expect(page.getByTestId('possession')).toBeVisible()
  await page.screenshot({ path: info.outputPath('live.png'), fullPage: true, animations: 'disabled' })
  await page.reload()
  await expect(page.getByTestId('possession')).toBeVisible()
  await page.getByRole('button', { name: '끝까지 자동 진행' }).click()
  await expect(page.getByRole('heading', { name: '경기 결과' })).toBeVisible()
  expect(requests).toEqual([])
  await page.screenshot({ path: info.outputPath('result.png'), fullPage: true, animations: 'disabled' })
})
