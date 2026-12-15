"""Build an inspectable SQLite baseline from fictional workload assumptions."""
import csv, json, sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ANALYSIS = ROOT / 'analysis'
OUT = ROOT / 'docs'
# Monthly deviations cancel across the year. Each annual total is divisible by 1200.
season = [90, 92, 103, 95, 102, 108, 94, 96, 104, 110, 112, 94]
assert sum(season) == 1200
db = sqlite3.connect(':memory:')
db.executescript("""
CREATE TABLE monthly_intake(id TEXT, month INT, cases INT, exceptions INT,
 PRIMARY KEY (id, month), CHECK(exceptions BETWEEN 0 AND cases));
CREATE TABLE workflow_costs(id TEXT PRIMARY KEY, workflow TEXT, manual_minutes INT,
 assisted_minutes INT, setup INT, monthly_support INT, CHECK(manual_minutes>assisted_minutes));
""")
with (ANALYSIS/'workflows.csv').open() as f:
    for row in csv.DictReader(f):
        key = row['id']
        cases, pct, manual, assisted, setup, support = map(int, list(row.values())[2:])
        db.execute("INSERT INTO workflow_costs VALUES (?,?,?,?,?,?)",
                   (key, row['workflow'], manual, assisted, setup, support))
        count = [cases * weight // 1200 for weight in season]
        assert sum(count) == cases
        excluded = [round(n * (100 - pct) / 100) for n in count]
        excluded[-1] += cases * (100 - pct) // 100 - sum(excluded)
        db.executemany('INSERT INTO monthly_intake VALUES (?,?,?,?)',
                       [(key, m, n, x) for m,(n,x) in enumerate(zip(count,excluded),1)])
db.row_factory = sqlite3.Row
data = [dict(r) for r in db.execute((ANALYSIS/'baseline.sql').read_text())]
assert len(data)==6 and all(r['months']==12 for r in data)
with (OUT/'monthly-intake.csv').open('w') as f:
    writer = csv.writer(f, lineterminator='\n')
    writer.writerow(['id','month','cases','exceptions'])
    writer.writerows(db.execute('SELECT * FROM monthly_intake ORDER BY id, month'))
(OUT/'baseline.js').write_text('const workflows = '+json.dumps(data,indent=2)+';\n')
db.close()
