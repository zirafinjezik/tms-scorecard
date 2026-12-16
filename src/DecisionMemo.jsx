import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { memoMarkdown, memoVerdict } from './memo.js'

const pct = (x) => Math.round(x * 100)
const one = (x) => x.toFixed(1)
const MAX_ROWS = 6
const MAX_MUST_HAVES = 8
const MAX_FLIPS = 3
const MAX_CAVEATS = 6

// "a; b; c and 4 more": long lists are cut so the memo stays on one page.
function capped(items, max, sep = '; ') {
  const shown = items.slice(0, max).join(sep)
  return items.length > max ? `${shown} and ${items.length - max} more` : shown
}

// A one-page summary of the evaluation, laid out for A4. "Print / save as PDF"
// uses the browser's own print dialog; the print stylesheet hides everything
// but the sheet.
export default function DecisionMemo({ memo, meta, setMeta, onClose }) {
  const [copied, setCopied] = useState(false)
  const sheetRef = useRef(null)

  // Keep it to one page: if the content is taller than A4, step the sheet down
  // to a denser type size (two steps at most). Measured on the sheet itself,
  // which is always laid out at A4 width.
  useLayoutEffect(() => {
    const sheet = sheetRef.current
    const pageHeight = sheet.offsetWidth * (297 / 210)
    let level = 0
    sheet.dataset.density = '0'
    while (level < 2 && sheet.offsetHeight > pageHeight + 1) {
      level += 1
      sheet.dataset.density = String(level)
    }
  }, [memo])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const previousTitle = document.title
    document.title = `${memo.title} - decision memo ${memo.date}` // becomes the PDF file name
    return () => {
      window.removeEventListener('keydown', onKey)
      document.title = previousTitle
    }
  }, [onClose, memo.title, memo.date])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(memoMarkdown(memo))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      alert('Copying was blocked by the browser.')
    }
  }

  const field = (key, label, placeholder) => (
    <label className={'memo-field' + (meta[key] ? '' : ' is-empty')}>
      <span>{label}</span>
      <input
        value={meta[key]}
        placeholder={placeholder}
        maxLength={120}
        size={Math.max(placeholder.length, meta[key].length) + 2 /* grows with the text, so print never clips it */}
        onChange={(e) => setMeta((m) => ({ ...m, [key]: e.target.value }))}
      />
    </label>
  )

  const rows = memo.ranking.slice(0, MAX_ROWS)
  const hidden = memo.ranking.length - rows.length
  const verdict = memoVerdict(memo)
  const topWeights = memo.weights.filter((w) => w.weight > 0)

  return (
    <div className="memo-overlay" role="dialog" aria-modal="true" aria-label="Decision memo">
      <div className="memo-toolbar">
        <span className="memo-toolbar-hint">One page, A4. Edit the title and names directly on the sheet.</span>
        <div className="btn-row">
          <button className="primary" onClick={() => window.print()}>Print / save as PDF</button>
          <button onClick={copy}>{copied ? 'Copied' : 'Copy as text'}</button>
          <button onClick={onClose}>Close</button>
        </div>
      </div>

      <article className="memo-sheet" ref={sheetRef}>
        <header className="memo-head">
          <p className="memo-kicker">Decision memo · TMS selection</p>
          <input
            className="memo-title"
            aria-label="Memo title"
            value={meta.title}
            maxLength={120}
            onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
          />
          <div className="memo-meta">
            {field('preparedFor', 'Prepared for', 'name or committee')}
            {field('preparedBy', 'Prepared by', 'your name')}
            <span className="memo-field"><span>Date</span><b>{memo.date}</b></span>
          </div>
        </header>

        <section className={'memo-verdict ' + (memo.robustness ? memo.robustness.level : memo.status === 'none-eligible' ? 'low' : 'plain')}>
          <h2>{memo.headline}</h2>
          {verdict && <p>{verdict}</p>}
          {memo.robustness && <p className="memo-reading">{memo.robustness.reading}</p>}
        </section>

        {rows.length > 0 && (
          <section>
            <h3>Ranking</h3>
            <table className="memo-table">
              <thead>
                <tr><th></th><th>Platform</th><th className="num">Score</th><th className="num">Scored</th><th className="num">Demo or trial</th><th>Status</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.name} className={r.disqualified ? 'dq' : ''}>
                    <td className="num">{r.position ?? '–'}</td>
                    <td>{r.name}</td>
                    <td className="num">{r.score === null ? '–' : one(r.score)}</td>
                    <td className="num">{pct(r.scoredPct)}%</td>
                    <td className="num">{pct(r.verifiedPct)}%</td>
                    <td>{r.disqualified ? `Disqualified: ${capped(r.reasons, 1)}` : r.score === null ? 'Not scored' : 'Eligible'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {hidden > 0 && <p className="memo-small">{hidden} more platform{hidden > 1 ? 's' : ''} in the full export.</p>}
          </section>
        )}

        <div className="memo-cols">
          <section>
            <h3>Basis</h3>
            <p className="memo-small"><b>Weighting:</b> {memo.profileLabel}</p>
            <ul className="memo-weights">
              {topWeights.map((w) => (
                <li key={w.name}>
                  <span>{w.name}</span>
                  <span className="memo-bar"><span style={{ width: `${Math.min(100, w.share * 100 * 4)}%` }} /></span>
                  <span className="num">{pct(w.share)}%</span>
                </li>
              ))}
            </ul>
            <p className="memo-small">
              <b>Must-haves</b>{memo.mustHaves.length > 0 ? ` (minimum ${memo.threshold} of 5): ${capped(memo.mustHaves, MAX_MUST_HAVES)}.` : ': none set.'}
            </p>
          </section>

          <section>
            {memo.winner && memo.winner.strengths.length > 0 && (
              <>
                <h3>{memo.winner.name} by category</h3>
                <p className="memo-small"><b>Strongest:</b> {memo.winner.strengths.map((c) => `${c.name} (${one(c.value)}/5)`).join(', ')}.</p>
                {memo.winner.weaknesses.length > 0 && (
                  <p className="memo-small"><b>Weakest:</b> {memo.winner.weaknesses.map((c) => `${c.name} (${one(c.value)}/5)`).join(', ')}.</p>
                )}
              </>
            )}
            {memo.robustness && (
              <>
                <h3>First place under shifted weights</h3>
                <ul className="memo-weights">
                  {memo.robustness.distribution.map((d) => (
                    <li key={d.name}>
                      <span>{d.name}</span>
                      <span className="memo-bar"><span style={{ width: `${d.share * 100}%` }} /></span>
                      <span className="num">{pct(d.share)}%</span>
                    </li>
                  ))}
                </ul>
                {memo.robustness.flips.length > 0 && (
                  <p className="memo-small">
                    <b>What would change the result:</b>{' '}
                    {capped(memo.robustness.flips.map((f) => `${f.category} ${f.direction} (${f.newWinner} wins)`), MAX_FLIPS)}.
                  </p>
                )}
              </>
            )}
          </section>
        </div>

        {memo.caveats.length > 0 && (
          <section className="memo-caveats">
            <h3>Caveats</h3>
            <ul>
              {memo.caveats.slice(0, MAX_CAVEATS).map((c) => <li key={c}>{c}</li>)}
              {memo.caveats.length > MAX_CAVEATS && <li>{memo.caveats.length - MAX_CAVEATS} more in the text export.</li>}
            </ul>
          </section>
        )}

        <footer className="memo-foot">
          Method: {memo.criteriaCount} criteria in {memo.categoryCount} categories, scored 0 to 5 with the evidence behind each score.
          Unassessed criteria are excluded from the average. A must-have below the minimum disqualifies a platform whatever its total.
          Robustness is a seeded, repeatable run. TMS Evaluation Scorecard, tms-scorecard.vercel.app
        </footer>
      </article>
    </div>
  )
}
