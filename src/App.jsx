import { useMemo, useState, useCallback, useEffect } from 'react'
import {
  CATEGORIES,
  PROFILES,
  CONFIDENCE,
  SCORE_LABELS,
  ALL_CRITERIA,
} from './criteria.js'
import {
  totalScore,
  categoryScore,
  coverage,
  disqualifications,
  rank,
  sensitivity,
  criterionState,
  toCsv,
} from './scoring.js'
import { SAMPLE_CANDIDATES } from './sampleData.js'
import { DEFAULT_MEMO, loadSession, saveSession, parseEvaluation, serializeEvaluation } from './session.js'
import { buildMemo, robustClass, robustReading } from './memo.js'
import DecisionMemo from './DecisionMemo.jsx'

const uid = () => Math.random().toString(36).slice(2, 9)

function download(filename, text, type) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default function App() {
  // The last evaluation in this browser, if there is one. Read once.
  const [saved] = useState(() => loadSession(localStorage))
  const [candidates, setCandidates] = useState(saved?.candidates ?? SAMPLE_CANDIDATES)
  const [profileKey, setProfileKey] = useState(saved?.profile ?? 'software')
  const [weights, setWeights] = useState(saved?.weights ?? { ...PROFILES.software.weights })
  const [mustHaves, setMustHaves] = useState(saved?.mustHaves ?? {})
  const [threshold, setThreshold] = useState(saved?.threshold ?? 3)
  const [memoMeta, setMemoMeta] = useState(saved?.memo ?? DEFAULT_MEMO)
  const [memoOpen, setMemoOpen] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  // Autosave: every change is written to this browser's localStorage.
  useEffect(() => {
    const ok = saveSession(localStorage, { profile: profileKey, weights, threshold, mustHaves, candidates, memo: memoMeta })
    setSaveFailed(!ok)
  }, [candidates, profileKey, weights, mustHaves, threshold, memoMeta])
  const [openCats, setOpenCats] = useState(() => ({ [CATEGORIES[0].id]: true }))
  const [sens, setSens] = useState(null)
  const [showMethod, setShowMethod] = useState(false)

  const applyProfile = useCallback((key) => {
    setProfileKey(key)
    setWeights({ ...PROFILES[key].weights })
    setSens(null)
  }, [])

  const setWeight = useCallback((catId, value) => {
    const v = Math.max(0, Math.min(100, Number.isFinite(+value) ? +value : 0))
    setProfileKey('custom')
    setWeights((w) => ({ ...w, [catId]: v }))
    setSens(null)
  }, [])

  const setScore = useCallback((candId, critId, patch) => {
    setCandidates((cs) =>
      cs.map((c) => {
        if (c.id !== candId) return c
        const prev = c.scores?.[critId] ?? { score: null, confidence: 'unassessed', note: '' }
        return { ...c, scores: { ...c.scores, [critId]: { ...prev, ...patch } } }
      }),
    )
    setSens(null)
  }, [])

  const addCandidate = () => {
    setCandidates((cs) => [...cs, { id: uid(), name: `Platform ${cs.length + 1}`, scores: {} }])
    setSens(null)
  }
  const removeCandidate = (id) => {
    setCandidates((cs) => cs.filter((c) => c.id !== id))
    setSens(null)
  }
  const renameCandidate = (id, name) =>
    setCandidates((cs) => cs.map((c) => (c.id === id ? { ...c, name } : c)))

  const toggleMustHave = (critId) => {
    setMustHaves((m) => ({ ...m, [critId]: !m[critId] }))
    setSens(null)
  }

  const weightSum = useMemo(
    () => Object.values(weights).reduce((a, b) => a + (Number(b) || 0), 0),
    [weights],
  )

  const ranked = useMemo(
    () => rank(candidates, weights, {}, mustHaves, threshold),
    [candidates, weights, mustHaves, threshold],
  )

  const runSensitivity = () => {
    setSens(sensitivity(candidates, weights, {}, mustHaves, threshold, { runs: 500 }))
  }

  const exportCsv = () =>
    download('tms-evaluation.csv', toCsv(candidates, weights, {}, mustHaves), 'text/csv')

  const exportJson = () =>
    download(
      'tms-evaluation.json',
      JSON.stringify(
        serializeEvaluation({ profile: profileKey, weights, threshold, mustHaves, candidates, memo: memoMeta }),
        null,
        2,
      ),
      'application/json',
    )

  const importJson = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      let data = null
      try {
        data = parseEvaluation(JSON.parse(String(reader.result)))
      } catch {
        data = null
      }
      if (!data) {
        alert('That file was not a valid evaluation export.')
        return
      }
      if (data.candidates) setCandidates(data.candidates)
      if (data.weights) {
        setWeights(data.weights)
        setProfileKey(data.profile)
      }
      if (data.mustHaves) setMustHaves(data.mustHaves)
      if (data.threshold !== undefined) setThreshold(data.threshold)
      if (data.memo) setMemoMeta(data.memo)
      setSens(null)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const mustHaveCount = Object.values(mustHaves).filter(Boolean).length

  const memo = useMemo(
    () => (memoOpen ? buildMemo({ candidates, weights, profileKey, mustHaves, threshold, meta: memoMeta }) : null),
    [memoOpen, candidates, weights, profileKey, mustHaves, threshold, memoMeta],
  )
  const closeMemo = useCallback(() => setMemoOpen(false), [])

  return (
    <div className={'app' + (memoOpen ? ' memo-open' : '')}>
      <header className="masthead">
        <div className="masthead-inner">
          <div>
            <h1>TMS Evaluation Scorecard</h1>
            <p className="tagline">
              A weighted, buyer-side method for choosing a translation management system. Score the
              platforms, gate on the must-haves, then test whether the winner survives disagreement
              about the weights.
            </p>
          </div>
          <button className="link-btn" onClick={() => setShowMethod((s) => !s)}>
            {showMethod ? 'Hide method' : 'How this works'}
          </button>
        </div>
        {showMethod && <MethodExplainer />}
      </header>

      <main>
        <section className="panel controls">
          <div className="control-row">
            <label className="control">
              <span className="control-label">Buyer profile</span>
              <select value={profileKey} onChange={(e) => applyProfile(e.target.value)}>
                {Object.entries(PROFILES).map(([k, p]) => (
                  <option key={k} value={k}>
                    {p.label}
                  </option>
                ))}
                {profileKey === 'custom' && <option value="custom">Custom (edited weights)</option>}
              </select>
            </label>
            <label className="control">
              <span className="control-label">Must-have threshold</span>
              <select value={threshold} onChange={(e) => { setThreshold(+e.target.value); setSens(null) }}>
                {[2, 3, 4].map((t) => (
                  <option key={t} value={t}>
                    {t} of 5
                  </option>
                ))}
              </select>
            </label>
            <div className="control export-group">
              <span className="control-label">Data</span>
              <div className="btn-row">
                <button onClick={exportCsv}>Export CSV</button>
                <button onClick={exportJson}>Export JSON</button>
                <label className="file-btn">
                  Import JSON
                  <input type="file" accept="application/json" onChange={importJson} hidden />
                </label>
              </div>
            </div>
          </div>

          {profileKey !== 'custom' && PROFILES[profileKey] && (
            <p className="profile-note">{PROFILES[profileKey].note}</p>
          )}

          <WeightEditor weights={weights} weightSum={weightSum} setWeight={setWeight} />
        </section>

        <ResultsPanel ranked={ranked} weights={weights} mustHaveCount={mustHaveCount} threshold={threshold} openMemo={() => setMemoOpen(true)} />

        <SensitivityPanel sens={sens} runSensitivity={runSensitivity} candidateCount={candidates.length} />

        <section className="panel">
          <div className="scoring-head">
            <h2>Scoring</h2>
            <div className="btn-row">
              <button onClick={addCandidate}>Add platform</button>
              <button
                className="subtle"
                onClick={() => { if (confirm('Clear all scores and platforms?')) { setCandidates([]); setSens(null) } }}
              >
                Clear
              </button>
            </div>
          </div>

          {candidates.length === 0 ? (
            <p className="empty">
              No platforms yet. Add one, import an evaluation, or{' '}
              <button className="link-btn" onClick={() => { setCandidates(SAMPLE_CANDIDATES); setSens(null) }}>load the sample platforms</button>.
            </p>
          ) : (
            <div className="scoretable">
              <div className="scoretable-inner">
                <CandidateHeader
                  candidates={candidates}
                  renameCandidate={renameCandidate}
                  removeCandidate={removeCandidate}
                />
                {CATEGORIES.map((cat) => (
                  <CategorySection
                    key={cat.id}
                    cat={cat}
                    open={!!openCats[cat.id]}
                    onToggle={() => setOpenCats((o) => ({ ...o, [cat.id]: !o[cat.id] }))}
                    candidates={candidates}
                    weights={weights}
                    mustHaves={mustHaves}
                    toggleMustHave={toggleMustHave}
                    setScore={setScore}
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        <footer className="foot">
          <p>
            {saveFailed
              ? 'This browser is blocking storage, so the evaluation is held in the page only. Export JSON to keep it. '
              : 'Your evaluation is saved automatically in this browser and is not uploaded anywhere. Export JSON to back it up or move it to another machine. '}
            Unassessed criteria are excluded
            from the average, not counted as zero, and category weights renormalise over whatever you
            have scored so far.
          </p>
        </footer>
      </main>

      {memo && <DecisionMemo memo={memo} meta={memoMeta} setMeta={setMemoMeta} onClose={closeMemo} />}
    </div>
  )
}

function MethodExplainer() {
  return (
    <div className="method">
      <ol>
        <li>
          <strong>Score each platform 0 to 5</strong> against 67 criteria in 10 categories, and record
          how you know: a vendor claim, documentation, a demo, or something you verified in a trial.
          The confidence is tracked separately from the score, so a 5 you only read in a brochure never
          looks the same as a 5 you saw run.
        </li>
        <li>
          <strong>Weight the categories by buyer profile.</strong> A regulated medical-device buyer and a
          continuous-localization software team are not choosing the same tool. Pick a profile or set your
          own weights.
        </li>
        <li>
          <strong>Gate on must-haves.</strong> Mark the criteria that are non-negotiable. A platform that
          fails one is disqualified outright, however high its average. A strong score cannot buy back a
          hard requirement.
        </li>
        <li>
          <strong>Test the weights.</strong> The sensitivity analysis perturbs every category weight up to
          500 times and re-ranks. If the same platform keeps winning, the recommendation is real. If it
          flips easily, the weights are making the decision, and you should say so out loud rather than
          hide it behind a total.
        </li>
      </ol>
    </div>
  )
}

function WeightEditor({ weights, weightSum, setWeight }) {
  return (
    <div className="weights">
      <div className="weights-head">
        <span className="control-label">Category weights</span>
        <span className={'weight-sum' + (weightSum === 100 ? ' ok' : '')}>
          {weightSum === 100 ? 'sums to 100' : `sums to ${weightSum} (weights are relative, they need not total 100)`}
        </span>
      </div>
      <div className="weight-grid">
        {CATEGORIES.map((cat) => {
          const w = Number(weights[cat.id]) || 0
          const pct = weightSum > 0 ? (w / weightSum) * 100 : 0
          return (
            <div className="weight-item" key={cat.id}>
              <div className="weight-item-head">
                <span className="weight-name" title={cat.blurb}>{cat.name}</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={w}
                  onChange={(e) => setWeight(cat.id, e.target.value)}
                  aria-label={`Weight for ${cat.name}`}
                />
              </div>
              <div className="weight-bar">
                <div className="weight-bar-fill" style={{ width: `${pct}%` }} />
              </div>
              <span className="weight-eff">{pct.toFixed(1)}% effective</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ResultsPanel({ ranked, weights, mustHaveCount, threshold, openMemo }) {
  const scored = ranked.filter((r) => r.value !== null)
  const top = scored[0]?.value ?? null
  return (
    <section className="panel results">
      <div className="results-head">
        <h2>Ranking</h2>
        <span className="hint-inline">
          {mustHaveCount > 0
            ? `${mustHaveCount} must-have${mustHaveCount > 1 ? 's' : ''}, gate at ${threshold}/5`
            : 'no must-haves set'}
        </span>
        <button className="primary memo-open-btn" onClick={openMemo} disabled={ranked.length === 0}>
          Decision memo
        </button>
      </div>
      {ranked.length === 0 ? (
        <p className="empty">Add and score a platform to see a ranking.</p>
      ) : (
        <ol className="result-list">
          {ranked.map((r, i) => {
            const dq = r.disqualifications.length > 0
            const rel = top && r.value !== null ? (r.value / top) * 100 : 0
            return (
              <li key={r.candidate.id || r.candidate.name} className={'result' + (dq ? ' dq' : '')}>
                <div className="result-rank">{dq ? '—' : i + 1}</div>
                <div className="result-body">
                  <div className="result-top">
                    <span className="result-name">{r.candidate.name}</span>
                    <span className="result-score">
                      {r.value === null ? 'not scored' : r.value.toFixed(1)}
                      {r.value !== null && <span className="of100"> / 100</span>}
                    </span>
                  </div>
                  <div className="result-bar">
                    <div
                      className={'result-bar-fill' + (dq ? ' dq' : '')}
                      style={{ width: `${dq ? 100 : rel}%` }}
                    />
                  </div>
                  <div className="result-meta">
                    <span>{Math.round(r.cov.scoredPct * 100)}% scored</span>
                    <span>{Math.round(r.cov.verifiedPct * 100)}% demo/trial-backed</span>
                    {dq && (
                      <span className="dq-tag">
                        disqualified: {r.disqualifications.map((d) => d.name).join(', ')}
                      </span>
                    )}
                  </div>
                  {r.value !== null && <CategoryBreakdown byCategory={r.byCategory} weights={weights} />}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

function CategoryBreakdown({ byCategory, weights }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="breakdown">
      <button className="breakdown-toggle" onClick={() => setOpen((o) => !o)}>
        {open ? 'Hide category detail' : 'Category detail'}
      </button>
      {open && (
        <div className="breakdown-grid">
          {CATEGORIES.map((cat) => {
            const cs = byCategory[cat.id]
            const val = cs?.value
            return (
              <div className="bd-row" key={cat.id}>
                <span className="bd-name">{cat.name}</span>
                <div className="bd-bar">
                  <div
                    className="bd-bar-fill"
                    style={{ width: `${val === null || val == null ? 0 : (val / 5) * 100}%` }}
                  />
                </div>
                <span className="bd-val">
                  {val === null || val == null ? '—' : val.toFixed(1)}
                  <span className="bd-w"> · w{weights[cat.id] ?? 0}</span>
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function SensitivityPanel({ sens, runSensitivity, candidateCount }) {
  return (
    <section className="panel sensitivity">
      <div className="results-head">
        <h2>Sensitivity</h2>
        <button onClick={runSensitivity} disabled={candidateCount < 2}>
          Run 500 perturbations
        </button>
      </div>
      {candidateCount < 2 && <p className="hint-inline">Needs at least two eligible platforms.</p>}
      {!sens ? (
        <p className="empty">
          Perturbs every category weight by up to 30% and re-ranks 500 times. Tells you whether the
          winner is a finding or an artefact of the weighting.
        </p>
      ) : (
        <div className="sens-body">
          <div className="sens-headline">
            <div className={'robust-dial ' + robustClass(sens.robustness)}>
              <span className="robust-pct">{Math.round(sens.robustness * 100)}%</span>
              <span className="robust-cap">robustness</span>
            </div>
            <div className="sens-verdict">
              <p>
                <strong>{sens.winner}</strong> wins {Math.round(sens.robustness * 100)}% of 500 perturbed
                weightings{sens.margin != null ? `, ${sens.margin.toFixed(1)} points clear of the runner-up at the base weights` : ''}.
              </p>
              <p className="sens-read">{robustReading(sens.robustness)}</p>
            </div>
          </div>

          <div className="sens-dist">
            <span className="control-label">Who wins under disagreement</span>
            {Object.entries(sens.distribution)
              .sort((a, b) => b[1] - a[1])
              .map(([name, n]) => (
                <div className="dist-row" key={name}>
                  <span className="dist-name">{name}</span>
                  <div className="dist-bar">
                    <div className="dist-bar-fill" style={{ width: `${(n / sens.runs) * 100}%` }} />
                  </div>
                  <span className="dist-n">{Math.round((n / sens.runs) * 100)}%</span>
                </div>
              ))}
          </div>

          {sens.flips.length > 0 && (
            <div className="sens-flips">
              <span className="control-label">What it takes to flip the result</span>
              <ul>
                {sens.flips.map((f, i) => (
                  <li key={i}>
                    {f.category} <em>{f.direction}</em> → {f.newWinner} wins
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function CandidateHeader({ candidates, renameCandidate, removeCandidate }) {
  if (candidates.length === 0) return null
  return (
    <div className="cand-header">
      <div className="cand-spacer" />
      <div className="cand-cols">
        {candidates.map((c) => (
          <div className="cand-col" key={c.id}>
            <input
              className="cand-name"
              value={c.name}
              onChange={(e) => renameCandidate(c.id, e.target.value)}
              aria-label="Platform name"
            />
            <button className="cand-remove" onClick={() => removeCandidate(c.id)} title="Remove platform">
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

function CategorySection({ cat, open, onToggle, candidates, weights, mustHaves, toggleMustHave, setScore }) {
  const summaries = candidates.map((c) => categoryScore(c, cat))
  return (
    <div className="cat">
      <button className="cat-head" onClick={onToggle}>
        <span className="cat-caret">{open ? '▾' : '▸'}</span>
        <span className="cat-title">{cat.name}</span>
        <span className="cat-weight">weight {weights[cat.id] ?? 0}</span>
        <span className="cat-blurb">{cat.blurb}</span>
        <span className="cat-summ">
          {summaries.map((s, i) => (
            <span key={i} className="cat-summ-v" title={candidates[i].name}>
              {s.value == null ? '–' : s.value.toFixed(1)}
            </span>
          ))}
        </span>
      </button>
      {open && (
        <div className="cat-body">
          {cat.criteria.map((cr) => (
            <div className="crit" key={cr.id}>
              <div className="crit-info">
                <label className="crit-mh" title="Mark as a must-have">
                  <input
                    type="checkbox"
                    checked={!!mustHaves[cr.id]}
                    onChange={() => toggleMustHave(cr.id)}
                  />
                  <span className="crit-mh-label">must</span>
                </label>
                <div className="crit-text">
                  <span className="crit-name">{cr.name}</span>
                  <span className="crit-hint">{cr.hint}</span>
                </div>
              </div>
              <div className="crit-cells">
                {candidates.map((c) => (
                  <ScoreCell
                    key={c.id}
                    state={criterionState(c, cr.id)}
                    onChange={(patch) => setScore(c.id, cr.id, patch)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ScoreCell({ state, onChange }) {
  const [noteOpen, setNoteOpen] = useState(false)
  const has = state.score !== null && state.score !== undefined
  return (
    <div className={'cell' + (has ? ' has' : '')}>
      <div className="cell-scores">
        {[0, 1, 2, 3, 4, 5].map((v) => (
          <button
            key={v}
            className={'score-dot' + (state.score === v ? ' on' : '')}
            title={SCORE_LABELS[v]}
            onClick={() => onChange({ score: state.score === v ? null : v })}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="cell-meta">
        <select
          className="cell-conf"
          value={state.confidence}
          onChange={(e) => onChange({ confidence: e.target.value })}
          disabled={!has}
          aria-label="Confidence"
        >
          {Object.entries(CONFIDENCE).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <button
          className={'note-btn' + (state.note ? ' filled' : '')}
          onClick={() => setNoteOpen((o) => !o)}
          title="Evidence note"
        >
          {state.note ? 'note ●' : 'note'}
        </button>
      </div>
      {noteOpen && (
        <textarea
          className="cell-note"
          value={state.note}
          placeholder="Where did this score come from? Link, ticket, demo date…"
          onChange={(e) => onChange({ note: e.target.value })}
          rows={2}
        />
      )}
    </div>
  )
}
