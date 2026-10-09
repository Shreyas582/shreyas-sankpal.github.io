// Lets the home scroll scene tell GlobeScene when the globe has fully faded
// out, so it can park the WebGL render loop. The pinned section keeps the
// canvas "on-screen" for its whole scroll track, so GlobeScene's own
// IntersectionObserver can't tell that nothing it draws is visible anymore.
type Listener = (faded: boolean) => void;

let faded = false;
const listeners = new Set<Listener>();

export function setGlobeFaded(next: boolean) {
  if (next === faded) return;
  faded = next;
  listeners.forEach((l) => l(next));
}

/** Subscribe to fade changes; the listener is also called once immediately. */
export function onGlobeFaded(listener: Listener): () => void {
  listeners.add(listener);
  listener(faded);
  return () => {
    listeners.delete(listener);
  };
}
