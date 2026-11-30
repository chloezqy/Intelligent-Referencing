import {useEffect, useState} from 'react';

/** How often hand-drawn lines swap to their next jittered copy while boiling. */
export const BOIL_INTERVAL_MS = 160;

/**
 * Cycles 0→1→2 while `active` (and not paused), for drawing one of three jittered copies.
 * Returns -1 when the original, still line should show. Pausing holds the current frame.
 */
export function useBoil(active: boolean, paused = false, reducedMotion = false) {
  const [frame, setFrame] = useState(-1);
  const running = active && !paused && !reducedMotion;
  useEffect(() => {
    if (!running) { if (!active || reducedMotion) setFrame(-1); return; }
    const timer = window.setInterval(() => setFrame(f => (f + 1) % 3), BOIL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [running, active, reducedMotion]);
  return frame;
}
