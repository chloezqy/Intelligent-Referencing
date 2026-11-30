import {useEffect, useState} from 'react';

/** Matches the pop-out keyframes in index.css. */
export const POP_OUT_MS = 200;

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Keeps a floating panel mounted briefly after it closes so it can bounce out.
 * `className` is "is-popping-in" while open (CSS bounces it in on mount) and "is-popping-out" while closing.
 * Plain React and CSS, so panels that use it still render in Node tests.
 */
export function usePopPresence(open: boolean) {
  const [lingering, setLingering] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open && !reducedMotion()) setLingering(true);
    if (open) setLingering(false);
  }
  useEffect(() => {
    if (!lingering) return;
    // A little slack: the CSS animation starts a frame or two after the class lands.
    const timer = window.setTimeout(() => setLingering(false), POP_OUT_MS + 60);
    return () => window.clearTimeout(timer);
  }, [lingering]);
  const closing = !open && lingering;
  return {mounted: open || closing, closing, className: closing ? 'is-popping-out' : 'is-popping-in'};
}
