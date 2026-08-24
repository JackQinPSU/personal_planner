-- CreateTable
CREATE TABLE "Candidate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "applicationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "currentRole" TEXT,
    "currentCompany" TEXT,
    "contactCategory" TEXT NOT NULL,
    "summary" TEXT,
    "relevanceReason" TEXT,
    "similarities" TEXT NOT NULL DEFAULT '[]',
    "sources" TEXT NOT NULL DEFAULT '[]',
    "publicEmail" TEXT,
    "confidence" REAL NOT NULL DEFAULT 0,
    "score" INTEGER NOT NULL DEFAULT 0,
    "scoreReason" TEXT,
    "linkedinNote" TEXT,
    "followUp" TEXT,
    "coldEmail" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "contactedAt" DATETIME,
    "repliedAt" DATETIME,
    "identityKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Candidate_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Application" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "company" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "location" TEXT,
    "url" TEXT,
    "notes" TEXT,
    "jobDescription" TEXT,
    "season" TEXT,
    "appliedDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'APPLIED',
    "rejectedAtStage" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "networkingEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Application" ("appliedDate", "company", "createdAt", "id", "location", "notes", "rejectedAtStage", "role", "season", "status", "updatedAt", "url") SELECT "appliedDate", "company", "createdAt", "id", "location", "notes", "rejectedAtStage", "role", "season", "status", "updatedAt", "url" FROM "Application";
DROP TABLE "Application";
ALTER TABLE "new_Application" RENAME TO "Application";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Candidate_applicationId_idx" ON "Candidate"("applicationId");

-- CreateIndex
CREATE INDEX "Candidate_identityKey_idx" ON "Candidate"("identityKey");
