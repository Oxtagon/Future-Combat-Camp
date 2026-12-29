-- QD128: jadwal kelas hari ini dan seterusnya memakai sesi 1 19.00–21.00 dan sesi 2 21.00–23.00.
UPDATE "Session" AS s
SET "startTime" = '19:00', "endTime" = '21:00'
FROM "Class" AS c
WHERE s."classId" = c."id"
  AND c."jenis" IN ('Boxing', 'Muay Thai')
  AND s."date" >= DATE '2026-12-29'
  AND s."startTime" = '18:00'
  AND s."endTime" = '20:00';

INSERT INTO "Session" ("id", "classId", "date", "startTime", "endTime", "capacity", "status")
SELECT 'sesi2-' || s."id", s."classId", s."date", '21:00', '23:00', s."capacity", 'SCHEDULED'
FROM "Session" AS s
JOIN "Class" AS c ON c."id" = s."classId"
WHERE c."jenis" IN ('Boxing', 'Muay Thai')
  AND s."date" >= DATE '2026-12-29'
  AND s."startTime" = '19:00'
  AND s."endTime" = '21:00'
  AND s."status" = 'SCHEDULED'
  AND NOT EXISTS (
    SELECT 1 FROM "Session" AS existing
    WHERE existing."classId" = s."classId"
      AND existing."date" = s."date"
      AND existing."startTime" = '21:00'
      AND existing."endTime" = '23:00'
  );
