// Saving and loading an evaluation. The same normaliser reads a session saved
// in the browser and a JSON file imported by hand, so both go through one set
// of checks. Nothing here touches React or the DOM.

import { CATEGORIES, PROFILES } from './criteria.js'

export const STORAGE_KEY = 'tms_scorecard_session_v1'
export const DEFAULT_MEMO = { title: 'TMS evaluation', preparedFor: '', preparedBy: '' }

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')

// Returns only the parts that were present and usable, or null when there are
// none. Callers apply what they get and keep their current value for the rest.
export function parseEvaluation(data) {
  if (!isObject(data)) return null
  const out = {}

  if (Array.isArray(data.candidates)) {
    out.candidates = data.candidates
      .filter((c) => isObject(c) && typeof c.name === 'string')
      .map((c, i) => ({
        id: typeof c.id === 'string' && c.id ? c.id : `imported-${i + 1}`,
        name: c.name,
        scores: isObject(c.scores) ? c.scores : {},
      }))
  }

  if (isObject(data.weights)) {
    out.weights = Object.fromEntries(
      CATEGORIES.map((cat) => {
        const w = Number(data.weights[cat.id])
        return [cat.id, Number.isFinite(w) ? Math.max(0, Math.min(100, w)) : 0]
      }),
    )
    out.profile = typeof data.profile === 'string' && PROFILES[data.profile] ? data.profile : 'custom'
  }

  if (isObject(data.mustHaves)) {
    out.mustHaves = Object.fromEntries(Object.entries(data.mustHaves).filter(([, v]) => v === true))
  }

  if (typeof data.threshold === 'number' && data.threshold >= 0 && data.threshold <= 5) {
    out.threshold = data.threshold
  }

  if (isObject(data.memo)) {
    out.memo = {
      title: text(data.memo.title, 120) || DEFAULT_MEMO.title,
      preparedFor: text(data.memo.preparedFor, 120),
      preparedBy: text(data.memo.preparedBy, 120),
    }
  }

  return Object.keys(out).length > 0 ? out : null
}

// What gets written to the browser and to an exported JSON file.
export function serializeEvaluation({ profile, weights, threshold, mustHaves, candidates, memo }, now = new Date()) {
  return { profile, weights, threshold, mustHaves, candidates, memo, exportedAt: now.toISOString() }
}

export function loadSession(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY)
    return raw ? parseEvaluation(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

// Returns false when the browser refuses (private mode, storage full).
export function saveSession(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(serializeEvaluation(state)))
    return true
  } catch {
    return false
  }
}

export function clearSession(storage) {
  try {
    storage.removeItem(STORAGE_KEY)
  } catch {
    /* nothing to clear */
  }
}
