-- RedefineTable: LogEntry moves from a freeform LogType enum to the 5-pillar
-- model (pillar + intensity + task + durationMinutes + output). Existing rows
-- are best-effort migrated rather than dropped: type -> pillar via a coarse
-- mapping, intensity defaults to MAINTAIN and durationMinutes to 30 since
-- neither field existed before, subject/description collapse into task/output.
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_LogEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "pillar" TEXT NOT NULL,
    "intensity" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "output" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "new_LogEntry" ("id", "date", "pillar", "intensity", "task", "durationMinutes", "output", "createdAt")
SELECT
    "id",
    "date",
    CASE "type"
        WHEN 'CODING' THEN 'INTERVIEW_PREP'
        WHEN 'COURSEWORK' THEN 'FUNDAMENTALS'
        WHEN 'RESEARCH' THEN 'EXPERIENCE'
        WHEN 'PROJECT' THEN 'EXPERIENCE'
        WHEN 'OPEN_SOURCE' THEN 'EXPERIENCE'
        ELSE 'FUNDAMENTALS'
    END,
    'MAINTAIN',
    COALESCE("subject", "description", 'Untitled'),
    30,
    "description",
    "createdAt"
FROM "LogEntry";

DROP TABLE "LogEntry";
ALTER TABLE "new_LogEntry" RENAME TO "LogEntry";

PRAGMA foreign_keys=ON;

-- CreateTable
CREATE TABLE "DailyPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "primaryPillar" TEXT,
    "secondaryPillar" TEXT,
    "maintenancePillars" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "WeeklyReview" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "weekStart" DATETIME NOT NULL,
    "mostPushedPillar" TEXT,
    "neglectedPillar" TEXT,
    "accomplishments" TEXT,
    "bottleneck" TEXT,
    "nextWeekPrimary" TEXT,
    "nextWeekSecondary" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "DailyPlan_date_key" ON "DailyPlan"("date");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyReview_weekStart_key" ON "WeeklyReview"("weekStart");
