import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";

// Single shared client. Reads GEMINI_API_KEY from the environment (.env) — no key
// is ever hardcoded. Get one at https://aistudio.google.com/apikey.
let client: GoogleGenAI | null = null;
export function gemini(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to .env before running the networking pipeline."
    );
  }
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

// Cheap, capable default. gemini-2.5-flash-lite is even cheaper (weaker); swap
// here if cost matters more than quality. Verify the current model id + pricing
// at https://ai.google.dev/gemini-api/docs/models — these change over time.
export const MODEL = "gemini-2.5-flash";

/**
 * Constrained JSON step — no web access. Used for extract / score / draft, where
 * output must exactly match a schema. Gemini returns JSON directly (responseMimeType),
 * then we validate it against the zod schema, so the typed guarantee is unchanged.
 */
export async function structured<T>(opts: {
  schema: z.ZodType<T>;
  system: string;
  user: string;
  maxTokens?: number;
}): Promise<T> {
  const res = await gemini().models.generateContent({
    model: MODEL,
    contents: opts.user,
    config: {
      systemInstruction: opts.system,
      responseMimeType: "application/json",
      maxOutputTokens: opts.maxTokens ?? 16000,
    },
  });
  return opts.schema.parse(extractJSON(res.text ?? ""));
}

/**
 * Web-search step — Gemini searches public sources via Google Search grounding,
 * then we tolerantly parse the JSON it returns and validate it with zod. JSON
 * response mode is NOT combined with grounding (Gemini rejects the pairing); the
 * tolerant parse + zod validation gives the same guarantee. Grounding runs its
 * own searches server-side in a single call, so `maxSearches` is accepted for
 * signature compatibility but not enforced.
 */
export async function searchJSON<T>(opts: {
  schema: z.ZodType<T>;
  system: string;
  user: string;
  maxSearches?: number;
  maxTokens?: number;
}): Promise<T> {
  const res = await gemini().models.generateContent({
    model: MODEL,
    contents: opts.user,
    config: {
      systemInstruction: opts.system,
      tools: [{ googleSearch: {} }],
      maxOutputTokens: opts.maxTokens ?? 16000,
    },
  });
  return opts.schema.parse(extractJSON(res.text ?? ""));
}

/** Pull the first JSON object/array out of a model response (fences, prose, etc.). */
function extractJSON(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.search(/[[{]/);
  if (start === -1) throw new Error("No JSON found in model response");
  // Walk from the first bracket to its matching close.
  const open = candidate[start];
  const close = open === "[" ? "]" : "}";
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < candidate.length; i++) {
    const c = candidate[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return JSON.parse(candidate.slice(start, i + 1));
    }
  }
  throw new Error("Unbalanced JSON in model response");
}
