-- Aggregate a year of synthetic activity before joining one-time costs.
-- Each record is a nonoverlapping intake queue. Exceptions stay manual.
WITH activity AS (
  SELECT id, SUM(cases) AS cases, SUM(exceptions) AS exceptions,
    COUNT(DISTINCT month) AS months
  FROM monthly_intake GROUP BY id
), baseline AS (
  SELECT id, workflow, months, cases, exceptions, cases - exceptions AS eligible,
    manual_minutes, assisted_minutes, setup, monthly_support
  FROM activity JOIN workflow_costs USING (id)
)
SELECT *, ROUND(cases * manual_minutes / 60.0, 2) AS baseline_hours,
  ROUND(eligible * (manual_minutes - assisted_minutes) / 60.0, 2) AS addressable_hours
FROM baseline ORDER BY id;
