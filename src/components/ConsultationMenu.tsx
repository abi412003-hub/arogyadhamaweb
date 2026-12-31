"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronRight, HeartHandshake, Stethoscope, Video } from "lucide-react";
import { Link, useLocation } from "@/lib/router-compat";

export const CONSULTATION_LINKS = [
  { to: "/online-consultation/didi", title: "Didi Consultation", sub: "Yoga and lifestyle guidance", icon: HeartHandshake },
  { to: "/online-consultation/doctor", title: "Doctor's Consultation", sub: "Speak with our doctors", icon: Stethoscope },
];

/** The header's "Online Tele Consultation" button and its two choices. */
export default function ConsultationMenu({ transparent }: { transparent: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Online tele consultation"
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2.5 font-body text-sm font-semibold whitespace-nowrap transition-colors ${
          transparent ? "border-cream/50 text-cream hover:bg-white/10" : "border-maroon/25 text-maroon hover:bg-maroon/5"
        }`}
      >
        <Video size={18} className="hidden sm:block" />
        <span className="text-left text-[11px] leading-[1.2] sm:text-xs sm:leading-[1.2] lg:hidden xl:inline">
          Online Tele
          <br />
          Consultation
        </span>
        <ChevronDown size={14} className={`hidden sm:block lg:hidden xl:block transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-3 w-[calc(100vw-2rem)] max-w-[300px] -mr-12 sm:mr-0 bg-white rounded-2xl shadow-card-hover border border-maroon/10 p-2.5 z-50"
          >
            <p className="px-3 pt-1.5 pb-2 font-body text-xs font-semibold text-sage">Online Tele Consultation</p>
            {CONSULTATION_LINKS.map(({ to, title, sub, icon: Icon }) => (
              <Link key={to} to={to} role="menuitem" className="group flex items-center gap-3 rounded-xl p-3 hover:bg-maroon/5 transition-colors">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-maroon text-cream">
                  <Icon size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-body font-bold text-forest">{title}</span>
                  <span className="block font-body text-xs text-forest/65">{sub}</span>
                </span>
                <ChevronRight size={16} className="text-forest/30 group-hover:text-maroon" />
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
