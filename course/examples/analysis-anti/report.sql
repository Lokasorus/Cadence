SELECT l.uid,
       (SELECT COUNT(*) FROM sessions AS s
        WHERE s.uid=l.uid AND date(s.started)>=:start AND date(s.started)<:end) AS openings
FROM learners AS l
WHERE l.joined < :end
  AND NOT EXISTS (
    SELECT 1 FROM activity AS a
    WHERE a.uid=l.uid AND a.week=:w AND a.seconds>=300
  )
ORDER BY l.uid;
