import { createCareer, defaults, player } from '../src/engine/world'
import { act } from '../src/engine/career'
import { draftGrade } from '../src/engine/market'
import { score, round } from '../src/engine/math'
import { positions } from '../src/types/game'
const n = Number(process.argv[2] ?? 20)
for (let sample = 0; sample < n; sample++) {
  const w = createCareer({ ...defaults, pos: positions[sample % 5] }, 'campus-' + sample)
  const perYear = []
  let estimate = 0
  while (!w.drafted && w.year < 2035) {
    const p = w.pending
    if (p) {
      let index = 0
      if (p.kind === 'draft' && sample % 2 === 1 && w.grade < 3) index = 1
      if (p.kind === 'workout') estimate = draftGrade(w)
      act(w, { type: 'decide', index })
    } else act(w, { type: 'advance', until: 'season' })
    if (w.history.length > perYear.length) {
      const h = w.history.at(-1)!
      perYear.push([h.league, h.overall, h.stats.gp, round(h.stats.pts / Math.max(1, h.stats.gp))])
    }
  }
  console.log(
    JSON.stringify({
      sample,
      player: w.profile.pos,
      ovr: score(player(w).r),
      potential: player(w).potential,
      estimate,
      pick: w.drafted,
      mvp: w.nbaYears[0].leaders.pts[0],
      perYear,
    }),
  )
}
