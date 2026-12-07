import React from 'react';
import {X} from 'lucide-react';
import type {ScopeLevel} from '../types';
import ReferenceAIChat from './ReferenceAIChat';
import type {ReferenceChatMessage} from '../referenceChat';
import ReferenceObjectCount from './ReferenceObjectCount';
interface Props {
 choices:{id:string;label:string;count:number}[];interpretationId:string;scope:ScopeLevel;total:number;
 onEngage?:()=>void;onInterpretation:(id:string)=>void;onPreview?:(id:string|null)=>void;onScope:(scope:ScopeLevel)=>void;onDismiss:()=>void;
 editor:React.ReactNode;input:string;onInput:(value:string)=>void;onSubmit:(event:React.FormEvent)=>void;
 loading:boolean;messages:ReferenceChatMessage[];onStop:()=>void;
}
/** Visible alternatives are the continuation action; membership editing stays optional. */
export default function ReferenceInterpretationPanel(p:Props){
 return <section className="reference-interpretation-panel" aria-label="Adjust interpretation">
  <header data-panel-drag-handle><span>Adjust interpretation</span><button type="button" aria-label="Dismiss reference changes" onClick={p.onDismiss}><X size={14}/></button></header>
  <div className="scope-switch" role="group" aria-label="Find matches in">{([['exemplars','Drawn area'],['screen','This screen'],['document','All screens']] as const).map(([scope,label])=><button type="button" key={scope} aria-pressed={p.scope===scope} onMouseEnter={p.onEngage} onFocus={p.onEngage} onClick={()=>{p.onEngage?.();p.onScope(scope);}}>{label}</button>)}</div>
  <div className="selection-suggestion-list" aria-label="Interpretations">{p.choices.map(c=><button type="button" key={c.id} aria-pressed={p.interpretationId===c.id} disabled={!c.count} onMouseEnter={()=>{p.onEngage?.();p.onPreview?.(c.id);}} onMouseLeave={()=>p.onPreview?.(null)} onFocus={()=>{p.onEngage?.();p.onPreview?.(c.id);}} onBlur={()=>p.onPreview?.(null)} onClick={()=>{p.onEngage?.();p.onInterpretation(c.id);}}><span>{c.label}</span><small>{c.count} {c.count===1?'object':'objects'}</small></button>)}</div>
  {!p.choices.length&&<p className="reference-empty">No active examples. Click an object to add it.</p>}
  <ReferenceObjectCount total={p.total} editor={p.editor}/>
  <ReferenceAIChat messages={p.messages} loading={p.loading} input={p.input} onInput={p.onInput} onSubmit={p.onSubmit} onStop={p.onStop}/>

 </section>;
}
