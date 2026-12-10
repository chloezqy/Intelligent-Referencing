import type {InferredReference,Interpretation,ReferenceMembership,UIElement} from './types';
import {descendants,roots} from './editing.js';
import {layerPath,canvasSelectionTarget} from './selectionInteraction.js';

export type MembershipReason='touched'|'same_component'|'same_semantic_role'|'inside_example'|'manual_inclusion'|'interpretation'|'excluded'|'excluded_descendant';
export const MEMBERSHIP_REASONS:Record<MembershipReason,string>={
 touched:'Directly indicated by your gesture.',same_component:'Same component family as your examples.',
 same_semantic_role:'Same semantic role as a layer in your examples.',inside_example:'Inside an indicated example.',
 manual_inclusion:'Added by you.',interpretation:'Included by the current interpretation.',
 excluded:'Excluded by you. Kept out across scopes and interpretations.',excluded_descendant:'Contains, or belongs to, an excluded layer.'
};
const unique=(ids:string[])=>[...new Set(ids)];
const available=(ids:string[],nodes:UIElement[])=>unique(ids).filter(id=>nodes.some(n=>n.id===id&&n.type!=='screen'&&!n.library));
export function initialMembership(ids:string[],nodes:UIElement[]):ReferenceMembership{
 return {touchedIds:roots(available(ids,nodes),nodes).map(n=>n.id),excludedIds:[],includedIds:[]};
}
export function membershipFor(reference:InferredReference,nodes:UIElement[]):ReferenceMembership{
 return reference.membership||initialMembership(reference.exemplarIds,nodes);
}
const related=(a:string,b:string,nodes:UIElement[])=>a===b||layerPath(a,nodes).some(n=>n.id===b)||layerPath(b,nodes).some(n=>n.id===a);
/** Original evidence is retained; explicitly excluded examples stop seeding inference. */
export function activeExampleIds(state:ReferenceMembership,nodes:UIElement[]){
 return available(state.touchedIds,nodes).filter(id=>!layerPath(id,nodes).some(layer=>state.excludedIds.includes(layer.id)));
}
/** Exclusions are stored even when out of scope or unavailable. Ancestors cannot swallow a hole. */
export function resolveMembership(state:ReferenceMembership,candidateIds:string[],nodes:UIElement[]){
 const candidates=available(candidateIds,nodes);
 const blocked=(id:string)=>state.excludedIds.some(excluded=>related(id,excluded,nodes));
 const selectedIds=roots(available([...candidates,...state.includedIds],nodes).filter(id=>!blocked(id)),nodes).map(n=>n.id);
 const touchedIds=activeExampleIds(state,nodes);
 return {selectedIds,touchedIds,inferredIds:selectedIds.filter(id=>!touchedIds.includes(id)),excludedIds:unique(state.excludedIds),
  blockedIds:candidates.filter(id=>blocked(id)&&!state.excludedIds.includes(id)),
  missingIds:unique([...state.touchedIds,...candidateIds,...state.includedIds]).filter(id=>!nodes.some(n=>n.id===id))};
}
/** Natural-language refinements define an exact result; gesture examples remain provenance, not forced matches. */
export function resolveInterpretationMembership(state:ReferenceMembership,candidateIds:string[],interpretation:Interpretation|undefined,nodes:UIElement[]){
 if(!interpretation?.id.startsWith('intent-'))return resolveMembership(state,candidateIds,nodes);
 const resolved=resolveMembership({...state,touchedIds:[]},candidateIds,nodes);
 return {...resolved,touchedIds:activeExampleIds(state,nodes)};
}
export function editMembership(state:ReferenceMembership,id:string,include:boolean,nodes:UIElement[]):ReferenceMembership{
 if(!available([id],nodes).length)return state;
 return include?{...state,excludedIds:state.excludedIds.filter(value=>value!==id),includedIds:unique([...state.includedIds,id])}
  :{...state,excludedIds:unique([...state.excludedIds,id]),includedIds:state.includedIds.filter(value=>value!==id)};
}
export function resetMembership(state:ReferenceMembership):ReferenceMembership{return {...state,excludedIds:[],includedIds:[]};}
/** Match canvas hits at the current interpretation's depth; Cmd/Ctrl retains deep selection. */
export function membershipCanvasTarget(rawId:string,state:ReferenceMembership,candidateIds:string[],nodes:UIElement[],options:{deep?:boolean;extend?:boolean}={}){
 const hit=nodes.find(n=>n.id===rawId);if(!hit||hit.type==='screen'||hit.library)return undefined;
 if(options.deep)return hit;
 const path=layerPath(rawId,nodes).reverse();
 const types=new Set(nodes.filter(node=>candidateIds.includes(node.id)&&!node.library&&node.type!=='screen').map(node=>node.type));
 if(types.size){
  const matchesType=(node:UIElement)=>!node.library&&types.has(node.type);
  const contextualHit=path.find(matchesType);
  if(contextualHit)return contextualHit;
  if(state.includedIds.includes(rawId)||state.excludedIds.includes(rawId))return hit;

  // Resolve a composite only when its matching child is unambiguous.
  for(const parent of path){
   const matches=descendants([parent.id],nodes).filter(node=>node.id!==parent.id&&matchesType(node));
   if(matches.length===1)return matches[0];
   if(matches.length>1)return undefined;
  }
  return undefined;
 }

 const known=new Set([...state.touchedIds,...state.excludedIds,...state.includedIds]);
 return path.find(node=>known.has(node.id))||canvasSelectionTarget(rawId,nodes,resolveMembership(state,candidateIds,nodes).selectedIds,{extend:true})||hit;
}
export function membershipReason(id:string,state:ReferenceMembership,interpretation:Interpretation|undefined,nodes:UIElement[]):MembershipReason{
 if(state.excludedIds.includes(id))return 'excluded';
 if(state.excludedIds.some(excluded=>related(id,excluded,nodes)))return 'excluded_descendant';
 if(state.touchedIds.includes(id))return 'touched';
 if(state.includedIds.includes(id))return 'manual_inclusion';
 if(interpretation?.source!=='rule-based')return 'interpretation';
 const positiveIds=activeExampleIds(state,nodes),target=nodes.find(n=>n.id===id),examples=nodes.filter(n=>positiveIds.includes(n.id));
 if(target?.component&&examples.some(n=>n.type===target.type&&n.component===target.component))return 'same_component';
 const tree=descendants(positiveIds,nodes);
 if(target?.role&&tree.some(n=>n.type===target.type&&n.role===target.role))return 'same_semantic_role';
 if(tree.some(n=>n.id===id))return 'inside_example';
 return 'interpretation';
}
export function confirmMembership(reference:InferredReference,interpretation:Interpretation,nodes:UIElement[]):InferredReference{
 const membership=membershipFor(reference,nodes),resolved=resolveInterpretationMembership(membership,interpretation.selectedIds,interpretation,nodes);
 if(!resolved.selectedIds.length)throw Error('Include at least one available layer before confirming.');
 return {...reference,label:interpretation.label,scope:interpretation.scope,selectionMethod:'smart-ref',matchingRole:interpretation.matchingRole,matchingComponent:interpretation.matchingComponent,
  selectedIds:[...resolved.selectedIds],exemplarIds:resolved.selectedIds.filter(id=>membership.touchedIds.includes(id)),
  activeInterpretation:structuredClone(interpretation),membership:structuredClone(membership)};
}
/** Use the same frozen IDs for transformation, presence and saved-reference handoff. */
export function validReferenceIds(reference:InferredReference,nodes:UIElement[]){
 if(!reference.membership)return available(reference.selectedIds,nodes);
 return resolveInterpretationMembership({...reference.membership,includedIds:[]},reference.selectedIds,reference.activeInterpretation,nodes).selectedIds;
}
