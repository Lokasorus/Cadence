WITH RECURSIVE dates(d) AS (
  SELECT date(:start) WHERE date(:start)<date(:stop)
  UNION ALL
  SELECT date(d,'+1 day') FROM dates WHERE date(d,'+1 day')<date(:stop)
), daily AS (
  SELECT date(started) AS d, COUNT(*) AS n, SUM(seconds) AS total
  FROM activity GROUP BY date(started)
), filled AS (
  SELECT dates.d, COALESCE(n,0) AS n, COALESCE(total,0) AS seconds
  FROM dates LEFT JOIN daily USING(d)
)
SELECT d,n,seconds,
       ROUND(AVG(seconds) OVER (ORDER BY d ROWS BETWEEN 2 PRECEDING AND CURRENT ROW),2)
FROM filled ORDER BY d;
