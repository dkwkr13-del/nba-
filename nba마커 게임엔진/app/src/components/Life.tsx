import { useState } from 'react'
import thirdParty from '../data/THIRD_PARTY_NOTICES.txt?raw'
import { today } from '../engine/world'
import {
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Download,
  FilePlus2,
  HeartPulse,
  History,
  Landmark,
  MessageSquare,
  Newspaper,
  RotateCcw,
  Save,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react'
import { useGame, useWorld } from '../store/game'
import { modes, pauseOptions } from '../types/game'
import { agents, assetPrices } from '../engine/life'
import { summary, interpret, renderAI } from '../narrative/story'
import { Panel, Metric, Bar, Empty, List, Tabs, Link, date, tone, money, num } from './ui'
import { ImportFile } from './Create'
import { Advance } from './Dashboard'

export function Agent() {
  const w = useWorld(),
    { send } = useGame()
  const o = w.contract,
    t = w.teams[o.team],
    teams = Object.values(w.teams).filter((t) => t.league === 'NBA' && t.id !== w.team)
  const [dest, set] = useState(teams[0].id)
  return (
    <div className="stack big-gap">
      <Panel
        title={t.name}
        icon={BriefcaseBusiness}
        aside={<span className="tag">{w.retired ? '은퇴' : o.kind}</span>}
      >
        <div className="metrics">
          <Metric name="연간 계약액" value={money(o.pay)} />
          <Metric name="계약 기간" value={o.start + '–' + o.until} />
          <Metric name="옵션" value={o.option} />
          <Metric name="현재 역할" value={w.rotation} />
        </div>
        <p>
          {w.nextContract
            ? '다음 시즌 · ' + w.teams[w.nextContract.team].name + ' / ' + money(w.nextContract.pay)
            : w.retired
              ? '선수 생활 종료'
              : w.drafted || '새로운 제안이 오면 자동 진행이 멈춰. 학교와 구단은 출전 기회와 기록을 관찰해.'}
        </p>
        {t.league === 'NBA' && !w.retired && (
          <div className="stack">
            <label>
              희망 이적 팀
              <select value={dest} onChange={(e) => set(e.target.value)}>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="soft"
              disabled={!!w.preferredTeam || !!w.nextContract || w.day > 190}
              onClick={() => send({ type: 'life', action: '트레이드', target: dest })}
            >
              {w.preferredTeam ? w.preferredTeam + ' 이적 협상 중' : '트레이드 요청'}
            </button>
            <small>이적 요청은 구단이 검토해. 거래 마감 이후에는 다음 시즌을 기다려야 해.</small>
          </div>
        )}
      </Panel>
      <div className="grid3">
        {agents.map((a) => (
          <Panel title={a.name} icon={UserRound} key={a.name} aside={a.name === w.agent ? <Check /> : null}>
            <span className="tag">{a.focus}</span>
            <p>{a.detail}</p>
            <p className="hint">수수료 {(a.rate * 100).toFixed(1)}%</p>
            <button
              className="soft wide"
              disabled={w.retired || w.agent === a.name}
              onClick={() => send({ type: 'agent', name: a.name })}
            >
              {w.agent === a.name ? '계약 중' : w.agent ? '교체하기' : '고용하기'}
            </button>
          </Panel>
        ))}
      </div>
      <Panel title="계약 이력" icon={History}>
        <div className="rows">
          {w.contracts.map((c, i) => (
            <div key={i} className="row">
              <small>
                {c.start}–{c.until}
              </small>
              <b>{w.teams[c.team].name}</b>
              <span>{c.kind}</span>
              <span>{money(c.pay)}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}
export function Health() {
  const w = useWorld(),
    h = w.health
  return (
    <div className="grid2">
      <Panel title="컨디션" icon={HeartPulse}>
        <div className="stack">
          <Bar name="체력" value={w.energy} color={tone(w.energy)} />
          <Bar name="스트레스" value={w.stress} color={tone(100 - w.stress)} />
          <Bar
            name="누적 부하"
            value={Math.min(100, w.workload / 1.3)}
            color={tone(100 - w.workload / 1.3)}
          />
          <Bar name="자신감" value={w.confidence} />
          <Link to="훈련">훈련 부하 조정</Link>
        </div>
      </Panel>
      <Panel title="진료실" icon={Clipboard}>
        <h3>{h.days ? h.name : h.limit ? '경기 복귀 · 제한 출전' : '건강함'}</h3>
        <p>
          {h.days
            ? h.rehab + ' · 회복까지 ' + h.days + '일'
            : h.limit
              ? '앞으로 ' + h.limit + '경기는 출전 시간 제한이 있어.'
              : '현재 출전을 제한하는 부상이 없어.'}
        </p>
        <small>게임 안에서 계산한 가상 건강 상태야.</small>
      </Panel>
      <Panel title="부상 이력" icon={History}>
        {h.history.length ? (
          h.history.map((item) => <p key={item}>{item}</p>)
        ) : (
          <Empty>기록된 부상이 없어.</Empty>
        )}
      </Panel>
    </div>
  )
}
const Clipboard = BookOpen
export function Money() {
  const w = useWorld(),
    { send } = useGame(),
    wal = w.wallet,
    adult = w.athletes.me.age >= 18
  const [confirm, set] = useState('')
  const total =
    wal.cash + wal.invested + wal.assets.reduce((v, k) => v + (k === '재단' ? 0 : (assetPrices[k] ?? 0)), 0)
  function button(action: string, title: string, disabled = false) {
    return (
      <button key={action} className="soft" disabled={disabled} onClick={() => set(action)}>
        {title}
      </button>
    )
  }
  return (
    <div className="stack big-gap">
      <Panel title="개인 자산" icon={Wallet} aside={<span className="tag">USD</span>}>
        <div className="metrics">
          <Metric name="순자산" value={money(total)} />
          <Metric name="현금" value={money(wal.cash)} />
          <Metric name="투자 평가액" value={money(wal.invested)} />
        </div>
        <div className="metrics">
          <Metric name="통산 수입" value={money(wal.income)} />
          <Metric name="지출" value={money(wal.expenses)} />
          <Metric name="세금" value={money(wal.tax)} />
          <Metric name="수수료" value={money(wal.fees)} />
        </div>
        <p>
          {wal.assets.length ? '보유 · ' + wal.assets.join(', ') : '별도 보유 자산 없음'} ·{' '}
          {wal.sponsor ? wal.sponsor + ' 연 ' + money(wal.royalty) : '광고 계약 없음'}
        </p>
      </Panel>
      <Panel title="재정 관리" icon={Landmark}>
        <div className="advance">
          {button('광고', '광고 제안 확인', w.fans < 1000 || !!wal.sponsor)}
          {button('투자', '현금 20% 투자', !adult || wal.cash < 100)}
          {button('회수', '투자 전액 회수', !wal.invested)}
          {['자동차', '주택', '농구 아카데미', '재단'].map((item) =>
            button(
              item,
              item + ' · ' + money(assetPrices[item]),
              !adult || wal.cash < assetPrices[item] || wal.assets.includes(item),
            ),
          )}
        </div>
        <p className="hint">
          광고는 팬 1,000명부터, 자산 운용은 성인부터 가능해. 투자 평가액은 매월 오르거나 내릴 수 있어.
        </p>
        {confirm && (
          <div className="inset stack">
            <strong>
              {confirm} ·{' '}
              {assetPrices[confirm]
                ? money(assetPrices[confirm]) + ' 지출'
                : confirm === '투자'
                  ? money(wal.cash * 0.2) + ' 투자'
                  : '진행할까?'}
            </strong>
            <div className="advance">
              <button className="soft" onClick={() => set('')}>
                취소
              </button>
              <button
                className="primary"
                onClick={() => {
                  send({ type: 'life', action: confirm })
                  set('')
                }}
              >
                확인
              </button>
            </div>
          </div>
        )}
      </Panel>
      <Panel title="최근 거래" icon={History}>
        <div className="rows scroll">
          {wal.ledger.map((l, i) => (
            <div className="row" key={i}>
              <time>{l.date}</time>
              <b>{l.label}</b>
              <span className={l.amount > 0 ? 'positive' : ''}>
                {l.amount > 0 ? '+' : '−'}
                {money(Math.abs(l.amount))}
              </span>
            </div>
          ))}
        </div>
        {!wal.ledger.length && <Empty>아직 거래가 없어.</Empty>}
      </Panel>
    </div>
  )
}
export function People() {
  const w = useWorld(),
    { send, busy } = useGame()
  const [selected, set] = useState('family'),
    who = w.contacts.find((a) => a.id === selected) ?? w.contacts[0]
  const now = today(w)
  const sameDay = w.lastTalk === now
  const tones = ['경청', '조언 요청', '도전', '약속'] as const
  return (
    <div className="grid2">
      <Panel title="연락처" icon={Users}>
        <div className="stack scroll">
          {w.contacts.map((c) => (
            <button
              className={'entry-btn' + (who.id === c.id ? ' chosen' : '')}
              onClick={() => set(c.id)}
              key={c.id}
            >
              <strong>{c.name}</strong>
              <small>
                {c.role} · {Math.round(c.bond)}
              </small>
              <ChevronRight />
            </button>
          ))}
        </div>
      </Panel>
      <div className="stack big-gap">
        <Panel title={who.name} icon={MessageSquare} aside={<span className="tag">{who.trait}</span>}>
          <div className="stack">
            <Bar name="친밀도" value={who.bond} />
            <Bar name="관계 신뢰" value={who.trust} />
            {who.role === '라이벌' && (
              <b>
                맞대결 {w.rivalry.wins}승 {w.rivalry.losses}패
              </b>
            )}
            <div className="advance">
              {tones.map((t) => (
                <button
                  className="soft"
                  key={t}
                  disabled={busy || sameDay || (t === '약속' && (!!w.lastPromise || w.retired))}
                  onClick={() => send({ type: 'talk', id: who.id, tone: t })}
                >
                  {t}
                </button>
              ))}
            </div>
            <small>
              {sameDay
                ? '오늘은 대화를 마쳤어.'
                : w.lastPromise
                  ? '훈련 약속 확인까지 ' + Math.max(0, w.lastPromise.due - now) + '일'
                  : '하루 한 번 대화할 수 있어. 약속을 고르면 7일간 훈련 4회를 약속해.'}
            </small>
            {who.memory.map((s, i) => (
              <div className="inset" key={i}>
                {s}
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="가족" icon={UserRound}>
          <p>
            {w.partner || '정해진 파트너 없음'} · 자녀 {w.children}명
          </p>
          <button
            className="soft"
            disabled={w.athletes.me.age < 18}
            onClick={() => send({ type: 'life', action: w.partner ? '가족 계획' : '파트너' })}
          >
            {w.partner ? '가족 계획 대화' : '소개받기 · 성인부터'}
          </button>
        </Panel>
      </div>
    </div>
  )
}
export function Media() {
  const w = useWorld(),
    [tab, set] = useState('전체')
  const items = w.news.filter((n) => tab === '전체' || n.cat === tab)
  return (
    <div className="stack big-gap">
      {w.press.length > 0 && (
        <div className="grid2">
          {w.press.slice(0, 2).map((n) => (
            <Panel key={n.date} title={n.source} icon={Newspaper} aside={<time>{n.date}</time>}>
              <h3>{n.title}</h3>
              <p>{n.body}</p>
              <div className="inset">
                <span className="tag">팬 반응</span>
                <p>“{n.reaction}”</p>
              </div>
            </Panel>
          ))}
        </div>
      )}
      <Panel title="미디어 센터" icon={Newspaper} aside={<span className="tag">팬 {num(w.fans)}명</span>}>
        <Tabs
          choices={['전체', '세계', '경기', '커리어', '미디어', '관계', '건강', '성장', '경제']}
          value={tab}
          onSelect={set}
        />
        <List items={items} />
      </Panel>
    </div>
  )
}
export function Story() {
  const w = useWorld(),
    { send, nav } = useGame()
  const [input, set] = useState(''),
    [hint, help] = useState(''),
    [ai, write] = useState(''),
    [working, spin] = useState(false)
  const e = w.journal[0],
    option = import.meta.env.VITE_NARRATIVE === 'on' && location.protocol !== 'file:'
  async function render() {
    spin(true)
    try {
      write(await renderAI(e))
    } catch (err) {
      write((err as Error).message)
    } finally {
      spin(false)
    }
  }
  return (
    <div className="stack big-gap">
      <section className="panel story">
        <div className="kicker">MY JOURNAL · {date(w)}</div>
        <h2>나의 농구 일지</h2>
        <p>{summary(w)}</p>
        <form
          className="free-form"
          onSubmit={(ev) => {
            ev.preventDefault()
            const a = interpret(input)
            if (!a) {
              help('예시처럼 행동 한 가지를 적어 줘.')
              return
            }
            if ('tab' in a) nav(a.tab)
            else send(a)
            set('')
            help('')
          }}
        >
          <input
            aria-label="스토리 행동"
            placeholder="다음 경기까지 가자"
            value={input}
            onChange={(e) => set(e.target.value)}
          />
          <button className="icon" aria-label="입력한 행동 실행">
            <Send />
          </button>
        </form>
        <small>
          {hint ||
            '예시 · 능력치 보기, 감독과 대화, 훈련 계획을 보자, 하루 진행, 다음 경기까지 가자, 하루 쉬기, 오늘 수비 훈련'}
        </small>
        <Advance />
      </section>
      {option && (
        <Panel title="일지 문체 바꾸기" icon={Sparkles}>
          <p>
            가장 최근 사건의 날짜와 제목, 본문을 설정한 AI 서버로 보내. 생성한 문장은 경기 기록에 반영되지
            않아.
          </p>
          <button className="soft" disabled={working} onClick={render}>
            최근 사건 보내고 다시 쓰기
          </button>
          {ai && <p>{ai}</p>}
        </Panel>
      )}
      <Panel title="기억할 순간들" icon={BookOpen}>
        <List items={w.journal.slice(0, 80)} />
      </Panel>
    </div>
  )
}

export function Settings() {
  const w = useWorld(),
    { id, slots, request, send, newGame, busy } = useGame()
  const current = slots.find((s) => s.id === id)
  const [remove, set] = useState('')
  return (
    <div className="stack big-gap">
      <Panel title="게임 설정" icon={Settings2}>
        <div className="fields-row">
          <label>
            기본 경기 진행
            <select
              value={w.mode}
              onChange={(e) =>
                send({ type: 'settings', mode: e.target.value as typeof w.mode, pace: w.pace })
              }
            >
              {modes.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            자동 플레이 성향
            <select
              value={w.pace}
              onChange={(e) =>
                send({ type: 'settings', mode: w.mode, pace: e.target.value as typeof w.pace })
              }
            >
              {['균형', '공격', '패스'].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          시간 진행 중 멈출 때
          <select
            value={w.pause}
            onChange={(e) =>
              send({ type: 'settings', mode: w.mode, pace: w.pace, pause: e.target.value as typeof w.pause })
            }
          >
            {pauseOptions.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <small>
          중요 경기는 소속팀 첫 경기와 라이벌전, 플레이인과 토너먼트야. 모든 설정에서 계약과 진학, 치료 등은
          직접 결정해.
        </small>
        <p>난이도 · {w.difficulty} · 매 행동 후 자동 저장</p>
        <details className="inset">
          <summary>게임 정보와 오픈소스 라이선스</summary>
          <p>COURTSIDE 5.8 베타 · 세이브 형식 {w.version}</p>
          <p>
            2026–27년 NBA GM 프로젝트를 바탕으로 만든 비공식 농구 시뮬레이션이야. 구단 운영과 경기 규정은 이
            게임의 설정이고, 경기 결과와 이야기, 대화는 가상이야.
          </p>
          <pre className="credits">{thirdParty}</pre>
        </details>
      </Panel>
      <Panel title="세이브 관리" icon={Save}>
        <div className="advance">
          <button className="primary" disabled={busy} onClick={() => request({ kind: 'checkpoint', id })}>
            <Save />
            체크포인트 저장
          </button>
          <button
            className="soft"
            disabled={busy || !current?.manual}
            onClick={() => request({ kind: 'restore', id, source: 'manual' })}
          >
            <RotateCcw />
            체크포인트 복원
          </button>
          <button
            className="soft"
            disabled={busy || !current?.previous}
            onClick={() => request({ kind: 'restore', id, source: 'previous' })}
          >
            직전 자동 저장 복원
          </button>
          <button className="soft" disabled={busy} onClick={() => request({ kind: 'export', id })}>
            <Download />
            세이브 내보내기
          </button>
          <ImportFile />
          <button className="soft" onClick={newGame}>
            <FilePlus2 />새 커리어
          </button>
        </div>
        <p className="hint">
          이 브라우저에 저장돼. 체크포인트는 커리어당 1개이며 복원과 가져오기는 새 슬롯을 만들어. 내보낸
          파일에는 난수와 잠재력 등 비공개 정보가 들어 있어.
        </p>
        <div className="stack">
          {slots.map((s) => (
            <div className="inset row" data-testid="slot" key={s.id}>
              <div>
                <b>
                  {s.name} · {s.pos}
                </b>
                <p className="hint">
                  {s.date} · {s.team} · {s.rev}번째 저장
                </p>
              </div>
              <div className="advance">
                {s.id === id ? (
                  <span className="tag">현재</span>
                ) : (
                  <button className="soft" onClick={() => request({ kind: 'open', id: s.id })}>
                    열기
                  </button>
                )}
                {remove === s.id ? (
                  <>
                    <button className="soft" onClick={() => set('')}>
                      취소
                    </button>
                    <button
                      className="danger"
                      onClick={() => {
                        request({ kind: 'delete', id: s.id })
                        set('')
                      }}
                    >
                      영구 삭제
                    </button>
                  </>
                ) : (
                  <button className="icon" aria-label={s.name + ' 삭제'} onClick={() => set(s.id)}>
                    <Trash2 />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="선수 생활" icon={History}>
        {w.retired ? (
          <>
            <p>{w.job} · 은퇴 이후에도 리그를 계속 진행할 수 있어.</p>
            <button
              className="primary"
              disabled={busy}
              onClick={() => {
                useGame.setState({ generation: true, info: '', error: '' })
                window.scrollTo(0, 0)
              }}
            >
              같은 세계에서 다음 선수 시작
            </button>
            <p className="hint">새 커리어는 시즌 개막일에 별도 세이브로 시작해. 현재 커리어는 그대로 남아.</p>
          </>
        ) : (
          <>
            <p>은퇴를 결정하면 현역으로 돌아갈 수 없어. 기록은 역사관에 남아.</p>
            <button className="soft" onClick={() => send({ type: 'retire' })}>
              은퇴 상담
            </button>
          </>
        )}
      </Panel>
    </div>
  )
}
