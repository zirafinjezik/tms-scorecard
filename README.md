# TMS Evaluation Scorecard

A weighted, buyer-side scorecard for choosing a translation management system. It
turns a platform selection into something you can defend: score each option
against 67 criteria, gate on the requirements that are non-negotiable, weight the
categories by who is actually buying, then test whether the winner survives
disagreement about the weights.

**Live:** https://tms-scorecard.vercel.app/

---

## What it looks like

![The scorecard: buyer-profile weighting and live ranking](docs/scorecard.png)

Pick a buyer profile, adjust the category weights, and score each platform. The
ranking updates live, with coverage and evidence quality shown alongside the total.

![The sensitivity analysis: robustness under weighting disagreement](docs/sensitivity.png)

Then stress-test it. The sensitivity analysis re-ranks under 500 perturbed
weightings and tells you, in plain language, whether the winner is robust or whether
the weights are quietly making the decision. Above, the Enterprise consolidation
profile produces a defensible-but-weight-sensitive result: the winner holds 84% of
the time, and the panel names exactly which single category would flip it.

---

## Why this exists

Most TMS comparisons are a feature grid with a total at the bottom. Two problems
with that. A high average can hide a hard failure on something you can't live
without. And the total is only as honest as the weighting behind it, which is
usually invisible and usually chosen, consciously or not, to produce the answer
someone already wanted.

This tool fixes both:

- **Must-have gating.** Mark the criteria that are non-negotiable. A platform that
  falls below your threshold on any of them is disqualified outright, however high
  its average. A strong score cannot buy back a hard requirement.
- **Sensitivity analysis.** It perturbs every category weight by up to 30% and
  re-ranks 500 times. If the same platform keeps winning, the recommendation is
  real. If it flips easily, the weights are making the decision, and the tool says
  so out loud.

Evidence and confidence are tracked per score, so a 5 you read in a brochure never
looks the same as a 5 you verified in a trial.

## The decision memo

![The decision memo: one A4 page](docs/decision-memo.png)

The scoring grid is for the evaluator. The people who sign off the purchase need one
page. **Decision memo** builds it from the current evaluation and prints through the
browser's own dialog (print, or save as PDF):

- the recommendation, with the score, the margin over the runner-up and the
  robustness figure in one sentence
- the full ranking, including every disqualified platform and the must-have it failed
- the basis: the weighting used and the must-haves
- where the leading platform is strongest and weakest, and what would flip the result
- the caveats, written by the tool from the data: criteria not yet assessed, scores
  that rest on vendor claims only, platforms assessed to different depths, a
  disqualification that only comes from a missing assessment

The memo uses the same ranking and the same seeded sensitivity run as the screen, so
the page and the tool cannot disagree. In the sample above the highest-scoring
platform is not the one recommended: it fails a must-have.

If the content is long, the sheet steps down to a denser type size to stay on one
page. **Copy as text** gives the same memo as Markdown for an email or a wiki page.

## Autosave

The evaluation is saved in the browser (localStorage) on every change and restored on
the next visit: platforms, scores, evidence notes, weights, must-haves and the memo's
title and names. Nothing is uploaded. Export JSON remains the way to back an
evaluation up or move it to another machine, and exports made before this feature
still import. On a shared computer, use **Clear** before you leave.

## The model

67 criteria across 10 categories:

Integration & Connectivity · File & Format Engineering · Translation Memory &
Terminology · AI, MT & Automation · Quality Management · Workflow & Project
Management · Administration, Security & Compliance · Reporting & Analytics ·
Commercial & Vendor Viability · Support & Enablement

## Buyer profiles

The category weights change the answer, so the tool ships seven presets. Four of
them, the ones a real buyer is most likely to be, are weighted from first-hand
experience across medical device, automotive, gaming and enterprise IT. The top
three categories in each are a deliberate ranking:

| Profile | 1st | 2nd | 3rd |
|---|---|---|---|
| Software / continuous localization | File & format engineering | Integration | Quality |
| Regulated (medical device / life sciences) | Admin, security & compliance | Quality | TM & terminology |
| Games | Quality | File & format engineering | Integration |
| Enterprise consolidation | Integration | Quality | Admin, security & compliance |

Balanced, Marketing, and LSP / vendor-side are included as reasonable starting
points to adjust to your own workload. Every weighting is editable, and the
sensitivity analysis exists precisely so you don't have to trust any single
weighting on faith.

## The scoring scale

| Score | Meaning |
|---|---|
| 0 | Absent |
| 1 | Minimal, needs a workaround |
| 2 | Partial, significant gaps |
| 3 | Adequate, meets the requirement |
| 4 | Strong, exceeds the requirement |
| 5 | Best in class, differentiating |

Unassessed criteria are excluded from the average rather than counted as zero: an
unassessed requirement is unknown, not absent. Coverage is reported separately, so
a partial evaluation still produces a comparable number without pretending to
completeness it doesn't have.

## Sample data

The tool loads with three invented platforms (Atlas, Boreal, Cirrus) so you can
see the method working immediately. They are **not** assessments of real products.
Clear them, or load a real evaluation over the top.

## Running it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
npm test         # 77 assertions: scoring engine, saved sessions, decision memo
```

The scoring logic lives in `src/scoring.js` as pure functions with no React or DOM
dependency, so the maths can be reasoned about and tested on its own. `src/memo.js`
(the memo's content) and `src/session.js` (saving, loading, import checks) follow the
same rule. `src/criteria.js`
holds the model: categories, criteria, profiles, and scales.

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import it in Vercel. Framework preset: **Vite**. Build command `npm run build`,
   output directory `dist`. No environment variables.
3. Deploy, then paste the resulting URL into the **Live** line at the top of this
   file.

## Notes on the maths

- **Total** is the weighted mean of category scores, on the 0–5 scale, rescaled to
  0–100. Categories with nothing scored are dropped and the remaining weights
  renormalise.
- **Ranking** sorts by disqualification count first, then by total. A disqualified
  platform can never rank above an eligible one.
- **Sensitivity** uses a seeded PRNG, so the robustness figure is reproducible:
  two people running the same evaluation get the same number.

## License

MIT. Use it, fork it, adapt the model to your own criteria.
