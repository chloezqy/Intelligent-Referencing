import {closeSmartGesture} from '../smartGesture';
import React, {useId, useMemo} from 'react';
import type {Point} from '../types';
import {useBoil} from '../useBoil';
import {gestureSeed, inkPathD, isClosedLoop, jitterCopies, pathBounds} from '../gestureInk';

const INK = '#0d99ff';
const enclosesArea=(path:Point[])=>{
 const start=path[0],next=path.find(p=>Math.hypot(p.x-start.x,p.y-start.y)>.001);
 return !!next&&path.some(p=>Math.abs((next.x-start.x)*(p.y-start.y)-(next.y-start.y)*(p.x-start.x))>.001);
};

export interface GestureInkProps {
  paths: Point[][];
  scale: number;
  /** The AI is reading the gesture: sweep the halftone and boil the line. */
  reading: boolean;
  /** Resolved rough areas fill their interior even when the stroke ends short of its start. */
  fillRegion?: boolean;
  /** Canvas is panning: hold the line still so panning stays smooth. */
  paused?: boolean;
  reducedMotion?: boolean;
}

/**
 * Committed Smart Gesture ink, drawn in canvas space.
 * Loops fill their shape; open strokes get a narrow band along the line. All layers are
 * bounding-box sized, and dot sizes divide by the zoom so they stay constant on screen.
 */
export default function GestureInk({paths, scale, reading, fillRegion = false, paused = false, reducedMotion = false}: GestureInkProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const shapes = useMemo(() => paths.filter(p => p.length > 1).map(original => {const path=fillRegion?closeSmartGesture(original):original;return {path, closed:fillRegion?enclosesArea(path):isClosedLoop(path)};}), [paths,fillRegion]);
  // Jittered copies are made once per gesture, sized for the zoom at release (scale is deliberately not a dependency).
  const copies = useMemo(() => shapes.map(({path}) => jitterCopies(path, gestureSeed(path), 1.5 / scale)), [shapes]);
  const frame = useBoil(reading, paused, reducedMotion);

  const box = pathBounds(paths, 16 / scale);
  if (!box || !shapes.length) return null;
  const dot = 4 / scale, band = box.w * .4;
  const rect = (props: React.SVGProps<SVGRectElement>) => <rect x={box.x} y={box.y} width={box.w} height={box.h} {...props}/>;

  // Canvas wraps this in a motion group for the settle fade; motion stays out of this file so it renders in tests.
  return <g data-gesture-ink={reading ? 'reading' : 'idle'}>
    <defs>
      {/* One mask unions loops (filled) and open strokes (a 16px band), so nothing bleeds past the line. */}
      <mask id={`${id}-shape`} maskUnits="userSpaceOnUse" x={box.x} y={box.y} width={box.w} height={box.h}>
        {shapes.map(({path, closed}, index) => closed
          ? <path key={index} d={inkPathD(path, true)} fill="white"/>
          : <path key={index} d={inkPathD(path, false)} fill="none" stroke="white" strokeWidth={16 / scale} strokeLinecap="round" strokeLinejoin="round"/>)}
      </mask>
      <pattern id={`${id}-fine`} width={dot} height={dot} patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <circle cx={dot / 2} cy={dot / 2} r={.7 / scale} fill={INK}/>
      </pattern>
      {reading && !reducedMotion && <>
        <pattern id={`${id}-bold`} width={dot} height={dot} patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx={dot / 2} cy={dot / 2} r={1.3 / scale} fill={INK}/>
        </pattern>
        <linearGradient id={`${id}-band`} gradientUnits="userSpaceOnUse" x1={box.x} y1={0} x2={box.x + band} y2={0}>
          <stop offset="0" stopColor="white" stopOpacity="0"/>
          <stop offset=".5" stopColor="white" stopOpacity="1"/>
          <stop offset="1" stopColor="white" stopOpacity="0"/>
          <animateTransform attributeName="gradientTransform" type="translate" from={`${-band} 0`} to={`${box.w} 0`} dur="1.6s" repeatCount="indefinite"/>
        </linearGradient>
        <mask id={`${id}-sweep`} maskUnits="userSpaceOnUse" x={box.x} y={box.y} width={box.w} height={box.h}>
          {rect({fill: `url(#${id}-band)`})}
        </mask>
      </>}
    </defs>
    <g mask={`url(#${id}-shape)`}>
      {rect({fill: INK, fillOpacity: .06})}
      {rect({fill: `url(#${id}-fine)`, opacity: .28})}
      {reading && !reducedMotion && rect({fill: `url(#${id}-bold)`, opacity: .55, mask: `url(#${id}-sweep)`})}
    </g>
    {shapes.map(({path, closed}, index) => <path
      key={index}
      data-gesture-line
      d={inkPathD(frame >= 0 ? copies[index][frame] : path, closed)}
      fill="none" stroke={INK} strokeWidth={2 / scale} strokeLinecap="round" strokeLinejoin="round"
    />)}
  </g>;
}
