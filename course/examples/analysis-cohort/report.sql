WITH cohorts AS (
  SELECT uid,1+CAST((julianday(joined)-julianday('2026-05-04'))/7 AS INTEGER) AS cohort
  FROM learners
), ages(age) AS (VALUES(0),(1),(2)),
active AS (
  SELECT DISTINCT uid,week FROM activity WHERE seconds>=300
)
SELECT c.cohort,g.age,COUNT(*) AS members,
       CASE WHEN c.cohort+g.age<=:last THEN COUNT(a.uid) END AS retained,
       CASE WHEN c.cohort+g.age<=:last THEN 1.0*COUNT(a.uid)/COUNT(*) END AS rate
FROM cohorts c CROSS JOIN ages g
LEFT JOIN active a ON a.uid=c.uid AND a.week=c.cohort+g.age
GROUP BY c.cohort,g.age ORDER BY c.cohort,g.age;
