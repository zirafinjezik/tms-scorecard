// Pure scoring functions. No React, no DOM — so the maths can be reasoned about
// and tested independently of the UI.

import { CATEGORIES, CONFIDENCE } from './criteria.js'

// Deterministic PRNG. A seeded generator means the sensitivity result is
// reproducible: two people running the same evaluation get the same robustness
// figure, which matters if you have to defend the recommendation.
function lcg(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function criterionState(candidate, criterionId) {
  return candidate.scores?.[criterionId] ?? { score: null, confidence: 'unassessed', note: '' }
}

// Weighted mean of scored criteria within one category, on a 0..5 scale.
// Unscored criteria are excluded rather than counted as zero: an unassessed
// requirement is unknown, not absent. Coverage is reported separately.
export function categoryScore(candidate, category, criterionWeights = {}) {
  let weighted = 0
  let weightSum = 0
  let scored = 0

  for (const cr of category.criteria) {
    const st = criterionState(candidate, cr.id)
    if (st.score === null || st.score === undefined) continue
    const w = criterionWeights[cr.id] ?? 1
    weighted += st.score * w
    weightSum += w
    scored += 1
  }

  return {
    value: weightSum > 0 ? weighted / weightSum : null,
    scored,
    total: category.criteria.length,
    coverage: category.criteria.length ? scored / category.criteria.length : 0,
  }
}

// Overall score out of 100. Categories with no scored criteria are dropped and
// the remaining category weights renormalised, so a partially completed
// evaluation still produces a comparable number.
export function totalScore(candidate, categoryWeights, criterionWeights = {}) {
  let weighted = 0
  let weightSum = 0
  const byCategory = {}

  for (const cat of CATEGORIES) {
    const cs = categoryScore(candidate, cat, criterionWeights)
    byCategory[cat.id] = cs
    if (cs.value === null) continue
    const w = categoryWeights[cat.id] ?? 0
    weighted += cs.value * w
    weightSum += w
  }

  const value = weightSum > 0 ? (weighted / weightSum) * 20 : null
  return { value, byCategory, weightCovered: weightSum }
}

export function coverage(candidate) {
  let scored = 0
  let verified = 0
  let total = 0
  for (const cat of CATEGORIES) {
    for (const cr of cat.criteria) {
      total += 1
      const st = criterionState(candidate, cr.id)
      if (st.score === null || st.score === undefined) continue
      scored += 1
      if (CONFIDENCE[st.confidence]?.weight >= 3) verified += 1
    }
  }
  return {
    total,
    scored,
    verified,
    scoredPct: total ? scored / total : 0,
    // Share of scored criteria backed by a demo or a trial rather than a claim.
    verifiedPct: scored ? verified / scored : 0,
  }
}

// A must-have below threshold disqualifies the candidate outright, which is how
// real RFP scoring works. A high average must not rescue a hard failure.
export function disqualifications(candidate, mustHaves, threshold = 3) {
  const out = []
  for (const cat of CATEGORIES) {
    for (const cr of cat.criteria) {
      if (!mustHaves[cr.id]) continue
      const st = criterionState(candidate, cr.id)
      if (st.score === null || st.score === undefined) {
        out.push({ id: cr.id, name: cr.name, reason: 'must-have not assessed' })
      } else if (st.score < threshold) {
        out.push({ id: cr.id, name: cr.name, reason: `must-have scored ${st.score}, below ${threshold}` })
      }
    }
  }
  return out
}

export function rank(candidates, categoryWeights, criterionWeights, mustHaves, threshold) {
  return candidates
    .map((c) => {
      const t = totalScore(c, categoryWeights, criterionWeights)
      const dq = disqualifications(c, mustHaves, threshold)
      return { candidate: c, ...t, disqualifications: dq, cov: coverage(c) }
    })
    .sort((a, b) => {
      if (a.disqualifications.length !== b.disqualifications.length) {
        return a.disqualifications.length - b.disqualifications.length
      }
      return (b.value ?? -1) - (a.value ?? -1)
    })
}

// Sensitivity analysis.
//
// A weighted scorecard can be steered to whatever answer you already wanted by
// nudging the weights. This perturbs every category weight by up to `jitter`,
// renormalises, and re-ranks, many times over. If the same candidate wins in
// most perturbed weightings, the recommendation is a finding. If it flips
// easily, the weights are doing the deciding and you should say so out loud.
export function sensitivity(candidates, categoryWeights, criterionWeights, mustHaves, threshold, opts = {}) {
  const runs = opts.runs ?? 500
  const jitter = opts.jitter ?? 0.3
  const seed = opts.seed ?? 12345

  const eligible = candidates.filter((c) => disqualifications(c, mustHaves, threshold).length === 0)
  if (eligible.length < 2) return null

  const base = rank(eligible, categoryWeights, criterionWeights, mustHaves, threshold)
  const baseWinner = base[0]
  if (!baseWinner || baseWinner.value === null) return null

  const rnd = lcg(seed)
  const catIds = CATEGORIES.map((c) => c.id)
  const wins = {}
  let baseWinnerWins = 0

  for (let i = 0; i < runs; i++) {
    const perturbed = {}
    for (const id of catIds) {
      const w = categoryWeights[id] ?? 0
      const factor = 1 + (rnd() * 2 - 1) * jitter
      perturbed[id] = Math.max(0, w * factor)
    }
    const r = rank(eligible, perturbed, criterionWeights, mustHaves, threshold)
    const winnerName = r[0]?.candidate.name
    wins[winnerName] = (wins[winnerName] ?? 0) + 1
    if (winnerName === baseWinner.candidate.name) baseWinnerWins += 1
  }

  const runnerUp = base[1]
  const margin = runnerUp && runnerUp.value !== null ? baseWinner.value - runnerUp.value : null

  // Which single category, pushed to an extreme, flips the result.
  const flips = []
  if (runnerUp) {
    for (const id of catIds) {
      for (const mult of [0, 3]) {
        const test = { ...categoryWeights, [id]: (categoryWeights[id] ?? 0) * mult }
        const r = rank(eligible, test, criterionWeights, mustHaves, threshold)
        if (r[0]?.candidate.name !== baseWinner.candidate.name) {
          flips.push({
            category: CATEGORIES.find((c) => c.id === id).name,
            direction: mult === 0 ? 'ignored entirely' : 'tripled',
            newWinner: r[0]?.candidate.name,
          })
          break
        }
      }
    }
  }

  return {
    runs,
    jitter,
    winner: baseWinner.candidate.name,
    robustness: baseWinnerWins / runs,
    margin,
    distribution: wins,
    flips,
  }
}

export function toCsv(candidates, categoryWeights, criterionWeights, mustHaves) {
  const esc = (v) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const head = [
    'Category',
    'Category weight',
    'Criterion',
    'Must-have',
    ...candidates.flatMap((c) => [`${c.name} score`, `${c.name} confidence`, `${c.name} evidence`]),
  ].map(esc)
  const rows = [head.join(',')]

  for (const cat of CATEGORIES) {
    for (const cr of cat.criteria) {
      const cells = [
        esc(cat.name),
        esc(categoryWeights[cat.id] ?? 0),
        esc(cr.name),
        mustHaves[cr.id] ? 'yes' : '',
      ]
      for (const c of candidates) {
        const st = criterionState(c, cr.id)
        cells.push(esc(st.score ?? ''), esc(CONFIDENCE[st.confidence]?.label ?? ''), esc(st.note ?? ''))
      }
      rows.push(cells.join(','))
    }
  }

  rows.push('')
  const totals = ['TOTAL (out of 100)', '', '', '']
  for (const c of candidates) {
    const t = totalScore(c, categoryWeights, criterionWeights)
    totals.push(esc(t.value === null ? '' : t.value.toFixed(1)), '', '')
  }
  rows.push(totals.join(','))

  return rows.join('\n')
}
