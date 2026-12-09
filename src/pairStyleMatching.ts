import type {ComparisonContext,SharedReference,UserId} from './collaboration';
import {userName} from './collaboration';
import type {UIElement} from './types';
import {referenceProperties} from './unifiedReference';
import {EDITABLE_DIFFERENCES} from './comparisonResolution';
import {propertyCategory,type ActionCategory,type StyleChange} from './selectionAIActions';
import {comparisonSides,localComparison} from './comparisonSides';
import type {DifferenceRecommendation} from './comparisonRecommendations';
export function pairStyleFacts(context:ComparisonContext,nodes:UIElement[],direction:'A'|'B'){
 const properties=referenceProperties(context,nodes,direction),source=nodes.find(n=>n.id===properties.reference[0]);
 const changes:StyleChange[]=[];
 const categoryKeys=new Map<ActionCategory,string[]>();
 for(const row of properties.transferable){
  const property=EDITABLE_DIFFERENCES[row.key],category:ActionCategory=row.key==='dimensions'?'Size':propertyCategory(property)||'Layout';
  categoryKeys.set(category,[...(categoryKeys.get(category)||[]),row.key]);
  for(const id of properties.target){const target=nodes.find(n=>n.id===id);if(!source||!target)continue;
   for(const field of row.key==='dimensions'?['w','h'] as const:[property]){
    const before=target[field],after=source[field];if(before!==after)changes.push({id:`${id}:${field}`,targetId:id,property:field,before,after,category});
   }
  }
 }
 return {...properties,changes,categoryKeys};
}
export function defaultPairKeys(facts:ReturnType<typeof pairStyleFacts>,recommendations:DifferenceRecommendation[]){
 const style=[...facts.categoryKeys].filter(([category])=>category!=='Size'&&category!=='Layout');
 const suggested=style.filter(([,keys])=>keys.some(key=>recommendations.some(r=>r.key===key&&r.category==='suggested')));
 return (suggested.length?suggested:style).flatMap(([,keys])=>keys);
}
export function pairMismatch(reference:UIElement|undefined,target:UIElement|undefined){
 if(!reference||!target)return null;
 const kind=(node:UIElement)=>node.role?.toLowerCase().includes('banner')||node.label.toLowerCase().includes('banner')?'banner':node.type==='rect'?'rectangle':node.type;
 const a=kind(reference),b=kind(target);if(a===b)return null;const article=(word:string)=>/^[aeiou]/.test(word)?'an':'a';
 return `${article(a).replace(/^a/,'A')} ${a} and ${article(b)} ${b}. Only shared styles are shown.`;
}
export function pairFromLabel(context:ComparisonContext,direction:'A'|'B',user?:UserId){
 const sides=comparisonSides(context),owner=sides[direction].selectedBy;
 return user&&owner!==user?`From ${userName(owner)}'s selection`:'From';
}

/** Reopen a saved pair, or use the shared selection as the reference for the current target. */
export function sharedReferencePair(reference:SharedReference,currentIds:string[],user:UserId,nodes:UIElement[]):ComparisonContext{
 if(reference.comparison)return reference.comparison;
 const available=(ids:string[])=>ids.filter(id=>nodes.some(n=>n.id===id&&n.type!=='screen'));
 const from=available(reference.elementIds),to=available(currentIds).filter(id=>!from.includes(id));
 const context=localComparison(user,[...new Set([...from,...to])],`reference-${reference.id}`,nodes);
 return {...context,sides:{A:{elementIds:from,selectedBy:reference.sourceUser},B:{elementIds:to,selectedBy:user}}};
}
