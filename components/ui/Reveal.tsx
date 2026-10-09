"use client";

import { motion, useInView, type Variants } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { onGlidingChange } from "@/lib/smoothScroll";

const EASE = [0.22, 1, 0.36, 1] as const;

const item: Variants = {
  hidden: { opacity: 0, y: 22 },
  // Painted but effectively invisible, so the GPU compiles the content's
  // shaders before the visible fade-up starts (see GlideAwareStagger).
  primed: { opacity: 0.01, y: 22, transition: { duration: 0 } },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE },
  },
};

const containerVariants: Variants = {
  hidden: {},
  primed: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

// A frame interval longer than this means the GPU stalled (e.g. compiling
// shaders for content it hasn't drawn before).
const STALL_MS = 40;

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={item}
      transition={{ duration: 0.55, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/**
 * A stagger that waits for any in-flight scroll glide to land, paints its
 * children once at ~0 opacity, and starts the visible fade-up only after a few
 * calm frames. On a cold browser cache, the first paint of rich content (the
 * warroom's photo card) compiles GPU shaders and stalls every frame for
 * ~50–150ms; this keeps that stall on a still screen instead of mid-glide or
 * inside the fade.
 */
function GlideAwareStagger({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [gliding, setGliding] = useState(false);
  const [stage, setStage] = useState<"hidden" | "primed" | "show">("hidden");

  useEffect(() => onGlidingChange(setGliding), []);

  useEffect(() => {
    if (stage !== "hidden" || !inView) return;
    if (!gliding) {
      setStage("primed");
      return;
    }
    // Never strand the content if a glide somehow doesn't report landing.
    const t = window.setTimeout(() => setStage("primed"), 1500);
    return () => window.clearTimeout(t);
  }, [inView, gliding, stage]);

  useEffect(() => {
    if (stage !== "primed") return;
    let id = 0;
    let last = performance.now();
    const start = last;
    let calm = 0;
    const tick = (t: number) => {
      calm = t - last < STALL_MS ? calm + 1 : 0;
      last = t;
      if (calm >= 3 || t - start > 500) setStage("show");
      else id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [stage]);

  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate={stage}
      variants={containerVariants}
    >
      {children}
    </motion.div>
  );
}

export function RevealStagger({
  children,
  className,
  holdDuringGlide = false,
}: {
  children: ReactNode;
  className?: string;
  /** Hold the reveal while a scroll glide is in flight (see GlideAwareStagger). */
  holdDuringGlide?: boolean;
}) {
  if (holdDuringGlide)
    return <GlideAwareStagger className={className}>{children}</GlideAwareStagger>;
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={containerVariants}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div className={className} variants={item}>
      {children}
    </motion.div>
  );
}
