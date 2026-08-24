// All prompt templates in one place. Keep the safety rails (no protected
// characteristics, source-required, no fabrication) identical across steps.

export interface ApplicationContext {
  company: string;
  role: string;
  location: string | null;
  jobDescription: string;
  status: string;
  priority: string;
}

// A short, editable description of you, used only for explicit shared-similarity
// matching. Nothing here is treated as a protected characteristic.
export const USER_PROFILE = `Penn State student. Software / ML / infrastructure focus.
Projects and coursework in those areas. Seeking internship/new-grad roles.`;

const SAFETY = `Never infer or use ethnicity, nationality, immigration status, gender, age, or religion.
Use only similarities explicitly supported by public sources. Never claim two people
share an experience unless a source states it. Invent nothing.`;

export function extractPrompt(app: ApplicationContext) {
  return {
    system: `You extract hiring context from a job application to guide people-search.
Output only facts present in the input; do not invent teams or technologies. ${SAFETY}`,
    user: `Company: ${app.company}
Role: ${app.role}
Location: ${app.location ?? "unknown"}
Application status: ${app.status}
Priority: ${app.priority}
Job description / notes:
${app.jobDescription || "(none provided)"}

Produce: the likely technical area, team keywords, seniority level, hiring context,
and 4–8 compliant public-source search queries to find relevant people at this company
(recruiters for early-career/technical hiring, engineers in the area, Penn State alumni,
recent interns/new grads, identifiable hiring managers).`,
  };
}

export function discoverPrompt(app: ApplicationContext, queries: string[], limit: number) {
  return {
    system: `You find real people connected to a company using public web sources
(search engines, public LinkedIn search-result snippets, GitHub, company engineering
pages, alumni pages, conference pages, publications). Do NOT log in to or automate
LinkedIn — read only public snippets returned by search. ${SAFETY}

Return ONLY a JSON array (no prose) of up to ${limit} distinct candidate seeds:
[{ "name": string, "maybeRole": string|null, "maybeCompany": string|null, "seedUrls": string[] }]
Prefer people clearly at ${app.company}. Skip anyone you cannot tie to a public source URL.`,
    user: `Find up to ${limit} strong networking candidates at ${app.company} for the role
"${app.role}". Use these searches as starting points and refine as needed:
${queries.map((q) => `- ${q}`).join("\n")}`,
  };
}

export function researchPrompt(app: ApplicationContext, seed: { name: string; maybeRole?: string | null; maybeCompany?: string | null; seedUrls: string[] }) {
  return {
    system: `You research ONE person using only verifiable public web sources.
Every factual field must be backed by a source URL you actually found. If you cannot
source a claim, omit it. ${SAFETY}

Return ONLY a JSON object:
{ "name": string, "currentRole": string|null, "currentCompany": string|null,
  "contactCategory": "recruiter"|"alumnus"|"engineer"|"hiring_manager"|"recent_intern"|"other",
  "backgroundSummary": string, "relevanceReason": string,
  "verifiedSimilarities": [{ "claim": string, "sourceUrl": string }],
  "sources": string[], "publicEmail": string|null, "confidence": number(0..1) }
confidence reflects how well independent sources corroborate the key claims.`,
    user: `Person to research: ${seed.name}${seed.maybeRole ? `, ${seed.maybeRole}` : ""}${seed.maybeCompany ? ` at ${seed.maybeCompany}` : ""}
Known source URLs: ${seed.seedUrls.join(", ") || "(none — search for them)"}

Target application — Company: ${app.company}; Role: ${app.role}; area from JD:
${app.jobDescription || "(none)"}

My background (for explicit shared-similarity matching only):
${USER_PROFILE}

Explain specifically why this person is relevant to THIS application.`,
  };
}

export function scorePrompt(app: ApplicationContext, research: unknown) {
  return {
    system: `You score networking fit from already-sourced facts. Return only the six
signal values in 0..1 and a confidence in 0..1; do not compute a final score.
Penalize unsourced or weakly-sourced claims through low confidence. ${SAFETY}`,
    user: `Application: ${app.company} — ${app.role}. JD:
${app.jobDescription || "(none)"}

Researched profile (JSON):
${JSON.stringify(research)}

Signals (each 0..1):
- contactCategoryFit: right kind of contact for this role (recruiter for early-career, hiring mgr, engineer-in-area)
- technicalAreaMatch: overlap of their work with the JD's area/team
- alumniConnection: explicit Penn State connection
- sharedBackgroundOverlap: explicit shared project type / tech / path
- reachability: public email or clearly open to contact
- recencyOfRoleMatch: how current their relevant role is
Also give a one-sentence explanation citing the strongest evidence.`,
  };
}

export function draftPrompt(app: ApplicationContext, research: unknown, hasEmail: boolean) {
  return {
    system: `You write concise, natural, professional outreach. No corporate filler,
no exaggerated praise. At most TWO genuine connection points and exactly ONE clear,
meaningful question. Base everything on the verified facts provided. Goal: start a
conversation, not ask for a referral. ${SAFETY}

Return ONLY JSON: { "linkedinNote": string (<=300 chars), "followUp": string,
"coldEmail": ${hasEmail ? "string" : "null"} }`,
    user: `Write outreach from me to this person about ${app.company} / ${app.role}.

My background:
${USER_PROFILE}

Verified profile (use only these facts):
${JSON.stringify(research)}

${hasEmail ? "A public email exists — include a short cold email." : "No public email — set coldEmail to null."}`,
  };
}
