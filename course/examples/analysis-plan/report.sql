SELECT started,seconds FROM history
WHERE uid=:uid AND started>=:lo AND started<:hi
ORDER BY started,seconds;
