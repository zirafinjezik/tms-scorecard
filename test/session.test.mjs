import { CATEGORIES, PROFILES } from '../src/criteria.js'
import { STORAGE_KEY, DEFAULT_MEMO, parseEvaluation, serializeEvaluation, loadSession, saveSession, clearSession } from '../src/session.js'

let fails = 0
const ok = (name, cond, extra = '') => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (extra ? ' :: ' + extra : '')); if (!cond) fails++ }

function fakeStorage({ full = false } = {}) {
  const data = new Map()
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); data.set(k, String(v)) },
    removeItem: (k) => { data.delete(k) },
  }
}

const state = {
  profile: 'regulated',
  weights: { ...PROFILES.regulated.weights },
  threshold: 4,
  mustHaves: { [CATEGORIES[0].criteria[0].id]: true },
  candidates: [{ id: 'a1', name: 'Vendor A', scores: { [CATEGORIES[0].criteria[0].id]: { score: 4, confidence: 'demo', note: 'seen 3 Dec' } } }],
  memo: { title: 'TMS for device labelling', preparedFor: 'Steering committee', preparedBy: 'N. M.' },
}

// round trip
const store = fakeStorage()
ok('save reports success', saveSession(store, state) === true)
const back = loadSession(store)
ok('round trip keeps candidates and evidence notes', JSON.stringify(back.candidates) === JSON.stringify(state.candidates))
ok('round trip keeps profile, weights, threshold', back.profile === 'regulated' && back.threshold === 4 && back.weights.admin === PROFILES.regulated.weights.admin)
ok('round trip keeps must-haves', JSON.stringify(back.mustHaves) === JSON.stringify(state.mustHaves))
ok('round trip keeps memo fields', back.memo.preparedFor === 'Steering committee')
ok('saved under a versioned key', store.getItem(STORAGE_KEY) !== null && STORAGE_KEY.endsWith('_v1'))

// nothing saved, or junk
ok('empty storage loads as null', loadSession(fakeStorage()) === null)
const junk = fakeStorage(); junk.setItem(STORAGE_KEY, '{not json')
ok('corrupt storage loads as null', loadSession(junk) === null)
const wrong = fakeStorage(); wrong.setItem(STORAGE_KEY, '"just a string"')
ok('non-object storage loads as null', loadSession(wrong) === null)
ok('blocked storage reports failure instead of throwing', saveSession(fakeStorage({ full: true }), state) === false)

clearSession(store)
ok('clear removes the session', loadSession(store) === null)

// the normaliser, as used by Import JSON
ok('rejects null, arrays and empty objects', parseEvaluation(null) === null && parseEvaluation([]) === null && parseEvaluation({}) === null)
const partial = parseEvaluation({ candidates: [{ name: 'Only a name' }, { nope: 1 }, 'junk'] })
ok('keeps usable candidates, drops the rest', partial.candidates.length === 1 && partial.candidates[0].name === 'Only a name')
ok('gives id-less candidates an id and empty scores', partial.candidates[0].id === 'imported-1' && JSON.stringify(partial.candidates[0].scores) === '{}')
ok('a partial file leaves the other settings untouched', partial.weights === undefined && partial.threshold === undefined)
const w = parseEvaluation({ weights: { integration: '40', formats: -5, quality: 500, bogus: 9 }, profile: 'made-up' })
ok('weights are numeric, clamped to 0..100, one per category', w.weights.integration === 40 && w.weights.formats === 0 && w.weights.quality === 100 && Object.keys(w.weights).length === CATEGORIES.length && !('bogus' in w.weights))
ok('unknown profile becomes custom', w.profile === 'custom')
ok('must-haves keep only true flags', JSON.stringify(parseEvaluation({ mustHaves: { a: true, b: false, c: 'yes' } }).mustHaves) === '{"a":true}')
ok('out-of-range threshold is ignored', parseEvaluation({ threshold: 9, mustHaves: {} }).threshold === undefined)
ok('memo falls back to the default title', parseEvaluation({ memo: { title: '' } }).memo.title === DEFAULT_MEMO.title)
ok('an old export without memo still loads', parseEvaluation({ profile: 'software', weights: PROFILES.software.weights, threshold: 3, mustHaves: {}, candidates: [] }).memo === undefined)
ok('export carries a timestamp', serializeEvaluation(state, new Date('2026-12-16T10:00:00Z')).exportedAt === '2026-12-16T10:00:00.000Z')

console.log(fails ? `\n${fails} FAILURE(S)` : '\nALL TESTS PASSED')
process.exit(fails ? 1 : 0)
