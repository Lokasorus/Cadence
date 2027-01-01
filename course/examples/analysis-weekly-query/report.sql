WITH RECURSIVE weeks(d) AS (
  SELECT date(:start) WHERE date(:start)<date(:stop)
  UNION ALL
  SELECT date(d,'+7 days') FROM weeks WHERE date(d,'+7 days')<date(:stop)
), measures AS (
  SELECT w.d,
         COUNT(a.eid) AS accepted,
         COUNT(a.eid) FILTER (WHERE a.seconds>=:cut) AS qualifying,
         COUNT(DISTINCT a.uid) FILTER (WHERE a.seconds>=:cut) AS active,
         COALESCE(SUM(a.seconds),0) AS duration
  FROM weeks w LEFT JOIN activity a
    ON a.started>=w.d||'T00:00:00Z'
   AND a.started<date(w.d,'+7 days')||'T00:00:00Z'
  GROUP BY w.d
)
SELECT d,(SELECT COUNT(*) FROM learners WHERE joined<date(d,'+7 days')) AS registered,
       accepted,qualifying,active,duration
FROM measures ORDER BY d;
