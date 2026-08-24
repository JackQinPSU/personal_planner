export type ApplicationStatus =
  | "APPLIED"
  | "OA"
  | "ROUND1"
  | "ROUND2"
  | "FINAL"
  | "OFFER"
  | "ACCEPTED"
  | "REJECTED"
  | "WITHDRAWN"
  | "GHOSTED";

export type PipelineStage = "APPLIED" | "OA" | "ROUND1" | "ROUND2" | "FINAL";

export const PIPELINE_STAGES: { value: PipelineStage; label: string }[] = [
  { value: "APPLIED", label: "Applied" },
  { value: "OA", label: "OA" },
  { value: "ROUND1", label: "1st Round" },
  { value: "ROUND2", label: "2nd Round" },
  { value: "FINAL", label: "Final Round" },
];

export const STATUS_OPTIONS: {
  value: ApplicationStatus;
  label: string;
  color: string;
  border: string;
  bg: string;
}[] = [
  { value: "APPLIED", label: "Applied", color: "#a1a1aa", border: "#3f4250", bg: "#0f1013" },
  { value: "OA", label: "OA", color: "#a78bfa", border: "rgba(167,139,250,.45)", bg: "rgba(167,139,250,.1)" },
  { value: "ROUND1", label: "1st Round", color: "#60a5fa", border: "rgba(96,165,250,.45)", bg: "rgba(96,165,250,.1)" },
  { value: "ROUND2", label: "2nd Round", color: "#22d3ee", border: "rgba(34,211,238,.45)", bg: "rgba(34,211,238,.1)" },
  { value: "FINAL", label: "Final Round", color: "#fb923c", border: "rgba(251,146,60,.45)", bg: "rgba(251,146,60,.1)" },
  { value: "OFFER", label: "Offer", color: "#4ade80", border: "rgba(74,222,128,.5)", bg: "rgba(74,222,128,.12)" },
  { value: "ACCEPTED", label: "Accepted", color: "#22c55e", border: "rgba(34,197,94,.5)", bg: "rgba(34,197,94,.14)" },
  { value: "REJECTED", label: "Rejected", color: "#f87171", border: "rgba(248,113,113,.4)", bg: "rgba(248,113,113,.08)" },
  { value: "WITHDRAWN", label: "Withdrawn", color: "#a8a29e", border: "#3f4250", bg: "#0f1013" },
  { value: "GHOSTED", label: "Ghosted", color: "#78716c", border: "#3f4250", bg: "#0f1013" },
];

export function statusMeta(status: ApplicationStatus) {
  return STATUS_OPTIONS.find((s) => s.value === status)!;
}

export function stageMeta(stage: PipelineStage) {
  return PIPELINE_STAGES.find((s) => s.value === stage)!;
}

// Statuses that end an application's run — each one records the stage it exited from.
export const TERMINAL_STATUSES: ApplicationStatus[] = ["REJECTED", "WITHDRAWN", "GHOSTED"];

export function isTerminalStatus(status: ApplicationStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

// The pipeline stage an application is sitting at, used to seed the exit stage
// when it flips to a terminal status (OA -> Rejected keeps OA as the exit).
export function stageForStatus(status: ApplicationStatus): PipelineStage {
  switch (status) {
    case "OA":
      return "OA";
    case "ROUND1":
      return "ROUND1";
    case "ROUND2":
      return "ROUND2";
    case "FINAL":
    case "OFFER":
    case "ACCEPTED":
      return "FINAL";
    default:
      return "APPLIED";
  }
}

export type Priority = "HIGH" | "MEDIUM" | "LOW";

export const PRIORITY_OPTIONS: { value: Priority; label: string; color: string; border: string; bg: string }[] = [
  { value: "HIGH", label: "High", color: "#f87171", border: "rgba(248,113,113,.4)", bg: "rgba(248,113,113,.08)" },
  { value: "MEDIUM", label: "Medium", color: "#fb923c", border: "rgba(251,146,60,.4)", bg: "rgba(251,146,60,.08)" },
  { value: "LOW", label: "Low", color: "#8b90a0", border: "#3f4250", bg: "#0f1013" },
];

export function priorityMeta(priority: Priority) {
  return PRIORITY_OPTIONS.find((p) => p.value === priority)!;
}

export interface ApplicationDTO {
  id: string;
  company: string;
  role: string;
  location: string | null;
  url: string | null;
  notes: string | null;
  jobDescription: string | null;
  season: string | null;
  appliedDate: string;
  status: ApplicationStatus;
  rejectedAtStage: PipelineStage | null;
  priority: Priority;
  networkingEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CandidateStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CONTACTED"
  | "REPLIED"
  | "BLOCKED";

export const CANDIDATE_STATUS_OPTIONS: {
  value: CandidateStatus;
  label: string;
  color: string;
  border: string;
  bg: string;
}[] = [
  { value: "PENDING", label: "Pending", color: "#a1a1aa", border: "#3f4250", bg: "#0f1013" },
  { value: "APPROVED", label: "Approved", color: "#4ade80", border: "rgba(74,222,128,.5)", bg: "rgba(74,222,128,.12)" },
  { value: "CONTACTED", label: "Contacted", color: "#60a5fa", border: "rgba(96,165,250,.45)", bg: "rgba(96,165,250,.1)" },
  { value: "REPLIED", label: "Replied", color: "#a78bfa", border: "rgba(167,139,250,.45)", bg: "rgba(167,139,250,.1)" },
  { value: "REJECTED", label: "Rejected", color: "#f87171", border: "rgba(248,113,113,.4)", bg: "rgba(248,113,113,.08)" },
  { value: "BLOCKED", label: "Blocked", color: "#78716c", border: "#3f4250", bg: "#0f1013" },
];

export function candidateStatusMeta(status: CandidateStatus) {
  return CANDIDATE_STATUS_OPTIONS.find((s) => s.value === status)!;
}

export interface CandidateSimilarity {
  claim: string;
  sourceUrl: string;
}

export interface CandidateDTO {
  id: string;
  applicationId: string;
  name: string;
  currentRole: string | null;
  currentCompany: string | null;
  contactCategory: string;
  summary: string | null;
  relevanceReason: string | null;
  similarities: CandidateSimilarity[];
  sources: string[];
  publicEmail: string | null;
  confidence: number;
  score: number;
  scoreReason: string | null;
  linkedinNote: string | null;
  followUp: string | null;
  coldEmail: string | null;
  status: CandidateStatus;
  contactedAt: string | null;
  repliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// Light application context attached to each candidate in the global inbox feed.
export interface InboxApplicationRef {
  id: string;
  company: string;
  role: string;
  priority: Priority;
  status: ApplicationStatus;
}

export type InboxCandidateDTO = CandidateDTO & {
  application: InboxApplicationRef;
};

export interface NetworkingInboxDTO {
  candidates: InboxCandidateDTO[];
  emptyApplications: InboxApplicationRef[];
}

export interface CategoryDTO {
  id: string;
  name: string;
  color: string;
}

export interface EventDTO {
  id: string;
  title: string;
  notes: string | null;
  categoryId: string;
  category: CategoryDTO;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
}

export type DayRatingValue = "ROUGH" | "OK" | "GOOD";

export const DAY_RATING_OPTIONS: { value: DayRatingValue; label: string; emoji: string }[] = [
  { value: "ROUGH", label: "Rough", emoji: "😕" },
  { value: "OK", label: "OK", emoji: "🙂" },
  { value: "GOOD", label: "Good", emoji: "😄" },
];

export type Pillar =
  | "FUNDAMENTALS"
  | "INTERVIEW_PREP"
  | "APPLICATIONS"
  | "EXPERIENCE"
  | "NETWORKING";

export const PILLAR_OPTIONS: {
  value: Pillar;
  label: string;
  color: string;
  bg: string;
}[] = [
  { value: "FUNDAMENTALS", label: "Fundamentals", color: "#8b5cf6", bg: "rgba(139,92,246,.12)" },
  { value: "INTERVIEW_PREP", label: "Interview Prep", color: "#3b82f6", bg: "rgba(59,130,246,.12)" },
  { value: "APPLICATIONS", label: "Applications", color: "#f97316", bg: "rgba(249,115,22,.12)" },
  { value: "EXPERIENCE", label: "Experience", color: "#22c55e", bg: "rgba(34,197,94,.12)" },
  { value: "NETWORKING", label: "Networking", color: "#06b6d4", bg: "rgba(6,182,212,.12)" },
];

export function pillarMeta(pillar: Pillar) {
  return PILLAR_OPTIONS.find((p) => p.value === pillar)!;
}

export type Intensity = "PUSH" | "MAINTAIN";

export const INTENSITY_OPTIONS: { value: Intensity; label: string; hint: string }[] = [
  { value: "PUSH", label: "Push", hint: "Major focus — 1.5–3+ hrs" },
  { value: "MAINTAIN", label: "Maintain", hint: "Prevent stagnation — 10–45 min" },
];

export function intensityMeta(intensity: Intensity) {
  return INTENSITY_OPTIONS.find((i) => i.value === intensity)!;
}

export function parsePillarList(raw: string): Pillar[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function serializePillarList(pillars: Pillar[]): string {
  return JSON.stringify(pillars);
}

export interface LogEntryDTO {
  id: string;
  date: string;
  pillar: Pillar;
  intensity: Intensity;
  task: string;
  durationMinutes: number;
  output: string | null;
  createdAt: string;
}

export interface TodoDTO {
  id: string;
  text: string;
  pillar: Pillar | null;
  done: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface DayRatingDTO {
  id: string;
  date: string;
  rating: DayRatingValue;
  note: string | null;
}

export interface DailyPlanDTO {
  id: string;
  date: string;
  primaryPillar: Pillar | null;
  secondaryPillar: Pillar | null;
  maintenancePillars: Pillar[];
}
