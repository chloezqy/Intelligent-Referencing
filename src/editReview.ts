import type {UIElement} from './types';
import {validatePatches,type EditProposal,type Patch} from './editing';

export interface EditReview {proposal:EditProposal;snapshot:string}
export function createEditReview(proposal:EditProposal,nodes:UIElement[]):EditReview{
 validatePatches(nodes,proposal.targetIds,proposal.mappings.flatMap(m=>m.patches));
 return {proposal:structuredClone(proposal),snapshot:JSON.stringify(nodes)};
}
/** Reject stale plans and conflicting enabled steps; partial acceptance remains inside frozen targets. */
export function reviewedPatches(review:EditReview,enabled:string[],nodes:UIElement[]):Patch[]{
 if(review.snapshot!==JSON.stringify(nodes))throw Error('The document changed. Request a new plan before applying.');
 if(enabled.some(id=>!review.proposal.mappings.some(m=>m.id===id)))throw Error('Unknown plan step.');
 const merged=new Map<string,Partial<UIElement>>();
 for(const mapping of review.proposal.mappings.filter(m=>enabled.includes(m.id)))for(const patch of mapping.patches){
  const prior=merged.get(patch.id)||{};
  for(const [key,value] of Object.entries(patch.changes)){
   if(Object.hasOwn(prior,key)&&prior[key as keyof UIElement]!==value)throw Error('Two steps change the same property differently. Keep only one of those steps.');
  }
  merged.set(patch.id,{...prior,...patch.changes});
 }
 const patches=[...merged].flatMap(([id,values])=>{
  const node=nodes.find(n=>n.id===id)!;
  const changes=Object.fromEntries(Object.entries(values).filter(([key,value])=>node?.[key as keyof UIElement]!==value));
  return Object.keys(changes).length?[{id,changes}]:[];
 });
 validatePatches(nodes,review.proposal.targetIds,patches);
 return patches;
}

/** Verify expected values and that no other object properties changed. No model is needed. */
export function verifyEdit(before:UIElement[],after:UIElement[],patches:Patch[]){
 const updates=new Map<string,Partial<UIElement>>();
 for(const patch of patches)updates.set(patch.id,{...updates.get(patch.id),...patch.changes});
 const invalid=()=>{throw Error('The resulting document does not match the reviewed changes.');};
 if(before.length!==after.length||[...updates.keys()].some(id=>!before.some(n=>n.id===id)))invalid();
 before.forEach((node,index)=>{
  const next=after[index],changes=updates.get(node.id)||{};
  if(!next||next.id!==node.id)invalid();
  const keys=new Set([...Object.keys(node),...Object.keys(next),...Object.keys(changes)]);
  for(const key of keys){const expected=Object.hasOwn(changes,key)?changes[key as keyof UIElement]:node[key as keyof UIElement];if(next[key as keyof UIElement]!==expected)invalid();}
 });
 return {layers:updates.size,properties:[...updates.values()].reduce((sum,p)=>sum+Object.keys(p).length,0)};
}
