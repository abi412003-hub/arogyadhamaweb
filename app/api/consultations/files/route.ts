import { NextResponse } from "next/server";
import { addFile, readTicket } from "@/lib/consultations";
import { MAX_FILES, MAX_FILE_BYTES, fileKind } from "@/lib/consultation-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** One file for a booking just made: multipart {ticket, file}. */
export async function POST(req: Request) {
  const refuse = (error: string, status = 400) => NextResponse.json({ error }, { status });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const reference = readTicket(String(form?.get("ticket") ?? ""));
  if (!reference) return refuse("The time to add files has passed. Please call us.", 403);
  if (!file || typeof file === "string") return refuse("No file was received.");
  if (file.size > MAX_FILE_BYTES) return refuse("This file is larger than 4 MB.", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = fileKind(bytes);
  if (!kind) return refuse("Only PDF, photo (JPG, PNG, WEBP) and Word files can be uploaded.", 415);
  try {
    if (!(await addFile(reference, file.name, kind, bytes))) return refuse(`At most ${MAX_FILES} files can be added.`, 409);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Consultation file failed:", e);
    return refuse("The file could not be saved. Please try again.", 502);
  }
}
