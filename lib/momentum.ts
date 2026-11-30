import {
  ApplicationDTO,
  DayRatingDTO,
  intensityForMinutes,
  LogEntryDTO,
  PIPELINE_STAGES,
  PipelineStage,
} from "@/lib/types";
import { pillarDayTotals } from "@/lib/ledgerStats";

// XP is effort-based (things fully within your control) — it should go up
// most days you show up, regardless of whether any application converts.
// Duration-driven with a Push multiplier so deep-focus sessions are worth
// more than the same minutes spread thin — calibrated so a typical day
// (~150min push + ~20min maintain) lands around the old ~20-25 XP/day pace.
const XP_PER_MINUTE = 0.1;
const XP_PUSH_MULTIPLIER = 1.5;
const XP_PER_DAY_RATING = 1;
const XP_PER_APPLICATION = 5;

export function computeXP(
  logEntries: LogEntryDTO[],
  applications: ApplicationDTO[],
  dayRatings: DayRatingDTO[]
): number {
  let xp = 0;
  // Scored per pillar-day, not per session, because that is what decides push
  // vs. maintain: three 20-minute Fundamentals sessions earn the push
  // multiplier together, exactly as one 60-minute session would.
  for (const total of pillarDayTotals(logEntries).values()) {
    const multiplier = intensityForMinutes(total.minutes) === "PUSH" ? XP_PUSH_MULTIPLIER : 1;
    xp += total.minutes * XP_PER_MINUTE * multiplier;
  }
  xp += dayRatings.length * XP_PER_DAY_RATING;
  xp += applications.length * XP_PER_APPLICATION;
  return Math.round(xp);
}

// XP required to clear a given level — grows each level so leveling up
// rewards sustained habit, not a single burst.
export function xpForLevel(level: number): number {
  return 100 + (level - 1) * 25;
}

export interface LevelProgress {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  totalXP: number;
}

export function levelFromXP(totalXP: number): LevelProgress {
  let level = 1;
  let remaining = totalXP;
  let needed = xpForLevel(level);
  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = xpForLevel(level);
  }
  return { level, xpIntoLevel: remaining, xpForNextLevel: needed, totalXP };
}

// The honest, outcome-based signal: the deepest pipeline stage any single
// application has ever reached (kept even if that application was later
// rejected — the point is how far you got, not where it ended up).
export function furthestStageReached(
  applications: ApplicationDTO[]
): { label: string; company: string } | null {
  let bestIndex = -1;
  let best: { label: string; company: string } | null = null;

  for (const app of applications) {
    let index: number;
    let label: string;

    if (app.status === "ACCEPTED") {
      index = PIPELINE_STAGES.length + 1;
      label = "Accepted";
    } else if (app.status === "OFFER") {
      index = PIPELINE_STAGES.length;
      label = "Offer";
    } else {
      const stage: PipelineStage =
        app.status === "REJECTED" || app.status === "WITHDRAWN" || app.status === "GHOSTED"
          ? app.rejectedAtStage ?? "APPLIED"
          : (app.status as PipelineStage);
      index = PIPELINE_STAGES.findIndex((s) => s.value === stage);
      label = PIPELINE_STAGES.find((s) => s.value === stage)?.label ?? stage;
    }

    if (index > bestIndex) {
      bestIndex = index;
      best = { label, company: app.company };
    }
  }

  return best;
}
