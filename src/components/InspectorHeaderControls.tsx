import React,{useEffect,useRef,useState} from 'react';
import {UserRound,ChevronDown,Play,Check,Share2} from 'lucide-react';
import type {RoomSnapshot,Session,UserId} from '../collaboration';
import {userName,userInitial} from '../collaboration';

const PERSPECTIVES:UserId[]=['A','B'];

/** Online people as overlapping coloured initials: you first (leftmost, on top), then others tucked behind. */
function PresenceStack({self,room}:{self?:UserId;room?:RoomSnapshot|null}){
 const online=(room?.members||[]).filter(m=>m.online).map(m=>m.userId);
 const people=[...(self?[self]:[]),...online.filter(id=>id!==self)];
 if(!people.length)return <span className="profile-picture"><UserRound size={16}/></span>;
 return <span className="presence-stack">{people.map((id,index)=><span key={id} style={{zIndex:people.length-index}} className={`presence-avatar user-${id}${id===self?' is-self':''}`} title={id===self?`${userName(id)} (you)`:`${userName(id)} · online`}>{userInitial(id)}</span>)}</span>;
}

/** Demo perspective switcher: a product-styled menu that opens below the profile button. */
function PerspectiveMenu({current,room,onPerspective}:{current:UserId;room?:RoomSnapshot|null;onPerspective:(user:UserId)=>void}){
 const [open,setOpen]=useState(false);
 const host=useRef<HTMLDivElement>(null),items=useRef<(HTMLButtonElement|null)[]>([]);
 useEffect(()=>{
  if(!open)return;
  items.current[PERSPECTIVES.indexOf(current)]?.focus();
  const outside=(e:PointerEvent)=>{if(!host.current?.contains(e.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',outside);
  return()=>document.removeEventListener('pointerdown',outside);
 },[open]);
 const close=()=>{setOpen(false);(host.current?.querySelector('.perspective-trigger') as HTMLButtonElement|null)?.focus();};
 const onMenuKey=(e:React.KeyboardEvent)=>{
  const index=items.current.findIndex(el=>el===document.activeElement);
  if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();close();}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const next=(index+(e.key==='ArrowDown'?1:-1)+PERSPECTIVES.length)%PERSPECTIVES.length;items.current[next]?.focus();}
 };
 return <div ref={host} className="perspective-menu-host">
  <button type="button" className="perspective-trigger" aria-label="Demo perspective" title={`Viewing as ${userName(current)}`} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(o=>!o)}><PresenceStack self={current} room={room}/><ChevronDown size={10}/></button>
  {open&&<div className="perspective-menu is-popping-in" role="menu" aria-label="View as" onKeyDown={onMenuKey}>
   <p className="perspective-menu-label">View as</p>
   {PERSPECTIVES.map((user,index)=><button key={user} ref={el=>{items.current[index]=el;}} type="button" role="menuitemradio" aria-checked={user===current} className={user===current?'is-current':''} onClick={()=>{onPerspective(user);close();}}><span className={`perspective-avatar user-${user}`} aria-hidden="true">{userInitial(user)}</span><span>{userName(user)}</span>{user===current&&<Check size={14} aria-hidden="true"/>}</button>)}
  </div>}
 </div>;
}

export default function InspectorHeaderControls({session,room,mode,onPerspective}:{session:Session|null;room?:RoomSnapshot|null;mode:string;onPerspective:(user:'A'|'B')=>void}){
 return <div className="figma-inspector-actions">
  <div className="inspector-profile">{mode==='demo'?<PerspectiveMenu current={session?.userId||'A'} room={room} onPerspective={onPerspective}/>:<><PresenceStack self={session?.userId} room={room}/><ChevronDown size={10}/></>}</div>
  <div className="inspector-share-actions"><button type="button" disabled aria-label="Present"><Play size={19} strokeWidth={1.5}/><ChevronDown size={10}/></button><button type="button" disabled aria-label="Share" title="Share" className="figma-share-button"><Share2 size={15} aria-hidden="true"/><span className="share-button-label">Share</span></button></div>
 </div>;
}
