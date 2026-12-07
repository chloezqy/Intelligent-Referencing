import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MOCK_NODES} from './data';
import type {InferredReference,Interpretation} from './types';
import {initialMembership,resolveMembership,editMembership,resetMembership,confirmMembership,validReferenceIds,membershipReason,membershipCanvasTarget} from './referenceMembership';
import {libraryProposal,proposalPatches,applyPatches,validatePatches} from './editing';
import ReferenceMembershipInspector from './components/ReferenceMembershipInspector';
import ReferenceMembershipOutlines from './components/ReferenceMembershipOutlines';

const nodes=MOCK_NODES;
const candidate=(selectedIds=['hc1','hc2','hc3','hc4'],scope:Interpretation['scope']='screen'):Interpretation=>({id:'local-cards',source:'rule-based',label:'Whole cards',description:'',reasoning:'',selectedIds,exemplarIds:['hc1','hc2'],inferredIds:selectedIds.filter(id=>!['hc1','hc2'].includes(id)),scope,confidence:'medium'});
const draft=():InferredReference=>({selectedIds:['hc1','hc2'],exemplarIds:['hc1','hc2'],scope:'exemplars',label:'Gesture',membership:initialMembership(['hc1','hc1-title','hc2'],nodes)});
test('touched provenance stays separate from inferred members, including different granularities',()=>{
 const state=draft().membership!,r=resolveMembership(state,candidate().selectedIds,nodes);
 assert.deepEqual(r.touchedIds,['hc1','hc2']);assert.deepEqual(r.inferredIds,['hc3','hc4']);
 const titles=resolveMembership(state,['hc1-title','hc2-title','hc3-title'],nodes);
 assert.deepEqual(titles.touchedIds,['hc1','hc2']);assert.deepEqual(titles.inferredIds,['hc1-title','hc2-title','hc3-title']);
});
test('exclude and re-include immediately update derived membership without altering the candidate',()=>{
 const c=candidate(),before=structuredClone(c),excluded=editMembership(draft().membership!,'hc3',false,nodes);
 assert.deepEqual(resolveMembership(excluded,c.selectedIds,nodes).selectedIds,['hc1','hc2','hc4']);
 assert.ok(resolveMembership(editMembership(excluded,'hc3',true,nodes),c.selectedIds,nodes).selectedIds.includes('hc3'));
 assert.deepEqual(c,before);
});
test('scope contraction, expansion, and switching interpretations never forget explicit exclusions',()=>{
 let state=editMembership(draft().membership!,'hc3',false,nodes);
 state=editMembership(state,'sc1',false,nodes);
 for(const c of [candidate(['hc1','hc2'],'exemplars'),candidate(),candidate(['hc1-title','hc3-title']),candidate(['hc1','hc2','hc3','sc1'],'document'),candidate()]){
  const result=resolveMembership(state,c.selectedIds,nodes);
  assert.ok(!result.selectedIds.includes('hc3'));assert.ok(!result.selectedIds.includes('sc1'));assert.ok(!result.selectedIds.includes('hc3-title'));
  assert.deepEqual(state.excludedIds,['hc3','sc1']);
 }
});
test('manual additions survive scopes and interpretations; explicit exclusions take precedence',()=>{
 let state=editMembership(draft().membership!,'sc2',true,nodes);
 assert.ok(resolveMembership(state,['hc1-title'],nodes).selectedIds.includes('sc2'));
 assert.equal(membershipReason('sc2',state,candidate(),nodes),'manual_inclusion');
 state=editMembership(state,'sc2',false,nodes);
 assert.ok(!resolveMembership(state,['sc2'],nodes).selectedIds.includes('sc2'));
});
test('reset removes overrides and restores the current interpretation, without modifying examples',()=>{
 let state=editMembership(draft().membership!,'hc3',false,nodes);state=editMembership(state,'sc2',true,nodes);
 const reset=resetMembership(state);
 assert.deepEqual(resolveMembership(reset,candidate().selectedIds,nodes).selectedIds,candidate().selectedIds);
 assert.deepEqual(reset.touchedIds,state.touchedIds);assert.deepEqual(state.excludedIds,['hc3']);
});
test('confirm freezes exactly negotiated membership and library edits respect it through preview/apply/undo data',()=>{
 const ref=draft();ref.membership=editMembership(ref.membership!,'hc3',false,nodes);
 const confirmed=confirmMembership(ref,candidate(),nodes);
 assert.deepEqual(confirmed.selectedIds,['hc1','hc2','hc4']);
 assert.deepEqual(validReferenceIds(confirmed,nodes),confirmed.selectedIds);
 ref.membership.excludedIds.push('hc4');assert.deepEqual(confirmed.membership!.excludedIds,['hc3']);
 const proposal=libraryProposal(confirmed.selectedIds,nodes),patches=proposalPatches(proposal,proposal.mappings.map(m=>m.id),nodes);
 validatePatches(nodes,confirmed.selectedIds,patches);
 assert.ok(!patches.some(p=>p.id==='hc3'||p.id.startsWith('hc3-')));
 const after=applyPatches(nodes,patches);assert.deepEqual(after.find(n=>n.id==='hc3'),nodes.find(n=>n.id==='hc3'));
 assert.notDeepEqual(after.find(n=>n.id==='hc4'),nodes.find(n=>n.id==='hc4'));
 assert.deepEqual(applyPatches(nodes,[]),nodes,'discarding preview leaves the committed document intact');
});
test('empty, invalid, deleted and read-only members are handled without mutating retained exclusions',()=>{
 const ref=draft(),state=editMembership(ref.membership!,'hc3',false,nodes);
 const fewer=nodes.filter(n=>!['hc1','hc3'].includes(n.id)),r=resolveMembership(state,['hc1','hc3','missing','screen-home'],fewer);
 assert.deepEqual(r.selectedIds,[]);assert.deepEqual(state.excludedIds,['hc3']);assert.ok(r.missingIds.includes('missing'));
 assert.throws(()=>confirmMembership({...ref,membership:state},candidate(['missing']),nodes),/at least one/);
 assert.equal(editMembership(state,'missing',true,nodes),state);
 assert.equal(editMembership(state,'ds-product-card',true,nodes),state);
});
test('all inferred members can be removed while examples stay; ancestors cannot swallow excluded descendants',()=>{
 let state=editMembership(draft().membership!,'hc3',false,nodes);state=editMembership(state,'hc4',false,nodes);
 assert.deepEqual(resolveMembership(state,candidate().selectedIds,nodes).selectedIds,['hc1','hc2']);
 assert.ok(editMembership(state,'hc1',false,nodes).excludedIds.includes('hc1'));
 const hole=editMembership(initialMembership(['hc2'],nodes),'hc3-title',false,nodes);
 assert.ok(!resolveMembership(hole,['hc2','hc3'],nodes).selectedIds.includes('hc3'));
 assert.equal(membershipReason('hc3',hole,candidate(),nodes),'excluded_descendant');
});
test('reasons only claim relationships supported by local metadata; model rationale stays tentative',()=>{
 const state=draft().membership!;
 assert.equal(membershipReason('hc3',state,candidate(),nodes),'same_component');
 assert.equal(membershipReason('hc3-title',state,candidate(),nodes),'same_semantic_role');
 assert.equal(membershipReason('hc3',state,{...candidate(),source:'model'},nodes),'interpretation');
});
test('inspector and canvas consume identical membership IDs, with names, locations and truthful states',()=>{
 const membership=editMembership(draft().membership!,'hc3',false,nodes),interpretation=candidate();
 const resolved=resolveMembership(membership,interpretation.selectedIds,nodes),noop=()=>{};
 const inspector=renderToStaticMarkup(React.createElement(ReferenceMembershipInspector,{membership,interpretation,nodes,onToggle:noop,onReset:noop}));
 const canvas=renderToStaticMarkup(React.createElement(ReferenceMembershipOutlines,{...resolved,nodes,scale:1}));
 for(const [id,state] of [['hc1','touched'],['hc4','inferred'],['hc3','excluded']]){
  assert.match(inspector,new RegExp(`data-membership-row="${id}" data-membership-state="${state}"`));
  if(state==='excluded')assert.ok(!canvas.includes(`data-membership-outline="${id}"`));
  else {assert.match(canvas,new RegExp(`data-membership-outline="${id}" data-membership-state="${state}"`));assert.match(canvas,new RegExp(`class="membership-outline is-${state}`));}
 }
 assert.match(inspector,/Selected objects/);assert.match(inspector,/type="checkbox"/);assert.doesNotMatch(inspector,/Membership legend/);
 assert.doesNotMatch(inspector,/layers will be affected/);assert.match(inspector,/Home/);assert.match(inspector,/Include Product Card/);
});
test('identical layer names retain separate IDs and visible location disambiguation',()=>{
 const duplicateNodes=nodes.map(n=>['hc3','hc4'].includes(n.id)?{...n,label:'Duplicate card'}:n),membership=draft().membership!,noop=()=>{};
 const html=renderToStaticMarkup(React.createElement(ReferenceMembershipInspector,{membership,interpretation:candidate(),nodes:duplicateNodes,onToggle:noop,onReset:noop}));
 assert.match(html,/data-membership-row="hc3"/);assert.match(html,/data-membership-row="hc4"/);
 assert.match(html,/Home Screen · hc3/);assert.match(html,/Home Screen · hc4/);
});
test('interpretation keeps hand-drawn outlines while exclusions and confirmed membership stay still',()=>{
 const props={touchedIds:['hc1'],inferredIds:['hc2'],excludedIds:['hc3'],selectedIds:['hc1','hc2'],nodes,scale:.5};
 const sketch=renderToStaticMarkup(React.createElement(ReferenceMembershipOutlines,{...props,sketch:true}));
 assert.match(sketch,/data-membership-sketch="hc1"/);assert.match(sketch,/data-membership-sketch="hc2"/);
 assert.doesNotMatch(sketch,/data-membership-sketch="hc3"/);
 assert.doesNotMatch(sketch,/stroke-dasharray/);
 assert.doesNotMatch(sketch,/data-membership-outline="hc3"/);
 const confirmed=renderToStaticMarkup(React.createElement(ReferenceMembershipOutlines,props));
 assert.doesNotMatch(confirmed,/data-membership-sketch/);
});

test('canvas hits use interpretation granularity and preserve deep and manual inclusion conventions',()=>{
 const state=editMembership(draft().membership!,'hc3',false,nodes);
 assert.equal(membershipCanvasTarget('hc3-img',state,candidate().selectedIds,nodes)?.id,'hc3');
 assert.equal(membershipCanvasTarget('hc3-img',state,candidate().selectedIds,nodes,{deep:true})?.id,'hc3-img');
 const titleState=initialMembership(['hc1'],nodes);
 assert.equal(membershipCanvasTarget('hc3-title',titleState,['hc1-title','hc3-title'],nodes)?.id,'hc3-title');
 assert.equal(membershipCanvasTarget('sc2-title',titleState,['hc1-title'],nodes,{extend:true})?.id,'sc2-title');
 assert.equal(membershipCanvasTarget('ds-product-card',state,[],nodes),undefined);
 assert.equal(membershipCanvasTarget('missing',state,[],nodes),undefined);
});

test('removed examples retain provenance but no longer seed candidates across scopes',async()=>{
 const {activeExampleIds}=await import('./referenceMembership');
 const {rebaseMembershipInterpretation}=await import('./referenceInterpretations');
 // Use a real unrelated object as accidental gesture evidence.
 const accidental=nodes.find(n=>n.id==='home-chip-0')!;
 const state=initialMembership(['hc1',accidental.id],nodes);
 const excluded=editMembership(state,accidental.id,false,nodes);
 assert.deepEqual(excluded.touchedIds,state.touchedIds);
 assert.deepEqual(activeExampleIds(excluded,nodes),['hc1']);
 for(const scope of ['exemplars','screen','document'] as const){
  const next=rebaseMembershipInterpretation(excluded,{...candidate(),scope},nodes);
  assert.ok(!next.exemplarIds.includes(accidental.id));
  assert.ok(!resolveMembership(excluded,next.selectedIds,nodes).selectedIds.includes(accidental.id));
  assert.ok(next.selectedIds.every(id=>nodes.find(n=>n.id===id)?.type==='card'),'the accidental filter no longer contributes a semantic category');
 }
 const restored=editMembership(excluded,accidental.id,true,nodes);
 assert.ok(activeExampleIds(restored,nodes).includes(accidental.id));
});
test('all examples may be excluded, restored, or reset without reviving stale candidates',async()=>{
 const {activeExampleIds}=await import('./referenceMembership');
 const {rebaseMembershipInterpretation}=await import('./referenceInterpretations');
 const initial=draft().membership!;
 let state=editMembership(initial,'hc1',false,nodes);state=editMembership(state,'hc2',false,nodes);
 assert.deepEqual(activeExampleIds(state,nodes),[]);
 const next=rebaseMembershipInterpretation(state,candidate(),nodes);
 assert.deepEqual(next.selectedIds,[]);assert.deepEqual(resolveMembership(state,next.selectedIds,nodes).selectedIds,[]);
 assert.throws(()=>confirmMembership({...draft(),membership:state},next,nodes),/at least one/);
 state=editMembership(state,'sc1',true,nodes);
 assert.deepEqual(resolveMembership(state,next.selectedIds,nodes).selectedIds,['sc1']);
 assert.deepEqual(activeExampleIds(resetMembership(state),nodes),initial.touchedIds);
 assert.ok(activeExampleIds(editMembership(state,'hc1',true,nodes),nodes).includes('hc1'));
});
test('every available object editor row has an inclusion checkbox, including original examples',()=>{
 const noop=()=>{},membership=editMembership(draft().membership!,'hc1',false,nodes);
 const html=renderToStaticMarkup(React.createElement(ReferenceMembershipInspector,{membership,interpretation:candidate(),nodes,onToggle:noop,onReset:noop}));
 for(const id of ['hc1','hc2','hc3','hc4']){
  const node=nodes.find(n=>n.id===id)!;
  assert.ok(html.includes(`Include ${node.label} on Home`));
 }
 assert.equal((html.match(/type="checkbox"/g)||[]).length,4);
 assert.doesNotMatch(html,/membership-anchor|>Example<|type="search"/);
});

test('all included objects share solid blue outlines and excluded objects have no selection outline',()=>{
 const props={touchedIds:['hc1'],inferredIds:['hc2','sc1'],excludedIds:['hc3'],selectedIds:['hc1','hc2','sc1'],nodes,scale:1,sketch:true};
 const html=renderToStaticMarkup(React.createElement(ReferenceMembershipOutlines,props));
 assert.equal((html.match(/stroke="#0d99ff"/g)||[]).length,3);
 assert.equal((html.match(/stroke-width="2"/g)||[]).length,3);
 assert.doesNotMatch(html,/stroke-dasharray|data-membership-outline="hc3"/);
 const noop=()=>{},membership=editMembership(draft().membership!,'hc3',false,nodes);
 const list=renderToStaticMarkup(React.createElement(ReferenceMembershipInspector,{membership,interpretation:candidate(),nodes,onToggle:noop,onReset:noop}));
 assert.doesNotMatch(list,/sketch-border|sketch-paper|membership-locate|Locate /);
 assert.match(list,/data-membership-row="hc3"/);assert.match(list,/Include Product Card \(Marlow Dining Chair\) on Home/);
});

test('unsuggested objects use the same click toggle without modifiers, preserving additions across scopes',()=>{
 let state=draft().membership!;
 const interpretation=candidate();
 const hit=membershipCanvasTarget('sc2-img',state,interpretation.selectedIds,nodes)!;
 assert.equal(hit.id,'sc2');
 let selected=resolveMembership(state,interpretation.selectedIds,nodes).selectedIds;
 state=editMembership(state,hit.id,!selected.includes(hit.id),nodes);
 assert.ok(resolveMembership(state,interpretation.selectedIds,nodes).selectedIds.includes('sc2'));
 assert.ok(resolveMembership(state,['hc1'],nodes).selectedIds.includes('sc2'));
 selected=resolveMembership(state,interpretation.selectedIds,nodes).selectedIds;
 state=editMembership(state,hit.id,!selected.includes(hit.id),nodes);
 assert.ok(!resolveMembership(state,interpretation.selectedIds,nodes).selectedIds.includes('sc2'));
 state=editMembership(state,hit.id,true,nodes);
 assert.ok(resolveMembership(state,interpretation.selectedIds,nodes).selectedIds.includes('sc2'));
 const titleState=initialMembership(['hc1-title'],nodes);
 assert.equal(membershipCanvasTarget('sc2-title',titleState,['hc1-title'],nodes)?.id,'sc2-title','adding at the current depth does not require Shift');
});
