UPDATE events SET value = 2
WHERE kind IN ('started', 'over') AND detail NOT LIKE '1 persone%'
  AND view IN (SELECT view FROM events WHERE kind = 'started' AND detail = '2 persone, 0 bot');
