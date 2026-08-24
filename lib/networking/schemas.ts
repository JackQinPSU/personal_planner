import { z } from "zod";

// Structured output shapes for each pipeline step. Numeric ranges are validated
// by clamping in code (not zod .min/.max) so a slightly-off model value never
// throws — see pipeline.ts.

export const contactCategory = z.enum([
  "recruiter",
  "alumnus",
  "engineer",
  "hiring_manager",
  "recent_intern",
  "other",
]);
export type ContactCategory = z.infer<typeof contactCategory>;

export const extractSchema = z.object({
  technicalArea: z.string(),
  teamKeywords: z.array(z.string()),
  seniorityLevel: z.string(),
  hiringContext: z.string(),
  searchQueries: z.array(z.string()),
});
export type ExtractResult = z.infer<typeof extractSchema>;

export const seedSchema = z.object({
  name: z.string(),
  maybeRole: z.string().nullish(),
  maybeCompany: z.string().nullish(),
  seedUrls: z.array(z.string()).default([]),
});
export const discoverSchema = z.array(seedSchema);
export type CandidateSeed = z.infer<typeof seedSchema>;

export const similaritySchema = z.object({
  claim: z.string(),
  sourceUrl: z.string(),
});

export const researchSchema = z.object({
  name: z.string(),
  currentRole: z.string().nullish(),
  currentCompany: z.string().nullish(),
  contactCategory: contactCategory,
  backgroundSummary: z.string(),
  relevanceReason: z.string(),
  verifiedSimilarities: z.array(similaritySchema).default([]),
  sources: z.array(z.string()).default([]),
  publicEmail: z.string().nullish(),
  confidence: z.number(),
});
export type ResearchResult = z.infer<typeof researchSchema>;

export const scoreSchema = z.object({
  signals: z.object({
    contactCategoryFit: z.number(),
    technicalAreaMatch: z.number(),
    alumniConnection: z.number(),
    sharedBackgroundOverlap: z.number(),
    reachability: z.number(),
    recencyOfRoleMatch: z.number(),
  }),
  confidence: z.number(),
  explanation: z.string(),
});
export type ScoreResult = z.infer<typeof scoreSchema>;

export const draftSchema = z.object({
  linkedinNote: z.string(),
  followUp: z.string(),
  coldEmail: z.string().nullish(),
});
export type DraftResult = z.infer<typeof draftSchema>;
