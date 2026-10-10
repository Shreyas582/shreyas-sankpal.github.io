import type Lenis from "lenis";

// Holds the live Lenis instance created by SmoothScrollProvider so other
// client components (e.g. the home scene's snap-to-warroom) can drive scroll
// through Lenis instead of fighting it with native scrollTo.
let instance: Lenis | null = null;

export function setLenis(l: Lenis | null) {
  instance = l;
}

export function getLenis(): Lenis | null {
  return instance;
}

// Whether a programmatic Lenis glide (the home scene's snap to the warroom) is
// in flight. Reveals can hold until it lands: first-painting new content can
// stall the GPU while it compiles shaders, which would visibly hitch the glide.
type GlideListener = (gliding: boolean) => void;

let gliding = false;
const glideListeners = new Set<GlideListener>();

export function setGliding(next: boolean) {
  if (next === gliding) return;
  gliding = next;
  glideListeners.forEach((l) => l(next));
}

export function isGliding(): boolean {
  return gliding;
}

/** Subscribe to glide changes; the listener is also called once immediately. */
export function onGlidingChange(listener: GlideListener): () => void {
  glideListeners.add(listener);
  listener(gliding);
  return () => {
    glideListeners.delete(listener);
  };
}
