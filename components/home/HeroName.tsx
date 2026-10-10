"use client";

import type { MouseEvent } from "react";
import { ChevronsDown } from "lucide-react";
import { site } from "@/lib/config";
import { getLenis, setGliding } from "@/lib/smoothScroll";

const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

/**
 * Glide through the whole tunnel down to the warroom, so the CTA plays the same
 * scene a reader would scroll through. Without Lenis (reduced motion, or before
 * it boots) the plain #warroom anchor jump is left to happen instead.
 */
function enterWarroom(e: MouseEvent<HTMLAnchorElement>) {
  const lenis = getLenis();
  const warroom = document.getElementById("warroom");
  if (!lenis || !warroom) return;
  e.preventDefault();
  // Marking the glide as in flight keeps the tunnel's snap-to-warroom from
  // cutting in with its own 1s glide when it's passed, and holds the warroom's
  // reveals until arrival. Same 2px landing offset as that snap, so the
  // snap-back-up still fires when the reader scrolls up out of the warroom.
  setGliding(true);
  lenis.scrollTo(warroom, {
    offset: 2,
    duration: 3,
    easing: easeInOutSine,
    lock: true,
    force: true,
    onComplete: () => setGliding(false),
  });
}

export function HeroName() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center text-center">
      <p
        aria-hidden
        data-hero-kicker
        className="mb-4 font-mono text-[11px] uppercase tracking-[0.5em] text-primary glow-text"
      >
        &gt; target acquired
      </p>
      <h1
        className="font-mono text-5xl font-semibold uppercase tracking-[0.2em] text-text glow-text sm:text-6xl md:text-7xl"
        data-hero-name
      >
        {site.name}
      </h1>
      <p
        data-hero-subtitle
        className="mt-4 max-w-xl font-mono text-sm text-text-dim"
      >
        {site.role}
      </p>
      <a
        href="#warroom"
        onClick={enterWarroom}
        data-hero-cta
        className="group pointer-events-auto mt-8 inline-flex items-center gap-2 rounded-sm border border-primary/60 bg-primary/10 px-5 py-2.5 font-mono text-xs uppercase tracking-[0.3em] text-primary glow-text transition-[background-color,box-shadow] hover:bg-primary/20 hover:shadow-glow-md"
      >
        enter warroom
        <ChevronsDown
          className="size-4 transition-transform group-hover:translate-y-0.5"
          aria-hidden
        />
      </a>
    </div>
  );
}
