SELECT week,
       COUNT(*) AS accepted,
       COUNT(*) FILTER (WHERE seconds >= :cut) AS qualifying,
       COUNT(DISTINCT uid) FILTER (WHERE seconds >= :cut) AS active,
       COALESCE(SUM(seconds) FILTER (WHERE seconds >= :cut),0) AS seconds_met
FROM activity
GROUP BY week
ORDER BY week;
