-- RedefineTable: drop LogEntry.intensity. Push vs. maintain is no longer
-- entered per session — it is derived at read time from the day's total
-- minutes on the pillar, so the stored value can only go stale. Rows are kept
-- as-is; only the column goes away.
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_LogEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "pillar" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "output" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "new_LogEntry" ("id", "date", "pillar", "task", "durationMinutes", "output", "createdAt")
SELECT "id", "date", "pillar", "task", "durationMinutes", "output", "createdAt"
FROM "LogEntry";

DROP TABLE "LogEntry";
ALTER TABLE "new_LogEntry" RENAME TO "LogEntry";

PRAGMA foreign_keys=ON;
