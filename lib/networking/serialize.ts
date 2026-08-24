import type { CandidateDTO, CandidateSimilarity } from "@/lib/types";

// Prisma stores similarities/sources as JSON strings (SQLite has no array type),
// mirroring the DailyPlan.maintenancePillars pattern. Parse them for the client.
function parseJsonArray<T>(raw: string): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Accepts a Prisma Candidate row (dates as Date) and returns a JSON-safe DTO.
export function toCandidateDTO(c: {
  id: string;
  applicationId: string;
  name: string;
  currentRole: string | null;
  currentCompany: string | null;
  contactCategory: string;
  summary: string | null;
  relevanceReason: string | null;
  similarities: string;
  sources: string;
  publicEmail: string | null;
  confidence: number;
  score: number;
  scoreReason: string | null;
  linkedinNote: string | null;
  followUp: string | null;
  coldEmail: string | null;
  status: string;
  contactedAt: Date | null;
  repliedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): CandidateDTO {
  return {
    id: c.id,
    applicationId: c.applicationId,
    name: c.name,
    currentRole: c.currentRole,
    currentCompany: c.currentCompany,
    contactCategory: c.contactCategory,
    summary: c.summary,
    relevanceReason: c.relevanceReason,
    similarities: parseJsonArray<CandidateSimilarity>(c.similarities),
    sources: parseJsonArray<string>(c.sources),
    publicEmail: c.publicEmail,
    confidence: c.confidence,
    score: c.score,
    scoreReason: c.scoreReason,
    linkedinNote: c.linkedinNote,
    followUp: c.followUp,
    coldEmail: c.coldEmail,
    status: c.status as CandidateDTO["status"],
    contactedAt: c.contactedAt ? c.contactedAt.toISOString() : null,
    repliedAt: c.repliedAt ? c.repliedAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}
