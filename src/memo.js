// Builds the one-page decision memo from an evaluation. Pure functions: the
// memo a steering committee reads is derived from the same ranking and the same
// seeded sensitivity run as the screen, and can be tested without a browser.

import { CATEGORIES, PROFILES } from './criteria.js'
import { rank, sensitivity } from './scoring.js'

const SAMPLE_IDS = new Set(['atlas', 'boreal', 'cirrus'])
const pct = (x) => Math.round(x * 100)
const one = (x) => x.toFixed(1)

export function robustClass(r) {
  if (r >= 0.85) return 'high'
  if (r >= 0.65) return 'mid'
  return 'low'
}

export function robustReading(r) {
  if (r >= 0.85) return 'Robust. The recommendation holds across reasonable disagreement about the weights.'
  if (r >= 0.65) return 'Defensible, but weight-sensitive. State the weighting you chose and why.'
  return 'Fragile. The weights are deciding this, not the platforms. Do not present it as clear-cut.'
}

function categoryExtremes(entry) {
  const scored = CATEGORIES.map((cat) => ({ name: cat.name, value: entry.byCategory[cat.id]?.value }))
    .filter((c) => c.value !== null && c.value !== undefined)
    .sort((a, b) => b.value - a.value)
  if (scored.length < 4) return { strengths: scored.slice(0, 2), weaknesses: [] }
  return { strengths: scored.slice(0, 2), weaknesses: scored.slice(-2).reverse() }
}

export function buildMemo({ candidates, weights, profileKey, mustHaves, threshold, meta = {}, date = new Date() }) {
  const ranked = rank(candidates, weights, {}, mustHaves, threshold)
  const eligible = ranked.filter((r) => r.disqualifications.length === 0 && r.value !== null)
  const winner = eligible[0] ?? null
  const runnerUp = eligible[1] ?? null
  const margin = winner && runnerUp ? winner.value - runnerUp.value : null
  const sens = eligible.length >= 2 ? sensitivity(candidates, weights, {}, mustHaves, threshold, { runs: 500 }) : null

  const weightSum = CATEGORIES.reduce((a, cat) => a + (Number(weights[cat.id]) || 0), 0)
  const mustHaveNames = CATEGORIES.flatMap((cat) => cat.criteria.filter((cr) => mustHaves[cr.id]).map((cr) => cr.name))

  let status
  let headline
  if (candidates.length === 0) {
    status = 'empty'
    headline = 'No platforms have been added yet.'
  } else if (!winner && ranked.every((r) => r.value === null)) {
    status = 'unscored'
    headline = 'No platform has been scored yet.'
  } else if (!winner) {
    status = 'none-eligible'
    headline = 'No recommendation: no platform passes every must-have.'
  } else if (!runnerUp) {
    status = 'single'
    headline = `${winner.candidate.name} is the only platform that passes every must-have.`
  } else if (margin < 0.05) {
    status = 'tie'
    headline = `${winner.candidate.name} and ${runnerUp.candidate.name} are level at these weights.`
  } else {
    status = 'recommend'
    headline = `Recommendation: ${winner.candidate.name}.`
  }

  const caveats = []
  const sampleNames = candidates.filter((c) => SAMPLE_IDS.has(c.id)).map((c) => c.name)
  if (sampleNames.length > 0) {
    caveats.push(`Sample data: ${sampleNames.join(', ')} ${sampleNames.length === 1 ? 'is an invented platform' : 'are invented platforms'} with illustrative scores.`)
  }
  if (winner) {
    const name = winner.candidate.name
    const open = winner.cov.total - winner.cov.scored
    if (open > 0) caveats.push(`${open} of ${winner.cov.total} criteria are not yet assessed for ${name}. They are left out of its score, not counted as zero.`)
    if (winner.cov.verifiedPct < 0.5) caveats.push(`${pct(winner.cov.verifiedPct)}% of ${name}'s scores are backed by a demo or a trial. The others rest on vendor claims or documentation.`)
    if (runnerUp && Math.abs(winner.cov.scoredPct - runnerUp.cov.scoredPct) > 0.15) {
      caveats.push(`The two leading platforms were assessed to different depths (${pct(winner.cov.scoredPct)}% and ${pct(runnerUp.cov.scoredPct)}% of criteria), which limits the comparison.`)
    }
  }
  if (sens && sens.robustness < 0.85) caveats.push(robustReading(sens.robustness))
  if (status === 'tie') caveats.push('The margin is below a tenth of a point. Treat the two as equal on score and decide on the must-haves, the evidence and the commercial terms.')
  for (const r of ranked) {
    const unassessed = r.disqualifications.filter((d) => d.reason === 'must-have not assessed')
    if (unassessed.length > 0 && unassessed.length === r.disqualifications.length) {
      caveats.push(`${r.candidate.name} is disqualified only because ${unassessed.length === 1 ? 'a must-have was' : 'must-haves were'} not assessed. Assess before ruling it out.`)
    }
  }
  if (mustHaveNames.length === 0 && candidates.length > 0) caveats.push('No must-haves are set, so no platform can be disqualified.')
  if (weightSum === 0) caveats.push('Every category weight is zero, so no total can be calculated.')

  return {
    title: meta.title || 'TMS evaluation',
    preparedFor: meta.preparedFor || '',
    preparedBy: meta.preparedBy || '',
    date: date.toISOString().slice(0, 10),
    profileLabel: PROFILES[profileKey]?.label ?? 'Custom weighting',
    status,
    headline,
    winner: winner && {
      name: winner.candidate.name,
      score: winner.value,
      scoredPct: winner.cov.scoredPct,
      verifiedPct: winner.cov.verifiedPct,
      ...categoryExtremes(winner),
    },
    runnerUp: runnerUp && { name: runnerUp.candidate.name, score: runnerUp.value },
    margin,
    robustness: sens && {
      value: sens.robustness,
      level: robustClass(sens.robustness),
      runs: sens.runs,
      jitterPct: pct(sens.jitter),
      reading: robustReading(sens.robustness),
      distribution: Object.entries(sens.distribution).sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, share: n / sens.runs })),
      flips: sens.flips,
    },
    ranking: ranked.map((r, i) => ({
      position: r.disqualifications.length > 0 || r.value === null ? null : i + 1,
      name: r.candidate.name,
      score: r.value,
      scoredPct: r.cov.scoredPct,
      verifiedPct: r.cov.verifiedPct,
      disqualified: r.disqualifications.length > 0,
      reasons: r.disqualifications.map((d) => `${d.name} (${d.reason.replace('must-have ', '')})`),
    })),
    weights: CATEGORIES.map((cat) => {
      const w = Number(weights[cat.id]) || 0
      return { name: cat.name, weight: w, share: weightSum > 0 ? w / weightSum : 0 }
    }).sort((a, b) => b.weight - a.weight),
    mustHaves: mustHaveNames,
    threshold,
    caveats,
    criteriaCount: CATEGORIES.reduce((a, cat) => a + cat.criteria.length, 0),
    categoryCount: CATEGORIES.length,
  }
}

// One-sentence basis for the headline, shared by the page and the text export.
export function memoVerdict(memo) {
  const { winner, runnerUp, margin, robustness, status } = memo
  if (!winner) return ''
  const parts = [`${winner.name} scores ${one(winner.score)} out of 100 under the ${memo.profileLabel} weighting`]
  if (runnerUp && status !== 'tie') parts.push(`${one(margin)} points ahead of ${runnerUp.name}`)
  let sentence = parts.join(', ') + '.'
  if (robustness) sentence += ` It stays in first place in ${pct(robustness.value)}% of ${robustness.runs} re-rankings with every category weight shifted by up to ${robustness.jitterPct}%.`
  return sentence
}

export function memoMarkdown(memo) {
  const lines = [`# ${memo.title}: decision memo`, '']
  const meta = [memo.preparedFor && `Prepared for: ${memo.preparedFor}`, memo.preparedBy && `Prepared by: ${memo.preparedBy}`, `Date: ${memo.date}`].filter(Boolean)
  lines.push(meta.join(' | '), '', `**${memo.headline}**`, '')
  const verdict = memoVerdict(memo)
  if (verdict) lines.push(verdict, '')

  if (memo.ranking.length > 0) {
    lines.push('## Ranking', '', '| # | Platform | Score | Criteria scored | Demo or trial-backed | Status |', '|---|---|---|---|---|---|')
    for (const r of memo.ranking) {
      lines.push(`| ${r.position ?? '–'} | ${r.name} | ${r.score === null ? 'not scored' : one(r.score)} | ${pct(r.scoredPct)}% | ${pct(r.verifiedPct)}% | ${r.disqualified ? 'Disqualified: ' + r.reasons.join('; ') : 'Eligible'} |`)
    }
    lines.push('')
  }

  if (memo.winner && memo.winner.strengths.length > 0) {
    lines.push(`## ${memo.winner.name} by category`, '')
    lines.push(`Strongest: ${memo.winner.strengths.map((c) => `${c.name} (${one(c.value)}/5)`).join(', ')}.`)
    if (memo.winner.weaknesses.length > 0) lines.push(`Weakest: ${memo.winner.weaknesses.map((c) => `${c.name} (${one(c.value)}/5)`).join(', ')}.`)
    lines.push('')
  }

  if (memo.robustness) {
    lines.push('## Robustness', '', memo.robustness.reading, '')
    lines.push(`First place across ${memo.robustness.runs} re-rankings: ${memo.robustness.distribution.map((d) => `${d.name} ${pct(d.share)}%`).join(', ')}.`)
    if (memo.robustness.flips.length > 0) {
      lines.push('', 'What would change the result:', ...memo.robustness.flips.map((f) => `- ${f.category} ${f.direction}: ${f.newWinner} wins`))
    }
    lines.push('')
  }

  lines.push('## Basis', '', `Weighting: ${memo.profileLabel}. ${memo.weights.filter((w) => w.weight > 0).map((w) => `${w.name} ${pct(w.share)}%`).join(', ')}.`, '')
  lines.push(memo.mustHaves.length > 0 ? `Must-haves (minimum ${memo.threshold} of 5): ${memo.mustHaves.join('; ')}.` : 'Must-haves: none set.', '')

  if (memo.caveats.length > 0) lines.push('## Caveats', '', ...memo.caveats.map((c) => `- ${c}`), '')

  lines.push(`Method: ${memo.criteriaCount} criteria in ${memo.categoryCount} categories, scored 0 to 5. Unassessed criteria are excluded from the average. A must-have below the minimum disqualifies a platform whatever its total.`)
  return lines.join('\n') + '\n'
}
