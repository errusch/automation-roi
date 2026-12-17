"""Rebuild docs/case-study.pdf from the repository root with ReportLab."""

from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor as C
from reportlab.lib.utils import simpleSplit

c = canvas.Canvas("docs/case-study.pdf", pagesize=(612, 792), invariant=1)
c.setAuthor("Eric Rusch")
c.setTitle("Which workflows should Northline automate?")
ink = "#172f2c"
green = "#005c48"
muted = "#435d57"
pale = "#e4eee8"
line = "#b2c5bd"


def rect(x, y, w, h, fill):
    c.setFillColor(C(fill))
    c.rect(x, 792 - y - h, w, h, stroke=0, fill=1)


def text(x, y, s, size=11, col=ink, b=False, right=False):
    f = "Helvetica-Bold" if b else "Helvetica"
    if right:
        x -= c.stringWidth(s, f, size)
    assert x >= 0 and x + c.stringWidth(s, f, size) < 602, (x, s)
    c.setFont(f, size)
    c.setFillColor(C(col))
    c.drawString(x, 792 - y, s)


def para(y, s, limit, x=44, w=524, size=11):
    for t in simpleSplit(s, "Helvetica", size, w):
        text(x, y, t, size)
        y += 15
    assert y - 15 < limit, (y - 15, s[:40])


def title(page, name):
    rect(44, 33, 524, 3, ink)
    text(44, 57, "Northline Distribution", 13, green, True)
    text(568, 57, "Automation ROI", 11, muted, True, True)
    c.setFillColor(C(ink))
    c.setFont("Times-Roman", 30)
    c.drawString(43, 792 - 96, name)
    rect(44, 746, 524, 1, line)
    text(44, 767, "Eric Rusch. Fictional data. Created with AI assistance.", 9, muted)
    text(418, 767, "Open worksheet", 9, green, True)
    c.linkURL("https://errusch.github.io/automation-roi/", (415, 22, 501, 39))
    text(568, 767, "Page " + str(page) + " of 2", 9, ink, True, True)


def h(y, s):
    text(44, y, s, 15, ink, True)


title(1, "Should we spend $13,000 on returns?")
para(
    130,
    "At 80% adoption, I’d spend $32,000 on invoice matching and shipping labels and the last $13,000 on returns. If the team uses the tools on only 55% of eligible cases, I’d keep the $13,000.",
    177,
)
rect(44, 183, 524, 61, pale)
for i, (v, label) in enumerate(
    [
        ("$36,282", "First-year net value"),
        ("68.7%", "Year 1 ROI"),
        ("3,182", "Hours saved"),
        ("Month 8", "Payback"),
    ]
):
    x = 57 + i * 131
    text(x, 210, v, 18, green, True)
    text(x, 229, label, 10, muted)
h(275, "What each project would cost")
rows = [
    ("Workflow", "Setup", "Annual support", "Net value", "Decision"),
    ("Invoice matching", "$22,000", "$3,600", "$18,752", "Fund"),
    ("Shipping labels", "$10,000", "$1,800", "$10,880", "Fund"),
    ("Order entry", "$16,000", "$2,400", "$9,950", "Defer"),
    ("Return authorization", "$13,000", "$2,400", "$6,650", "Fund"),
    ("Freight reconciliation", "$26,000", "$4,200", "$4,072", "Defer"),
    ("Supplier onboarding", "$14,000", "$2,640", "-$6,812", "Defer"),
]
for i, row in enumerate(rows):
    y = 303 + i * 24
    rect(
        44, y - 16, 524, 23, ink if not i else pale if row[-1] == "Fund" else "#f6f5f2"
    )
    for j, (x, s) in enumerate(zip([53, 260, 369, 468, 553], row)):
        text(x, y, s, 10, "#FFFFFF" if not i else ink, j == 4 or i == 0, j > 0)
para(
    483,
    "Order entry looks better than returns until I add up the setup costs. Keeping invoice matching and shipping labels would put us at $48,000. If I drop shipping labels to make room, the first-year estimate comes down to $28,702. That’s $7,580 less than I’d expect with returns.",
    536,
)
h(557, "How much of that time could the team use?")
para(
    581,
    "Using the tools on every eligible case all year would save 4,242 hours. That comes down to 3,181.5 hours the first year if adoption reaches 80% in month three. If people can use 70% of that time for other work, it’s worth $89,082 at $40 an hour including overhead.",
    635,
)
para(
    646,
    "Support costs $650 a month, which brings the first year’s total cost to $52,800. That leaves $36,282 in net value, or a 68.7% return. At the end of month seven we’re still $60 short of covering costs. We break even in month eight.",
    700,
)
text(
    44,
    722,
    "These estimates assume the team can use the time it saves for other work. Payroll stays the same.",
    10,
    muted,
    True,
)
c.showPage()
title(2, "What I’d measure before signing off")
h(137, "Run a four-week invoice pilot")
para(
    161,
    "I’d ask the accounts payable lead to run both processes for four weeks using simulated invoices for testing. Someone in accounts payable would still approve each payment.",
    207,
)
for i, (a, b) in enumerate(
    [
        (
            "Today",
            "The specialist checks the order and receipt before approving or correcting an invoice.",
        ),
        (
            "Proposed",
            "The tool checks for duplicates and sends matching invoices to the specialist.",
        ),
        (
            "Exception",
            "If the price, quantity or ID differs, the specialist has to review the invoice.",
        ),
    ]
):
    y = 217 + i * 35
    rect(44, y - 16, 524, 30, pale if i == 1 else "#f7f5f1")
    text(54, y + 2, a, 10, green, True)
    text(131, y + 2, b, 10)
h(341, "When to expand the pilot")
for i, (a, b) in enumerate(
    [
        (
            "Match",
            "A valid invoice tied to one order and receipt creates one pending approval.",
        ),
        (
            "Duplicate",
            "A second submission of the same invoice must never create another payment.",
        ),
        (
            "Discrepancy",
            "A price or quantity mismatch must create a review item and block approval.",
        ),
    ]
):
    y = 371 + i * 28
    text(44, y, a, 10, green, True)
    text(148, y, b, 10)
para(
    458,
    "By week four, the team should be using the tool on at least 65% of eligible invoices. I’d include time spent correcting mistakes when comparing similar invoices. If the tool saves less than five minutes on average, adoption falls short or a mismatch gets approved, I’d go back to manual review until we know why.",
    535,
)
h(550, "What would one extra minute cost on returns?")
para(
    573,
    "The team can use the tool on 9,000 of 12,000 returns. Each takes ten minutes by hand. At 60% adoption, saving seven minutes per return adds $1,137.50 in first-year value. If review takes an extra minute, we lose $1,225 instead. I’d time the corrections before spending the last $13,000.",
    629,
)
c.linkURL("https://errusch.github.io/automation-roi/?adoption=60", (44, 165, 566, 237))
para(
    634,
    "With seven minutes saved at 55% adoption, all three projects together would be worth $8,444 after costs. Invoice matching and shipping labels alone would be worth $8,685 and leave $13,000 unspent. At 95% adoption, all three together would be worth $52,985 after costs.",
    680,
)
para(
    690,
    "Each project starts at half its target adoption, reaches three quarters in month two and hits its target in month three. The worksheet tests all 64 combinations at average monthly volume.",
    710,
)
text(44, 730, "View the model, source data and tests on GitHub", 10, green, True)
c.linkURL("https://github.com/errusch/automation-roi", (44, 57, 400, 70))
c.showPage()
c.save()
