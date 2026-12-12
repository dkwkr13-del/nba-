import { test, expect } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createCareer, defaults } from '../src/engine/world'
import { act } from '../src/engine/career'

test('성장 리포트 · 실측 4개 영역 비교, 세부 스킬, 기간, 모바일 및 기존 세이브 호환', async ({
  page,
}, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const w = createCareer(
    {
      ...defaults,
      name: 'Isaiah Miller',
      country: '미국',
      pos: 'SF',
      number: 68,
      hometown: '클리블랜드, OH',
      height: 182,
      weight: 70,
      wingspan: 195,
      build: '수비형',
      age: 15,
    },
    'my-growth',
  )
  const target = w.year + 3
  for (let n = 0; w.year < target; n++) {
    if (n > 150) throw Error('연도 진행 정체')
    if (w.pending) act(w, { type: 'decide', index: 0 })
    else act(w, { type: 'advance', until: 'season' })
  }
  const { talent, ...state } = w
  state.version = 580
  const checksum = 'sha256:' + createHash('sha256').update(JSON.stringify(state)).digest('hex')
  await page.setViewportSize({ width: 1400, height: 940 })
  await page.goto('/')
  await page.getByRole('button', { name: '불러오기' }).click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'old.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ state, checksum })),
  })
  await page.getByRole('button', { name: '내 선수 보기' }).click({ timeout: 12000 })
  const report = page.locator('#growth-report')
  const metric = page.getByLabel('성장 지표')
  const range = page.getByLabel('성장 기간')
  await expect(report).toBeVisible({ timeout: 3000 })
  await expect(metric).toHaveValue('compare')
  await range.selectOption({ label: '전체' })
  await expect(report.getByRole('img', { name: /영역별 변화/ })).toBeVisible()
  await expect(report.locator('[data-domain]')).toHaveCount(4)
  await expect(report).not.toContainText(/잠재력|softCaps|learningRate|전성기|예상 상한/)
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: info.outputPath('growth-page.png'), fullPage: true, animations: 'disabled' })
  await report.screenshot({ path: info.outputPath('growth-panel.png'), animations: 'disabled' })
  const cursor = report.getByRole('slider', { name: '측정일' })
  await expect(cursor).toHaveAttribute('aria-valuetext', '2029-08-01', { timeout: 3000 })
  await cursor.press('ArrowLeft')
  await expect(cursor).toHaveAttribute('aria-valuetext', '2029-07-01')
  const earlier = w.measurements.at(-2)!
  await expect(report).toContainText(earlier.practice + '회')
  await expect(report).toContainText(earlier.games + '경기')
  await cursor.press('Home')
  await expect(report.locator('[data-domain] b')).toHaveText(['0', '0', '0', '0'])
  await cursor.press('End')
  await expect(cursor).toHaveAttribute('aria-valuetext', '2029-08-01')
  await report.getByRole('button', { name: /순발력/ }).click()
  await expect(metric).toHaveValue('burst')
  await report.getByRole('button', { name: /스피드/ }).click()
  await expect(metric).toHaveValue('speed')
  await expect(report.getByRole('img', { name: /스피드 변화/ })).toBeVisible()
  await range.selectOption({ label: '1년' })
  await expect(cursor).toHaveAttribute('aria-valuetext', '2029-08-01')
  await metric.selectOption('three')
  await expect(report.getByRole('img', { name: /3점 변화/ })).toBeVisible()
  await report.screenshot({ path: info.outputPath('growth-skill.png'), animations: 'disabled' })
  await metric.selectOption('compare')
  for (const width of [1024, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await expect(report.getByRole('img', { name: /영역별 변화/ })).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(1)
    await page.setViewportSize({ width, height: 1100 })
    await report.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await report.screenshot({ path: info.outputPath('growth-' + width + '.png'), animations: 'disabled' })
    if (width === 390) {
      await cursor.press('ArrowLeft')
      await cursor.press('ArrowLeft')
      await expect(cursor).toHaveAttribute('aria-valuetext', '2029-06-01')
      await report.screenshot({ path: info.outputPath('growth-selected.png'), animations: 'disabled' })
      await report.getByRole('button', { name: '최근 기록으로' }).click()
      await expect(cursor).toHaveAttribute('aria-valuetext', '2029-08-01')
    }
  }
  await page.setViewportSize({ width: 1400, height: 940 })
  await page.reload()
  await page.getByRole('navigation').getByRole('button', { name: '설정', exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: '세이브 내보내기', exact: true }).click()
  const saved = JSON.parse(await readFile(await (await download).path(), 'utf8')).state
  expect(saved.version).toBe(581)
  expect(saved.talent).toEqual(talent)
  expect(saved.measurements).toEqual(w.measurements)
  expect(saved.skills).toEqual(w.skills)
  expect(saved.athletes.me.potential).toBe(w.athletes.me.potential)
  expect(errors).toEqual([])
})
