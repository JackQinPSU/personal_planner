import { prisma } from "@/lib/prisma";
import { structured, searchJSON } from "./llm";
import {
  extractSchema,
  discoverSchema,
  researchSchema,
  scoreSchema,
  draftSchema,
  type ResearchResult,
} from "./schemas";
import {
  extractPrompt,
  discoverPrompt,
  researchPrompt,
  scorePrompt,
  draftPrompt,
  type ApplicationContext,
} from "./prompts";
import { filterSeeds, identityKey } from "./dedup";

// How much research each priority tier gets. Weak/generic results below the
// score floor are discarded rather than shown.
const BUDGET = {
  HIGH: { discover: 8, research: 8, keep: 8 },
  MEDIUM: { discover: 6, research: 5, keep: 4 },
  LOW: { discover: 3, research: 3, keep: 2 },
} as const;

const SCORE_FLOOR = 30; // drop candidates below this final score

const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));

export interface PipelineResult {
  applicationId: string;
  created: number;
  researched: number;
  discarded: number;
  message?: string;
}

export async function runNetworkingPipeline(applicationId: string): Promise<PipelineResult> {
  const app = await prisma.application.findUnique({ where: { id: applicationId } });
  if (!app) throw new Error("Application not found");
  if (!app.networkingEnabled) {
    return { applicationId, created: 0, researched: 0, discarded: 0, message: "Networking disabled for this application." };
  }

  const ctx: ApplicationContext = {
    company: app.company,
    role: app.role,
    location: app.location,
    jobDescription: app.jobDescription || app.notes || "",
    status: app.status,
    priority: app.priority,
  };
  const budget = BUDGET[app.priority as keyof typeof BUDGET] ?? BUDGET.MEDIUM;

  // 1. Extract search intent.
  const extract = await structured({ schema: extractSchema, ...extractPrompt(ctx) });

  // 2. Discover candidates via public web search.
  const rawSeeds = await searchJSON({
    schema: discoverSchema,
    ...discoverPrompt(ctx, extract.searchQueries, budget.discover),
  });

  // 3. Dedup before spending research tokens.
  const seeds = (await filterSeeds(applicationId, app.company, rawSeeds)).slice(0, budget.research);

  // 4. Research each surviving seed (independent — one failure won't kill the batch).
  const researched: ResearchResult[] = [];
  for (const seed of seeds) {
    try {
      const r = await searchJSON({ schema: researchSchema, ...researchPrompt(ctx, seed) });
      if (r.sources.length === 0) continue; // evidence-based only
      researched.push(r);
    } catch (e) {
      console.error(`[networking] research failed for ${seed.name}:`, e);
    }
  }

  // 5. Score + 6. Draft the ones that clear the floor.
  let discarded = 0;
  const toCreate: Array<{ r: ResearchResult; score: number; scoreReason: string; draft: { linkedinNote: string; followUp: string; coldEmail?: string | null } }> = [];

  for (const r of researched) {
    try {
      const s = await structured({ schema: scoreSchema, ...scorePrompt(ctx, r) });
      const sig = s.signals;
      const relevance =
        30 * clamp01(sig.contactCategoryFit) +
        25 * clamp01(sig.technicalAreaMatch) +
        15 * clamp01(sig.alumniConnection) +
        15 * clamp01(sig.sharedBackgroundOverlap) +
        10 * clamp01(sig.reachability) +
        5 * clamp01(sig.recencyOfRoleMatch);
      const score = Math.round(relevance * clamp01(s.confidence));
      if (score < SCORE_FLOOR) {
        discarded++;
        continue;
      }
      const draft = await structured({
        schema: draftSchema,
        ...draftPrompt(ctx, r, Boolean(r.publicEmail)),
      });
      toCreate.push({ r, score, scoreReason: s.explanation, draft });
    } catch (e) {
      console.error(`[networking] score/draft failed for ${r.name}:`, e);
    }
  }

  // Keep the strongest, capped by priority.
  toCreate.sort((a, b) => b.score - a.score);
  const kept = toCreate.slice(0, budget.keep);
  discarded += toCreate.length - kept.length;

  // 7. Persist.
  for (const { r, score, scoreReason, draft } of kept) {
    await prisma.candidate.create({
      data: {
        applicationId,
        name: r.name,
        currentRole: r.currentRole ?? null,
        currentCompany: r.currentCompany ?? app.company,
        contactCategory: r.contactCategory,
        summary: r.backgroundSummary,
        relevanceReason: r.relevanceReason,
        similarities: JSON.stringify(r.verifiedSimilarities),
        sources: JSON.stringify(r.sources),
        publicEmail: r.publicEmail ?? null,
        confidence: clamp01(r.confidence),
        score,
        scoreReason,
        linkedinNote: draft.linkedinNote,
        followUp: draft.followUp,
        coldEmail: draft.coldEmail ?? null,
        identityKey: identityKey(r.name, r.currentCompany ?? app.company),
      },
    });
  }

  return { applicationId, created: kept.length, researched: researched.length, discarded };
}
