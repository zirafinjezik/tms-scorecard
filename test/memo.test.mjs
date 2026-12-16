import { CATEGORIES, PROFILES, ALL_CRITERIA } from '../src/criteria.js'
import { rank, sensitivity } from '../src/scoring.js'
import { SAMPLE_CANDIDATES } from '../src/sampleData.js'
import { buildMemo, memoMarkdown, memoVerdict, robustReading, robustClass } from '../src/memo.js'

let fails = 0
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (extra ? ' :: ' + extra : '')); if (!cond) fails++ }

const W = PROFILES.regulated.weights
const DATE = new Date('2026-12-16T09:00:00Z')
const all = (v, conf = 'verified', over = {}) => Object.fromEntries(ALL_CRITERIA.map((c) => [c.id, { score: over[c.categoryId] ?? v, confidence: conf, note: '' }]))
const A = { id: 'a', name: 'Vendor A', scores: all(4) }
const B = { id: 'b', name: 'Vendor B', scores: all(3) }
const first = ALL_CRITERIA[0].id
const base = { weights: W, profileKey: 'regulated', mustHaves: {}, threshold: 3, date: DATE }

// a clear recommendation
const m = buildMemo({ ...base, candidates: [B, A], meta: { title: 'TMS for labelling', preparedFor: 'Steering committee', preparedBy: 'N. M.' } })
ok('recommends the top eligible platform', m.status === 'recommend' && m.headline === 'Recommendation: Vendor A.')
ok('score and margin match the ranking', Math.abs(m.winner.score - 80) < 1e-9 && Math.abs(m.margin - 20) < 1e-9)
ok('carries title, names and date', m.title === 'TMS for labelling' && m.preparedFor === 'Steering committee' && m.date === '2026-12-16')
ok('names the buyer profile', m.profileLabel === PROFILES.regulated.label)
ok('weights sorted by size and sum to 1', m.weights[0].name === CATEGORIES.find((c) => c.id === 'admin').name && Math.abs(m.weights.reduce((a, w) => a + w.share, 0) - 1) < 1e-9)
ok('ranking lists every platform in order', m.ranking.map((r) => r.name).join('>') === 'Vendor A>Vendor B' && m.ranking[0].position === 1)

// same numbers as the screen
const s = sensitivity([B, A], W, {}, {}, 3, { runs: 500 })
ok('robustness is the same seeded run the screen shows', m.robustness.value === s.robustness && m.robustness.runs === 500 && m.robustness.jitterPct === 30)
ok('a dominant winner reads as robust, with no robustness caveat', m.robustness.level === 'high' && !m.caveats.some((c) => c.startsWith('Defensible') || c.startsWith('Fragile')))
ok('verdict sentence states score, margin and robustness', /Vendor A scores 80\.0 out of 100/.test(memoVerdict(m)) && /20\.0 points ahead of Vendor B/.test(memoVerdict(m)) && /100% of 500 re-rankings/.test(memoVerdict(m)))

// must-have gating reaches the memo
const gated = buildMemo({ ...base, candidates: [{ ...A, scores: { ...A.scores, [first]: { score: 1, confidence: 'docs', note: '' } } }, B], mustHaves: { [first]: true } })
ok('a disqualified leader is not recommended', gated.winner.name === 'Vendor B' && gated.status === 'single')
ok('the disqualification and its reason are listed', gated.ranking.find((r) => r.name === 'Vendor A').disqualified && /scored 1, below 3/.test(gated.ranking.find((r) => r.name === 'Vendor A').reasons[0]))
ok('must-haves are named with the threshold', gated.mustHaves.length === 1 && gated.threshold === 3)
ok('no robustness figure with a single eligible platform', gated.robustness === null)

const none = buildMemo({ ...base, candidates: [{ ...A, scores: {} }, { ...B, scores: {} }], mustHaves: { [first]: true } })
ok('nothing scored yet: no recommendation', none.winner === null && none.status === 'unscored')
const noneScored = buildMemo({ ...base, candidates: [{ ...A, scores: { ...A.scores, [first]: { score: 0, confidence: 'docs', note: '' } } }], mustHaves: { [first]: true } })
ok('all disqualified: says so', noneScored.status === 'none-eligible' && noneScored.winner === null)
ok('unassessed must-have gets its own caveat', buildMemo({ ...base, candidates: [A, { ...B, scores: { ...B.scores, [first]: { score: null, confidence: 'unassessed', note: '' } } }], mustHaves: { [first]: true } }).caveats.some((c) => c.includes('Vendor B is disqualified only because a must-have was not assessed')))

// caveats
ok('empty evaluation', buildMemo({ ...base, candidates: [] }).status === 'empty')
ok('no must-haves is flagged', m.caveats.some((c) => c.startsWith('No must-haves are set')))
const thin = buildMemo({ ...base, candidates: [{ ...A, scores: all(4, 'claim') }, B] })
ok('claim-only evidence is flagged', thin.caveats.some((c) => c.includes("0% of Vendor A's scores are backed by a demo or a trial")))
const half = { id: 'h', name: 'Half', scores: Object.fromEntries(ALL_CRITERIA.slice(0, 30).map((c) => [c.id, { score: 5, confidence: 'verified', note: '' }])) }
const gaps = buildMemo({ ...base, candidates: [half, B] })
ok('unassessed criteria are counted in a caveat', gaps.caveats.some((c) => c.startsWith(`${ALL_CRITERIA.length - 30} of ${ALL_CRITERIA.length} criteria are not yet assessed for Half`)))
ok('unequal assessment depth is flagged', gaps.caveats.some((c) => c.includes('assessed to different depths')))
ok('a dead heat is called level, not a win', buildMemo({ ...base, candidates: [A, { ...A, id: 'a2', name: 'Vendor A2' }] }).status === 'tie')
const sample = buildMemo({ ...base, candidates: SAMPLE_CANDIDATES })
ok('sample platforms are labelled as invented', sample.caveats[0].startsWith('Sample data:'))
ok('strengths and weaknesses come from category scores', sample.winner.strengths.length === 2 && sample.winner.weaknesses.length === 2 && sample.winner.strengths[0].value >= sample.winner.weaknesses[0].value)
ok('memo winner equals the ranking leader', sample.winner.name === rank(SAMPLE_CANDIDATES, W, {}, {}, 3)[0].candidate.name)

// weight-sensitive result
const close1 = { id: 'c1', name: 'C1', scores: all(3, 'verified', { integration: 5, admin: 2 }) }
const close2 = { id: 'c2', name: 'C2', scores: all(3, 'verified', { integration: 2, admin: 4 }) }
const shaky = buildMemo({ ...base, weights: PROFILES.balanced.weights, profileKey: 'balanced', candidates: [close1, close2] })
ok('a result that flips with the weights carries the reading as a caveat', shaky.robustness.value < 0.85 ? shaky.caveats.includes(robustReading(shaky.robustness.value)) : true, String(shaky.robustness.value))
ok('reading thresholds', robustClass(0.9) === 'high' && robustClass(0.7) === 'mid' && robustClass(0.4) === 'low')

// text export
const md = memoMarkdown(m)
ok('text export has headline, ranking table and method', md.includes('**Recommendation: Vendor A.**') && md.includes('| 1 | Vendor A | 80.0 |') && md.includes('Method: 67 criteria in 10 categories'))
ok('text export omits empty name fields', !memoMarkdown(buildMemo({ ...base, candidates: [A, B] })).includes('Prepared for'))
ok('text export has no double hyphens or em dashes', !/--|—/.test(md.replace(/\|---.*\|/g, '')))

console.log(fails ? `\n${fails} FAILURE(S)` : '\nALL TESTS PASSED')
process.exit(fails ? 1 : 0)
