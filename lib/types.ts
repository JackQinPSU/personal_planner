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
  createdAt: string;
  updatedAt: string;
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

// Push vs. maintain is never entered by hand — it is read off how much time a
// pillar got on a given day. Cross this many minutes on one pillar in one day
// and that pillar was a push; below it, you kept it alive. Because it is a
// per-pillar-per-day total, logging 15 min and later an hour on the same
// pillar turns that day's maintain into a push.
export const PUSH_THRESHOLD_MINUTES = 60;

export function intensityForMinutes(minutes: number): Intensity {
  return minutes >= PUSH_THRESHOLD_MINUTES ? "PUSH" : "MAINTAIN";
}

export const INTENSITY_OPTIONS: { value: Intensity; label: string; hint: string }[] = [
  { value: "PUSH", label: "Push", hint: "1h+ on the pillar that day" },
  { value: "MAINTAIN", label: "Maintain", hint: "under 1h — kept alive" },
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
  task: string;
  durationMinutes: number;
  output: string | null;
  // null = unclassified: counts on its pillar as always, counts toward no
  // focus-area goal. See FOCUS_AREA_OPTIONS below.
  focusArea: FocusArea | null;
  // When the work happened (ISO). Null/absent on older entries and on derived
  // ones (applications). durationMinutes excludes pauses.
  startedAt?: string | null;
  endedAt?: string | null;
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

// ---------------------------------------------------------------- Focus areas
// The recap scoreboard grades three focus areas that run *alongside* the five
// pillars, not inside them. `pillarHome` is the pillar such work usually lands
// on and is shown as a hint only — it never classifies anything. A session
// counts toward a focus area if, and only if, it was explicitly assigned one.

export type FocusArea = "ai_infra" | "open_source" | "sat_research";

export const FOCUS_AREA_OPTIONS: {
  value: FocusArea;
  label: string;
  short: string;
  color: string;
  bg: string;
  border: string;
  pillarHome: Pillar;
}[] = [
  {
    value: "ai_infra",
    label: "AI Infra Learning",
    short: "AI Infra",
    color: "#a78bfa",
    bg: "rgba(167,139,250,.12)",
    border: "rgba(167,139,250,.45)",
    pillarHome: "FUNDAMENTALS",
  },
  {
    value: "open_source",
    label: "Open Source",
    short: "Open Source",
    color: "#4ade80",
    bg: "rgba(74,222,128,.12)",
    border: "rgba(74,222,128,.45)",
    pillarHome: "EXPERIENCE",
  },
  {
    value: "sat_research",
    label: "SAT Solver Research",
    short: "Research",
    color: "#22d3ee",
    bg: "rgba(34,211,238,.12)",
    border: "rgba(34,211,238,.45)",
    pillarHome: "EXPERIENCE",
  },
];

export const FOCUS_AREAS: FocusArea[] = FOCUS_AREA_OPTIONS.map((f) => f.value);

export function focusAreaMeta(area: FocusArea) {
  return FOCUS_AREA_OPTIONS.find((f) => f.value === area)!;
}

export function isFocusArea(value: unknown): value is FocusArea {
  return typeof value === "string" && (FOCUS_AREAS as string[]).includes(value);
}

// Starting weekly goals — 18h total. Only overridden targets get a FocusTarget
// row, so these are what a fresh install (and any un-edited area) uses.
export const DEFAULT_WEEKLY_TARGET_HOURS: Record<FocusArea, number> = {
  ai_infra: 8,
  open_source: 3,
  sat_research: 7,
};

export type FocusTargets = Record<FocusArea, number>;

export interface FocusTargetDTO {
  focusArea: FocusArea;
  weeklyHours: number;
}

export type RecapPeriod = "WEEK" | "MONTH";

export interface FocusResultDTO {
  id: string;
  period: RecapPeriod;
  periodStart: string;
  focusArea: FocusArea;
  deliverable: string | null;
  blocker: string | null;
  nextAction: string | null;
}

export interface RecapNoteDTO {
  id: string;
  period: RecapPeriod;
  periodStart: string;
  nextPeriod: string | null;
}

// ----------------------------------------------------------------- Networking
export type ContactKind =
  | "RECRUITER"
  | "ENGINEER"
  | "HIRING_MANAGER"
  | "ALUM"
  | "PEER"
  | "OTHER";

export const CONTACT_KIND_OPTIONS: { value: ContactKind; label: string }[] = [
  { value: "RECRUITER", label: "Recruiter" },
  { value: "ENGINEER", label: "Engineer" },
  { value: "HIRING_MANAGER", label: "Hiring manager" },
  { value: "ALUM", label: "Alum" },
  { value: "PEER", label: "Peer" },
  { value: "OTHER", label: "Other" },
];

export function contactKindMeta(kind: ContactKind) {
  return CONTACT_KIND_OPTIONS.find((k) => k.value === kind)!;
}

export type TouchDirection = "SENT" | "RECEIVED" | "MET";

export const TOUCH_DIRECTION_OPTIONS: {
  value: TouchDirection;
  label: string;
  color: string;
  border: string;
  bg: string;
}[] = [
  { value: "SENT", label: "Sent", color: "#8b90a0", border: "#3f4250", bg: "#0f1013" },
  { value: "RECEIVED", label: "Received", color: "#22d3ee", border: "rgba(34,211,238,.45)", bg: "rgba(34,211,238,.1)" },
  { value: "MET", label: "Met", color: "#a78bfa", border: "rgba(167,139,250,.45)", bg: "rgba(167,139,250,.1)" },
];

export function touchDirectionMeta(direction: TouchDirection) {
  return TOUCH_DIRECTION_OPTIONS.find((d) => d.value === direction)!;
}

export type TouchChannel =
  | "LINKEDIN_INVITE"
  | "LINKEDIN"
  | "EMAIL"
  | "TEXT"
  | "CALL"
  | "COFFEE"
  | "EVENT"
  | "OTHER";

export const TOUCH_CHANNEL_OPTIONS: { value: TouchChannel; label: string }[] = [
  { value: "LINKEDIN", label: "LinkedIn" },
  { value: "LINKEDIN_INVITE", label: "LinkedIn invite" },
  { value: "EMAIL", label: "Email" },
  { value: "TEXT", label: "Text" },
  { value: "CALL", label: "Call" },
  { value: "COFFEE", label: "Coffee chat" },
  { value: "EVENT", label: "Event" },
  { value: "OTHER", label: "Other" },
];

export function touchChannelMeta(channel: TouchChannel) {
  return TOUCH_CHANNEL_OPTIONS.find((c) => c.value === channel)!;
}

export interface TouchDTO {
  id: string;
  contactId: string;
  date: string;
  direction: TouchDirection;
  channel: TouchChannel;
  note: string | null;
  createdAt: string;
}

export interface ContactDTO {
  id: string;
  name: string;
  company: string | null;
  role: string | null;
  kind: ContactKind;
  linkedinUrl: string | null;
  email: string | null;
  source: string | null;
  notes: string | null;
  applicationId: string | null;
  referredAt: string | null;
  followUpOn: string | null;
  archivedAt: string | null;
  touches: TouchDTO[];
  createdAt: string;
  updatedAt: string;
}
