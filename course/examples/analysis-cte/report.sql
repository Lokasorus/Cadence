WITH payloads AS (
  SELECT DISTINCT eid,sid,kind,seconds FROM deliveries
), measured AS (
  SELECT p.eid,s.uid,p.seconds,
         1+CAST((julianday(s.started)-julianday('2026-05-04'))/7 AS INTEGER) AS w
  FROM payloads AS p JOIN sessions AS s USING(sid)
  WHERE p.kind='study' AND p.seconds BETWEEN 0 AND 7200
    AND s.started>='2026-05-04T00:00:00Z' AND s.started<'2026-05-25T00:00:00Z'
), per_person AS (
  SELECT w,uid,SUM(seconds) AS focused
  FROM measured WHERE seconds>=300 GROUP BY w,uid
)
SELECT w, COUNT(*), SUM(focused)
FROM per_person GROUP BY w ORDER BY w;
