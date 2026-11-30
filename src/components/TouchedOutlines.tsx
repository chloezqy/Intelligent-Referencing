import React, {useMemo} from 'react';
import type {UIElement} from '../types';
import {idSeed, inkPathD, jitterCopies, rectOutlinePoints} from '../gestureInk';
import {useBoil} from '../useBoil';

export type TouchedPhase = 'caught' | 'reading' | 'settled';

/**
 * Outlines on layers the gesture touched. Caught while drawing (dashed, faint), pulsing in reading
 * order while the AI works, then solid once suggestions arrive. Not a selection.
 * Each outline is a hand-drawn line that boils like the gesture ink.
 */
export default function TouchedOutlines({ids, nodes, scale, phase, paused = false, reducedMotion = false}: {ids: string[]; nodes: UIElement[]; scale: number; phase: TouchedPhase; paused?: boolean; reducedMotion?: boolean}) {
  const pad = 2 / scale;
  const outlines = useMemo(() => {
    const byId = new Map(nodes.map(n => [n.id, n]));
    return ids.flatMap(id => {
      const n = byId.get(id);
      if (!n) return [];
      const points = rectOutlinePoints(n.x - pad, n.y - pad, n.w + pad * 2, n.h + pad * 2);
      return [{id, points, copies: jitterCopies(points, idSeed(id), 1.5 / scale)}];
    });
  }, [ids, nodes, scale, pad]);
  const frame = useBoil(outlines.length > 0, paused, reducedMotion);
  return <g data-touched-phase={phase}>
    {outlines.map(({id, points, copies}, index) => <path
      key={id}
      data-touched-node={id}
      className={`touched-outline is-${phase}`}
      d={inkPathD(frame >= 0 ? copies[frame] : points, true)}
      strokeWidth={1.5 / scale}
      strokeLinejoin="round"
      strokeDasharray={phase === 'settled' ? undefined : `${4 / scale} ${3 / scale}`}
      style={phase === 'reading' ? {animationDelay: `${index * 120}ms`} : undefined}
    />)}
  </g>;
}
