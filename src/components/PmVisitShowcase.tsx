"use client";
import { useEffect, useRef, useState } from "react";
import { PM_VISIT_2026 } from "@/lib/pm-visit-2026";

// Time each photo stays on screen before sliding to the next.
const SLIDE_INTERVAL_MS = 2000;
const SLIDE_TRANSITION_MS = 700;
const FADE_MS = 700;

const COUNT = PM_VISIT_2026.length;

// Fades every edge of a photo over its outer 7%, so where the photo doesn't
// fill the hero box it blends into the gradient fill instead of a hard line.
const PHOTO_EDGE_MASK =
  "linear-gradient(to right, transparent 0%, #000 7%, #000 93%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 7%, #000 93%, transparent 100%)";

interface Props {
  /** True while the hero is in its photo phase (after the video has ended). */
  active: boolean;
  /** Render the <img> tags (deferred so the photos don't compete with the video at load). */
  loadPhotos: boolean;
  /** Called once the last photo has been shown for its full 2 s. */
  onDone: () => void;
}

/**
 * Layer inside the hero video box: the Hon'ble Prime Minister's 2026 visit to
 * Prashanti Kutiram. When `active`, it fades in over the (finished) video and
 * slides through the photos, 2 s each, with no controls, then calls `onDone`
 * so the hero can restart the video. Photos are contained (never cropped) on
 * a maroon gradient.
 */
export default function PmVisitShowcase({ active, loadPhotos, onDone }: Props) {
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!active) {
      // Rewind to photo 1 once the layer has faded out, ready for the next cycle.
      const t = window.setTimeout(() => {
        setAnimate(false);
        setIndex(0);
      }, FADE_MS);
      return () => window.clearTimeout(t);
    }
    setAnimate(true);
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      if (i >= COUNT) {
        window.clearInterval(id);
        onDoneRef.current();
      } else {
        setIndex(i);
      }
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [active]);

  const showImages = loadPhotos || active;

  return (
    <div
      role="region"
      aria-label="Hon'ble Prime Minister Shri Narendra Modi at Prashanti Kutiram, 2026"
      aria-hidden={!active}
      data-pm-visit={active ? "active" : "idle"}
      className={`absolute inset-0 overflow-hidden ${active ? "" : "pointer-events-none"}`}
      style={{
        opacity: active ? 1 : 0,
        transition: `opacity ${FADE_MS}ms ease`,
        background:
          "linear-gradient(135deg, hsl(var(--maroon-dark)) 0%, hsl(var(--maroon)) 55%, hsl(345 35% 20%) 100%)",
      }}
    >
      {showImages && (
        <>
          {/* Fill for the bands the photo can't cover: a blurred copy of the
              current photo, toned into the site's maroon by the gradient above it */}
          {PM_VISIT_2026.map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`bg-${p.src}`}
              src={p.src}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-700"
              style={{
                filter: "blur(28px) saturate(1.1)",
                transform: "scale(1.15)",
                opacity: i === index ? 0.6 : 0,
              }}
            />
          ))}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, transparent 40%, hsl(var(--maroon-dark) / 0.65) 100%), linear-gradient(135deg, hsl(var(--maroon-dark) / 0.55) 0%, hsl(var(--maroon) / 0.35) 55%, hsl(345 35% 20% / 0.55) 100%)",
            }}
          />

          {/* Sliding strip */}
          <div
            className="absolute inset-0 flex"
            style={{
              transform: `translateX(-${index * 100}%)`,
              transition: animate
                ? `transform ${SLIDE_TRANSITION_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`
                : "none",
            }}
          >
            {PM_VISIT_2026.map((p) => (
              // The slide is a size container so the photo can take the largest
              // size that fits the hero box (full height or full width), uncropped.
              // On phones the short landscape photo sits between navbar and caption.
              <div
                key={p.src}
                className="w-full h-full flex-shrink-0 flex items-center justify-center pt-20 pb-24 md:p-0"
                style={{ containerType: "size" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.src}
                  alt={p.caption}
                  width={p.width}
                  height={p.height}
                  className="block max-w-none"
                  style={{
                    aspectRatio: `${p.width} / ${p.height}`,
                    width: `min(100cqw, calc(100cqh * ${(p.width / p.height).toFixed(4)}))`,
                    height: "auto",
                    // Soft edges so the photo melts into the gradient fill.
                    maskImage: PHOTO_EDGE_MASK,
                    WebkitMaskImage: PHOTO_EDGE_MASK,
                    maskComposite: "intersect",
                    WebkitMaskComposite: "source-in",
                  }}
                />
              </div>
            ))}
          </div>
        </>
      )}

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
        <p
          className="font-display text-cream leading-tight mt-1.5"
          style={{ fontSize: "clamp(1.05rem, 2.6vw, 1.75rem)" }}
        >
          Hon&apos;ble Prime Minister{" "}
          <em className="not-italic text-gold">Shri Narendra Modi</em> at Prashanti Kutiram
        </p>
        <p className="font-body text-cream/70 text-xs sm:text-sm mt-1.5 max-w-3xl mx-auto line-clamp-2 min-h-[2.5em]">
          {PM_VISIT_2026[index].caption.replace(/^2026 – /, "")}
        </p>
        {/* Position indicator (not clickable) */}
        <div className="flex items-center justify-center gap-2 mt-3" aria-hidden="true">
          {PM_VISIT_2026.map((p, i) => (
            <span
              key={`dot-${p.src}`}
              className="h-1.5 rounded-full transition-all duration-500"
              style={{
                width: i === index ? 22 : 6,
                background: i === index ? "hsl(var(--gold))" : "hsl(var(--cream) / 0.4)",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
