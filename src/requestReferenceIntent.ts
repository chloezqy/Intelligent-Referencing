import {requestAI} from './aiClient';
import {explicitIntentCount,explicitSavedState,parseLocalIntent,resolveReferenceIntent,validateIntentDecision,type IntentContext,type IntentResolution} from './referenceIntent';

let sequence=0;
type ResolvedIntent=IntentResolution & {usedModel?:boolean};

/** One explicit submission. Complete local requests never need an upstream call. */
export async function requestReferenceIntent(
 instruction:string,context:IntentContext,signal?:AbortSignal,transport=requestAI
):Promise<ResolvedIntent>{
 let decision=parseLocalIntent(instruction,context);
 const usedModel=!decision;
 if(!decision){
  const response=await transport({
   task:'reference-intent',contextId:`intent-${++sequence}`,intent:instruction,scope:context.scope,document:context.nodes,
   examples:context.examples,touched:context.membership.touchedIds,active:context.activeIds,
   excluded:context.membership.excludedIds,included:context.membership.includedIds,previous:context.previous
  },{signal});
  decision=validateIntentDecision(response.decision,context.eligibleIds);
  const count=explicitIntentCount(instruction);
  if(decision.status==='execute'){
   if(count&&(decision.plan.count!==count.count||count.additional&&decision.plan.operation!=='add')){
    return {status:'error',message:'I could not verify the requested count and conditions together. Try making the object type and count explicit.'};
   }
   const saved=explicitSavedState(instruction);
   if(saved!==undefined){
    const conditions=decision.plan.conditions.filter(condition=>condition.field!=='saved');
    decision={...decision,plan:{...decision.plan,conditions:[...conditions,{field:'saved',operator:'is',value:String(saved)}]}};
   }
   // Do not let a model turn the length of the current selection into an inferred limit.
   if(!count&&decision.plan.order!=='below'&&!/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)\s+(?:more\s+|additional\s+)?(?:objects?|cards?|images?|buttons?|layers?|matches?|results?)\b/i.test(instruction)){
    decision={...decision,plan:{...decision.plan,count:null}};
   }
  }
 }
 if(decision.status!=='execute')return {status:'error',message:decision.message};
 const result=resolveReferenceIntent(decision.plan,context);
 return result.status==='success'?{...result,usedModel}:result;
}
