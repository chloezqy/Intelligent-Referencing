import React from 'react';
import { Share2, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { ReferenceIntent } from '../collaboration';
interface Props {selectionPending?:boolean;compareOwn?:boolean;expanded?:boolean;interpretationContent?:React.ReactNode;shareLabel:string;onCompare:()=>void;compareReady:boolean;compareHint:string;onMore:()=>void;onAction:(intent?:ReferenceIntent)=>void}
export default function ReferenceActions({selectionPending=false,compareOwn=false,shareLabel,onAction,onCompare,compareReady,compareHint,onMore,expanded=false,interpretationContent}:Props){
 return <div className={`reference-actions action-stack horizontal-actions ${expanded?'':'merged-reference-toolbar'}`} aria-label="Selection reference actions">
   {!expanded&&!selectionPending&&<button type="button" className="action-pill neutral-pill" aria-label="Share reference" title="Share reference" onClick={()=>onAction()}><span className="contextual-action-icon" aria-hidden="true"><Share2 size={14}/></span><span className="action-label">Share reference</span></button>}
   <section className={`interpretation-step ${expanded?'is-expanded':''}`} aria-label="Interpretation adjustment">
     <button data-panel-drag-handle={expanded?true:undefined} title={expanded?"Drag to move panel; click to collapse":"Adjust interpretation"} type="button" className={expanded?'interpretation-panel-header':'action-pill neutral-pill refine-selection'} aria-label="Adjust interpretation" aria-controls="interpretation-adjustments" aria-expanded={expanded} onClick={onMore}>{!expanded&&<span className="contextual-action-icon" aria-hidden="true"><SlidersHorizontal size={14}/></span>}<span className="action-label">Adjust interpretation</span><ChevronDown size={12} aria-hidden="true" className={expanded?'rotate-180':''}/></button>
     {expanded&&interpretationContent}
   </section>
 </div>;
}
