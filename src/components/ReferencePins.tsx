import {useDraggablePanel} from '../useDraggablePanel';
import {usePopPresence} from '../usePopPresence';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SharedReference } from '../collaboration';
import { UIElement } from '../types';
import { CanvasTransform } from '../workspace';
import { layoutReferencePins, orderedReferences, referenceShortLabel, referenceChooserTitle, pinChooserBounds, referencePinPosition } from '../referencePresentation';
import {userName,userInitial} from '../collaboration';
interface Props { references:SharedReference[]; nodes:UIElement[]; camera:CanvasTransform; viewport:{width:number;height:number}; activeId:string|null; dismissChooser:boolean; onChooserChange:(open:boolean)=>void; onOpen:(id:string)=>void }
export default function ReferencePins({references,nodes,camera,viewport,activeId,dismissChooser,onChooserChange,onOpen}:Props){
  const [dragPanel,setDragPanel]=useState<HTMLDivElement|null>(null);
  const [chooser,setChooser]=useState<string|null>(null),host=useRef<HTMLDivElement>(null),lastTrigger=useRef<HTMLButtonElement|null>(null);
  useEffect(()=>{onChooserChange(!!chooser);},[chooser,onChooserChange]);
  useEffect(()=>{if(dismissChooser)setChooser(null);},[dismissChooser]);
  const pins=useMemo(()=>layoutReferencePins(references,nodes,camera,viewport,activeId),[references,nodes,camera,viewport,activeId]);
  const ordered=useMemo(()=>orderedReferences(references),[references]);
  const byId=new Map(references.map(r=>[r.id,r]));
  const selected=pins.find(p=>p.key===chooser);
  // Keep the last chooser's pin while it pops out.
  const lastSelected=useRef(selected);if(selected)lastSelected.current=selected;
  const pop=usePopPresence(!!selected);const shownPin=selected||(pop.mounted?lastSelected.current:undefined);
  useDraggablePanel(dragPanel,chooser||'');
  useEffect(()=>{
    if(!chooser)return;
    const outside=(event:PointerEvent)=>{if(!host.current?.contains(event.target as Node))setChooser(null);};
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setChooser(null);lastTrigger.current?.focus({preventScroll:true});}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape,true);
    host.current?.querySelector<HTMLButtonElement>('[role="dialog"] button')?.focus({preventScroll:true});
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape,true);};
  },[chooser]);
  useEffect(()=>{if(chooser&&!selected)setChooser(null);},[chooser,selected]);
  const open=(id:string)=>{setChooser(null);onOpen(id);};
  return <div ref={host} className="shared-pins absolute inset-0 pointer-events-none" aria-label="Shared reference pins">
    {pins.map(pin=>{
      const refs=pin.referenceIds.map(id=>byId.get(id)!),active=refs.some(r=>r.id===activeId),reviewed=refs.every(r=>r.status==='reviewed');
      const display=refs.find(r=>r.id===activeId)||refs[0],mixed=refs.some(r=>r.sourceUser!==display.sourceUser);
      const status=reviewed?'Reviewed':'Awaiting review';
      const number=`${display.sourceUser}${ordered.findIndex(r=>r.id===display.id)+1}`;
      const label=refs.length===1?`Open reference ${number} · ${display.intent} reference from ${userName(display.sourceUser)} · ${status} · ${pin.anchors.map(a=>nodes.find(n=>n.id===a.elementId)?.label).join(', ')}`:`Choose from ${refs.length} shared references · ${status}`;
      return <button key={pin.key} type="button" data-reference-pin={display.id} data-element-id={(pin.anchors.find(a=>a.active)||pin.anchors[0]).elementId} className={`reference-pin user-${display.sourceUser} ${mixed?'mixed-users':''} ${active?'selected':''} ${reviewed?'reviewed':''}`} style={referencePinPosition(pin,viewport)} aria-label={label} title={refs.length===1?`Reference ${number} · ${userName(display.sourceUser)} · ${referenceShortLabel(display)} · ${status}`:`${refs.length} references · Choose a conversation`} aria-expanded={refs.length>1?chooser===pin.key:undefined} aria-haspopup={refs.length>1?'dialog':undefined} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();lastTrigger.current=e.currentTarget;if(refs.length===1)open(display.id);else setChooser(chooser===pin.key?null:pin.key);}}>
        <span className={`pin-avatar user-${display.sourceUser}`} aria-hidden="true">{userInitial(display.sourceUser)}</span>{refs.length>1&&<span className="pin-reference-count" aria-hidden="true">{refs.length}</span>}{pin.anchors.length>1&&refs.length===1&&<span className="pin-target-count" aria-hidden="true">{pin.anchors.length}</span>}
      </button>;
    })}
    {shownPin&&<div ref={setDragPanel} role="dialog" aria-label="Shared reference conversations" className={`pin-chooser pointer-events-auto ${pop.className}`} style={pinChooserBounds(shownPin,viewport)} onPointerDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()}>
      <div className="pin-chooser-heading" data-panel-drag-handle title="Drag to move panel"><strong>Shared references</strong></div>
      <div className="pin-chooser-list">{shownPin.referenceIds.map(id=>{const ref=byId.get(id)!;const title=referenceChooserTitle(ref);return <button type="button" className="pin-conversation" aria-label={`Open ${title} from ${userName(ref.sourceUser)}`} key={id} onClick={()=>open(id)}><span className={`chooser-author user-${ref.sourceUser}`} aria-hidden="true">{userInitial(ref.sourceUser)}</span><span className="chooser-label"><span className="chooser-title" title={title}>{title}</span><small>{ref.elementIds.length} {ref.elementIds.length===1?'layer':'layers'} · {new Date(ref.createdAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</small></span></button>;})}</div>
    </div>}
  </div>;
}
