// Rebuild the index against the original Korean master file in the repository.
import { readFile, writeFile, access } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
const name = 'MYCAREER_4.2_Master_Rules_KO.txt'
const source = await readFile('../../rules/' + name)
const v = JSON.parse(await readFile('../../validation/MYCAREER_4.2_Validation.json'))
assert.equal(createHash('sha256').update(source).digest('hex'), v.sha256)
const lines = source.toString().split(/\r?\n/)
const rules = new Map(),
  specs = new Map(),
  cross = new Map()
for (const [i, line] of lines.entries()) {
  const hit = line.match(/^(\d{2,3})\. (.*)$/)
  if (hit && !/^(SAVE|NARRATE|NEXT_CHOICE):/.test(hit[2])) {
    assert(!rules.has(+hit[1]))
    rules.set(+hit[1], { at: i + 1, title: hit[2].split(/ \[| \(기존/)[0] })
  }
  const test = line.match(/^([TX])(\d+)\s+([^:：]+)[:：]/)
  if (test) {
    const table = test[1] === 'T' ? specs : cross
    assert(!table.has(+test[2]))
    table.set(+test[2], { at: i + 1, title: test[3] })
  }
}
assert.equal(rules.size, v.rules)
assert.equal(specs.size, v.test_plans)
assert.equal(cross.size, v.cross_system_scenarios)
const areas = {
  world: ['리그와 달력', 'world season', '독립 일정, 플레이인, 결승. 확장과 구단 연고 이전은 보류'],
  game: [
    '코트와 기록',
    'match basketball reads practice',
    '실시간 선택, 공격권과 스코어 검산. 배경 경기는 축약',
  ],
  grow: [
    '성장과 건강',
    'talent growth growthCurve development style pace',
    '잠재력 분포, 연령별 성장률, 스킬별 소프트 캡, 월별 측정과 재활. 의학적 진단 모델은 보류',
  ],
  career: [
    '선수 진로',
    'career pathways summer',
    '학교·해외·NBA 경로, 임시 파견. 실제 대학별 장학 정원은 보류',
  ],
  draft: [
    '신인과 세대교체',
    'market leagueArchive awards',
    '스카우팅과 드래프트, 기수 추적. 공식 유망주 평가 검증은 보류',
  ],
  market: [
    '구단 의사결정',
    'market transactions office',
    '계약·거래·캡·지명권의 게임 규칙. 전체 단체협약과 실제 권리 이관은 보류',
  ],
  life: ['인물과 생활', 'life chronicle', '약속과 개인 일정, 가족 선택. 모든 인물의 독립 일과는 보류'],
  money: ['개인 재정', 'life', '급여·세금·광고 수입·자산. 대출과 신탁별 복식부기는 보류'],
  story: [
    '서사와 목표',
    'chronicle narrative api',
    '일지, 인터뷰와 목표, 선택형 텍스트. 장편 생성 품질 검증은 보류',
  ],
  save: ['저장과 분기', 'save export legacy', '체크섬, 리비전, 체크포인트. 구버전 원장 이전은 보류'],
  archive: [
    '기록 보존',
    'leagueArchive export awards legacy',
    '게임과 연도별 기록, 명예의 전당과 새 선수. 모든 경기 장면의 영구 보관은 보류',
  ],
  input: ['시간과 선택', 'career pace export', '중요 결정 중단, 자동 진행과 설정'],
  meta: [
    '출처와 버전',
    'world awards',
    'GM 스냅샷의 원본 해시와 가상 세계 분리. 실제 규정의 효력일 대조는 보류',
  ],
  audit: ['문서와 감사', '', '원문 해시 및 번호 대조. 과거 파일 이전과 원문 시나리오 전체 감사는 보류'],
  bench: ['장기 검증', '', '세 고정 시드의 장기 검증과 다양한 프로필 검증. 실제 리그 분포 적합성은 미확정'],
}
const index = (group) => {
  const map = new Map()
  for (const [key, range] of Object.entries(group)) {
    assert.ok(areas[key])
    for (const item of range.split(' ')) {
      const [a, b = a] = item.split('-').map(Number)
      for (let i = a; i <= b; i++) {
        assert(!map.has(i), '중복 ' + i)
        map.set(i, key)
      }
    }
  }
  return map
}
const ruleIndex = index({
  world: '1-2 6 21 43 44 63 71 90 113 137 157 172',
  game: '3-5 31 33 65-70 72 103 129 130 149-152',
  grow: '7-13 73-77 79 83 131 133-135 153-156',
  career: '19 78 105 114 136 138 158',
  draft: '20 42 89 115 116 139 140 159 160',
  market: '14-18 41 51-60 86-88 143 163 169-171',
  life: '22-25 32 40 80-82 84 109-112 141 142 161 162 164 175',
  money: '34-39 144 173 174',
  story: '26-29 62 85 91-96 106-108 126 127 165-168',
  save: '46-48 64 98 102 122 146 178 179',
  archive: '30 45 97 128 176',
  input: '49 50 101 124 125 148 177',
  meta: '117-120 145 181-184',
  audit: '61 99 121 123 147 180',
  bench: '100 104 132',
})
const testIndex = index({
  world: '5 13 37 61 81',
  game: '6-9 28 53-55 73-76',
  grow: '10-12 57-59 77-80',
  career: '22 29 38 60 62 82 89',
  draft: '18 39 40 63 64 83 84',
  market: '16 17 35 43 66 67 87 93-96',
  life: '15 19 33 34 36 65 85 86 88 99',
  money: '20 68 97 98',
  story: '21 30-32 51 90-92',
  save: '3 4 14 24 26 27 46 48 70 102 103',
  archive: '52 100',
  input: '25 49 50 72 101',
  meta: '41 42 44 69 105-108',
  audit: '1 2 45 47 71 104',
  bench: '23 56',
})
const crossIndex = index({ career: '1', game: '2', grow: '3', market: '4', archive: '5', save: '6' })
const doc = [
  '# 4.2 원문과 5.8 구현 대조표',
  '',
  '이 표는 설계 의도와 관련 코드·검증 파일을 찾아보는 색인이다. 원문 테스트는 여러 조건을 한 항목에 묶은 계획이다. 연결된 단위 테스트가 성공해도 해당 항목 전체가 통과했다는 뜻은 아니다. 실제 실행 수치와 한계는 [검증 보고서](VERIFICATION.md)에 있다.',
  '',
  '원본 SHA-256  ' + v.sha256,
  '',
  '| 영역 | 연결한 검증 파일 | 적용 범위와 한계 |',
  '|---|---|---|',
]
for (const [key, [title, suite, summary]] of Object.entries(areas)) {
  let links = []
  for (const n of suite.split(' ').filter(Boolean)) {
    const path = 'tests/' + n + '.test.ts'
    await access(path)
    links.push('[' + n + '](../app/' + path + ')')
  }
  if (key === 'bench')
    links = ['[balance](../app/scripts/balance.ts)', '[career-matrix](../app/scripts/career-matrix.ts)']
  if (key === 'audit') links = ['[reference-map](../app/scripts/reference-map.mjs)']
  doc.push('| ' + [title, links.join(' · '), summary].join(' | ') + ' |')
}
for (const [label, prefix, all, domain] of [
  ['규칙', '', rules, ruleIndex],
  ['검증 계획', 'T', specs, testIndex],
  ['통합 시나리오', 'X', cross, crossIndex],
]) {
  assert.equal(domain.size, all.size)
  doc.push('', '## ' + label + ' ' + all.size + '개', '', '| 원문 | 주제 | 관련 영역 |', '|---|---|---|')
  for (let i = 1; i <= all.size; i++) {
    assert(all.has(i) && domain.has(i), '누락 ' + prefix + i)
    const ref = all.get(i)
    const id = prefix + String(i).padStart(prefix === 'X' ? 1 : 2, '0')
    doc.push(
      '| [' +
        id +
        '](../../rules/' +
        name +
        '#L' +
        ref.at +
        ') | ' +
        ref.title.replaceAll('|', '/') +
        ' | ' +
        areas[domain.get(i)][0] +
        ' |',
    )
  }
}
const text = doc.join('\n') + '\n',
  out = '../docs/REFERENCE_MAP.md'
if (process.argv.includes('--check')) assert.equal(await readFile(out, 'utf8'), text)
else await writeFile(out, text)
console.log(
  '4.2 원문 SHA-256 일치 · 규칙 ' +
    rules.size +
    ' · 검증 계획 ' +
    specs.size +
    ' · 통합 시나리오 ' +
    cross.size,
)
