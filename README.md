# Automation ROI · Which workflows should a distributor fund?

**[Explore the dashboard](https://errusch.github.io/automation-roi/)**   ·   [Two-page business case](docs/case-study.pdf)   ·   [Invoice process map and UAT](https://errusch.github.io/automation-roi/#workflows/invoice)

A fictional operations team has **$45,000** to implement automation across six workflows. How should it spend that money, and what evidence would justify expanding a pilot?

**Take the budget challenge.** Assume $32,000 is committed to invoice matching and shipping labels. With $13,000 left, compare [order entry](https://errusch.github.io/automation-roi/?pick=order) and [returns](https://errusch.github.io/automation-roi/?pick=returns). Open either proposal to see what it would cost to include it.

The base case projects 3,182 hours released, $36,282 of net capacity value after costs and payback in month eight. All volumes, costs and handling times are synthetic.

[![Interactive overview of the base case with budget, adoption, labor rate and reusable capacity controls](dashboard.png)](https://errusch.github.io/automation-roi/)

## Why the third choice matters

Order entry produces $9,950 in net value compared with $6,650 for returns. But adding order entry to invoice matching and shipping labels puts setup $3,000 over budget. The best affordable portfolio that includes order entry delivers $28,702, or $7,580 less than the recommendation.

Try [55% adoption](https://errusch.github.io/automation-roi/?adoption=55). Dropping returns frees up $13,000 in setup budget and raises net value by about $241. Each preset reselects the portfolio. The PDF also shows what happens if the original scope stays fixed.

## Follow the decision from intake to rollout

| Question | Evidence |
|---|---|
| How much manual work can change? | [72 monthly records](docs/monthly-intake.csv) and [workflow cost and handling assumptions](analysis/workflows.csv) |
| How are exceptions excluded? | [SQLite baseline query](analysis/baseline.sql) |
| Which portfolio fits the budget? | [Calculator and exhaustive selection](docs/model.js) across 64 combinations |
| What changes for the person doing the work? | [Current and proposed workflows](https://errusch.github.io/automation-roi/#workflows) with exception paths and acceptance tests |
| When should the pilot stop? | [Page 2 of the case study](docs/case-study.pdf#page=2) covers duplicate handling, time, quality and adoption gates |
| How can the numbers be checked? | [Tests](tests/model.test.js) compare the optimizer with an independent recursive calculation across 424 scenarios |

## How the model works

1. Remove exceptions and multiply remaining volume by the difference in handling minutes. Divide by 60 for annual addressable hours.
2. Normalize volume over 12 months. Adopt at half the target in month one, three quarters in month two and full target after that.
3. Multiply freed hours by the loaded labor rate and the share of hours that can be reassigned. That estimates productive capacity. It does not predict payroll reductions.
4. Subtract setup and 12 months of support. ROI divides this net value by total cost. Payback uses the first month-end with nonnegative cumulative net value.
5. Choose the highest first-year net value subject to the setup cap. Prefer lower setup costs in a tie. Defer everything when no affordable project adds value.

The model assumes independent queues and simultaneous launch after pilot validation. A real proposal would require observed handling times, adoption data, funding for recurring costs, and a check for dependencies between workflows. The PDF reports the base case. Export CSV reflects the current settings.

## Reproduce

Open `docs/index.html` in a browser or serve the folder over HTTP. The app runs in the browser with no external runtime dependencies. Python 3 and Node.js 20 or later can rebuild and check the data.

```sh
python3 analysis/build.py
node --test tests/model.test.js
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

[Eric Rusch](https://github.com/errusch) · Independent business analysis portfolio exercise developed with AI assistance. No employer or customer data.
