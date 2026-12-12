import { useState } from 'react'
import {
  ChevronLeft,
  FolderOpen,
  Dices,
  Undo2,
  BookOpen,
  Upload,
  X,
  Check,
  UserRound,
  Activity,
  Target,
} from 'lucide-react'
import { clubs, posNames, colors, rules } from '../data/rules'
import { rollProfile, entryLeague, entryTeam, startRanges, initialEnergy } from '../engine/profile'
import { positions, builds, motivations, conditions, type Profile, type Start } from '../types/game'
import { useGame } from '../store/game'
import { Brand, Poster } from './ui'

const steps = ['기본 정보', '신체 조건', '플레이 성향', '선수 배경']
const starts: { id: Start; name: string; age: number; desc: string }[] = [
  {
    id: 'youth',
    name: '유소년',
    age: 12,
    desc: '아카데미에서 농구의 기본기를 차근차근 배운다.',
  },
  {
    id: 'high',
    name: '고등학교',
    age: 14,
    desc: '미국 고교에서 출전 경쟁과 대학 진학에 도전한다.',
  },
  {
    id: 'college',
    name: '대학',
    age: 18,
    desc: 'NCAA에서 실력을 증명하고 드래프트를 준비한다.',
  },
  {
    id: 'pro',
    name: '프로 도전',
    age: 19,
    desc: 'G리그에서 프로 생활을 시작해 NBA 문을 두드린다.',
  },
  {
    id: 'free',
    name: '자유 설정',
    age: 16,
    desc: '나이에 맞춰 유소년부터 프로 도전까지 시작점을 정한다.',
  },
]
const nations = [
  '대한민국',
  '미국',
  '일본',
  '캐나다',
  '호주',
  '프랑스',
  '스페인',
  '세르비아',
  '중국',
  '필리핀',
  '독일',
  '브라질',
  '영국',
  '나이지리아',
  '기타',
]
export function ImportFile() {
  const { request } = useGame()
  return (
    <label className="soft file">
      <Upload />
      세이브 가져오기
      <input
        type="file"
        accept=".json"
        onChange={async (e) => {
          const el = e.currentTarget,
            f = el.files?.[0]
          if (!f) return
          if (f.size > 32 * 1024 * 1024) useGame.setState({ error: '32MB 이내의 파일을 선택해 주세요.' })
          else await request({ kind: 'import', raw: await f.text() })
          el.value = ''
        }}
      />
    </label>
  )
}
export default function Create() {
  const { request, slots, busy, id, w, generation, startingNew } = useGame()
  const previous = generation && w?.retired ? w : undefined
  const startYear = previous ? previous.year + Number(previous.day > 0) : undefined
  const [show, setShow] = useState(!previous && !startingNew && !!slots.length)
  const [step, setStep] = useState(0)
  const [p, set] = useState<Profile>(() => rollProfile(Math.random, startYear, previous?.profile.name))
  const [history, setHistory] = useState<Profile[]>([])
  const league = entryLeague(p)
  const firstTeam = clubs[league][entryTeam(p)]
  const route = starts.find((a) => a.id === p.start)!
  const applyDate = (next: Profile) => {
    if (next.birthday === '02-29' && new Date(Date.UTC(next.year - next.age, 1, 29)).getUTCMonth() !== 1)
      return { ...next, birthday: '02-28' }
    return next
  }
  const change = <K extends keyof Profile>(field: K, val: Profile[K]) =>
    set((old) => {
      const next = { ...old, [field]: val }
      if (entryLeague(old) !== entryLeague(next)) next.startingTeam = 0
      return next
    })
  const playerName = p.name || '이름 없음'
  const numeric = (
    title: string,
    k: 'height' | 'weight' | 'wingspan' | 'age' | 'number' | 'year' | 'academics',
    min: number,
    max: number,
  ) => (
    <label>
      {title}
      <input
        aria-label={title}
        type="number"
        inputMode="numeric"
        value={Number.isNaN(p[k]) ? '' : p[k]}
        min={min}
        max={max}
        onChange={(e) => change(k, e.target.valueAsNumber)}
        onBlur={k === 'year' || k === 'age' ? () => set(applyDate) : undefined}
      />
    </label>
  )
  const choice = (
    title: string,
    k: 'hand' | 'family' | 'experience' | 'personality' | 'difficulty' | 'condition' | 'motivation',
    choices: readonly string[],
  ) => (
    <label>
      {title}
      <select value={p[k]} onChange={(e) => change(k, e.target.value as never)}>
        {choices.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  )
  function preset(key: Start) {
    const age = starts.find((a) => a.id === key)!.age
    const height = [166, 178, 184, 190, 187][starts.findIndex((a) => a.id === key)]
    set(
      applyDate({
        ...p,
        start: key,
        age,
        height,
        weight: height - 110,
        wingspan: height + 6,
        startingTeam: 0,
      }),
    )
  }
  function randomize() {
    setHistory([...history.slice(-19), p])
    set(rollProfile(Math.random, startYear, p.name))
  }
  function undo() {
    const last = history.at(-1)
    if (!last) return
    set(last)
    setHistory(history.slice(0, -1))
  }
  return (
    <main className="create">
      <header className="create-top">
        <Brand />
        <div className="create-divider" />
        <span className="top-mode">MY CAREER</span>
        {previous ? (
          <button className="soft" onClick={() => useGame.setState({ generation: false })}>
            <ChevronLeft />
            기존 선수로 돌아가기
          </button>
        ) : (
          <button className="soft" onClick={() => setShow(true)}>
            <FolderOpen />
            불러오기{slots.length > 0 && <b>{slots.length}</b>}
          </button>
        )}
      </header>
      <div className="setup">
        <div className="player-tile">
          <Poster number={p.number || 0} name={p.name} />
          <div className="poster-overlay">
            <div className="pass-id">
              <span /> PLAYER PASS <i /> {p.year || '—'}
            </div>
            <div className="pass-bottom" aria-live="polite" aria-atomic="true">
              <div className="pass-role">
                <b style={{ background: p.color }}>{p.pos}</b> {posNames[p.pos]} <i /> {p.build}
              </div>
              <h2 className={/^[A-Za-z ]+$/.test(playerName) ? 'latin-player' : ''} title={playerName}>
                {playerName}
              </h2>
              <p>
                {p.country}
                <i /> {p.age || '—'}세 <i /> {route.name} <i /> {p.difficulty}
              </p>
              <div className="pass-stats">
                {[
                  ['HEIGHT', p.height, 'cm'],
                  ['WEIGHT', p.weight, 'kg'],
                  ['WINGSPAN', p.wingspan, 'cm'],
                ].map(([key, v, u]) => (
                  <div key={key}>
                    <small>{key}</small>
                    <b>{v || '—'}</b>
                    <span>{u}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="setup-form">
          <div className="form-header">
            <div>
              <div className="kicker">NEW CAREER</div>
              <h1>{previous ? '다음 선수 만들기' : '선수 만들기'}</h1>
            </div>
            <div className="profile-tools">
              {history.length > 0 && (
                <button
                  className="undo-profile"
                  type="button"
                  aria-label="이전 프로필로 되돌리기"
                  title="이전 프로필로 되돌리기"
                  onClick={undo}
                  disabled={busy}
                >
                  <Undo2 />
                  <span>되돌리기</span>
                </button>
              )}
              <button
                type="button"
                onClick={randomize}
                title="미국 국적으로 프로필 전체 다시 뽑기"
                className="soft random"
                disabled={busy}
              >
                <Dices />
                랜덤 프로필
              </button>
            </div>
          </div>
          {previous && (
            <div className="inset">
              {previous.profile.name} 선수가 뛰던 리그에서 {startYear}년 8월 1일에 출발해. 원본과 분리된 새
              세이브에 저장돼.
            </div>
          )}
          <div className="steps">
            {steps.map((s, i) => {
              const I = [UserRound, Activity, Target, BookOpen][i]
              return (
                <button
                  key={s}
                  className={step === i ? 'selected' : ''}
                  aria-pressed={step === i}
                  onClick={() => setStep(i)}
                >
                  <I />
                  {s}
                </button>
              )
            })}
          </div>
          {step === 0 ? (
            <div className="fields">
              <div className="fields-row name-row">
                <label>
                  선수 이름
                  <input value={p.name} maxLength={24} onChange={(e) => change('name', e.target.value)} />
                </label>
                {numeric('등번호', 'number', 0, 99)}
              </div>
              <div className="fields-row">
                <label>
                  국적
                  <select value={p.country} onChange={(e) => change('country', e.target.value)}>
                    {nations.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label>
                  출생지
                  <input
                    value={p.hometown}
                    maxLength={24}
                    onChange={(e) => change('hometown', e.target.value)}
                  />
                </label>
              </div>
              <div>
                <div className="field-title">
                  포지션 <span>{posNames[p.pos]}</span>
                </div>
                <div className="picks position">
                  {positions.map((pos) => (
                    <button key={pos} aria-pressed={p.pos === pos} onClick={() => change('pos', pos)}>
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="field-title">시작 단계</div>
                <div className="picks">
                  {starts.map((a) => (
                    <button key={a.id} aria-pressed={p.start === a.id} onClick={() => preset(a.id)}>
                      {a.name}
                    </button>
                  ))}
                </div>
                <p className="hint team-hint">
                  <strong>{firstTeam}</strong> · {route.desc}
                </p>
              </div>
              <div className="fields-row">
                {numeric('시작 나이', 'age', startRanges[p.start][0], startRanges[p.start][1])}
                <label>
                  생일{' '}
                  <input
                    value={p.birthday}
                    placeholder="03-12"
                    maxLength={5}
                    onChange={(e) => change('birthday', e.target.value)}
                  />
                </label>
                {previous ? (
                  <label>
                    시작 연도
                    <input readOnly value={startYear} />
                  </label>
                ) : (
                  numeric('시작 연도', 'year', 2000, 2050)
                )}
              </div>
            </div>
          ) : step === 1 ? (
            <div className="fields">
              <div className="fields-row">
                {numeric('키 (cm)', 'height', 135, 235)}
                {numeric('몸무게 (kg)', 'weight', 35, 160)}
                {numeric('윙스팬 (cm)', 'wingspan', 130, 260)}
              </div>
              <div className="fields-row">
                {choice('주로 쓰는 손', 'hand', ['오른손', '왼손', '양손'])}
                {choice('농구 경험', 'experience', ['입문', '학교 대표', '엘리트'])}
              </div>
              <div className="fields-row">
                {choice('시작 컨디션', 'condition', conditions)}
                {choice('성격', 'personality', ['차분함', '승부사', '리더', '자유로움'])}
              </div>
              <div>
                <div className="field-title">선수 테마 색상</div>
                <div className="swatches">
                  {colors.map((c) => (
                    <button
                      key={c}
                      aria-label={'색상 ' + c}
                      aria-pressed={p.color === c}
                      style={{ background: c }}
                      onClick={() => change('color', c)}
                    >
                      {p.color === c && <Check />}
                    </button>
                  ))}
                </div>
              </div>
              <p className="hint">
                체력 {initialEnergy[p.condition ?? '양호']}으로 시작해. 키와 몸무게는 나이와 훈련에 따라 변해.
              </p>
            </div>
          ) : step === 2 ? (
            <div className="fields">
              <div>
                <div className="field-title">플레이스타일</div>
                <div className="builds">
                  {builds.map((s, i) => (
                    <button key={s} aria-pressed={p.build === s} onClick={() => change('build', s)}>
                      <strong>{s}</strong>
                      <small>
                        {
                          [
                            '고른 능력',
                            '외곽과 풀업',
                            '돌파와 마무리',
                            '패스와 시야',
                            '압박과 커버',
                            '골밑과 몸싸움',
                          ][i]
                        }
                      </small>
                    </button>
                  ))}
                </div>
              </div>
              {choice('난이도', 'difficulty', ['성장', '표준', '도전'])}
              <p className="hint">
                {p.difficulty === '성장'
                  ? '높은 초기 기량과 빠른 성장으로 시작해.'
                  : p.difficulty === '도전'
                    ? '훈련과 입지 확보가 더 어려운 조건에서 출발해.'
                    : '훈련과 출전 기회에 따라 성장하고 경쟁해.'}
              </p>
            </div>
          ) : (
            <div className="fields">
              <label>
                첫 소속
                <select
                  aria-label="첫 소속"
                  value={entryTeam(p)}
                  onChange={(e) => change('startingTeam', Number(e.target.value))}
                >
                  {clubs[league].map((club, index) => (
                    <option value={index} key={club}>
                      {club}
                    </option>
                  ))}
                </select>
              </label>
              <div className="fields-row">
                {numeric('학업', 'academics', 0, 100)}
                {choice('가족 경제 상황', 'family', ['빠듯함', '보통', '여유'])}
              </div>
              {choice('농구 시작 계기', 'motivation', motivations)}
              <div className="profile-story inset">
                <div className="kicker">
                  {rules[league].label} · {firstTeam}
                </div>
                <p>
                  {p.motivation}. 내가 농구를 시작한 계기다. 이제 {firstTeam}에서 {p.number || 0}번 유니폼을
                  입고 내 자리를 찾아간다.
                </p>
                {league !== 'G' && (
                  <small>학업은 100점 만점이야. 48점 미만이면 대학 장학금에 제한이 생겨.</small>
                )}
              </div>
            </div>
          )}
          <div className="setup-actions">
            {step > 0 && (
              <button className="soft" onClick={() => setStep(step - 1)}>
                <ChevronLeft />
                이전
              </button>
            )}
            <button
              disabled={busy}
              className="primary"
              onClick={() =>
                request(previous ? { kind: 'successor', p, id, rev: previous.rev } : { kind: 'start', p })
              }
            >
              커리어 시작
            </button>
          </div>
          <footer>
            {previous ? (
              '기존 리그와 역사 계승 · 자산과 기술은 새로 시작해.'
            ) : p.year === 2026 ? (
              '2026–27 NBA GM 로스터 · 시작 전까지 직접 수정할 수 있어.'
            ) : (
              <>
                {p.year || '—'}년 가상 로스터 ·{' '}
                <button type="button" onClick={() => set(applyDate({ ...p, year: 2026 }))}>
                  2026–27 NBA GM 로스터로 변경
                </button>
              </>
            )}
          </footer>
        </div>
      </div>
      {show && (
        <div className="overlay">
          <section className="dialog">
            <div className="panel-head">
              <h2>저장된 커리어</h2>
              <button className="icon" aria-label="닫기" onClick={() => setShow(false)}>
                <X />
              </button>
            </div>
            <div className="stack">
              {slots.map((s) => (
                <div className="stack inset" key={s.id}>
                  <button
                    disabled={busy}
                    className="entry-btn"
                    onClick={() => request({ kind: 'open', id: s.id })}
                  >
                    <b>
                      {s.name} · {s.team}
                    </b>
                    <small>
                      {s.date} · {s.pos}
                    </small>
                  </button>
                  {(s.previous || s.manual) && (
                    <div className="advance">
                      {s.previous && (
                        <button
                          disabled={busy}
                          className="soft"
                          onClick={() => request({ kind: 'restore', id: s.id, source: 'previous' })}
                        >
                          직전 저장으로 복원
                        </button>
                      )}
                      {s.manual && (
                        <button
                          disabled={busy}
                          className="soft"
                          onClick={() => request({ kind: 'restore', id: s.id, source: 'manual' })}
                        >
                          체크포인트로 복원
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <ImportFile />
              <button className="primary" onClick={() => setShow(false)}>
                새 커리어 만들기
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
