// Server-only: online consultations, kept in Frappe as "Online Consultation", one row per booking.
//
// The row's name is its day, kind and slot ("OC-2026-12-31-DIDI-1"), and Frappe refuses a second row of one
// name. So a day can never hold more than its number of either kind, however many people press Submit together.
// Reception (receptionist-hub src/lib/online-consultations.ts) and the Section H interns
// (arogyadhama-team-app api/antcc.ts) read the same rows: change the field names together.
// The person's files are private Frappe files attached to the row.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createDoc, getDoc, getList, uploadFile } from "@/lib/erpnext";
import {
  CONSULTATION_KINDS, MAX_FILES, ageOn, availability, freeSlots, indiaDay, storedName,
  type Availability, type ConsultationForm, type ConsultationKind, type Taken,
} from "@/lib/consultation-rules";

export const DOCTYPE = "Online Consultation";

const FIELDS = [
  { fieldname: "slot", fieldtype: "Data", label: "Reference", reqd: 1, unique: 1, read_only: 1 },
  { fieldname: "consultation_type", fieldtype: "Select", options: "Didi\nDoctor", label: "Consultation", reqd: 1, in_list_view: 1, in_standard_filter: 1 },
  { fieldname: "consult_date", fieldtype: "Date", label: "Consultation Date", reqd: 1, in_list_view: 1, in_standard_filter: 1 },
  { fieldname: "status", fieldtype: "Select", options: "New\nWith Interns\nCompleted", default: "New", label: "Status", reqd: 1, in_list_view: 1, in_standard_filter: 1 },
  { fieldname: "sb_person", fieldtype: "Section Break", label: "Patient" },
  { fieldname: "full_name", fieldtype: "Data", label: "Full Name", reqd: 1, in_list_view: 1 },
  { fieldname: "date_of_birth", fieldtype: "Date", label: "Date of Birth" },
  { fieldname: "age", fieldtype: "Int", label: "Age" },
  { fieldname: "cb_person", fieldtype: "Column Break" },
  { fieldname: "phone", fieldtype: "Data", label: "Phone" },
  { fieldname: "email", fieldtype: "Data", label: "Email" },
  { fieldname: "address", fieldtype: "Small Text", label: "Address" },
  { fieldname: "concern", fieldtype: "Small Text", label: "Health Concern" },
  { fieldname: "sb_progress", fieldtype: "Section Break", label: "Progress" },
  { fieldname: "sent_at", fieldtype: "Datetime", label: "Sent to Interns At", read_only: 1 },
  { fieldname: "sent_by", fieldtype: "Data", label: "Sent By", read_only: 1 },
  { fieldname: "cb_progress", fieldtype: "Column Break" },
  { fieldname: "completed_at", fieldtype: "Datetime", label: "Completed At", read_only: 1 },
  { fieldname: "completed_by", fieldtype: "Data", label: "Completed By", read_only: 1 },
  { fieldname: "rescheduled_from", fieldtype: "Date", label: "Cancelled On, Moved From", read_only: 1 },
  { fieldname: "rescheduled_by", fieldtype: "Data", label: "Cancelled By", read_only: 1 },
  { fieldname: "rescheduled_notice_at", fieldtype: "Datetime", label: "Patient Emailed At", read_only: 1 },
];

async function ensureForm(): Promise<void> {
  if (await getDoc("DocType", DOCTYPE)) return;
  try {
    await createDoc("DocType", {
      doctype: "DocType", name: DOCTYPE, module: "Healthcare", custom: 1,
      autoname: "field:slot", title_field: "full_name", track_changes: 1,
      sort_field: "creation", sort_order: "DESC",
      fields: FIELDS,
      permissions: [{ role: "System Manager", read: 1, write: 1, create: 1, delete: 1, report: 1, export: 1 }],
    });
  } catch (e) {
    // Another server made it at the same moment.
    if (!(await getDoc("DocType", DOCTYPE))) throw e;
  }
}

/** Looked at once for as long as this server runs; again after a failure. */
let form: Promise<void> | null = null;
const formReady = () => (form ??= ensureForm().catch((e) => { form = null; throw e; }));

async function takenSlots(kind: ConsultationKind, from: string): Promise<Taken[]> {
  const rows = await getList(DOCTYPE, {
    filters: [["consult_date", ">=", from], ["consultation_type", "=", CONSULTATION_KINDS[kind].type]],
    // All fields: reception adds "rescheduled_from" when it first cancels a day.
    fields: ["*"],
    limit: 100,
  });
  return rows.map((r) => ({
    name: String(r.name),
    day: String(r.consult_date).slice(0, 10),
    completed: r.status === "Completed",
    movedFrom: r.rescheduled_from ? String(r.rescheduled_from).slice(0, 10) : undefined,
  }));
}

export async function currentAvailability(kind: ConsultationKind): Promise<Availability> {
  await formReady();
  const today = indiaDay();
  return availability(kind, await takenSlots(kind, today), today);
}

export type Booking =
  | { ok: true; reference: string; day: string }
  | { ok: false; reason: "full" | "again"; availability: Availability };

/** Books `day`, the one the person was shown. Never another day without them seeing it first. */
export async function book(kind: ConsultationKind, day: string, f: ConsultationForm): Promise<Booking> {
  await formReady();
  const today = indiaDay();
  const phone = f.phone.replace(/[\s-]/g, "");
  const full_name = f.name.trim();
  const same = await getList(DOCTYPE, {
    filters: [["consult_date", "=", day], ["consultation_type", "=", CONSULTATION_KINDS[kind].type], ["phone", "=", phone], ["full_name", "=", full_name]],
    limit: 1,
  });
  if (same.length) return { ok: false, reason: "again", availability: availability(kind, await takenSlots(kind, today), today) };

  // Each turn, a slot is ours, or somebody else took it, or Frappe is failing.
  for (;;) {
    const taken = await takenSlots(kind, today);
    const now = availability(kind, taken, today);
    if (now.open !== day) return { ok: false, reason: "full", availability: now };
    const slot = freeSlots(kind, taken, day)[0];
    try {
      await createDoc(DOCTYPE, {
        slot, consultation_type: CONSULTATION_KINDS[kind].type, consult_date: day, status: "New",
        full_name, date_of_birth: f.dob, age: ageOn(f.dob, today), phone,
        email: f.email.trim(), address: f.address.trim(), concern: f.concern.trim(),
      });
      return { ok: true, reference: slot, day };
    } catch (e) {
      const held = await getDoc(DOCTYPE, slot);
      if (!held) throw e;
      // Saved, though the answer never reached us.
      if (held.full_name === full_name && held.phone === phone) return { ok: true, reference: slot, day };
    }
  }
}

/* The ticket lets the person who made a booking, and nobody else, add files to it for a while. */

const TICKET_SECONDS = 2 * 3600;

function mac(data: string): string {
  const secret = process.env.SESSION_SECRET || process.env.ERPNEXT_API_SECRET;
  if (!secret) throw new Error("No SESSION_SECRET (or ERPNEXT_API_SECRET) configured");
  const key = createHash("sha256").update(`ag-consultation:${secret}`).digest();
  return createHmac("sha256", key).update(data).digest("base64url");
}

export function ticketFor(reference: string, now: number = Date.now()): string {
  const data = `${reference}.${Math.floor(now / 1000) + TICKET_SECONDS}`;
  return `${data}.${mac(data)}`;
}

/** The booking a ticket is for, or null. */
export function readTicket(ticket: string, now: number = Date.now()): string | null {
  const [reference, exp, sig] = ticket.split(".");
  if (!reference || !exp || !sig) return null;
  const want = Buffer.from(mac(`${reference}.${exp}`));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return Number(exp) * 1000 > now ? reference : null;
}

/** False when the booking has all the files it may have. */
export async function addFile(reference: string, name: string, kind: { ext: string; mime: string }, bytes: Uint8Array): Promise<boolean> {
  const held = await getList("File", {
    filters: [["attached_to_doctype", "=", DOCTYPE], ["attached_to_name", "=", reference]],
    limit: MAX_FILES,
  });
  if (held.length >= MAX_FILES) return false;
  await uploadFile({ name: storedName(name, kind.ext), mime: kind.mime, bytes, doctype: DOCTYPE, docname: reference });
  return true;
}
