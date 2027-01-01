WITH daily AS (
  SELECT date(started) AS d, SUM(seconds) AS total
  FROM activity GROUP BY date(started)
), history AS (
  SELECT d,total,LAG(d) OVER seq AS prior,LEAD(d) OVER seq AS following,
         total-LAG(total) OVER seq AS delta,
         COUNT(*) OVER frame AS depth, ROUND(AVG(total) OVER frame,2) AS moving
  FROM daily
  WINDOW seq AS (ORDER BY d),
         frame AS (seq ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)
)
SELECT * FROM history WHERE d>=:first ORDER BY d;
