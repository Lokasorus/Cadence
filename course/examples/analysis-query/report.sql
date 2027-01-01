SELECT uid, COUNT(*) AS visits, SUM(seconds) AS focused
FROM activity
WHERE week = :w AND seconds >= :minimum
GROUP BY uid
HAVING COUNT(*) >= :visits
ORDER BY focused DESC, uid;
