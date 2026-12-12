import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
const start = async (page: Page) => {
  await page.goto('/')
  const name = await page.getByLabel('선수 이름').inputValue()
  await btn(page, '고등학교').click()
  await page.getByLabel('생일').fill('03-12')
  await page.getByLabel('시작 연도').fill('2026')
  await page.getByRole('button', { name: '커리어 시작', exact: true }).click()
  await expect(page.getByRole('heading', { name: '홈', exact: true })).toBeVisible()
  return name
}
const nav = (page: Page, key: string) =>
  page.getByRole('navigation').getByRole('button', { name: key, exact: true }).click()
const btn = (page: Page, key: string) => page.getByRole('button', { name: key, exact: true })
test('선수 생성 → 훈련 변경 → 첫 경기 직접 선택 → 재접속 → 전체 기록', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await btn(page, '고등학교').click()
  await page.getByLabel('선수 이름').fill('강민재')
  await page.getByLabel('등번호').fill('23')
  await btn(page, 'SG').click()
  await btn(page, '신체 조건').click()
  await page.getByLabel('키 (cm)').fill('182')
  await page.getByLabel('농구 경험').selectOption('엘리트')
  await btn(page, '커리어 시작').click()
  await expect(page.getByRole('heading', { name: '홈', exact: true })).toBeVisible()
  await expect(page.getByText('강민재', { exact: true }).first()).toBeVisible()
  await nav(page, '훈련')
  await page.getByLabel('월요일 훈련').selectOption('패스')
  await btn(page, '훈련 계획 저장').click()
  await expect(page.getByRole('status')).toContainText('저장')
  await nav(page, '경기')
  await btn(page, '다음 경기까지').first().click()
  await expect(btn(page, '경기 시작')).toBeVisible()
  await page.getByLabel('경기 진행 방식').selectOption('직접')
  await btn(page, '경기 시작').click()
  await expect(btn(page, '작전 수행')).toBeVisible()
  await btn(page, '작전 수행').click()
  await expect(page.getByText('저장 중', { exact: true })).toHaveCount(0)
  await expect(page.getByTestId('possession')).toBeVisible()
  await expect(page.getByTestId('choice-feedback')).toBeVisible({ timeout: 4000 })
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'))
  const before = await page.getByTestId('scoreboard').innerText()
  await page.reload()
  await expect(page.getByTestId('scoreboard')).toHaveText(before.replace(/\n/g, ' '), { useInnerText: true })
  await btn(page, '끝까지 자동 진행').click()
  await expect(page.getByRole('heading', { name: '경기 결과' })).toBeVisible()
  await expect(page.getByText('박스스코어').first()).toBeVisible()
  await expect(page.getByRole('heading', { name: '내 슛 분포' })).toBeVisible()
  await nav(page, '내 선수')
  await expect(page.getByText('182 cm').first()).toBeVisible()
  expect(errors).toEqual([])
})
test('복수 세이브 체크포인트 내보내기와 가져오기', async ({ page }) => {
  const playerName = await start(page)
  await nav(page, '설정')
  await btn(page, '체크포인트 저장').click()
  await expect(btn(page, '체크포인트 복원')).toBeEnabled()
  const download = page.waitForEvent('download')
  await btn(page, '세이브 내보내기').click()
  const file = await download
  const path = await file.path()
  const json = JSON.parse(await readFile(path, 'utf8'))
  expect(json.state.profile.name).toEqual(playerName)
  await btn(page, '체크포인트 복원').click()
  await expect(page.getByRole('heading', { name: '홈', exact: true })).toBeVisible()
  await nav(page, '설정')
  await page.locator('input[type=file]').setInputFiles(path)
  await expect(page.getByRole('heading', { name: '홈', exact: true })).toBeVisible()
  await nav(page, '설정')
  await expect(page.getByTestId('slot')).toHaveCount(3)
})
test('모바일 메뉴와 모든 탭에서 페이지 폭이 넘치지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await start(page)
  for (const key of [
    '내 선수',
    '훈련',
    '경기',
    '소속팀',
    '리그',
    '세계 농구',
    '스카우팅',
    '에이전트',
    '인간관계',
    '건강',
    '재산',
    '미디어',
    '스토리',
    '역사관',
    '설정',
    '홈',
  ]) {
    await btn(page, '전체 메뉴').click()
    await nav(page, key)
    await expect(page.getByRole('heading', { name: key, exact: true }).first()).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      key,
    ).toBeLessThanOrEqual(1)
  }
})
test('현재 자동 저장이 손상되면 시작 화면에서 이전 기록을 새 슬롯으로 복구한다', async ({ page }) => {
  const playerName = await start(page)
  await nav(page, '설정')
  await btn(page, '체크포인트 저장').click()
  await expect(btn(page, '체크포인트 복원')).toBeEnabled()
  await btn(page, '하루 진행').click()
  await expect(btn(page, '직전 자동 저장 복원')).toBeEnabled()
  await page.evaluate(async () => {
    const id = localStorage.getItem('court-slot')!
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('courtside-mycareer-v5')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('data', 'readwrite')
      tx.objectStore('data').put(new Uint8Array([5, 1, 3]), id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  })
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('복원')
  await btn(page, '직전 저장으로 복원').click()
  await expect(page.getByRole('heading', { name: '홈', exact: true })).toBeVisible()
  await nav(page, '역사관')
  const download = page.waitForEvent('download')
  await btn(page, '공개 기록 내보내기').click()
  const raw = JSON.parse(await readFile(await (await download).path(), 'utf8'))
  expect(raw.player.name).toBe(playerName)
  expect(raw.state).toBeUndefined()
  await nav(page, '설정')
  await expect(page.getByTestId('slot')).toHaveCount(2)
})
test('팀 훈련에서 직접 판단한 뒤 재접속하고 성장 그래프와 정지 조건을 확인한다', async ({ page }) => {
  await start(page)
  await nav(page, '훈련')
  await btn(page, '5대5 연습 시작').click()
  await expect(page.getByRole('heading', { name: '팀 연습경기' })).toBeVisible()
  await btn(page, '작전 수행').click()
  await expect(page.getByTestId('choice-feedback')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('possession')).toBeVisible()
  await btn(page, '끝까지 자동 진행').click()
  await expect(page.getByTestId('practice-review')).toBeVisible()
  await expect(btn(page, '5대5 연습 시작')).toBeDisabled()
  await nav(page, '내 선수')
  await page.getByLabel('성장 지표').selectOption('three')
  await page.getByLabel('성장 기간').selectOption({ label: '전체' })
  await expect(page.getByRole('img', { name: /3점 변화/ })).toBeVisible()
  await nav(page, '설정')
  await page.getByLabel('시간 진행 중 멈출 때').selectOption('모든 경기')
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'))
  await nav(page, '홈')
  await btn(page, '시즌 종료까지').click()
  await expect(btn(page, '경기 시작')).toBeVisible()
})
test('은퇴 후 같은 리그에서 다음 선수를 시작하면 이전 세이브와 기록이 남는다', async ({ page }) => {
  const playerName = await start(page)
  await btn(page, '하루 진행').click()
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'))
  await nav(page, '설정')
  await btn(page, '은퇴 상담').click()
  await btn(page, '은퇴 후 해설위원').click()
  await btn(page, '같은 세계에서 다음 선수 시작').click()
  await expect(page.getByLabel('시작 연도')).toHaveValue('2027')
  const first = await page.getByLabel('선수 이름').inputValue()
  await btn(page, '랜덤 프로필').click()
  await expect(page.getByLabel('선수 이름')).not.toHaveValue(first)
  await expect(page.getByLabel('시작 연도')).toHaveValue('2027')
  await expect(page.getByLabel('시작 연도')).not.toBeEditable()
  await expect(page.getByLabel('국적')).toHaveValue('미국')
  await page.getByLabel('선수 이름').fill('서하준')
  await btn(page, '커리어 시작').click()
  await expect(page.locator('.profile-copy')).toContainText('서하준')
  await nav(page, '역사관')
  await expect(page.getByText('이 세계에서 뛰었던 나의 선수들')).toBeVisible()
  await expect(page.getByText(/은퇴 후 해설위원/)).toBeVisible()
  await nav(page, '설정')
  await expect(page.getByTestId('slot')).toHaveCount(2)
  await btn(page, '열기').click()
  await expect(page.locator('.profile-copy')).toContainText(playerName)
})
