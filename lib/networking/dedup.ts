import { prisma } from "@/lib/prisma";
import type { CandidateSeed } from "./schemas";

/** Stable identity for dedup + do-not-suggest: "name|company", normalized. */
export function identityKey(name: string, company: string | null | undefined): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return `${norm(name)}|${norm(company ?? "")}`;
}

/**
 * Drop seeds we already researched for this application, already surfaced
 * anywhere, or that the user has BLOCKED (do-not-suggest). Also de-dupes within
 * the incoming batch. Runs before any research tokens are spent.
 */
export async function filterSeeds(
  applicationId: string,
  company: string,
  seeds: CandidateSeed[]
): Promise<CandidateSeed[]> {
  const keys = seeds.map((s) => identityKey(s.name, s.maybeCompany ?? company));

  const existing = await prisma.candidate.findMany({
    where: { identityKey: { in: keys } },
    select: { identityKey: true, applicationId: true, status: true },
  });

  const blocked = new Set(
    existing.filter((c) => c.status === "BLOCKED").map((c) => c.identityKey)
  );
  const alreadyHere = new Set(
    existing.filter((c) => c.applicationId === applicationId).map((c) => c.identityKey)
  );

  const seen = new Set<string>();
  const kept: CandidateSeed[] = [];
  for (const seed of seeds) {
    const key = identityKey(seed.name, seed.maybeCompany ?? company);
    if (seen.has(key) || blocked.has(key) || alreadyHere.has(key)) continue;
    seen.add(key);
    kept.push(seed);
  }
  return kept;
}
