WITH study AS (
  SELECT uid, SUM(seconds) AS total FROM activity GROUP BY uid
), work AS (
  SELECT uid, COUNT(*) AS assigned, SUM(done) AS completed
  FROM tasks GROUP BY uid
)
SELECT l.uid, COALESCE(s.total,0), COALESCE(w.assigned,0), COALESCE(w.completed,0)
FROM learners AS l
LEFT JOIN study AS s ON s.uid=l.uid
LEFT JOIN work AS w ON w.uid=l.uid
ORDER BY l.uid;
