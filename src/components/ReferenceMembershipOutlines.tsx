import React,{useMemo} from 'react';
import type {UIElement} from '../types';
import {rectOutlinePoints,jitterCopies,idSeed,inkPathD} from '../gestureInk';
import {useBoil} from '../useBoil';
interface Props {touchedIds:string[];inferredIds:string[];excludedIds:string[];selectedIds:string[];nodes:UIElement[];scale:number;focusedId?:string|null;sketch?:boolean;paused?:boolean;reducedMotion?:boolean}
/** Shares resolved IDs with the inspector; outlines don't intercept the normal canvas events. */
export default function ReferenceMembershipOutlines({touchedIds,inferredIds,excludedIds,selectedIds,nodes,scale,focusedId,sketch=false,paused=false,reducedMotion=false}:Props){
 const ids=[...new Set(selectedIds)].filter(id=>!excludedIds.includes(id));
 const outlines=useMemo(()=>new Map(ids.flatMap(id=>{const n=nodes.find(node=>node.id===id);if(!n)return [];const points=rectOutlinePoints(0,0,n.w+4/scale,n.h+4/scale);return [[id,{points,copies:jitterCopies(points,idSeed(id),1.5/scale)}] as const];})),[ids.join('|'),nodes,scale]);
 const frame=useBoil(sketch&&ids.length>0,paused,reducedMotion);
 return <>{ids.flatMap(id=>{const n=nodes.find(node=>node.id===id);if(!n)return [];
  const category=excludedIds.includes(id)?'excluded':touchedIds.includes(id)?'touched':'inferred';
  const handDrawn=sketch,outline=outlines.get(id)!;
  return [<div key={id} data-membership-outline={id} data-membership-state={category} data-membership-included={selectedIds.includes(id)} className={`membership-outline is-${category} ${focusedId===id?'is-focused':''}`} style={{left:n.x-2/scale,top:n.y-2/scale,width:n.w+4/scale,height:n.h+4/scale,borderWidth:2/scale,borderStyle:handDrawn?'none':undefined,borderRadius:(n.radius||0)+2/scale}}>
   {handDrawn&&<svg className="absolute inset-0 overflow-visible" width="100%" height="100%" aria-hidden="true"><path data-membership-sketch={id} d={inkPathD(frame>=0?outline.copies[frame]:outline.points,true)} fill="none" stroke="#0d99ff" strokeWidth={2/scale} strokeLinejoin="round"/></svg>}
  </div>];
 })}</>;
}
