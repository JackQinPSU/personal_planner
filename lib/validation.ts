import { z } from "zod";

export const applicationStatusEnum = z.enum([
  "APPLIED",
  "OA",
  "ROUND1",
  "ROUND2",
  "FINAL",
  "OFFER",
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
  "GHOSTED",
]);

export const pipelineStageEnum = z.enum(["APPLIED", "OA", "ROUND1", "ROUND2", "FINAL"]);

export const priorityEnum = z.enum(["HIGH", "MEDIUM", "LOW"]);

// Defaults live only on the create schema. Zod 4 still fills a .default() inside
// .partial(), so deriving the update schema from defaulted fields would silently
// reset status/priority on every PATCH that omits them.
const applicationFields = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  location: z.string().optional().nullable(),
  url: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  jobDescription: z.string().optional().nullable(),
  season: z.string().optional().nullable(),
  appliedDate: z.string().min(1),
  status: applicationStatusEnum,
  rejectedAtStage: pipelineStageEnum.optional().nullable(),
  priority: priorityEnum,
});

export const applicationCreateSchema = applicationFields.extend({
  status: applicationStatusEnum.default("APPLIED"),
  priority: priorityEnum.default("MEDIUM"),
});

export const applicationUpdateSchema = applicationFields.partial();

export const categoryCreateSchema = z.object({
  name: z.string().min(1),
  color: z.string().min(1),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

export const eventCreateSchema = z.object({
  title: z.string().min(1),
  notes: z.string().optional().nullable(),
  categoryId: z.string().min(1),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  startTime: z.string().optional().nullable(),
  endTime: z.string().optional().nullable(),
});

export const eventUpdateSchema = eventCreateSchema.partial();

export const dayRatingValueEnum = z.enum(["ROUGH", "OK", "GOOD"]);

export const pillarEnum = z.enum([
  "FUNDAMENTALS",
  "INTERVIEW_PREP",
  "APPLICATIONS",
  "EXPERIENCE",
  "NETWORKING",
]);

export const focusAreaEnum = z.enum(["ai_infra", "open_source", "sat_research"]);

export const recapPeriodEnum = z.enum(["WEEK", "MONTH"]);

// No intensity field: push vs. maintain is derived from the day's total time
// on the pillar (see intensityForMinutes), never submitted with a session.
// `focusArea` is the opposite — it is never derived. Omitting it (or sending
// null) leaves the session unclassified and out of every focus-area goal.
const logEntryFields = z.object({
  date: z.string().min(1),
  pillar: pillarEnum,
  task: z.string().min(1),
  durationMinutes: z.number().int().positive(),
  output: z.string().optional().nullable(),
  focusArea: focusAreaEnum.optional().nullable(),
  // ISO timestamps of when the work happened. Optional: a session logged for a
  // past day may not know them.
  startedAt: z.iso.datetime({ offset: true }).optional().nullable(),
  endedAt: z.iso.datetime({ offset: true }).optional().nullable(),
});

function endsAfterStart(data: { startedAt?: string | null; endedAt?: string | null }) {
  if (!data.startedAt || !data.endedAt) return true;
  return new Date(data.endedAt) >= new Date(data.startedAt);
}

const endAfterStartMessage = { message: "endedAt must not be before startedAt", path: ["endedAt"] };

export const logEntryCreateSchema = logEntryFields.refine(endsAfterStart, endAfterStartMessage);

export const logEntryUpdateSchema = logEntryFields
  .partial()
  .refine(endsAfterStart, endAfterStartMessage);

export const todoCreateSchema = z.object({
  text: z.string().min(1),
  pillar: pillarEnum.optional().nullable(),
});

export const todoUpdateSchema = z.object({
  text: z.string().min(1).optional(),
  pillar: pillarEnum.optional().nullable(),
  done: z.boolean().optional(),
});

export const dayRatingUpsertSchema = z.object({
  rating: dayRatingValueEnum,
  note: z.string().optional().nullable(),
});

export const dailyPlanUpsertSchema = z.object({
  primaryPillar: pillarEnum.optional().nullable(),
  secondaryPillar: pillarEnum.optional().nullable(),
  maintenancePillars: z.array(pillarEnum).default([]),
});

export const weeklyReviewUpsertSchema = z.object({
  mostPushedPillar: pillarEnum.optional().nullable(),
  neglectedPillar: pillarEnum.optional().nullable(),
  accomplishments: z.string().optional().nullable(),
  bottleneck: z.string().optional().nullable(),
  nextWeekPrimary: pillarEnum.optional().nullable(),
  nextWeekSecondary: pillarEnum.optional().nullable(),
});

// Weekly hour goal for one focus area. Capped at a week's worth of hours so a
// typo cannot make every period unreachable; 0 disables the area's goal.
export const focusTargetUpdateSchema = z.object({
  focusArea: focusAreaEnum,
  weeklyHours: z.number().min(0).max(168),
});

export const focusTargetsUpdateSchema = z.object({
  targets: z.array(focusTargetUpdateSchema).min(1),
});

// One short result per focus area per period. Length-capped on purpose: this
// is a scoreboard annotation, not a journal.
export const RESULT_FIELD_MAX = 160;

export const focusResultUpsertSchema = z.object({
  period: recapPeriodEnum,
  periodStart: z.string().min(1),
  focusArea: focusAreaEnum,
  deliverable: z.string().max(RESULT_FIELD_MAX).optional().nullable(),
  blocker: z.string().max(RESULT_FIELD_MAX).optional().nullable(),
  nextAction: z.string().max(RESULT_FIELD_MAX).optional().nullable(),
});

export const RECAP_NOTE_MAX = 400;

export const recapNoteUpsertSchema = z.object({
  period: recapPeriodEnum,
  periodStart: z.string().min(1),
  nextPeriod: z.string().max(RECAP_NOTE_MAX).optional().nullable(),
});

export const contactKindEnum = z.enum([
  "RECRUITER",
  "ENGINEER",
  "HIRING_MANAGER",
  "ALUM",
  "PEER",
  "OTHER",
]);

export const touchDirectionEnum = z.enum(["SENT", "RECEIVED", "MET"]);

export const touchChannelEnum = z.enum([
  "LINKEDIN_INVITE",
  "LINKEDIN",
  "EMAIL",
  "TEXT",
  "CALL",
  "COFFEE",
  "EVENT",
  "OTHER",
]);

// Blank optional text is stored as null, never as "".
const optionalText = z
  .string()
  .trim()
  .transform((s) => s || null)
  .optional()
  .nullable();

// Rendered as a link, so only http(s) gets through. A URL pasted without its
// scheme ("linkedin.com/in/someone") is completed rather than rejected.
const optionalWebUrl = z
  .string()
  .trim()
  .transform((s) => (s && !/^[a-z][a-z\d+.-]*:/i.test(s) ? `https://${s}` : s))
  .pipe(z.union([z.literal(""), z.url({ protocol: /^https?$/ })]))
  .transform((s) => s || null)
  .optional()
  .nullable();

export const contactCreateSchema = z.object({
  name: z.string().trim().min(1),
  company: optionalText,
  role: optionalText,
  kind: contactKindEnum.default("OTHER"),
  linkedinUrl: optionalWebUrl,
  notes: optionalText,
});

export const touchCreateSchema = z.object({
  // A bare calendar day. Anything with a time in it could land on the wrong day
  // once stored as UTC midnight.
  date: z.iso.date(),
  direction: touchDirectionEnum,
  channel: touchChannelEnum,
  note: optionalText,
});
