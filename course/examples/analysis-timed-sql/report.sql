WITH active AS (
  SELECT DISTINCT uid,week FROM activity
  WHERE seconds>=300 AND week IN (:prior,:prior+1)
), base AS (
  SELECT l.uid,l.device,a.week AS eligible,b.week AS returned
  FROM learners l
  LEFT JOIN active a ON l.uid=a.uid AND a.week=:prior
  LEFT JOIN active b ON a.uid=b.uid AND b.week=:prior+1
)
SELECT device, COUNT(eligible) AS n, COUNT(returned) AS k,
       1.0*COUNT(returned)/NULLIF(COUNT(eligible),0) AS retention
FROM base GROUP BY device ORDER BY device;
