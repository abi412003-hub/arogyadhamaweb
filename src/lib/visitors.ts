// Server-only: how many people visited the website today.
//
// One "Web Page View" row (Frappe's own doctype for this) per browser per day, so the count is kept
// in one place whichever server answers. Nothing about the visitor is stored: only a random id.
import { randomUUID } from "node:crypto";
import { countDocs, createDoc } from "@/lib/erpnext";

const DOCTYPE = "Web Page View";
const SITE = "arogyadhama-website";
/** How long a count is reused, so a busy hour doesn't ask Frappe on every page. */
const REUSE_MS = 30_000;

/** The day in India, "YYYY-MM-DD": the count starts again at midnight there. */
export function indiaDay(now: number = Date.now()): string {
  return new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);
}
export const secondsToMidnight = (now: number = Date.now()): number =>
  Math.ceil((Date.parse(`${indiaDay(now)}T00:00:00+05:30`) + 86_400_000 - now) / 1000);

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch|facebookexternalhit|whatsapp/i;
export const isBot = (userAgent: string | null): boolean => !userAgent || BOT.test(userAgent);

export async function recordVisit(day: string): Promise<void> {
  await createDoc(DOCTYPE, { path: SITE, campaign: day, is_unique: "1", visitor_id: randomUUID() });
  if (cached?.day === day) cached.count++;
}

let cached: { day: string; count: number; at: number } | null = null;

export async function visitorsOn(day: string): Promise<number> {
  if (cached?.day === day && Date.now() - cached.at < REUSE_MS) return cached.count;
  const count = await countDocs(DOCTYPE, { path: SITE, campaign: day });
  cached = { day, count, at: Date.now() };
  return count;
}
