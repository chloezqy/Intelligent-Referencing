import type {SemanticCandidate, SemanticRequest} from './semanticInterpretation';
import {generateScopeInterpretations} from './utils';
import {distinctCandidates, resolveScopeIds} from './gestureContext';
import {descendants, roots} from './editing';

/** Immediate, explainable alternatives; these use authored metadata, not learned semantics. */
export function localReferenceCandidates(request:SemanticRequest):SemanticCandidate[]{
 const {elements,scope}=request;
 const eligible=new Set(elements.map(n=>n.id));
 const examples=(request.exemplarIds.length?request.exemplarIds:request.selectedIds).filter(id=>eligible.has(id));
 const indicated=roots(examples,elements).map(n=>n.id);
 if(!indicated.length)return [];
 const candidates:SemanticCandidate[]=[];
 const add=(id:string,label:string,ids:string[],reason:string)=>{
  const elementIds=resolveScopeIds(ids,elements,scope);
  if(elementIds.length)candidates.push({id:`local-${id}`,label,elementIds,evidenceIds:[...examples],source:'rule-based',level:'structural',reason});
 };
 add('exact',scope==='exemplars'?'Indicated layers':'Matching objects',indicated,scope==='exemplars'?'Directly indicated objects; nested children are represented by their parent.':'Matching recorded roles and types within this scope; card matches also preserve component identity.');
 const tree=descendants(indicated,elements);
 for(const [role,label] of [['productTitle','Product titles'],['primaryCTA','Primary actions'],['productImage','Product images']] as const){
  const ids=tree.filter(n=>n.role===role).map(n=>n.id);
  if(ids.length)add(role,label,ids,`Recorded ${role} roles inside the indicated objects; expanded only within the chosen scope.`);
 }
 for(const interpretation of generateScopeInterpretations(examples,elements,scope)){
  add(interpretation.id,interpretation.label,interpretation.selectedIds,interpretation.reasoning);
 }
 return distinctCandidates(candidates).slice(0,4);
}
