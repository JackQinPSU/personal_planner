-- Focus-area scoreboard. Purely additive: no existing row is rewritten.
--
-- LogEntry.focusArea is nullable with no default, so every session logged
-- before this migration stays exactly as it was and reads back as NULL —
-- "unclassified". Unclassified sessions are excluded from every focus-area
-- total on purpose (a Fundamentals session is not automatically AI Infra
-- work); they are assigned by hand from the recap's backfill panel.
--
-- FocusTarget holds only *edited* targets. A missing row falls back to the
-- 8 / 3 / 7 defaults in lib/types.ts, so the goals are initialized without
-- seeding anything here.
-- AlterTable
ALTER TABLE "LogEntry" ADD COLUMN "focusArea" TEXT;

-- CreateTable
CREATE TABLE "FocusTarget" (
    "focusArea" TEXT NOT NULL PRIMARY KEY,
    "weeklyHours" REAL NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "FocusResult" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "period" TEXT NOT NULL,
    "periodStart" DATETIME NOT NULL,
    "focusArea" TEXT NOT NULL,
    "deliverable" TEXT,
    "blocker" TEXT,
    "nextAction" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "RecapNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "period" TEXT NOT NULL,
    "periodStart" DATETIME NOT NULL,
    "nextPeriod" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "FocusResult_period_periodStart_idx" ON "FocusResult"("period", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "FocusResult_period_periodStart_focusArea_key" ON "FocusResult"("period", "periodStart", "focusArea");

-- CreateIndex
CREATE UNIQUE INDEX "RecapNote_period_periodStart_key" ON "RecapNote"("period", "periodStart");

-- CreateIndex
CREATE INDEX "LogEntry_focusArea_idx" ON "LogEntry"("focusArea");
