"use client";
import { useEffect, useState } from "react";
import { Users } from "lucide-react";

// Asked once per page load, however many times the footer is drawn as the visitor moves around.
let asked: Promise<number | null> | null = null;
const visitorsToday = () =>
  (asked ??= fetch("/api/visitors", { method: "POST" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => (typeof data?.today === "number" ? data.today : null))
    .catch(() => null));

export default function VisitorCount() {
  const [today, setToday] = useState<number | null>(null);

  useEffect(() => {
    let shown = true;
    visitorsToday().then((count) => shown && setToday(count));
    return () => {
      shown = false;
    };
  }, []);

  if (today === null) return null;
  return (
    <p className="font-body text-xs text-cream/70 flex items-center gap-1.5">
      <Users size={13} className="text-gold" aria-hidden="true" />
      Visitors today:
      <span className="font-semibold text-gold tabular-nums">{today.toLocaleString("en-IN")}</span>
    </p>
  );
}
