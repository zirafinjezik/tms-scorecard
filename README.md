# TMS Evaluation Scorecard

Weighted decision matrix for TMS selection, built for consultant-led evaluations. The client sets the weights. The consultant sets the scores.

**Live:** [tms-scorecard.vercel.app](https://tms-scorecard.vercel.app)

## How it works

Nine criteria, each weighted 0–100. Weights encode client priorities and should sum to exactly 100; a running sum sits under the weight bar and a toast fires when it goes over.

Eleven platforms in the dropdown, Across to XTM, plus an "Other" slot with free text for anything unlisted. Columns start empty; picking a platform loads baseline 1–5 scores per criterion. Baselines come from public positioning and known architecture; recalibrate them against trial results and RFP answers during the engagement. Every cell stays editable, and reselecting the same platform keeps your overrides.

Totals normalize against the weights that were actually scored, so N/A cells don't drag a vendor down. The highest total gets tagged live. Export writes a JSON snapshot: criteria weights, vendor scores, totals, timestamp.

## Stack

Single HTML file. No dependencies, no build step. Auto-deployed on Vercel.

---

Natalija Marić · [Žirafin jezik j.d.o.o.](https://zirafinjezik.hr)
