import { NextResponse } from "next/server";
import { book, currentAvailability, ticketFor } from "@/lib/consultations";
import { formErrors, indiaDay, isKind, type ConsultationForm } from "@/lib/consultation-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PHONE = "997-287-1777";
const failed = (e: unknown) => {
  console.error("Online consultation failed:", e);
  return NextResponse.json(
    { error: `We could not reach the hospital's system. Please try again, or call ${PHONE}.` },
    { status: 502 },
  );
};

/** Which day can be booked now for `?kind=didi` or `?kind=doctor`. */
export async function GET(req: Request) {
  const kind = new URL(req.url).searchParams.get("kind");
  if (!isKind(kind)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  try {
    return NextResponse.json(await currentAvailability(kind));
  } catch (e) {
    return failed(e);
  }
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !isKind(body.kind)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  // A field people never see; only a robot fills it in.
  if (body.website) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const text = (k: string) => (typeof body[k] === "string" ? (body[k] as string) : "");
  const form: ConsultationForm = {
    name: text("name"), dob: text("dob"), phone: text("phone"),
    email: text("email"), address: text("address"), concern: text("concern"),
  };
  const errors = formErrors(form, indiaDay());
  if (Object.keys(errors).length) return NextResponse.json({ error: "Please check the form.", errors }, { status: 400 });

  try {
    const made = await book(body.kind, text("day"), form);
    if (made.ok) return NextResponse.json({ reference: made.reference, day: made.day, ticket: ticketFor(made.reference) });
    return NextResponse.json(
      {
        error:
          made.reason === "again"
            ? "This patient is already registered for this date. Our team will contact you."
            : !made.availability.open
              ? "Registration for this date has just closed. Please see the message shown now."
              : "The last place for this date was just taken. Please check the date shown now and submit again.",
        availability: made.availability,
      },
      { status: 409 },
    );
  } catch (e) {
    return failed(e);
  }
}
