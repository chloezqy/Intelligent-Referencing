import React,{useEffect,useMemo,useRef,useState} from 'react';
import {AlertCircle,ArrowLeftRight,Share2} from 'lucide-react';
import type {ComparisonContext,UserId} from '../collaboration';
import type {UIElement} from '../types';
import type {EditProposal,Patch} from '../editing';
import {comparisonSides} from '../comparisonSides';
import {defaultPairKeys,pairFromLabel,pairMismatch,pairStyleFacts} from '../pairStyleMatching';
import {ruleBasedRecommendations} from '../comparisonRecommendations';
import {useComparisonRecommendations} from '../useComparisonRecommendations';
import {unifiedReferenceProposal,unifiedPatches,type ReferenceShareDetails} from '../unifiedReference';
import StyleCategoryRows,{CanvasComparison} from './StyleCategoryRows';
import {ElementPreview} from './ReferencePreviewCard';
export interface PairStyleMatchProps {key?:string;context:ComparisonContext;nodes:UIElement[];user?:UserId;onPreview:(patches:Patch[])=>void;onApply:(proposal:EditProposal,patches:Patch[])=>boolean|void;onDismiss:()=>void;onShare?:(details:ReferenceShareDetails)=>void;onHover?:(ids:string[]|null)=>void}
export function PairChips({context,nodes,direction,user,onSwap}:{context:ComparisonContext;nodes:UIElement[];direction:'A'|'B';user?:UserId;onSwap:()=>void}){
 const sides=comparisonSides(context);
 const chip=(side:'A'|'B',from:boolean)=>{const ids=sides[side].elementIds,node=nodes.find(n=>n.id===ids[0]),name=ids.map(id=>nodes.find(n=>n.id===id)?.label||'Unavailable layer').join(', ');return <div className={`ai-pair-chip ${from?'is-from':''}`}><span className="ai-pair-thumbnail">{node&&<ElementPreview element={node} nodes={nodes}/>}</span><span><small>{from?pairFromLabel(context,direction,user):'To'}</small><strong>{name||'No layer selected'}</strong></span></div>;};
 return <div className="ai-pair-chips" aria-label="Style reference and target" tabIndex={-1}>{chip(direction,true)}<button type="button" aria-label="Swap reference and target" onClick={onSwap}><ArrowLeftRight size={14}/></button>{chip(direction==='A'?'B':'A',false)}</div>;
}
export default function PairStyleMatch({context,nodes,user,onPreview,onApply,onDismiss,onShare,onHover}:PairStyleMatchProps){
 const initial=context.designReference?.direction.referenceSide||(context.designReference?.direction.referenceUser==='B'?'B':'A');
 const [direction,setDirection]=useState<'A'|'B'>(initial);
 const facts=useMemo(()=>pairStyleFacts(context,nodes,direction),[context,nodes,direction]);
 const ai=useComparisonRecommendations(context,nodes),rules=useMemo(()=>ruleBasedRecommendations(context,nodes),[context,nodes]);
 const [keys,setKeys]=useState(()=>defaultPairKeys(facts,rules)),[preview,setPreview]=useState(true),[message,setMessage]=useState(''),[applying,setApplying]=useState(false),[needCategory,setNeedCategory]=useState(false);
 const touched=useRef(false),busy=useRef(false),root=useRef<HTMLDivElement>(null);
 const validKeys=keys.filter(key=>facts.transferable.some(row=>row.key===key));
 const result=useMemo(()=>{try{return {proposal:unifiedReferenceProposal(context,nodes,direction,validKeys,[]),error:''};}catch(error){return {proposal:null,error:(error as Error).message};}},[context,nodes,direction,validKeys.join('|')]);
 const proposal=result.proposal,patches=unifiedPatches(proposal),patchKey=JSON.stringify(patches);
 useEffect(()=>{const el=root.current;el?.closest('.design-ai-actions')?.scrollIntoView({block:'nearest',behavior:'auto'});el?.querySelector<HTMLElement>('.ai-pair-chips')?.focus({preventScroll:true});return()=>{onPreview([]);onHover?.(null);};},[]);
 useEffect(()=>{if(!touched.current&&ai.results.length)setKeys(defaultPairKeys(facts,ai.results));},[ai.results,facts]);
 useEffect(()=>{onPreview(preview?patches:[]);return()=>onPreview([]);},[preview,patchKey]);
 const swap=()=>{const next=direction==='A'?'B':'A',available=pairStyleFacts(context,nodes,next);touched.current=true;onHover?.(null);setDirection(next);setKeys(validKeys.filter(key=>available.transferable.some(row=>row.key===key)));setMessage('');};
 const toggle=(category:import('../selectionAIActions').ActionCategory)=>{touched.current=true;const group=facts.categoryKeys.get(category)||[],on=group.every(key=>validKeys.includes(key));setKeys(on?validKeys.filter(key=>!group.includes(key)):[...new Set([...validKeys,...group])]);setNeedCategory(false);setMessage('');};
 const categories=[...facts.categoryKeys].filter(([,group])=>group.every(key=>validKeys.includes(key))).map(([category])=>category);
 const apply=()=>{if(!validKeys.length){setNeedCategory(true);return;}if(!proposal||busy.current)return;busy.current=true;setApplying(true);try{const committed=onApply(proposal,patches);if(committed===false)throw Error('No changes were applied. Try again.');onPreview([]);onHover?.(null);touched.current=true;setKeys([]);setMessage(`Applied ${validKeys.length} ${validKeys.length===1?'style':'styles'}.`);}catch(error){setMessage((error as Error).message);}finally{busy.current=false;setApplying(false);}};
 const mismatch=pairMismatch(nodes.find(n=>n.id===facts.reference[0]),nodes.find(n=>n.id===facts.target[0]));
 const summary=`Reference: Layer ${direction} → Target: Layer ${direction==='A'?'B':'A'}. Selected properties: ${validKeys.join(', ')||'None'}.`;
 return <div ref={root} className="ai-flow-result ai-pair-match">
  <PairChips context={context} nodes={nodes} direction={direction} user={user} onSwap={swap}/>
  {mismatch&&<p className="ai-pair-mismatch" role="status"><AlertCircle size={13}/>{mismatch}</p>}
  {facts.reference.length!==1&&<p className="ai-flow-hint-muted">Choose one reference layer to match styles. Grouped selections can still be shared.</p>}
  {ai.message&&<div className="ai-pair-ai-status"><small>AI unavailable · Style matching remains available.</small>{ai.retryable&&<button type="button" onClick={ai.request}>Retry</button>}</div>}
  {!!facts.changes.length?<><StyleCategoryRows changes={facts.changes} categories={categories} onToggle={toggle} onHover={onHover}/><CanvasComparison preview={preview} empty={!validKeys.length} onChange={setPreview}/><div className="ai-flow-footer"><button type="button" className="ai-flow-primary" disabled={applying||!!result.error} onClick={apply}>{applying?'Applying…':`Apply ${validKeys.length} ${validKeys.length===1?'style':'styles'}`}</button><button type="button" className="ai-flow-ghost" onClick={onDismiss}>Dismiss</button></div></>:<div className="ai-match-status" role="status"><div><strong>{!mismatch&&facts.reference.length===1&&facts.target.length?'Styles already match. Only content differs.':'No compatible style changes available.'}</strong><button type="button" className="ai-flow-secondary" onClick={onDismiss}>Done</button></div></div>}
  {needCategory&&<p className="ai-flow-hint" role="status">Turn on at least one category</p>}
  {(message||result.error)&&<p className="ai-flow-hint-muted" role="status">{message||result.error}</p>}
  {onShare&&<button type="button" className="ai-pair-share" onClick={()=>onShare({summary,direction,keys:validKeys,overrides:[]})}><Share2 size={14}/>Share comparison</button>}
 </div>;
}
