WITH totals AS (
  SELECT week,uid,SUM(seconds) AS score
  FROM activity GROUP BY week,uid
), ranked AS (
  SELECT week,uid,score,
    ROW_NUMBER() OVER (PARTITION BY week ORDER BY score DESC,uid) AS slot,
    RANK() OVER (PARTITION BY week ORDER BY score DESC) AS place,
    DENSE_RANK() OVER (PARTITION BY week ORDER BY score DESC) AS band
  FROM totals
)
SELECT * FROM ranked WHERE slot<=:n ORDER BY week,slot;
