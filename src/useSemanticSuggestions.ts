import {referenceCandidates} from './referenceCandidates';
import type {ReferenceRefinementResult} from './referenceChat';
import {useEffect,useMemo,useRef,useState} from 'react';
import {SemanticCandidate} from './semanticInterpretation';
import {localReferenceCandidates} from './localReference';
import {modelSemanticProvider} from './modelSemanticProvider';
import {InferredReference,UIElement} from './types';
import {scopeElements,distinctCandidates,resolveScopeIds} from './gestureContext';
/** Requests use the current draft scope and replace any older in-flight interpretation. */
export function useSemanticSuggestions(selection:InferredReference|null,nodes:UIElement[]){
 const key=selection?JSON.stringify([selection.exemplarIds,selection.selectedIds,selection.scope,nodes]):'';
 const local=useMemo(()=>{if(!selection)return [];const elements=scopeElements(selection.exemplarIds.length?selection.exemplarIds:selection.selectedIds,nodes,selection.scope);return localReferenceCandidates({contextId:'local',selectedIds:selection.selectedIds,exemplarIds:selection.exemplarIds,scope:selection.scope,elements});},[key]);
 const current=useRef(key);current.current=key;
 const controller=useRef<AbortController|null>(null),cache=useRef(new Map<string,SemanticCandidate[]>());
 const [state,setState]=useState<{key:string;loading:boolean;candidates:SemanticCandidate[];message:string;done:boolean}>({key,loading:false,candidates:[],message:'',done:false});
 useEffect(()=>{controller.current?.abort();setState({key,loading:false,candidates:[],message:'',done:false});return()=>controller.current?.abort();},[key]);
 const request=async(intent:string,refresh=false):Promise<ReferenceRefinementResult|undefined>=>{
  intent=intent.trim();
  if(!intent)return;
  const requestKey=JSON.stringify([key,intent]);
  if(!selection)return;
  if(!selection.selectedIds.length){const message='Select or draw across the layers you mean.';setState({key,loading:false,candidates:[],message,done:true});return {status:'error',message};}
  controller.current?.abort();
  const saved=refresh?undefined:cache.current.get(requestKey);if(saved){setState({key,loading:false,candidates:saved,message:'',done:true});return {status:'success',count:referenceCandidates(saved,local).length};}
  const abort=new AbortController();controller.current?.abort();controller.current=abort;setState({key,loading:true,candidates:[],message:'',done:false});
  const elements=scopeElements(selection.exemplarIds.length?selection.exemplarIds:selection.selectedIds,nodes,selection.scope),eligible=new Set(elements.map(n=>n.id));
  try{const output=await modelSemanticProvider.interpret({contextId:String(++requestSequence),selectedIds:selection.selectedIds.filter(id=>eligible.has(id)),exemplarIds:selection.exemplarIds.filter(id=>eligible.has(id)),scope:selection.scope,intent,elements,document:nodes},abort.signal);
   if(abort.signal.aborted||current.current!==key)return;
   const candidates=distinctCandidates(output.map(c=>({...c,elementIds:resolveScopeIds(c.elementIds,elements,selection.scope)})));cache.current.set(requestKey,candidates);if(cache.current.size>12)cache.current.delete(cache.current.keys().next().value!);
   setState({key,loading:false,candidates,message:candidates.length?'':'No additional interpretations. Local interpretations remain available.',done:true});
   return {status:'success',count:referenceCandidates(candidates,local).length};
  }catch(error){if(!abort.signal.aborted&&current.current===key){const message=error instanceof Error?error.message:'AI unavailable. Local interpretations remain available.';setState({key,loading:false,candidates:[],message,done:false});return {status:'error',message};}}

 };
 const cancel=()=>{controller.current?.abort();setState(previous=>({...previous,loading:false}));};
 // `key` identifies the selection, scope and document these suggestions belong to; it changes whenever they are reset.
 return {key,loading:state.key===key&&state.loading,candidates:referenceCandidates(state.key===key?state.candidates:[],local),message:state.key===key?state.message:'',done:state.key===key&&state.done,request,cancel};
}
let requestSequence=0;
