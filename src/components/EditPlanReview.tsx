import React from 'react';
import type {UIElement} from '../types';
import {reviewedPatches,type EditReview} from '../editReview';

interface Props {review:EditReview;nodes:UIElement[];enabled:string[];onToggle:(id:string)=>void;preview:boolean;onPreview:(v:boolean)=>void;onApply:()=>void;onCancel:()=>void}
export default function EditPlanReview({review,nodes,enabled,onToggle,preview,onPreview,onApply,onCancel}:Props){
 let patches:ReturnType<typeof reviewedPatches>=[],issue='';
 try{patches=reviewedPatches(review,enabled,nodes);}catch(error){issue=(error as Error).message;}
 const properties=patches.reduce((sum,p)=>sum+Object.keys(p.changes).length,0);
 return <section className="edit-plan-review" aria-label="Review AI plan">
  <header><small>PROPOSED PLAN · NOT APPLIED</small><strong>{review.proposal.title}</strong></header>
  <p>Keep the steps you want. Your reference limits what can change.</p>
  <div className="edit-plan-steps">{review.proposal.mappings.map(mapping=><label key={mapping.id}><input type="checkbox" checked={enabled.includes(mapping.id)} onChange={()=>onToggle(mapping.id)}/><span>{mapping.label}</span></label>)}</div>
  {issue?<p role="alert">{issue}</p>:<>
   <p role="status">{properties} properties on {patches.length} layers · {new Set(review.proposal.targetIds).size} reference targets</p>
   <details><summary>Inspect exact changes</summary><div className="edit-plan-diff">{patches.flatMap(p=>Object.entries(p.changes).map(([property,value])=><div key={`${p.id}:${property}`}><strong>{nodes.find(n=>n.id===p.id)?.label} · {property}</strong><span>{String(nodes.find(n=>n.id===p.id)?.[property as keyof UIElement]??'Default')} → {String(value)}</span></div>))}</div></details>
  </>}
  <label className="edit-plan-preview"><input type="checkbox" checked={preview} disabled={!!issue||!patches.length} onChange={e=>onPreview(e.target.checked)}/>Preview on canvas</label>
  <footer><button type="button" className="ai-flow-primary" disabled={!!issue||!patches.length} onClick={onApply}>Apply reviewed changes</button><button type="button" className="ai-flow-ghost" onClick={onCancel}>Discard plan</button></footer>
 </section>;
}
