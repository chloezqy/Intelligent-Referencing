import React,{useEffect,useId,useRef} from 'react';
import {ArrowUp,Square} from 'lucide-react';
import type {ReferenceChatMessage} from '../referenceChat';
interface Props {messages:ReferenceChatMessage[];loading:boolean;input:string;onInput:(value:string)=>void;onSubmit:(event:React.FormEvent)=>void;onStop:()=>void}
/** Shares AI Actions' conversation styling; typing and rendering never invoke AI. */
export default function ReferenceAIChat({messages,loading,input,onInput,onSubmit,onStop}:Props){
 const id=useId(),log=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[messages,loading]);
 return <div className="reference-ai-chat">
  {(messages.length>0||loading)&&<div ref={log} className="ai-edit-chat" role="log" aria-label="AI reference conversation" aria-live="polite" aria-relevant="additions text">
   {messages.map((entry,index)=><div key={index} className={`ai-edit-message is-${entry.role}`}><span className="sr-only">{entry.role==='user'?'You':'AI'}: </span>{entry.text}</div>)}
   {loading&&<div className="interpretation-loading ai-edit-thinking" role="status"><span aria-hidden="true"/>Understanding your selection…</div>}
  </div>}
  <form className="interpretation-composer" onSubmit={onSubmit}><label className="sr-only" htmlFor={id}>Describe what you want to select</label><textarea id={id} aria-label="Refine reference with AI" value={input} maxLength={300} rows={1} placeholder={messages.length?'Refine this reference…':'Ask AI what to select…'} onChange={e=>onInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!loading)e.currentTarget.form?.requestSubmit();}}}/>{loading?<button type="button" className="ai-edit-stop" aria-label="Stop generating" onClick={onStop}><Square size={13} fill="currentColor"/></button>:<button type="submit" className="chat-send-button" aria-label="Send refinement" disabled={!input.trim()}><ArrowUp size={15}/></button>}</form>
 </div>;
}
