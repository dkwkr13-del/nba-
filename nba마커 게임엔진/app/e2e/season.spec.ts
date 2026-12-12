import { test, expect, type Page } from '@playwright/test'
import { createCareer, defaults } from '../src/engine/world'
import { createHash } from 'node:crypto'
import { act } from '../src/engine/career'

const click = async (page: Page, name: string) => {
  await page.getByRole('button', { name, exact: true }).first().click()
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'))
}
test('중요 선택이 오면 정지하고 홈에서 진행 중인 감독 목표와 기사 기록을 보여 준다', async ({ page }) => {
  const state = createCareer({ ...defaults, age: 17 }, 'student')
  while (!state.pending && state.day < 31) act(state, { type: 'advance', until: 'day' })
  const checksum = 'sha256:' + createHash('sha256').update(JSON.stringify(state)).digest('hex')
  await page.goto('/')
  await click(page, '불러오기')
  await page.locator('input[type=file]').setInputFiles({
    name: 'season.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ state, checksum })),
  })
  await expect(page.getByRole('heading', { name: '홈', exact: true })).toBeVisible()
  await click(page, '시즌 종료까지')
  const d = page.getByRole('dialog')
  await expect(d).toContainText('다음 세 경기의 역할')
  await d.getByRole('button').first().click()
  await expect(page.getByRole('heading', { name: '감독과 정한 목표' })).toBeVisible({ timeout: 4000 })
  await click(page, '미디어')
  await expect(page.getByText('팬 반응', { exact: true }).first()).toBeVisible()
  await click(page, '홈')
  for (let i = 0; i < 30; i++) {
    if (await d.isVisible()) {
      await d.getByRole('button').first().click()
      await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'))
    } else if (await page.locator('.calendar').getByText('2027.08.01', { exact: false }).isVisible()) break
    else await click(page, '시즌 종료까지')
  }
  await expect(page.locator('.calendar')).toContainText('2027.08.01')
  await expect(page.locator('.profile-copy')).toContainText('NCAA')
  await click(page, '역사관')
  await expect(page.getByText('NBA 역사')).toBeVisible()
  await expect(page.getByText('리버데일 고교', { exact: true }).first()).toBeVisible()
})
test('NBA 신인 계약 → 첫 정규전 선택 → 시즌 기록과 계약 확인', async ({ page }, info) => {
  const state = createCareer(
    { ...defaults, start: 'pro', age: 19, experience: '엘리트', difficulty: '성장' },
    'nba-test-route',
  )
  let count = 0
  while (state.year < 2027) {
    if (count++ > 30) throw Error('프로 진로를 선택할 수 없습니다.')
    if (state.pending) {
      const index = state.pending.offers?.findIndex((o) => state.teams[o.team].league === 'NBA') ?? 0
      act(state, { type: 'decide', index: Math.max(0, index) })
    } else act(state, { type: 'advance', until: 'season' })
  }
  expect(state.teams[state.team].league).toBe('NBA')
  const live = () => state.match
  while (!live()) {
    if (count++ > 70) throw Error('볼 핸들러 장면 없음')
    if (state.pending) {
      act(state, { type: 'decide', index: 0 })
      continue
    }
    act(state, { type: 'advance', until: 'game' })
    if (state.pending) continue
    act(state, { type: 'play', mode: '직접' })
    while (state.match && state.match.situation?.kind !== '볼 핸들러')
      act(state, { type: 'play', mode: '직접', choice: '작전 수행' })
  }
  const checksum = 'sha256:' + createHash('sha256').update(JSON.stringify(state)).digest('hex')
  const failures: string[] = []
  page.on('pageerror', (e) => failures.push(e.message))
  await page.goto('/')
  await click(page, '불러오기')
  await page.locator('input[type=file]').setInputFiles({
    name: 'nba.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ state, checksum })),
  })
  await expect(page.getByTestId('possession')).toContainText('롤맨 패스')
  await expect(page.getByText('NBA · 정규')).toBeVisible()
  await page.screenshot({ path: info.outputPath('nba-read.png'), fullPage: true, animations: 'disabled' })
  await page.getByLabel('자유 행동').fill('코너로 킥아웃 패스')
  await click(page, '행동 실행')
  await expect(page.getByTestId('choice-feedback')).toContainText('킥아웃')
  await click(page, '끝까지 자동 진행')
  const moment = page.getByRole('dialog')
  if (await moment.isVisible()) await moment.getByRole('button').first().click()
  await expect(page.getByRole('heading', { name: '경기 결과' })).toBeVisible()
  await click(page, '에이전트')
  await expect(page.getByRole('heading', { name: state.teams[state.team].name })).toBeVisible()
  await click(page, '역사관')
  await expect(page.getByText('파이널 MVP', { exact: false }).first()).toBeVisible()
  expect(failures).toEqual([])
})
