import React,{useEffect,useState} from 'react';
import {Check,Plus,RotateCcw} from 'lucide-react';
import type {Interpretation,ReferenceMembership,UIElement} from '../types';
import {MEMBERSHIP_REASONS,membershipReason,resolveMembership} from '../referenceMembership';
interface Props {membership:ReferenceMembership;interpretation:Interpretation;nodes:UIElement[];onToggle:(id:string,include:boolean)=>void;onPreview?:(id:string|null)=>void;onReset:()=>void}
export default function ReferenceMembershipInspector({membership,interpretation,nodes,onToggle,onPreview,onReset}:Props){
 const [query,setQuery]=useState(''),[adding,setAdding]=useState(false);
 useEffect(()=>()=>onPreview?.(null),[onPreview]);
 const resolved=resolveMembership(membership,interpretation.selectedIds,nodes),included=new Set(resolved.selectedIds);
 // Include retained examples and exclusions, even when a new interpretation no longer proposes them.
 const requested=new Set([...resolved.selectedIds,...membership.touchedIds,...membership.excludedIds]);
 const ids=[...nodes.filter(node=>requested.has(node.id)).map(node=>node.id),...Array.from(requested).filter(id=>!nodes.some(node=>node.id===id))];
 const screens=[...new Set(ids.map(id=>nodes.find(n=>n.id===id)?.screen||'Unavailable'))];
 const matches=query.trim()?nodes.filter(n=>!n.library&&n.type!=='screen'&&!included.has(n.id)&&`${n.label} ${n.screen}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0,8):[];
 return <section className="reference-membership" aria-label="Selected objects"><header><button type="button" className="membership-reset" disabled={!membership.excludedIds.length&&!membership.includedIds.length} title="Restore the current interpretation" onClick={onReset}><RotateCcw size={11}/>Reset</button></header>
  <div className="membership-scroll">{screens.map(screen=><div key={screen}><p>{screen}</p><ul>{ids.filter(id=>(nodes.find(n=>n.id===id)?.screen||'Unavailable')===screen).map(id=>{
   const node=nodes.find(n=>n.id===id),reason=MEMBERSHIP_REASONS[membershipReason(id,membership,interpretation,nodes)],state=membership.excludedIds.includes(id)?'excluded':membership.touchedIds.includes(id)?'touched':'inferred';
   const duplicate=node&&nodes.filter(n=>n.label===node.label&&n.screen===screen).length>1;
   return <li key={id} data-membership-row={id} data-membership-state={state} onMouseEnter={()=>node&&onPreview?.(id)} onMouseLeave={()=>onPreview?.(null)} onFocus={()=>node&&onPreview?.(id)} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))onPreview?.(null);}}><label className="membership-choice" title={reason}><input type="checkbox" aria-label={`Include ${node?.label||id} on ${screen}`} checked={included.has(id)} disabled={!node} onChange={e=>onToggle(id,e.target.checked)}/><span className="membership-check" aria-hidden="true"><Check size={11}/></span><span className="membership-layer"><strong>{node?.label.replace(/^Product Card \((.*)\)$/,'$1')||'Unavailable object'}</strong>{duplicate&&<small>{nodes.find(n=>n.id===node.parent)?.label} · {id}</small>}</span></label></li>;
  })}</ul></div>)}</div>
  <button type="button" className="membership-add" aria-expanded={adding} onClick={()=>setAdding(open=>!open)}><Plus size={12}/>Add object</button>
  {adding&&<div className="membership-add-search"><input autoFocus type="search" aria-label="Find an object to add" placeholder="Find an object…" value={query} onChange={e=>setQuery(e.target.value)}/>{query.trim()&&<ul className="membership-search-results">{matches.map(node=><li key={node.id} onMouseEnter={()=>onPreview?.(node.id)} onMouseLeave={()=>onPreview?.(null)} onFocus={()=>onPreview?.(node.id)} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))onPreview?.(null);}}><span>{node.label}<small>{node.screen} · {node.id}</small></span><button type="button" aria-label={`Add ${node.label} on ${node.screen}`} onClick={()=>{onToggle(node.id,true);setQuery('');}}><Plus size={12}/></button></li>)}</ul>}</div>}
 </section>;
}
