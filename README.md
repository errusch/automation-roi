# Should Northline spend its last $13,000 on returns?

The first thing I’d ask the returns coordinator is how long it takes to check the work. An extra minute on each return could change which projects I’d fund.

[Try the worksheet at 60% adoption](https://errusch.github.io/automation-roi/?adoption=60). A return takes ten minutes by hand. Getting it down to three minutes adds $1,137.50 in first-year value after costs. [At four minutes](https://errusch.github.io/automation-roi/?adoption=60&minutes=6), we’d lose $1,225, so I’d leave the money unspent.

[![At 60% adoption, the forecast changes from a $1,137.50 gain to a $1,225 loss when a return takes one more minute.](dashboard.png)](https://errusch.github.io/automation-roi/?adoption=60)

## How I’d spend the $45,000

Northline is a fictional distributor. Its original estimate assumes the team will use the tools on 80% of eligible cases and save seven minutes per automated return. I’d start with invoice matching and shipping labels. Those cost $32,000 to set up, leaving exactly enough for [returns](https://errusch.github.io/automation-roi/?pick=returns).

[Order entry](https://errusch.github.io/automation-roi/?pick=order) looks better on its own. The estimate comes to $9,950 in net value the first year, compared with $6,650 for returns. The problem is that order entry costs $16,000 up front. To make room for it, I’d have to drop shipping labels. That brings the estimate for the whole year down from $36,282 to $28,702.

[Change the budget](https://errusch.github.io/automation-roi/) · [Read the business case (PDF)](docs/case-study.pdf) · [See how I’d test invoice matching](https://errusch.github.io/automation-roi/#workflows/invoice)

## How often the team uses the tools

At 80% adoption, the three projects free up an estimated 3,182 hours in the first year and cover their costs in month eight. That assumes the team can use 70% of the time it gets back for other work. Payroll could stay exactly the same.

[At 55% adoption](https://errusch.github.io/automation-roi/?adoption=55), I’d leave the $13,000 unspent. Dropping returns improves the first-year estimate by about $241. The worksheet recalculates which projects to fund every time you change a setting. The PDF also shows what happens if you keep all three.

## How I worked out the numbers

The [monthly file](docs/monthly-intake.csv) covers a year of work across six workflows. The [SQL query](analysis/baseline.sql) removes cases that still need manual review and matches the rest to the [handling times and costs](analysis/workflows.csv). The [process maps](https://errusch.github.io/automation-roi/#workflows) show what changes for the person doing the work.

For example, matching an invoice takes eight minutes by hand and two with automation. I’d count the six minutes saved only when the team actually uses the tool. The forecast assumes average monthly volume and starts each project at half its target adoption in month one. It reaches three quarters in month two and the full target in month three.

The [calculator](docs/model.js) checks all 64 combinations against the setup budget. It subtracts setup and a year of support from the value of the time the team can reuse. Dividing that difference by total cost gives the return on investment. Payback is the first month when the time saved covers costs to date.

If two options have the same net value, the one with the lower setup cost wins. The model leaves the budget unspent if every affordable option would cost more than it saves. The [tests](tests/model.test.js) check the selection against a separate calculation across 424 budget and adoption scenarios. They also check both returns estimates at every whole percentage point from 0% to 100%.

The forecast assumes the workflows are independent and all funded projects start together after a pilot. Before committing the money, I’d check actual volumes and handling times with the team, confirm the support budget and find out whether any project depends on another. The PDF explains the baseline and pilot. The CSV export uses the current settings, including the selected handling time for returns.

## Running the project locally

Open `docs/index.html` in a browser. With ReportLab installed, run `python3 analysis/brief.py` to rebuild the PDF. Use Python 3 and Node.js 20 or later for the data and tests.

```sh
python3 analysis/build.py
node --test tests/model.test.js
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

[Eric Rusch](https://github.com/errusch) created this example with AI assistance. Northline Distribution is fictional, and all figures are simulated.
