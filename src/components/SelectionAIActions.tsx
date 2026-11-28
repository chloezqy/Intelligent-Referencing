import React,{useEffect,useRef,useState} from 'react';
import {Check,ChevronDown,CircleAlert,CircleCheck,MousePointer2} from 'lucide-react';
import type {UIElement} from '../types';
import {ACTION_CATEGORIES,categoryProposal,levelTargets,selectionStyleChanges,sourceLevels,unevenSpacing,type ActionCategory} from '../selectionAIActions';
import {suggestedLayerId} from '../layerStyleReference';
import {applyPatches,changedPatches,descendants,layoutPatches,proposalPatches,roots,type EditProposal,type LayoutOperation,type Patch} from '../editing';
import {compileActionPlan,validateActionPlan} from '../actionIntent';
import {requestAI} from '../aiClient';
import AIActionsPanel,{AIIcon} from './AIActionsPanel';
interface Props {key?:string;ids:string[];nodes:UIElement[];sourceId:string|null;onSource:(id:string|null)=>void;picking:boolean;onPicking:(v:boolean)=>void;onPreview:(patches:Patch[])=>void;onApply:(proposal:EditProposal,patches:Patch[])=>void;onUndo:()=>void;canUndo:boolean;onState:(state:string)=>void;onEvent?:(type:string,details?:{patches:Patch[];ids:string[]})=>void;onLocateLibrary?:()=>void}
const alignment:[LayoutOperation,string][]=[['left','Align left'],['center','Align horizontal centers'],['right','Align right'],['top','Align top'],['middle','Align vertical centers'],['bottom','Align bottom']];
const moreActions:[LayoutOperation,string][]=[['horizontal','Distribute horizontally'],['vertical','Distribute vertically'],['spacing','Even spacing'],['width','Match width'],['height','Match height']];
const fieldLabels:Record<string,string>={bg:'Fill',color:'Text color',border:'Stroke',fontFamily:'Font',fontSize:'Size',fontWeight:'Weight',lineHeight:'Line height',letterSpacing:'Letter spacing',radius:'Radius',shadow:'Shadow',spacing:'Spacing',x:'X',y:'Y',w:'Width',h:'Height'};
const display=(v:unknown)=>v===undefined?'Default':String(v);
/** The AI-suggested source while picking; "Use" makes it the source. */
export function SuggestedSource({node,reason,onUse}:{node:UIElement;reason:string;onUse:(id:string)=>void}){
 return <div className="ai-flow-source-row"><i style={{background:node.bg||node.color||'#eef1f4'}} aria-hidden="true"/><div><strong title={node.label}>{node.label}</strong><small>{node.library?"Library":node.screen} · {reason}</small></div><button type="button" className="ai-flow-link" onClick={()=>onUse(node.id)}>Use</button></div>;
}
export default function SelectionAIActions({ids,nodes,sourceId,onSource,picking,onPicking,onPreview,onApply,onUndo,canUndo,onState,onEvent,onLocateLibrary}:Props){
 const [mode,setMode]=useState<'library'|'source'|null>(null),[categories,setCategories]=useState<ActionCategory[]>([]),[preview,setPreview]=useState(false),[more,setMore]=useState(false),[dismissed,setDismissed]=useState(false),[needCategory,setNeedCategory]=useState(false);
 const [sourceRoot,setSourceRoot]=useState<string|null>(null),[suggestion,setSuggestion]=useState<string|null>(null),[suggesting,setSuggesting]=useState(false),[showList,setShowList]=useState(false);
 const switchingLevel=useRef(false),suggestionFor=useRef<string|null>(null);
 const [instruction,setInstruction]=useState(''),[submitted,setSubmitted]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[result,setResult]=useState('');
 const pending=useRef<AbortController|null>(null),key=ids.join('|'),identity=JSON.stringify([ids,nodes]),currentIdentity=useRef(identity);currentIdentity.current=identity;
 const committedIdentity=useRef<string|null>(null);
 const selected=roots(ids,nodes),editable=selected.length>0&&selected.every(n=>!n.library);
 const source=nodes.find(n=>n.id===sourceId),spacing=unevenSpacing(ids,nodes);
 const rootSource=nodes.find(n=>n.id===sourceRoot)||source,levels=mode==='source'&&rootSource?sourceLevels(rootSource.id,nodes):[];
 const targetIds=mode==='source'?levelTargets(ids,nodes,sourceId,rootSource?.id||null):ids;
 let changes:ReturnType<typeof selectionStyleChanges>=[],issue='';
 try{if(mode==='library'||mode==='source'&&sourceId)changes=selectionStyleChanges(targetIds,nodes,mode==='source'?sourceId!:undefined);}catch(error){issue=(error as Error).message;}
 const chosen=changes.filter(c=>categories.includes(c.category));
 let proposal:EditProposal|undefined;
 try{if(chosen.length)proposal=categoryProposal(targetIds,nodes,changes,categories,mode==='source'?sourceId!:undefined);}catch(error){issue=(error as Error).message;}
 const patches=proposal?proposalPatches(proposal,proposal.mappings.map(m=>m.id),nodes):[];
 const patchKey=JSON.stringify(patches);
 useEffect(()=>{pending.current?.abort();setMode(null);setCategories([]);setPreview(false);setMore(false);setDismissed(false);setInstruction('');setSubmitted('');setBusy(false);setMessage('');setResult('');setSuggestion(null);setShowList(false);suggestionFor.current=null;onPreview([]);onPicking(false);return()=>{pending.current?.abort();onPreview([]);};},[key]);
 useEffect(()=>{
  if(busy){pending.current?.abort();setMessage('The document changed. Submit the command again.');}
  if(committedIdentity.current&&committedIdentity.current!==identity){setResult('');setSubmitted('');committedIdentity.current=null;}
  setBusy(false);setPreview(false);setCategories([]);onPreview([]);
 },[nodes]);
 useEffect(()=>{const inside=!!(sourceId&&sourceRoot&&descendants([sourceRoot],nodes).some(n=>n.id===sourceId));if(!switchingLevel.current&&!inside)setSourceRoot(sourceId);switchingLevel.current=false;const picked=mode==='source'&&!!sourceId;setCategories(picked?[...ACTION_CATEGORIES]:[]);setPreview(picked);onPreview([]);},[sourceId]);
 useEffect(()=>{
  if(mode!=='source'||sourceId||!editable||suggestionFor.current===identity)return;
  suggestionFor.current=identity;let done=false;const abort=new AbortController();setSuggestion(null);setSuggesting(true);
  void(async()=>{try{const contextId=crypto.randomUUID(),result=await requestAI({task:'editing',contextId,targetIds:[...ids],document:nodes,instruction:'Suggest exactly one matchStyles reference layer for these targets. Choose a semantically related existing layer using role, type, hierarchy and screen context. Preserve content; use role all. Do not suggest other operations or invent IDs.'},{signal:abort.signal});const id=suggestedLayerId(result.plan,ids,nodes);if(!abort.signal.aborted)setSuggestion(id);}catch{/* No suggestion row without a valid suggestion. */}finally{done=true;if(!abort.signal.aborted)setSuggesting(false);}})();
  return()=>{abort.abort();if(!done){suggestionFor.current=null;setSuggesting(false);}};
 },[mode,sourceId,identity]);
 useEffect(()=>{setNeedCategory(false);},[categories.join('|'),mode]);
 useEffect(()=>{onPreview(preview?patches:[]);},[preview,patchKey]);
 useEffect(()=>{if(!picking&&!more)return;const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(picking&&mode==='source'&&!sourceId)dismiss();else onPicking(false);setMore(false);}};window.addEventListener('keydown',escape,true);return()=>window.removeEventListener('keydown',escape,true);},[picking,more]);
 function reset(){pending.current?.abort();setBusy(false);onPreview([]);setPreview(false);setCategories([]);setMessage('');setResult('');setSubmitted('');setMore(false);onPicking(false);}
 function start(next:'library'|'source'){reset();setMode(next);setDismissed(true);onEvent?.('action_menu_opened');if(next==='library'){setCategories([...ACTION_CATEGORIES]);setPreview(true);}else{onSource(null);onPicking(true);}onState(next==='library'?'Previewing Changes':'Choosing Action');}
 function commit(p:EditProposal,summary:string){try{const edits=changedPatches(nodes,proposalPatches(p,p.mappings.map(m=>m.id),nodes));if(!edits.length){setMessage('These properties already match.');return;}onPreview([]);setPreview(false);committedIdentity.current=JSON.stringify([ids,applyPatches(nodes,edits)]);onApply(p,edits);onEvent?.('ai_action_applied',{patches:edits,ids:[...ids]});onPicking(false);setMode(null);setCategories([]);setResult(summary);setMessage('');setDismissed(true);setMore(false);onState('Changes Applied');}catch(error){setMessage((error as Error).message);}}
 function layout(op:LayoutOperation,title:string){try{const edits=layoutPatches(ids,nodes,op);commit({title,targetIds:[...ids],mappings:[{id:'layout',label:title,patches:edits}]},`${title} applied to ${selected.length} layers.`);}catch(error){setMessage((error as Error).message);}}
 async function ask(event:React.FormEvent){event.preventDefault();if(!editable||busy||!instruction.trim())return;reset();setMode(null);const text=instruction.trim();setSubmitted(text);setBusy(true);setDismissed(true);const controller=new AbortController();pending.current=controller;const snapshot=identity,contextId=crypto.randomUUID();onEvent?.('ai_edit_requested');
  try{const response=await requestAI({task:'editing',contextId,targetIds:[...ids],instruction:text,document:nodes},{signal:controller.signal});if(controller.signal.aborted||currentIdentity.current!==snapshot)return;if(response.contextId!==contextId)throw Error('The selection changed. Try again.');const plan=validateActionPlan(response.plan,nodes),p=compileActionPlan(plan,ids,nodes);commit(p,plan.title);setInstruction('');}
  catch(error){if(!controller.signal.aborted&&currentIdentity.current===snapshot)setMessage((error as Error).message);}finally{if(!controller.signal.aborted)setBusy(false);}
 }
 function dismiss(){reset();setMode(null);setDismissed(true);}
 function undo(){onPreview([]);onUndo();setResult('');setSubmitted('');setMessage('Changes undone.');onState('Reference Confirmed');}
 function layoutButton(op:LayoutOperation,title:string,icon=false){let reason='';try{layoutPatches(ids,nodes,op);}catch(error){reason=(error as Error).message;}return <button type="button" key={op} title={reason||title} aria-label={title} disabled={busy||!!reason} onClick={()=>layout(op,title)}>{icon?<AIIcon name={op}/>:title}</button>;}
 const excluded=new Set(descendants(ids,nodes).map(n=>n.id));
 const sources=nodes.filter(n=>n.type!=='screen'&&!excluded.has(n.id)&&selected.some(target=>target.type===n.type));
 const verb=mode==='library'?'Apply':'Copy',plural=(n:number)=>`${n} ${n===1?'change':'changes'}`;
 const sourceName=mode==='library'?'Studio Blue':source?.label||'source';
 const waitingForSource=mode==='source'&&!sourceId;
 function setPreviewMode(on:boolean){if(on===preview)return;setPreview(on);onEvent?.('edit_preview_toggled');onState(on?'Previewing Changes':'Choosing Action');}
 function applyChosen(){if(!chosen.length){setNeedCategory(true);return;}if(proposal)commit(proposal,`${mode==='library'?'Applied library styles':'Copied source styles'} · ${chosen.length} properties across ${new Set(chosen.map(c=>c.targetId)).size} layers.`);}
 const humanize=(value:string)=>value.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
 const targetType=selected[0]?humanize(selected[0].component||selected[0].type):'layer';
 const incompatible=/No compatible target/.test(issue);
 const sourceNotice=mode==='source'&&!!sourceId&&(!!issue||!changes.length);
 const sourceRow=rootSource&&<div className={`ai-flow-source-row ${issue?'is-warning':''}`}><i style={{background:rootSource.bg||rootSource.color||'#eef1f4'}} aria-hidden="true"/><div><strong title={rootSource.label}>{rootSource.label}</strong><small>Source · {rootSource.library?'Library':`${rootSource.screen} screen`}</small></div><button type="button" className={issue?'ai-flow-change-button':'ai-flow-link'} onClick={()=>repick()}>Change</button></div>;
 const suggested=nodes.find(n=>n.id===suggestion);
 const suggestionReason=suggested&&selected[0]?(suggested.component&&suggested.component===selected[0].component?'same component':suggested.role&&suggested.role===selected[0].role?'same role':'same type'):'';
 const pickedChanges=chosen.length,pickedCategories=[...new Set(chosen.map(c=>c.category))].join(', ');
 function chooseLevel(id:string){if(id===sourceId)return;switchingLevel.current=true;onSource(id);}
 function applySuggestion(id:string){onSource(id);onPicking(false);}
 function repick(){setCategories([]);setPreview(false);onPreview([]);onSource(null);onPicking(true);}
 return <AIActionsPanel count={selected.length}>
  <div className="ai-flow-modes" role="group" aria-label="AI action mode"><button type="button" disabled={!editable||busy} aria-pressed={mode==='library'} onClick={()=>start('library')}>Match library</button><button type="button" disabled={!editable||busy} aria-pressed={mode==='source'} onClick={()=>start('source')}>Pick source</button></div>
  {!editable&&<p className="ai-actions-empty">Select editable layers to make changes.</p>}
  {waitingForSource&&<div className="ai-flow-source">
   <div className="ai-flow-dropzone" role="status"><MousePointer2 size={18} aria-hidden="true"/><strong>Click an object to copy from</strong><small>Picks the whole object. Double-click for a layer inside.</small></div>
   {!showList?<button type="button" className="ai-flow-link ai-flow-list-link" onClick={()=>setShowList(true)}>Choose from list</button>:<select aria-label="Source layer" value={sourceId||''} onChange={e=>{onSource(e.target.value||null);onPicking(false);}}><option value="">Choose a source layer</option>{sources.map(n=><option key={n.id} value={n.id}>{n.screen} / {n.label}</option>)}</select>}
   {(suggesting||suggested)&&<div className="ai-flow-suggested"><p className="ai-flow-label">Suggested</p>{suggesting?<p className="ai-flow-hint-muted" role="status">Looking for a similar layer…</p>:suggested&&<SuggestedSource node={suggested} reason={suggestionReason} onUse={applySuggestion}/>}</div>}
   <button type="button" className="ai-flow-secondary" title="Esc to cancel" onClick={dismiss}>Cancel picking</button>
  </div>}
  {mode==='source'&&!!sourceId&&<div className="ai-flow-result">
   <div className="ai-flow-source-group">{sourceRow}{sourceNotice&&(issue?<p className="ai-flow-status is-warning" role="status"><CircleAlert size={15} aria-hidden="true"/>{incompatible?`Can't style a ${targetType}. Pick another ${targetType}.`:issue}</p>:<p className="ai-flow-status is-success" role="status"><CircleCheck size={15} aria-hidden="true"/>Styles already match. Nothing to copy.</p>)}</div>
   {levels.length>0&&<div className="ai-flow-levels"><p className="ai-flow-label">Copy from</p><div role="group" aria-label="Copy from">{levels.map(level=><button type="button" key={level.id} aria-pressed={level.id===sourceId} onClick={()=>chooseLevel(level.id)}>{level.label}</button>)}</div></div>}
   {sourceNotice?<button type="button" className="ai-flow-secondary" onClick={dismiss}>{issue?'Cancel':'Done'}</button>:<>
    <p className="ai-flow-meta">{plural(pickedChanges)} · {pickedCategories}</p>
    <div className="ai-flow-footer"><button type="button" className="ai-flow-primary" disabled={!!issue} onClick={applyChosen}>Copy {plural(pickedChanges)}</button><button type="button" className="ai-flow-ghost" onClick={dismiss}>Dismiss</button></div>
   </>}
  </div>}
    {mode==='library'&&<div className="ai-flow-result">
   <div className="ai-flow-summary"><strong>{issue||(changes.length?(mode==='source'?`${plural(changes.length)} to copy`:`${plural(changes.length)} from ${sourceName}`):'These styles already match.')}</strong>{mode==='library'&&onLocateLibrary&&<button type="button" className="ai-flow-link" onClick={onLocateLibrary}>View library</button>}</div>
   {!!changes.length&&<>
    <div className="ai-flow-categories" role="group" aria-label="Property categories">{ACTION_CATEGORIES.map(category=>{const count=changes.filter(c=>c.category===category).length,on=categories.includes(category);return count?<button type="button" key={category} aria-pressed={on} onClick={()=>setCategories(previous=>previous.includes(category)?previous.filter(c=>c!==category):[...previous,category])}>{on&&<Check size={13} aria-hidden="true"/>}{category} {count}</button>:null;})}</div>
    <div className="ai-flow-preview"><span>Preview</span><div className="ai-flow-segmented" role="group" aria-label="Canvas preview"><button type="button" aria-pressed={!preview} disabled={!chosen.length} onClick={()=>setPreviewMode(false)}>Before</button><button type="button" aria-pressed={preview} disabled={!chosen.length} onClick={()=>setPreviewMode(true)}>After</button></div></div>
    {!!chosen.length&&<details className="ai-flow-review"><summary>See all {plural(chosen.length)}<ChevronDown size={16} aria-hidden="true"/></summary><div className="ai-flow-details">{chosen.map(change=><div className="ai-flow-change" key={change.id}><small>{nodes.find(n=>n.id===change.targetId)?.label} · {fieldLabels[change.property]}</small><div>{change.category==='Colors'&&change.property!=='border'&&<i style={{backgroundColor:String(change.before??'transparent')}}/>}<span title={display(change.before)}>{display(change.before)}</span><b>→</b>{change.category==='Colors'&&change.property!=='border'&&<i style={{backgroundColor:String(change.after)}}/>}<span title={display(change.after)}>{display(change.after)}</span></div></div>)}</div></details>}
   </>}
   <div className="ai-flow-footer">{!!changes.length&&<button type="button" className="ai-flow-primary" disabled={!!issue} onClick={applyChosen}>{verb} {plural(chosen.length)}</button>}<button type="button" className="ai-flow-ghost" onClick={dismiss}>Dismiss</button></div>
   {needCategory&&<p className="ai-flow-hint" role="status">Turn on at least one category</p>}
  </div>}
  {!mode&&!dismissed&&spacing&&<div className="ai-flow-suggestion"><p>Gaps are uneven ({spacing.gaps.map(v=>Math.round(v*10)/10).join(', ')} px). Make them all {Math.round(spacing.gap*10)/10} px?</p><div className="ai-flow-footer"><button type="button" className="ai-flow-primary" onClick={()=>layout('spacing','Even spacing')}>Even spacing</button><button type="button" className="ai-flow-ghost" onClick={()=>setDismissed(true)}>Dismiss</button></div></div>}
  {submitted&&<p className="ai-flow-user">{submitted}</p>}
  {(busy||result||message)&&<div className="ai-flow-suggestion" role="status"><p>{busy?'Making changes…':message||result}</p>{busy?<div className="ai-flow-footer"><button type="button" className="ai-flow-ghost" onClick={()=>{pending.current?.abort();setBusy(false);setMessage('Request cancelled.');}}>Cancel</button></div>:result&&<div className="ai-flow-footer"><button type="button" className="ai-flow-secondary" disabled={!canUndo} onClick={undo}>Undo</button><button type="button" className="ai-flow-ghost" onClick={()=>{setResult('');setSubmitted('');}}>Dismiss</button></div>}</div>}
  {selected.length>1&&<div className="ai-flow-layout"><div role="group" aria-label="Align and distribute">{alignment.map(([op,title])=>layoutButton(op,title,true))}<span/><button type="button" aria-label="More layout options" aria-expanded={more} onClick={()=>setMore(!more)}><AIIcon name="more"/></button></div>{more&&<div className="ai-flow-more" role="group" aria-label="More layout options">{moreActions.map(([op,title])=>layoutButton(op,title))}</div>}</div>}
  <form className="ai-command" onSubmit={ask}><AIIcon/><input aria-label="Ask AI to change selection" maxLength={500} placeholder="Ask AI to change…" disabled={!editable||busy} value={instruction} onChange={e=>setInstruction(e.target.value)}/><button type="submit" aria-label="Submit change" disabled={!editable||busy||!instruction.trim()}><AIIcon name="send"/></button></form>
 </AIActionsPanel>;
}
