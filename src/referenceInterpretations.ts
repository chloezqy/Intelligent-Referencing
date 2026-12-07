import type {Interpretation,ReferenceMembership,UIElement} from './types';
import {activeExampleIds} from './referenceMembership';
import {localReferenceCandidates} from './localReference';
import {scopeElements} from './gestureContext';
/** Re-evaluate edited gesture evidence locally, never replay an obsolete model interpretation. */
export function rebaseMembershipInterpretation(state:ReferenceMembership,previous:Interpretation,nodes:UIElement[]):Interpretation{
 const examples=activeExampleIds(state,nodes);
 const candidates=localReferenceCandidates({contextId:'membership',selectedIds:examples,exemplarIds:examples,scope:previous.scope,elements:scopeElements(examples,nodes,previous.scope)});
 const candidate=candidates.find(c=>c.id===previous.id)||candidates[0];
 if(!candidate)return {...previous,source:'rule-based',matchingRole:undefined,matchingComponent:undefined,selectedIds:[],exemplarIds:[],inferredIds:[]};
 return {...previous,id:candidate.id,label:candidate.label,description:candidate.reason,reasoning:candidate.reason,source:candidate.source,matchingRole:undefined,matchingComponent:undefined,selectedIds:candidate.elementIds,exemplarIds:examples.filter(id=>candidate.elementIds.includes(id)),inferredIds:candidate.elementIds.filter(id=>!examples.includes(id))};
}
