import {useEffect,useMemo,useRef,useState} from 'react';
import type {SemanticCandidate} from './semanticInterpretation';
import {localReferenceCandidates} from './localReference';
import type {InferredReference,UIElement} from './types';
import {scopeElements} from './gestureContext';
import {initialMembership} from './referenceMembership';
import {requestReferenceIntent} from './requestReferenceIntent';
import type {IntentContext} from './referenceIntent';

type SuccessfulRefinement={candidate:SemanticCandidate;instruction:string;poolIds:string[];message:string};
type RefinementResult=SuccessfulRefinement|{message:string;candidate?:undefined};

/** Local suggestions stay independent of explicit natural-language requests. */
export function useSemanticSuggestions(selection:InferredReference|null,nodes:UIElement[]){
 const localKey=selection?JSON.stringify([selection.exemplarIds,selection.selectedIds,selection.scope,nodes]):'';
 const key=selection?JSON.stringify([localKey,selection.membership]):'';
 const local=useMemo(()=>{
  if(!selection)return [];
  const elements=scopeElements(selection.exemplarIds.length?selection.exemplarIds:selection.selectedIds,nodes,selection.scope);
  return localReferenceCandidates({contextId:'local',selectedIds:selection.selectedIds,exemplarIds:selection.exemplarIds,scope:selection.scope,elements});
 },[localKey]);
 const current=useRef(key);current.current=key;
 const controller=useRef<AbortController|null>(null);
 const [state,setState]=useState<{key:string;loading:boolean;result?:SuccessfulRefinement}>({key,loading:false});
 const previous=useRef<SuccessfulRefinement|undefined>(undefined);
 const sequence=useRef(0);
 useEffect(()=>{
  controller.current?.abort();setState({key,loading:false});
  return()=>controller.current?.abort();
 },[key]);
 const request=async(instruction:string,activeIds:string[],interpretationId:string|undefined):Promise<RefinementResult|undefined>=>{
  if(!selection||!instruction.trim())return;
  const membership=selection.membership??initialMembership(selection.exemplarIds,nodes);
  const examples=selection.exemplarIds;
  const anchors=examples.length?examples:membership.touchedIds.length?membership.touchedIds:activeIds;
  const eligibleIds=scopeElements(anchors,nodes,selection.scope).filter(node=>!node.library).map(node=>node.id);
  if(!eligibleIds.length)return {message:'Select or draw across the layers you mean.'};
  const history=previous.current?.candidate.id===interpretationId?previous.current:undefined;
  const context:IntentContext={
   nodes,eligibleIds,scope:selection.scope,examples,activeIds,membership,
   ...(history?{previous:{instruction:history.instruction,poolIds:history.poolIds}}:{})
  };
  controller.current?.abort();
  const abort=new AbortController();controller.current=abort;
  setState(last=>({...last,key,loading:true}));
  try{
   const result=await requestReferenceIntent(instruction,context,abort.signal);
   if(abort.signal.aborted||current.current!==key)return;
   if(result.status==='error')return {message:result.message};
   const candidate:SemanticCandidate={
    id:`intent-${++sequence.current}`,label:result.label,reason:result.message,source:result.usedModel?'model':'rule-based',level:'semantic',
    elementIds:result.ids,evidenceIds:examples.filter(id=>eligibleIds.includes(id))
   };
   const refinement={candidate,instruction,poolIds:result.poolIds,message:result.message};
   previous.current=refinement;
   setState({key,loading:false,result:refinement});
   return refinement;
  }catch(error){
   if(!abort.signal.aborted&&current.current===key)return {message:error instanceof Error?error.message:'AI unavailable. Your reference is unchanged.'};
  }finally{
   if(!abort.signal.aborted&&current.current===key)setState(last=>({...last,loading:false}));
  }
 };
 const cancel=()=>{controller.current?.abort();setState(last=>({...last,loading:false}));};
 const reset=()=>{cancel();previous.current=undefined;setState({key,loading:false});};
 const result=state.key===key?state.result:undefined;
 return {key,loading:state.key===key&&state.loading,candidates:result?[result.candidate,...local]:local,request,cancel,reset};
}
