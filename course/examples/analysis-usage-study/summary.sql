SELECT week,COUNT(*),SUM(seconds),
       COUNT(DISTINCT uid) FILTER (WHERE seconds>=:minimum)
FROM hits GROUP BY week ORDER BY week;
