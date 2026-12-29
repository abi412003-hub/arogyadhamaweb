import { NextRequest, NextResponse } from "next/server";
import { indiaDay, isBot, recordVisit, secondsToMidnight, visitorsOn } from "@/lib/visitors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE = "ag_visit";

/** Counts this browser once a day, and answers with the day's visitors: {today: number | null}. */
export async function POST(req: NextRequest) {
  const day = indiaDay();
  // Only the website's own pages count a visit; search engines and link previews don't.
  const own = req.headers.get("sec-fetch-site") === "same-origin";
  const isNew = own && !isBot(req.headers.get("user-agent")) && req.cookies.get(COOKIE)?.value !== day;
  try {
    if (isNew) await recordVisit(day);
    const res = NextResponse.json({ today: await visitorsOn(day) });
    if (isNew) {
      res.cookies.set(COOKIE, day, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: secondsToMidnight(),
      });
    }
    return res;
  } catch (e) {
    // The footer simply leaves the number out.
    console.error("Visitor count failed:", e);
    return NextResponse.json({ today: null }, { status: 502 });
  }
}
