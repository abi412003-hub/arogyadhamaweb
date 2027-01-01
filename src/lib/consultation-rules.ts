// The rules of an online consultation, shared by the form and the server. Pure: no imports.

/** For each kind: four with Dr. Nagarathna (Didi) and four with a doctor. */
export const CONSULTATIONS_PER_DAY = 4;

export const CONSULTATION_KINDS = {
  didi: { type: "Didi", title: "Consultation with Dr. Nagarathna (Didi)" },
  doctor: { type: "Doctor", title: "Doctor's Consultation" },
} as const;
export type ConsultationKind = keyof typeof CONSULTATION_KINDS;
export const isKind = (v: unknown): v is ConsultationKind => v === "didi" || v === "doctor";

/** Hosting refuses a request over 4.5 MB, and each file is sent in a request of its own. */
export const MAX_FILE_BYTES = 4_000_000;
export const MAX_FILES = 10;
export const FILE_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx";

const DAY_MS = 86_400_000;
/** The day in India, "YYYY-MM-DD". */
export const indiaDay = (now: number = Date.now()): string =>
  new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);
export const nextDay = (day: string): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);

/** Whole years on `today`, or null for a date that can't be a date of birth. */
export function ageOn(dob: string, today: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const t = Date.parse(`${dob}T00:00:00Z`);
  // "2001-02-31" parses in some engines as 3 March; a real date survives the round trip.
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== dob || dob > today) return null;
  const age = Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5) ? 1 : 0);
  return age <= 120 ? age : null;
}

/** "Friday, 1 January 2027" */
export const longDay = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });

export interface Availability {
  today: string;
  tomorrow: string;
  todayFull: boolean;
  /** Reception cancelled today and moved its patients to tomorrow. */
  cancelled: boolean;
  /** Today is full and not every consultation of today is completed yet. */
  waiting: boolean;
  /** The one day that can be booked now: today, tomorrow once today is full and completed, or neither. */
  open: string | null;
}

/** One booking already made. */
export interface Taken {
  name: string;
  day: string;
  completed?: boolean;
  /** The day it was cancelled on, when reception moved it. */
  movedFrom?: string;
}

/** `taken` holds the bookings of this one kind. */
export function availability(kind: ConsultationKind, taken: readonly Taken[], today: string): Availability {
  const tomorrow = nextDay(today);
  const todayFull = freeSlots(kind, taken, today).length === 0;
  const cancelled = taken.some((t) => t.movedFrom === today);
  // Until all of today's are completed the day may still be cancelled, and its patients need tomorrow's places.
  const waiting = !cancelled && todayFull && taken.some((t) => t.day === today && !t.completed);
  const open = cancelled || waiting ? null : !todayFull ? today : freeSlots(kind, taken, tomorrow).length ? tomorrow : null;
  return { today, tomorrow, todayFull, cancelled, waiting, open };
}

/** "OC-2026-12-31-DIDI-1" */
export const slotName = (kind: ConsultationKind, day: string, n: number): string => `OC-${day}-${kind.toUpperCase()}-${n}`;

/** Counted by booking, not only by name: the first ones were named "OC-2026-12-31-1", without a kind. */
export function freeSlots(kind: ConsultationKind, taken: readonly Taken[], day: string): string[] {
  const held = taken.filter((t) => t.day === day);
  const names = new Set(held.map((t) => t.name));
  return Array.from({ length: CONSULTATIONS_PER_DAY }, (_, i) => slotName(kind, day, i + 1))
    .filter((s) => !names.has(s))
    .slice(0, Math.max(0, CONSULTATIONS_PER_DAY - held.length));
}

export interface ConsultationForm {
  name: string;
  dob: string;
  phone: string;
  email: string;
  address: string;
  concern: string;
}

/** What is wrong with each field, by name; empty when the form may be sent. */
export function formErrors(f: ConsultationForm, today: string): Partial<Record<keyof ConsultationForm, string>> {
  const e: Partial<Record<keyof ConsultationForm, string>> = {};
  if (f.name.trim().length < 2 || f.name.length > 120) e.name = "Please enter the patient's full name.";
  if (ageOn(f.dob, today) === null) e.dob = "Please enter a valid date of birth.";
  if (!/^\+?\d{10,15}$/.test(f.phone.replace(/[\s-]/g, ""))) e.phone = "Please enter a valid phone number.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) || f.email.length > 140) e.email = "Please enter a valid email address.";
  if (f.address.trim().length < 5 || f.address.length > 500) e.address = "Please enter the full address.";
  if (f.concern.length > 1000) e.concern = "Please keep this under 1000 characters.";
  return e;
}

const starts = (b: Uint8Array, bytes: number[], at = 0) => bytes.every((v, i) => b[at + i] === v);

/** What the file really is, told from its first bytes; null for anything we don't take. */
export function fileKind(b: Uint8Array): { ext: string; mime: string } | null {
  if (starts(b, [0x25, 0x50, 0x44, 0x46])) return { ext: "pdf", mime: "application/pdf" };
  if (starts(b, [0xff, 0xd8, 0xff])) return { ext: "jpg", mime: "image/jpeg" };
  if (starts(b, [0x89, 0x50, 0x4e, 0x47])) return { ext: "png", mime: "image/png" };
  if (starts(b, [0x52, 0x49, 0x46, 0x46]) && starts(b, [0x57, 0x45, 0x42, 0x50], 8)) return { ext: "webp", mime: "image/webp" };
  if (starts(b, [0xd0, 0xcf, 0x11, 0xe0])) return { ext: "doc", mime: "application/msword" };
  if (starts(b, [0x50, 0x4b, 0x03, 0x04]))
    return { ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
  return null;
}

/** The person's own file name, safe to store, ending in what the file really is. */
export function storedName(name: string, ext: string): string {
  const base = (name.split(/[\\/]/).pop() ?? "").replace(/\.[^.]*$/, "").replace(/[^\w\- ]+/g, "_").trim();
  return `${base.slice(0, 80) || "document"}.${ext}`;
}
