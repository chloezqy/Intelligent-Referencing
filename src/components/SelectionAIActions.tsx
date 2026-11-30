import React,{useEffect,useRef,useState} from 'react';
import {ArrowUp,Check,ChevronDown,CircleAlert,CircleCheck,MousePointer2} from 'lucide-react';
import type {UIElement} from '../types';
import {ACTION_CATEGORIES,categoryProposal,selectionStyleChanges,type ActionCategory} from '../selectionAIActions';
import {canvasSourceCandidates,suggestedLayerId} from '../layerStyleReference';
import {applyPatches,changedPatches,proposalPatches,roots,type EditProposal,type Patch} from '../editing';
import {compileActionPlan,validateActionPlan} from '../actionIntent';
import {requestAI} from '../aiClient';
import AIActionsPanel,{AIIcon} from './AIActionsPanel';
interface Props {key?:string;ids:string[];nodes:UIElement[];sourceId:string|null;onSource:(id:string|null)=>void;picking:boolean;onPicking:(v:boolean)=>void;onPreview:(patches:Patch[])=>void;onApply:(proposal:EditProposal,patches:Patch[])=>void;onUndo:()=>void;canUndo:boolean;onState:(state:string)=>void;onEvent?:(type:string,details?:{patches:Patch[];ids:string[]})=>void;onLocateLibrary?:()=>void;onHoverSource?:(id:string|null)=>void}
const fieldLabels:Record<string,string>={bg:'Fill',color:'Text color',border:'Stroke',fontFamily:'Font',fontSize:'Size',fontWeight:'Weight',lineHeight:'Line height',letterSpacing:'Letter spacing',radius:'Radius',shadow:'Shadow',spacing:'Spacing',x:'X',y:'Y',w:'Width',h:'Height'};
const display=(v:unknown)=>v===undefined?'Default':String(v);
/** The AI-suggested source while picking; "Use" makes it the source. */
export function SuggestedSource({node,reason,onUse}:{node:UIElement;reason:string;onUse:(id:string)=>void}){
 return <div className="ai-flow-source-row is-suggested"><i style={{background:node.bg||node.color||'#eef1f4'}} aria-hidden="true"/><div><strong title={node.label}>{node.label}</strong><small>{node.library?"Library":node.screen} · {reason}</small></div><button type="button" className="ai-flow-primary" onClick={()=>onUse(node.id)}>Use source</button></div>;
}
export default function SelectionAIActions({ids,nodes,sourceId,onSource,picking,onPicking,onPreview,onApply,onUndo,canUndo,onState,onEvent,onLocateLibrary,onHoverSource}:Props){
 const [mode,setMode]=useState<'library'|'source'>('library'),[categories,setCategories]=useState<ActionCategory[]>([...ACTION_CATEGORIES]),[preview,setPreview]=useState(true),[needCategory,setNeedCategory]=useState(false);
 const [suggestion,setSuggestion]=useState<string|null>(null),[suggesting,setSuggesting]=useState(false);
 const suggestionFor=useRef<string|null>(null);
 const [instruction,setInstruction]=useState(''),[submitted,setSubmitted]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[result,setResult]=useState('');
 const pending=useRef<AbortController|null>(null),key=ids.join('|'),identity=JSON.stringify([ids,nodes]),currentIdentity=useRef(identity);currentIdentity.current=identity;
 const committedIdentity=useRef<string|null>(null);
 const selected=roots(ids,nodes),editable=selected.length>0&&selected.every(n=>!n.library);
 const source=nodes.find(n=>n.id===sourceId);
 const rootSource=source;
 const targetIds=ids;
 let changes:ReturnType<typeof selectionStyleChanges>=[],issue='';
 try{if(mode==='library'||mode==='source'&&sourceId)changes=selectionStyleChanges(targetIds,nodes,mode==='source'?sourceId!:undefined);}catch(error){issue=(error as Error).message;}
 const chosen=changes.filter(c=>categories.includes(c.category));
 // Review list: open state drives the summary label; "Show more" collapses again whenever the chosen changes do.
 const [reviewOpen,setReviewOpen]=useState(false),[showAllChanges,setShowAllChanges]=useState(false);
 const chosenKey=chosen.map(c=>c.id).join('|');
 useEffect(()=>{setShowAllChanges(false);},[chosenKey]);
 let proposal:EditProposal|undefined;
 try{if(chosen.length)proposal=categoryProposal(targetIds,nodes,changes,categories,mode==='source'?sourceId!:undefined);}catch(error){issue=(error as Error).message;}
 const patches=proposal?proposalPatches(proposal,proposal.mappings.map(m=>m.id),nodes):[];
 const patchKey=JSON.stringify(patches);
 useEffect(()=>{pending.current?.abort();setMode('library');setCategories([...ACTION_CATEGORIES]);setPreview(true);setInstruction('');setSubmitted('');setBusy(false);setMessage('');setResult('');setSuggestion(null);suggestionFor.current=null;onPreview([]);onPicking(false);return()=>{pending.current?.abort();onPreview([]);};},[key]);
 useEffect(()=>{
  if(busy){pending.current?.abort();setMessage('The document changed. Submit the command again.');}
  if(committedIdentity.current&&committedIdentity.current!==identity){setResult('');setSubmitted('');committedIdentity.current=null;}
  setBusy(false);setPreview(mode==='library');setCategories(mode==='library'?[...ACTION_CATEGORIES]:[]);onPreview([]);
 },[nodes]);
 useEffect(()=>{const picked=mode==='library'||!!sourceId;setCategories(picked?[...ACTION_CATEGORIES]:[]);setPreview(picked);onPreview([]);},[sourceId]);
 useEffect(()=>{
  if(mode!=='source'||sourceId||!editable||suggestionFor.current===identity)return;
  const candidates=canvasSourceCandidates(ids,nodes);
  if(!candidates.length)return;
  suggestionFor.current=identity;let done=false;const abort=new AbortController();setSuggestion(candidates[0].id);setSuggesting(true);
  void(async()=>{try{const contextId=crypto.randomUUID(),result=await requestAI({task:'editing',contextId,targetIds:[...ids],document:nodes,instruction:`Suggest exactly one matchStyles reference card for these targets. Choose ONLY from these canvas card IDs: ${candidates.map(n=>n.id).join(', ')}. Exclude library and design system layers. Prefer the same component and role. Preserve content; use role all. Do not suggest other operations or invent IDs.`},{signal:abort.signal});const id=suggestedLayerId(result.plan,ids,nodes);if(!candidates.some(n=>n.id===id))throw Error('Suggested source must be a canvas card.');if(!abort.signal.aborted)setSuggestion(id);}catch{/* Keep the validated canvas suggestion when AI is unavailable or invalid. */}finally{done=true;if(!abort.signal.aborted)setSuggesting(false);}})();
  return()=>{abort.abort();if(!done){suggestionFor.current=null;setSuggesting(false);}};
 },[mode,sourceId,identity]);
 useEffect(()=>{setNeedCategory(false);},[categories.join('|'),mode]);
 useEffect(()=>{onPreview(preview?patches:[]);},[preview,patchKey]);

 function reset(){pending.current?.abort();setBusy(false);onPreview([]);setPreview(false);setCategories([]);setMessage('');setResult('');setSubmitted('');onPicking(false);}
 function start(next:'library'|'source'){suggestionFor.current=null;reset();setMode(next);onEvent?.('action_menu_opened');if(next==='library'){setCategories([...ACTION_CATEGORIES]);setPreview(true);}else{onSource(null);onPicking(true);}onState(next==='library'?'Previewing Changes':'Choosing Action');}
 function commit(p:EditProposal,summary=''){try{const edits=changedPatches(nodes,proposalPatches(p,p.mappings.map(m=>m.id),nodes));if(!edits.length){setMessage('These properties already match.');return;}onPreview([]);setPreview(false);committedIdentity.current=JSON.stringify([ids,applyPatches(nodes,edits)]);onApply(p,edits);onEvent?.('ai_action_applied',{patches:edits,ids:[...ids]});onPicking(false);setResult(summary);if(summary)setMode('library');setMessage('');onState('Changes Applied');}catch(error){setMessage((error as Error).message);}}
 async function ask(event:React.FormEvent){event.preventDefault();if(!editable||busy||!instruction.trim())return;reset();setMode('library');const text=instruction.trim();setSubmitted(text);setBusy(true);const controller=new AbortController();pending.current=controller;const snapshot=identity,contextId=crypto.randomUUID();onEvent?.('ai_edit_requested');
  try{const response=await requestAI({task:'editing',contextId,targetIds:[...ids],instruction:text,document:nodes},{signal:controller.signal});if(controller.signal.aborted||currentIdentity.current!==snapshot)return;if(response.contextId!==contextId)throw Error('The selection changed. Try again.');const plan=validateActionPlan(response.plan,nodes),p=compileActionPlan(plan,ids,nodes);commit(p,plan.title);setInstruction('');}
  catch(error){if(!controller.signal.aborted&&currentIdentity.current===snapshot)setMessage((error as Error).message);}finally{if(!controller.signal.aborted)setBusy(false);}
 }
 function dismiss(){reset();setMode('library');}
 function undo(){onPreview([]);onUndo();setResult('');setSubmitted('');setMessage('Changes undone.');onState('Reference Confirmed');}
 const verb=mode==='library'?'Apply':'Copy',updates=(n:number)=>`${n} ${n===1?'update':'updates'}`;
 const multipleTargets=new Set(chosen.map(c=>c.targetId)).size>1,visibleChanges=showAllChanges?chosen:chosen.slice(0,4);
 // Colours read as swatches (hex in the tooltip); other values stay as text. Layer names drop the "(product)" suffix.
 const isSwatch=(change:typeof chosen[number])=>change.category==='Colors'&&change.property!=='border';
 const value=(change:typeof chosen[number],v:unknown)=>isSwatch(change)?<i title={display(v)} style={{backgroundColor:String(v??'transparent')}}/>:<span title={display(v)}>{display(v)}</span>;
 const shortLayer=(id:string)=>(nodes.find(n=>n.id===id)?.label||'Layer').replace(/\s*\(.*\)\s*$/,'');
 const sourceName=mode==='library'?'Studio Blue':source?.label||'source';
 const waitingForSource=mode==='source'&&!sourceId;
 function setPreviewMode(on:boolean){if(on===preview)return;setPreview(on);onEvent?.('edit_preview_toggled');onState(on?'Previewing Changes':'Choosing Action');}
 function applyChosen(){if(!chosen.length){setNeedCategory(true);return;}if(proposal){setSubmitted('');commit(proposal);}}
 const humanize=(value:string)=>value.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
 const targetType=selected[0]?humanize(selected[0].component||selected[0].type):'layer';
 const incompatible=/No compatible target/.test(issue);
 const sourceNotice=mode==='source'&&!!sourceId&&(!!issue||!changes.length);
 const sourceRow=rootSource&&<div className={`ai-flow-source-row ${issue?'is-warning':''}`}><i style={{background:rootSource.bg||rootSource.color||'#eef1f4'}} aria-hidden="true"/><div><strong title={rootSource.label}>{rootSource.label}</strong><small>Source · {rootSource.library?'Library':`${rootSource.screen} screen`}</small></div><button type="button" className={issue?'ai-flow-change-button':'ai-flow-link'} onClick={()=>repick()}>Change</button></div>;
 const suggested=nodes.find(n=>n.id===suggestion);
 const suggestionReason=suggested&&selected[0]?(suggested.component&&suggested.component===selected[0].component?'same component':suggested.role&&suggested.role===selected[0].role?'same role':'same type'):'';
 function applySuggestion(id:string){onHoverSource?.(null);onSource(id);onPicking(false);}
 function repick(){setCategories([]);setPreview(false);onPreview([]);onSource(null);onPicking(true);}
 return <AIActionsPanel count={selected.length}>
  <div className="ai-flow-modes" role="group" aria-label="AI action mode"><button type="button" disabled={!editable||busy} aria-pressed={mode==='library'} onClick={()=>start('library')}>Match library</button><button type="button" disabled={!editable||busy} aria-pressed={mode==='source'} onClick={()=>start('source')}>Pick source</button></div>
  {!editable&&<p className="ai-actions-empty">Select editable layers to make changes.</p>}
  {waitingForSource&&<div className="ai-flow-source">
   <div className="ai-flow-dropzone" role="status"><span className="ai-flow-pick-icon"><MousePointer2 size={19} aria-hidden="true"/></span><div><strong>Click a source on the canvas</strong><small>Copy its styles · Keep your content</small></div></div>
   {(suggesting||suggested)&&<div className="ai-flow-suggested" onMouseEnter={()=>suggested&&onHoverSource?.(suggested.id)} onMouseLeave={()=>onHoverSource?.(null)} onFocus={()=>suggested&&onHoverSource?.(suggested.id)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))onHoverSource?.(null);}}><p className="ai-flow-label">Suggested source</p>{!suggested&&suggesting?<p className="ai-flow-hint-muted" role="status">Looking for a similar layer…</p>:suggested&&<SuggestedSource node={suggested} reason={suggestionReason} onUse={applySuggestion}/>}</div>}
  </div>}
  {(mode==='library'||!!sourceId)&&<div className="ai-flow-result">
   {mode==='source'?<>
    <div className="ai-flow-source-group">{sourceRow}{sourceNotice&&(issue?<p className="ai-flow-status is-warning" role="status"><CircleAlert size={15} aria-hidden="true"/>{incompatible?`Can't style a ${targetType}. Pick another ${targetType}.`:issue}</p>:<p className="ai-flow-status is-success" role="status"><CircleCheck size={15} aria-hidden="true"/>Styles already match. Nothing to copy.</p>)}</div>
   </>:<div className="ai-flow-summary"><strong>{issue||(changes.length?<>Style options from <button type="button" className="ai-library-label" onMouseEnter={()=>onHoverSource?.('screen-design-system')} onMouseLeave={()=>onHoverSource?.(null)} onFocus={()=>onHoverSource?.('screen-design-system')} onBlur={()=>onHoverSource?.(null)}>{sourceName}</button></>:'These styles already match.')}</strong></div>}
   {!!changes.length&&<>
    <div className="ai-flow-categories" role="group" aria-label="Property categories">{ACTION_CATEGORIES.map(category=>{const count=changes.filter(c=>c.category===category).length,on=categories.includes(category);return count?<button type="button" key={category} aria-pressed={on} onClick={()=>setCategories(previous=>previous.includes(category)?previous.filter(c=>c!==category):[...previous,category])}>{on&&<Check size={13} aria-hidden="true"/>}{category} {count}</button>:null;})}</div>
    <div className="ai-flow-check">
     {!!chosen.length&&<details className="ai-flow-review" open={reviewOpen} onToggle={e=>setReviewOpen(e.currentTarget.open)}><summary><span>{reviewOpen?`All ${updates(chosen.length)}`:`See all ${updates(chosen.length)}`}</span><ChevronDown size={16} aria-hidden="true"/></summary><div className="ai-flow-details">
      {visibleChanges.map(change=>{const label=fieldLabels[change.property]||change.property,layer=shortLayer(change.targetId);return <div className="ai-flow-change" key={change.id}><span className="ai-flow-change-label" title={multipleTargets?`${layer} · ${label}`:label}>{multipleTargets?`${layer} · ${label}`:label}</span><span className="ai-flow-change-values">{value(change,change.before)}<b aria-label="to">→</b>{value(change,change.after)}</span></div>;})}
      {chosen.length>4&&!showAllChanges&&<button type="button" className="ai-flow-show-more" onClick={()=>setShowAllChanges(true)}>Show {chosen.length-4} more</button>}
     </div></details>}
     <button type="button" className={`ai-flow-preview-toggle ${preview?'is-on':''}`} role="switch" aria-checked={preview} disabled={!chosen.length} onClick={()=>setPreviewMode(!preview)}><span>Preview on canvas</span><span className="ai-flow-switch-track" aria-hidden="true"><i/></span></button>
    </div>
   </>}
   {(!!changes.length||!!issue)&&<div className="ai-flow-footer">{!!changes.length&&<button type="button" className="ai-flow-primary" disabled={!!issue} onClick={applyChosen}>{verb} styles</button>}<button type="button" className="ai-flow-ghost" onClick={dismiss}>Dismiss</button></div>}
   {needCategory&&<p className="ai-flow-hint" role="status">Turn on at least one category</p>}
  </div>}
  {submitted&&<p className="ai-flow-user">{submitted}</p>}
  {(busy||result||message)&&<div className="ai-flow-suggestion" role="status"><p>{busy?'Making changes…':message||result}</p>{busy?<div className="ai-flow-footer"><button type="button" className="ai-flow-ghost" onClick={()=>{pending.current?.abort();setBusy(false);setMessage('Request cancelled.');}}>Cancel</button></div>:result&&<div className="ai-flow-footer"><button type="button" className="ai-flow-secondary" disabled={!canUndo} onClick={undo}>Undo</button><button type="button" className="ai-flow-ghost" onClick={()=>{setResult('');setSubmitted('');}}>Dismiss</button></div>}</div>}
  <form className="ai-command" onSubmit={ask}><AIIcon/><input aria-label="Ask AI to change selection" maxLength={500} placeholder="Ask AI to change…" disabled={!editable||busy} value={instruction} onChange={e=>setInstruction(e.target.value)}/><button type="submit" aria-label="Submit change" disabled={!editable||busy||!instruction.trim()}><ArrowUp size={16} aria-hidden="true"/></button></form>
 </AIActionsPanel>;
}
