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

export const applicationCreateSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  location: z.string().optional().nullable(),
  url: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  jobDescription: z.string().optional().nullable(),
  season: z.string().optional().nullable(),
  appliedDate: z.string().min(1),
  status: applicationStatusEnum.default("APPLIED"),
  rejectedAtStage: pipelineStageEnum.optional().nullable(),
  priority: priorityEnum.default("MEDIUM"),
  networkingEnabled: z.boolean().default(true),
});

export const applicationUpdateSchema = applicationCreateSchema.partial();

export const candidateStatusEnum = z.enum([
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CONTACTED",
  "REPLIED",
  "BLOCKED",
]);

export const candidateUpdateSchema = z.object({
  status: candidateStatusEnum.optional(),
  linkedinNote: z.string().optional().nullable(),
  followUp: z.string().optional().nullable(),
  coldEmail: z.string().optional().nullable(),
});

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

export const intensityEnum = z.enum(["PUSH", "MAINTAIN"]);

export const logEntryCreateSchema = z.object({
  date: z.string().min(1),
  pillar: pillarEnum,
  intensity: intensityEnum,
  task: z.string().min(1),
  durationMinutes: z.number().int().positive(),
  output: z.string().optional().nullable(),
});

export const logEntryUpdateSchema = logEntryCreateSchema.partial();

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
