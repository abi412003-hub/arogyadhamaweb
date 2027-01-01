"use client";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CalendarCheck, CalendarX, CheckCircle2, ChevronRight, FileText, Loader2, RotateCcw, Send, Upload, X } from "lucide-react";
import Layout from "@/components/Layout";
import { Link } from "@/lib/router-compat";
import {
  CONSULTATION_KINDS, FILE_ACCEPT, MAX_FILES, MAX_FILE_BYTES, ageOn, formErrors, longDay,
  type Availability, type ConsultationForm, type ConsultationKind,
} from "@/lib/consultation-rules";

const PHONE = "997-287-1777";
const NO_ANSWER = `We could not reach the hospital's system. Please try again, or call ${PHONE}.`;

const INTRO: Record<ConsultationKind, string> = {
  didi: "Speak with Dr. Nagarathna (Didi) online for guidance on yoga, lifestyle and well-being.",
  doctor: "Speak with an Arogyadhama doctor online about your health condition.",
};

interface PickedFile {
  id: number;
  file: File;
  state: "ready" | "sending" | "sent" | "failed";
  error?: string;
}

const sizeText = (n: number) => (n < 1_000_000 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1_000_000).toFixed(1)} MB`);
const allowed = (name: string) => FILE_ACCEPT.split(",").some((ext) => name.toLowerCase().endsWith(ext));

/** A phone photo is often over the limit; a report stays readable at 2400 px. */
async function shrunk(file: File): Promise<File> {
  if (!/^image\//.test(file.type) || file.size < 1_500_000) return file;
  try {
    const picture = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.[^.]*$/, ".jpg"), { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

async function sendFile(ticket: string, file: File): Promise<string | undefined> {
  const body = new FormData();
  body.append("ticket", ticket);
  body.append("file", file);
  try {
    const res = await fetch("/api/consultations/files", { method: "POST", body });
    if (res.ok) return undefined;
    return ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "The file could not be sent.";
  } catch {
    return "The file could not be sent. Please check your connection.";
  }
}

export default function OnlineConsultation({ kind }: { kind: ConsultationKind }) {
  const { title } = CONSULTATION_KINDS[kind];
  const other: ConsultationKind = kind === "didi" ? "doctor" : "didi";
  return (
    <Layout>
      <section
        className="relative pt-28 md:pt-36 pb-12 overflow-hidden"
        style={{ background: "linear-gradient(135deg, hsl(var(--maroon-dark)) 0%, hsl(var(--maroon)) 100%)" }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <nav className="flex items-center gap-1.5 font-body text-xs text-cream/60 mb-5">
            <Link to="/" className="hover:text-gold transition-colors">Home</Link>
            <ChevronRight size={12} />
            <span className="text-cream/90">Online Tele Consultation</span>
          </nav>
          <h1 className="font-display text-cream font-bold text-4xl md:text-5xl leading-tight">{title}</h1>
          <p className="font-body text-cream/75 mt-4 max-w-xl leading-relaxed">{INTRO[kind]}</p>
        </div>
      </section>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <Registration key={kind} kind={kind} />
        <p className="mt-6 text-center font-body text-sm text-forest/70">
          Looking for {CONSULTATION_KINDS[other].title}?{" "}
          <Link to={`/online-consultation/${other}`} className="font-semibold text-maroon underline underline-offset-4 hover:text-gold">
            Register here
          </Link>
        </p>
      </div>
    </Layout>
  );
}

function Registration({ kind }: { kind: ConsultationKind }) {
  const { title } = CONSULTATION_KINDS[kind];
  const [days, setDays] = useState<Availability | null>(null);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState<ConsultationForm>({ name: "", dob: "", phone: "", email: "", address: "", concern: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof ConsultationForm, string>>>({});
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [fileNote, setFileNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [booked, setBooked] = useState<{ reference: string; day: string; ticket: string } | null>(null);
  const trap = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const res = await fetch(`/api/consultations?kind=${kind}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDays(data as Availability);
    } catch {
      setLoadError(NO_ANSWER);
    }
  }, [kind]);
  useEffect(() => void load(), [load]);

  const set = (key: keyof ConsultationForm, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  async function pick(list: FileList | null) {
    const chosen = Array.from(list ?? []);
    if (picker.current) picker.current.value = "";
    const notes: string[] = [];
    const good: PickedFile[] = [];
    for (const original of chosen) {
      if (files.length + good.length >= MAX_FILES) {
        notes.push(`At most ${MAX_FILES} files can be added.`);
        break;
      }
      if (!allowed(original.name)) {
        notes.push(`${original.name}: only PDF, photo and Word files can be added.`);
        continue;
      }
      const file = await shrunk(original);
      if (file.size > MAX_FILE_BYTES) notes.push(`${original.name} is larger than 4 MB.`);
      else good.push({ id: nextId.current++, file, state: "ready" });
    }
    setFiles((f) => [...f, ...good].slice(0, MAX_FILES));
    setFileNote(notes.join(" "));
  }

  const mark = (id: number, patch: Partial<PickedFile>) => setFiles((f) => f.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  async function sendFiles(ticket: string, list: PickedFile[]) {
    for (const f of list) {
      mark(f.id, { state: "sending", error: undefined });
      const error = await sendFile(ticket, f.file);
      mark(f.id, error ? { state: "failed", error } : { state: "sent" });
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!days?.open || busy) return;
    const found = formErrors(form, days.today);
    setErrors(found);
    setProblem("");
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`consult-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, kind, day: days.open, website: trap.current?.value ?? "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.availability) setDays(data.availability as Availability);
        if (data.errors) setErrors(data.errors);
        setProblem(data.error || NO_ANSWER);
        return;
      }
      setBooked(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
      await sendFiles(data.ticket, files);
    } catch {
      setProblem(NO_ANSWER);
    } finally {
      setBusy(false);
    }
  }

  if (booked) {
    const failed = files.filter((f) => f.state === "failed");
    return (
      <Panel>
        <div className="text-center" role="status">
          <CheckCircle2 size={48} className="text-gold mx-auto mb-4" />
          <h2 className="font-display font-bold text-forest text-2xl">You are registered</h2>
          <p className="font-body text-forest/75 mt-3 max-w-lg mx-auto leading-relaxed">
            Your {CONSULTATION_KINDS[kind].title} is registered for <strong>{longDay(booked.day)}</strong>. Our team will contact you on {form.phone}.
          </p>
          <p className="font-body text-sm text-sage mt-3">
            Reference: <span className="font-semibold text-forest">{booked.reference}</span>
          </p>
        </div>
        {files.length > 0 && (
          <div className="mt-8">
            <h3 className="font-body text-sm font-semibold text-forest mb-2">Your files</h3>
            <FileList files={files} />
            {!busy && failed.length > 0 && (
              <button
                type="button"
                onClick={async () => {
                  setBusy(true);
                  await sendFiles(booked.ticket, failed);
                  setBusy(false);
                }}
                className="mt-3 inline-flex items-center gap-2 rounded-xl border border-maroon/25 px-4 py-2.5 font-body text-sm font-semibold text-maroon hover:bg-maroon/5"
              >
                <RotateCcw size={15} /> Send the missing files again
              </button>
            )}
          </div>
        )}
      </Panel>
    );
  }

  if (!days) {
    return (
      <Panel>
        <div className="py-10 text-center font-body text-forest/70" role="status">
          {loadError ? (
            <>
              <p>{loadError}</p>
              <button type="button" onClick={() => void load()} className="mt-4 rounded-xl bg-maroon px-5 py-2.5 text-sm font-semibold text-cream">
                Try again
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-2"><Loader2 size={18} className="animate-spin" /> Checking today's availability…</span>
          )}
        </div>
      </Panel>
    );
  }

  if (!days.open) {
    return (
      <Panel>
        <div className="py-8 text-center">
          <CalendarX size={44} className="text-maroon mx-auto mb-4" />
          <h2 className="font-display font-bold text-forest text-2xl">
            {days.cancelled ? "Today's consultations are cancelled" : days.waiting ? "Fully booked for today" : "Fully booked for today and tomorrow"}
          </h2>
          <p className="font-body text-forest/75 mt-3 max-w-lg mx-auto leading-relaxed">
            {days.cancelled
              ? `The ${title} is not available today, ${longDay(days.today)}. Patients already registered have been moved to ${longDay(days.tomorrow)} and informed by email. Please check again tomorrow for a place.`
              : days.waiting
                ? `All places for the ${title} on ${longDay(days.today)} have been taken. Registration for ${longDay(days.tomorrow)} opens once today's consultations are completed. Please check again later.`
                : `All places for the ${title} on ${longDay(days.today)} and ${longDay(days.tomorrow)} have been taken. Registration opens again tomorrow.`}{" "}
            For help before then, please call{" "}
            <a href="tel:+919972871777" className="font-semibold text-maroon whitespace-nowrap">{PHONE}</a>.
          </p>
        </div>
      </Panel>
    );
  }

  const age = ageOn(form.dob, days.today);
  return (
    <>
      <div
        role="status"
        className={`mb-6 flex items-start gap-4 rounded-2xl border p-5 ${days.todayFull ? "border-gold/50 bg-gold-pale/50" : "border-maroon/10 bg-white"}`}
      >
        {days.todayFull ? <CalendarX size={24} className="text-maroon shrink-0 mt-0.5" /> : <CalendarCheck size={24} className="text-maroon shrink-0 mt-0.5" />}
        <div className="font-body text-forest">
          {days.todayFull ? (
            <>
              <p className="font-semibold">{CONSULTATION_KINDS[kind].title}: all places for today, {longDay(days.today)}, are booked.</p>
              <p className="mt-1 text-sm text-forest/75">
                You may register for tomorrow, <strong>{longDay(days.tomorrow)}</strong>, using the form below.
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">Registration is open for today, {longDay(days.today)}.</p>
              <p className="mt-1 text-sm text-forest/75">Places are limited each day.</p>
            </>
          )}
        </div>
      </div>

      <Panel>
        <h2 className="font-display font-bold text-forest text-2xl mb-6">Patient details</h2>
        <form onSubmit={submit} noValidate className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <Field id="name" label="Full Name" error={errors.name} required>
                {(p) => <input {...p} type="text" autoComplete="name" maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} />}
              </Field>
            </div>
            <Field id="dob" label="Date of Birth" error={errors.dob} required>
              {(p) => <input {...p} type="date" autoComplete="bday" max={days.today} value={form.dob} onChange={(e) => set("dob", e.target.value)} />}
            </Field>
            <Field id="age" label="Age">
              {(p) => <input {...p} className={`${p.className} bg-cream/60`} type="text" readOnly tabIndex={-1} value={age === null ? "" : `${age} ${age === 1 ? "year" : "years"}`} placeholder="Filled in from the date of birth" />}
            </Field>
            <Field id="phone" label="Phone Number" error={errors.phone} required>
              {(p) => <input {...p} type="tel" inputMode="tel" autoComplete="tel" maxLength={18} value={form.phone} onChange={(e) => set("phone", e.target.value.replace(/[^\d+\s-]/g, ""))} />}
            </Field>
            <Field id="email" label="Email Address" error={errors.email} required>
              {(p) => <input {...p} type="email" autoComplete="email" maxLength={140} value={form.email} onChange={(e) => set("email", e.target.value)} />}
            </Field>
            <div className="sm:col-span-2">
              <Field id="address" label="Address" error={errors.address} required>
                {(p) => <textarea {...p} rows={3} autoComplete="street-address" maxLength={500} value={form.address} onChange={(e) => set("address", e.target.value)} />}
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field id="concern" label="Health Concern (optional)" error={errors.concern}>
                {(p) => <textarea {...p} rows={3} maxLength={1000} value={form.concern} onChange={(e) => set("concern", e.target.value)} />}
              </Field>
            </div>
          </div>

          <div>
            <p className={LABEL}>Reports and documents (optional)</p>
            <button
              type="button"
              onClick={() => picker.current?.click()}
              className="flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-maroon/20 px-4 py-6 font-body text-forest hover:border-gold hover:bg-gold-pale/30 transition-colors"
            >
              <Upload size={22} className="text-maroon" />
              <span className="text-sm font-semibold">Choose files</span>
              <span className="text-xs text-forest/65">PDF, photos or Word files, up to {MAX_FILES} files of 4 MB each</span>
            </button>
            <input ref={picker} type="file" multiple accept={FILE_ACCEPT} className="hidden" aria-label="Choose files" onChange={(e) => void pick(e.target.files)} />
            {fileNote && <p role="alert" className="mt-2 font-body text-xs text-red-600">{fileNote}</p>}
            {files.length > 0 && (
              <div className="mt-3">
                <FileList files={files} onRemove={busy ? undefined : (id) => setFiles((f) => f.filter((x) => x.id !== id))} />
              </div>
            )}
          </div>

          <input ref={trap} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px" />

          {problem && <p role="alert" className="font-body text-sm text-red-700 rounded-xl border border-red-200 bg-red-50 px-4 py-3">{problem}</p>}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-maroon px-7 py-3.5 font-body text-sm font-semibold text-cream transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
              {busy ? "Submitting…" : days.todayFull ? "Submit for tomorrow" : "Submit"}
            </button>
            <p className="font-body text-xs text-forest/65">Your details and files are seen only by the Arogyadhama team.</p>
          </div>
        </form>
      </Panel>
    </>
  );
}

const LABEL = "font-body text-sm font-semibold text-forest block mb-1.5";

function Panel({ children }: { children: ReactNode }) {
  return <div className="relative bg-white rounded-3xl border border-border shadow-card p-6 sm:p-8">{children}</div>;
}

interface ControlProps {
  id: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
  "aria-required"?: boolean;
}

function Field({ id, label, error, required, children }: { id: string; label: string; error?: string; required?: boolean; children: (p: ControlProps) => ReactNode }) {
  const note = useId();
  return (
    <div>
      <label htmlFor={`consult-${id}`} className={LABEL}>
        {label}
        {required && <span className="text-red-600" aria-hidden="true"> *</span>}
      </label>
      {children({
        id: `consult-${id}`,
        className: `w-full px-4 py-3 rounded-xl border font-body text-sm text-forest outline-none transition-colors ${error ? "border-red-400 bg-red-50" : "border-border bg-white focus:border-gold"}`,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? note : undefined,
        "aria-required": required || undefined,
      })}
      {error && <p id={note} className="font-body text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

function FileList({ files, onRemove }: { files: PickedFile[]; onRemove?: (id: number) => void }) {
  return (
    <ul className="space-y-2">
      {files.map((f) => (
        <li key={f.id} className="flex items-center gap-3 rounded-xl border border-border px-4 py-2.5 font-body text-sm text-forest">
          <FileText size={17} className="text-maroon shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate">{f.file.name}</span>
            {f.error && <span className="block text-xs text-red-600">{f.error}</span>}
          </span>
          <span className="shrink-0 text-xs text-forest/60">
            {f.state === "ready" ? sizeText(f.file.size) : f.state === "sending" ? "Sending…" : f.state === "sent" ? "Received" : "Not sent"}
          </span>
          {onRemove && (
            <button type="button" onClick={() => onRemove(f.id)} aria-label={`Remove ${f.file.name}`} className="shrink-0 rounded-lg p-1.5 text-forest/50 hover:bg-maroon/5 hover:text-maroon">
              <X size={16} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
