"use client";
import { useEffect, useState } from "react";
import { PM_VISIT_2026 } from "@/lib/pm-visit-2026";

// Time each photo stays on screen before sliding to the next.
const SLIDE_INTERVAL_MS = 2000;
const SLIDE_TRANSITION_MS = 700;

const COUNT = PM_VISIT_2026.length;
// A copy of the first photo at the end lets the strip slide from the last
// photo "forward" to the first one, then snap back to index 0 unseen.
const SLIDES = [...PM_VISIT_2026, PM_VISIT_2026[0]];

/**
 * Full-height photo strip shown right under the hero video: the Hon'ble
 * Prime Minister's 2026 visit to Prashanti Kutiram. Same box as the hero
 * video; photos are contained (never cropped) on a maroon gradient.
 * Slides by itself every 2 s, no controls.
 */
export default function PmVisitShowcase() {
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);

  // Advance every 2 s (skipped when the visitor asks for reduced motion).
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setIndex((i) => Math.min(i + 1, COUNT));
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, []);

  // Once the strip has slid onto the copy of photo 1, jump back to the real one
  // without a transition. A timer (not transitionend) keeps this working in
  // background tabs, where transitions don't run.
  useEffect(() => {
    if (index !== COUNT) return;
    const t = window.setTimeout(() => {
      setAnimate(false);
      setIndex(0);
    }, SLIDE_TRANSITION_MS + 50);
    return () => window.clearTimeout(t);
  }, [index]);

  // Re-enable the transition after the snap has been painted.
  useEffect(() => {
    if (animate) return;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setAnimate(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [animate]);

  const active = index % COUNT;

  return (
    <section
      aria-label="Hon'ble Prime Minister Shri Narendra Modi at Prashanti Kutiram, 2026"
      className="relative h-[62svh] min-h-[420px] md:h-auto md:min-h-screen overflow-hidden"
      style={{
        background:
          "linear-gradient(135deg, hsl(var(--maroon-dark)) 0%, hsl(var(--maroon)) 55%, hsl(345 35% 20%) 100%)",
      }}
    >
      {/* Soft blurred copy of the current photo behind the contained one */}
      {PM_VISIT_2026.map((p, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`bg-${p.src}`}
          src={p.src}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-700"
          style={{
            filter: "blur(36px) saturate(1.1)",
            transform: "scale(1.15)",
            opacity: i === active ? 0.28 : 0,
          }}
        />
      ))}

      {/* Sliding strip */}
      <div
        className="absolute inset-0 flex"
        style={{
          transform: `translateX(-${index * 100}%)`,
          transition: animate ? `transform ${SLIDE_TRANSITION_MS}ms cubic-bezier(0.65, 0, 0.35, 1)` : "none",
        }}
      >
        {SLIDES.map((p, i) => (
          <div
            key={`${p.src}-${i}`}
            className="w-full h-full flex-shrink-0 flex items-center justify-center px-3 sm:px-8 pt-20 md:pt-28 pb-28 md:pb-36"
            aria-hidden={i % COUNT !== active}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.src}
              alt={p.caption}
              loading={i === 0 ? "eager" : "lazy"}
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl shadow-2xl"
            />
          </div>
        ))}
      </div>

      {/* Caption */}
      <div
        className="absolute inset-x-0 bottom-0 pointer-events-none px-5 pb-5 md:pb-8 pt-16 text-center"
        style={{
          background:
            "linear-gradient(to top, hsl(var(--maroon-dark) / 0.92) 0%, hsl(var(--maroon-dark) / 0.55) 55%, transparent 100%)",
        }}
      >
        <span className="font-body text-[10px] sm:text-xs tracking-[0.3em] uppercase text-gold font-semibold">
          Golden Jubilee · 2026
        </span>
        <h2
          className="font-display text-cream leading-tight mt-1.5"
          style={{ fontSize: "clamp(1.05rem, 2.6vw, 1.75rem)" }}
        >
          Hon&apos;ble Prime Minister{" "}
          <em className="not-italic text-gold">Shri Narendra Modi</em> at Prashanti Kutiram
        </h2>
        <p className="font-body text-cream/70 text-xs sm:text-sm mt-1.5 max-w-3xl mx-auto line-clamp-2 min-h-[2.5em]" aria-live="polite">
          {PM_VISIT_2026[active].caption.replace(/^2026 – /, "")}
        </p>
        {/* Position indicator (not clickable) */}
        <div className="flex items-center justify-center gap-2 mt-3" aria-hidden="true">
          {PM_VISIT_2026.map((p, i) => (
            <span
              key={`dot-${p.src}`}
              className="h-1.5 rounded-full transition-all duration-500"
              style={{
                width: i === active ? 22 : 6,
                background: i === active ? "hsl(var(--gold))" : "hsl(var(--cream) / 0.4)",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
