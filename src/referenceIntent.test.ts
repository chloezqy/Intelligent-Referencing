import {test} from 'node:test';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {MOCK_NODES} from './data';
import {scopeElements} from './gestureContext';
import {initialMembership,editMembership,confirmMembership} from './referenceMembership';
import {requestReferenceIntent} from './requestReferenceIntent';
import {emptyIntentPlan,type IntentContext} from './referenceIntent';

const examples=['hc1'];
function fixture(scope:IntentContext['scope']='screen',activeIds=['hc1','hc2','hc3','hc4']):IntentContext{
 return {nodes:MOCK_NODES,examples,scope,activeIds,membership:initialMembership(examples,MOCK_NODES),
  eligibleIds:scopeElements(examples,MOCK_NODES,scope).filter(n=>!n.library).map(n=>n.id)};
}
const cases=[
 ['Select the first three product cards',['hc1','hc2','hc3']],
 ['I only want two product cards',['hc1','hc2']],
 ['Select every other card',['hc1','hc3']],
 ['Select the last two',['hc4','hc3']],
 ['Select the card below this one',['hc3']],
 ['Select cards with black Add buttons',['hc1','hc2','hc3','hc4']],
 ['Select products priced below $100',['hc2','hc4']],
 ['Find buttons without rounded corners',['hc1-cta','hc2-cta','hc3-cta','hc4-cta']],
 ['Only select seating products',['hc1']],
 ['Select chairs rather than lamps or tableware',['hc1','hc3']],
 ['Select lamps rather than chairs',['hc2']],
 ['Select purchase-related actions',['hc1-cta','hc2-cta','hc3-cta','hc4-cta']],
 ['Select secondary actions, not primary ones',['nav-home-action']],
 ['Select the Add buttons inside the currently selected cards',['hc1-cta','hc2-cta','hc3-cta','hc4-cta']],
 ['Select cards under $200 with black buttons',['hc2','hc3','hc4']],
 ['Select all product cards except the featured card',['hc2','hc3','hc4']]
] as const;
const noModel=async()=>{throw Error('Complete deterministic instructions must not request the model.');};

test('benchmark: exact IDs for quantitative, positional, property, semantic-role, relational and compound intent',async(t)=>{
 const started=performance.now();
 for(const [instruction,ids] of cases){
  const result=await requestReferenceIntent(instruction,fixture(),undefined,noModel);
  assert.equal(result.status,'success',instruction);
  if(result.status==='success')assert.deepEqual(result.ids,ids,instruction);
 }
 t.diagnostic(`${cases.length} local cases, zero model requests, ${(performance.now()-started).toFixed(1)} ms total`);
});

test('benchmark: adding three means three additional matching cards; exact count failures keep the reference',async()=>{
 for(const text of ['Select three additional cards','Select 3 more like these']){
  const result=await requestReferenceIntent(text,fixture('screen',['hc1']),undefined,noModel);
  assert.equal(result.status,'success');
  if(result.status==='success')assert.deepEqual(result.ids,['hc1','hc2','hc3','hc4']);
 }
 const fail=await requestReferenceIntent('Select three similar cards',fixture('exemplars',['hc1']),undefined,noModel);
 assert.match(fail.message,/Only 1 eligible.*Drawn area.*requested 3.*This screen/);
 const scope=await requestReferenceIntent('Select all cards on all screens',fixture(),undefined,noModel);
 assert.match(scope.message,/Choose All screens/);
 const drawn=await requestReferenceIntent('Select all cards on this screen',fixture('exemplars',['hc1']),undefined,noModel);
 assert.match(drawn.message,/Choose This screen/);
});

test('benchmark: active prices survive a follow-up that changes granularity; revised counts use the earlier filtered pool',async()=>{
 const context=fixture();
 async function turn(text:string,expected:string[]){
  const result=await requestReferenceIntent(text,context,undefined,noModel);
  assert.equal(result.status,'success');
  if(result.status!=='success')return;
  assert.deepEqual(result.ids,expected);
  context.activeIds=result.ids;
  context.previous={instruction:text,poolIds:result.poolIds};
 }
 await turn('Select all product cards on this screen',['hc1','hc2','hc3','hc4']);
 await turn('Only the ones under $200',['hc2','hc3','hc4']);
 await turn('I just need two',['hc2','hc3']);
 await turn('I need three',['hc2','hc3','hc4']);
 await turn('Actually, just their Add buttons',['hc2-cta','hc3-cta','hc4-cta']);
});

test('benchmark: explicit exclusions precede counting and confirmed references retain exactly the negotiated IDs',async()=>{
 const context=fixture('document');
 context.membership=editMembership(context.membership,'hc2',false,context.nodes);
 const before=structuredClone(context.membership);
 const result=await requestReferenceIntent('Select 3 similar cards',context,undefined,noModel);
 assert.equal(result.status,'success');
 if(result.status!=='success')return;
 assert.deepEqual(result.ids,['hc1','hc3','hc4']);
 const ref=confirmMembership({selectedIds:context.activeIds,exemplarIds:examples,scope:context.scope,label:'Cards',membership:context.membership},
  {id:'intent-cards',label:result.label,description:result.message,reasoning:result.message,selectedIds:result.ids,exemplarIds:examples,
   inferredIds:[],scope:context.scope,confidence:'medium',source:'model'},context.nodes);
 assert.deepEqual(ref.selectedIds,result.ids);
 assert.deepEqual(ref.membership,before);
 context.membership=editMembership(context.membership,'hc1',true,context.nodes);
 assert.match((await requestReferenceIntent('Select cards under $100',context,undefined,noModel)).message,/manually added/);
});

test('benchmark: model grounding, dated style snapshot and transport failures',async()=>{
 const context=fixture();
 const requests:any[]=[];
 const semantic=async(body:any)=>{
  requests.push(body);return {decision:{status:'execute',plan:{...emptyIntentPlan(),target:'cards',semanticIds:['hc1','hc3'],semanticLabel:'seating'}}};
 };
 const result=await requestReferenceIntent('Select furniture meant for sitting',context,undefined,semantic);
 assert.equal(requests.length,1);
 assert.match((await requestReferenceIntent('Select layers with hover animations',context,undefined,noModel)).message,/does not record hover/);
 assert.deepEqual(requests[0].active,context.activeIds);
 assert.deepEqual(requests[0].touched,examples);
 assert.equal(result.status,'success');
 if(result.status==='success')assert.deepEqual(result.ids,['hc1','hc3']);
 await assert.rejects(()=>requestReferenceIntent('Select furniture meant for sitting',context,undefined,async()=>({decision:{
  status:'execute',plan:{...emptyIntentPlan(),semanticIds:['sc1']}
 }})),/Invalid intent objects/);
 const inventedLimit=await requestReferenceIntent('Find items meant for sitting',context,undefined,async()=>({decision:{
  status:'execute',plan:{...emptyIntentPlan(),target:'cards',count:1,semanticIds:['hc1','hc3']}
 }}));
 assert.equal(inventedLimit.status,'success');
 if(inventedLimit.status==='success')assert.deepEqual(inventedLimit.ids,['hc1','hc3']);
 const missingCount=await requestReferenceIntent('Only three chairs meant for sitting',context,undefined,semantic);
 assert.match(missingCount.message,/could not verify the requested count/);
 for(const [status,text,message] of [
  ['clarify','Select the important ones','Which task should the objects support?'],
  ['unsupported','Select only things that animate when pointer enters','This document does not record interaction states.']
 ]){
  const result=await requestReferenceIntent(text,context,undefined,async()=>({decision:{status,message}}));
  assert.deepEqual(result,{status:'error',message});
 }
 await assert.rejects(()=>requestReferenceIntent('Select comparison cues',context,undefined,async()=>{throw Error('Provider unavailable');}),/Provider unavailable/);
 const colored={...context,nodes:context.nodes.map(n=>n.id==='hc3-cta'?{...n,bg:'#4967ad'}:n)};
 const differences=await requestReferenceIntent("Find purchase buttons that don't match this example's color",colored,undefined,noModel);
 assert.equal(differences.status,'success');
 if(differences.status==='success')assert.deepEqual(differences.ids,['hc3-cta']);
 const style=await requestReferenceIntent("Find purchase buttons that do not match the example's style",colored,undefined,noModel);
 assert.equal(style.status,'success');
 if(style.status==='success')assert.deepEqual(style.ids,['hc3-cta']);
});

test('all-screens unsaved intent filters recorded heart state on every card instance',async()=>{
 const context=fixture('document',['hc1','hc2','hc3','hc4','sc1','sc2','sc3','sc4','fav1']);
 const expected=['hc2','hc3','hc4','sc2','sc3','sc4'];
 for(const instruction of ['all unsaved product cards','all product cards excluding saved ones','select product cards that are not saved']){
  const result=await requestReferenceIntent(instruction,context,undefined,noModel);
  assert.equal(result.status,'success',instruction);
  if(result.status==='success')assert.deepEqual(result.ids,expected,instruction);
 }
 const saved=await requestReferenceIntent('all saved product cards',context,undefined,noModel);
 assert.equal(saved.status,'success');
 if(saved.status==='success')assert.deepEqual(saved.ids,['hc1','sc1','fav1']);
 const grounded=await requestReferenceIntent('Find unsaved chairs suitable for a dining room',context,undefined,async()=>({decision:{
  status:'execute',plan:{...emptyIntentPlan(),target:'cards',semanticIds:['hc1','hc3','sc1','sc2','fav1']}
 }}));
 assert.equal(grounded.status,'success');
 if(grounded.status==='success')assert.deepEqual(grounded.ids,['hc3','sc2']);
});
