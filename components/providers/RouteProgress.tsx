"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

// Mirrors the internal-link test in ViewTransitions so the bar starts on exactly
// the clicks that trigger a client navigation — nothing more. Kept self-contained
// (rather than shared) so the loader keeps working even if VT is unsupported and
// that provider early-returns.
function isInternalNav(a: HTMLAnchorElement): boolean {
  if (a.target && a.target !== "" && a.target !== "_self") return false;
  if (a.hasAttribute("download")) return false;
  if (a.dataset.noTransition === "true") return false;
  const href = a.getAttribute("href");
  if (!href) return false;
  if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
  if (a.origin !== window.location.origin) return false;
  if (a.pathname === window.location.pathname) return false; // same page → no nav
  return true;
}

/**
 * A thin terminal-green scan bar pinned to the top edge. It appears the instant
 * an internal link is clicked (so the click never feels dropped), trickles toward
 * 90% while the next route's chunk/RSC payload loads, then snaps to 100% and
 * fades once the committed pathname changes.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);

  const active = useRef(false);
  const trickle = useRef<number | null>(null);
  const timers = useRef<number[]>([]);

  const clearAll = useCallback(() => {
    if (trickle.current !== null) {
      window.clearInterval(trickle.current);
      trickle.current = null;
    }
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const start = useCallback(() => {
    if (active.current) return;
    active.current = true;
    clearAll();
    setVisible(true);
    setWidth(8);
    // Ease toward 90% with diminishing steps — never reaching it until the route
    // actually commits, so the bar always has somewhere left to go.
    trickle.current = window.setInterval(() => {
      setWidth((w) => (w >= 90 ? w : Math.min(90, w + Math.max(0.6, (90 - w) * 0.09))));
    }, 240);
  }, [clearAll]);

  const finish = useCallback(() => {
    if (!active.current) return;
    active.current = false;
    clearAll();
    setWidth(100);
    timers.current.push(window.setTimeout(() => setVisible(false), 240));
    // Reset width only after it has faded, so it never visibly retracts.
    timers.current.push(window.setTimeout(() => setWidth(0), 480));
  }, [clearAll]);

  // Start on the capturing phase so we see the click before any handler that
  // stops propagation. We never preventDefault — navigation proceeds as usual.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement | null)?.closest?.("a");
      if (!anchor || !isInternalNav(anchor as HTMLAnchorElement)) return;
      start();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [start]);

  // Any change to the committed pathname means the new route is on screen —
  // complete the bar. Skips the initial mount.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    finish();
  }, [pathname, finish]);

  // Safety net: never let the bar hang if a navigation is cancelled.
  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(finish, 8000);
    return () => window.clearTimeout(t);
  }, [visible, finish]);

  useEffect(() => clearAll, [clearAll]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[1000] h-0.5">
      <div
        className="relative h-full bg-primary transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${width}%`,
          opacity: visible ? 1 : 0,
          boxShadow: "0 0 8px var(--color-primary), 0 0 14px var(--color-primary-glow)",
        }}
      >
        {/* leading scan head — a brighter glowing tip */}
        <span
          className="absolute right-0 top-0 h-full w-16"
          style={{
            background: "linear-gradient(90deg, transparent, var(--color-primary))",
            boxShadow: "0 0 12px 1px var(--color-primary)",
          }}
        />
      </div>
    </div>
  );
}
