WITH ordered AS (
  SELECT *,LAG(unixepoch(ts)) OVER (PARTITION BY uid ORDER BY ts,eid) AS prior
  FROM stream
), markers AS (
  SELECT *,CASE WHEN prior IS NULL OR unixepoch(ts)-prior>=:gap THEN 1 ELSE 0 END AS new_visit
  FROM ordered
)
SELECT uid,eid,SUM(new_visit) OVER (
  PARTITION BY uid ORDER BY ts,eid ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
) AS visit
FROM markers ORDER BY uid,ts,eid;
