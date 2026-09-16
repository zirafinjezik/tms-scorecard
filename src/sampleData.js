// Illustrative sample platforms.
//
// These are NOT assessments of real products. They are three invented platforms,
// scored to show how the model behaves: a modern developer-oriented TMS, an
// enterprise/compliance-oriented one, and a workflow/supply-chain-oriented one.
// Load a real evaluation over the top of them, or clear them and start empty.

import { ALL_CRITERIA } from './criteria.js'

// Small deterministic hash so the sample looks hand-scored (slight per-criterion
// variation and a few deliberately unassessed criteria) without being random on
// every render.
function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0)
}

const clamp = (n) => Math.max(0, Math.min(5, n))

// Build a full scores object from per-category base scores + a base confidence.
// A criterion is left unassessed when its hash lands in a small band, so the
// coverage metric reads as a real partial evaluation rather than a full grid.
function build(catBase, baseConfidence) {
  const scores = {}
  for (const cr of ALL_CRITERIA) {
    const h = hash(cr.id)
    if (h % 13 === 0) continue // ~8% left unassessed
    const base = catBase[cr.categoryId] ?? 3
    const wobble = (h % 7) === 0 ? 1 : (h % 5) === 0 ? -1 : 0
    const confRoll = h % 4
    const confidence =
      confRoll === 0 ? baseConfidence.high : confRoll === 1 ? baseConfidence.mid : baseConfidence.low
    scores[cr.id] = { score: clamp(base + wobble), confidence, note: '' }
  }
  return scores
}

export const SAMPLE_CANDIDATES = [
  {
    id: 'atlas',
    name: 'Platform Atlas (sample)',
    scores: build(
      { integration: 5, formats: 5, tmtb: 3, ai: 4, quality: 4, workflow: 4, admin: 3, reporting: 3, commercial: 4, support: 3 },
      { high: 'verified', mid: 'demo', low: 'docs' },
    ),
  },
  {
    id: 'boreal',
    name: 'Platform Boreal (sample)',
    scores: build(
      { integration: 3, formats: 3, tmtb: 5, ai: 2, quality: 5, workflow: 4, admin: 5, reporting: 4, commercial: 3, support: 4 },
      { high: 'demo', mid: 'docs', low: 'docs' },
    ),
  },
  {
    id: 'cirrus',
    name: 'Platform Cirrus (sample)',
    scores: build(
      { integration: 4, formats: 5, tmtb: 4, ai: 3, quality: 3, workflow: 5, admin: 3, reporting: 4, commercial: 4, support: 5 },
      { high: 'demo', mid: 'docs', low: 'claim' },
    ),
  },
]
