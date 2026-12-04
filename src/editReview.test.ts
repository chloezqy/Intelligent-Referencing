import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MOCK_NODES} from './data';
import {compileActionPlan,type ActionPlan} from './actionIntent';
import {applyPatches,type EditProposal} from './editing';
import {createEditReview,reviewedPatches,verifyEdit} from './editReview';
import EditPlanReview from './components/EditPlanReview';
const plan:ActionPlan={title:'Adjust actions',steps:[
 {action:'appearance',role:'primaryCTA',property:'radius',value:'999',layout:null,sourceId:null,token:null},
 {action:'color',role:'primaryCTA',property:'bg',value:'#123456',layout:null,sourceId:null,token:null}
]};
test('an AI plan is reviewable without mutating the document, with partial acceptance limited to reference descendants',()=>{
 const original=structuredClone(MOCK_NODES),proposal=compileActionPlan(plan,['hc1','hc2'],MOCK_NODES),review=createEditReview(proposal,MOCK_NODES);
 const patches=reviewedPatches(review,[proposal.mappings[0].id],MOCK_NODES);
 assert.deepEqual(MOCK_NODES,original);
 assert.ok(patches.length>=2);assert.ok(patches.every(p=>Object.keys(p.changes).join()==='radius'));
 const after=applyPatches(MOCK_NODES,patches);
 for(const node of original){const next=after.find(n=>n.id===node.id)!;assert.equal(next.text,node.text);assert.equal(next.parent,node.parent);if(!patches.some(p=>p.id===node.id))assert.deepEqual(next,node);}
 assert.equal(verifyEdit(MOCK_NODES,after,patches).layers,patches.length);
 assert.deepEqual(reviewedPatches(review,[],MOCK_NODES),[]);
});
test('stale plans, out-of-reference edits, unknown steps, and conflicting steps are rejected',()=>{
 const proposal=compileActionPlan(plan,['hc1'],MOCK_NODES),review=createEditReview(proposal,MOCK_NODES);
 assert.throws(()=>reviewedPatches(review,[proposal.mappings[0].id],applyPatches(MOCK_NODES,[{id:'sc1',changes:{radius:13}}])),/document changed/);
 assert.throws(()=>reviewedPatches(review,['invented'],MOCK_NODES),/Unknown/);
 assert.throws(()=>createEditReview({title:'escape',targetIds:['hc1'],mappings:[{id:'escape',label:'escape',patches:[{id:'sc1',changes:{radius:99}}]}]},MOCK_NODES),/outside/);
 const conflict:EditProposal={title:'conflict',targetIds:['hc1'],mappings:[{id:'a',label:'A',patches:[{id:'hc1',changes:{radius:12}}]},{id:'b',label:'B',patches:[{id:'hc1',changes:{radius:24}}]}]};
 const conflicting=createEditReview(conflict,MOCK_NODES);
 assert.throws(()=>reviewedPatches(conflicting,['a','b'],MOCK_NODES),/same property differently/);
 assert.equal(reviewedPatches(conflicting,['b'],MOCK_NODES)[0].changes.radius,24);
});
test('verification detects unexpected side effects and missing expected changes',()=>{
 const patches=[{id:'hc1',changes:{radius:12}}];
 assert.throws(()=>verifyEdit(MOCK_NODES,MOCK_NODES,patches),/does not match/);
 assert.throws(()=>verifyEdit(MOCK_NODES,applyPatches(MOCK_NODES,[...patches,{id:'sc1',changes:{radius:13}}]),patches),/does not match/);
});
test('review surface discloses unapplied status, original/proposed values, partial controls and disabled empty acceptance',()=>{
 const review=createEditReview(compileActionPlan(plan,['hc1'],MOCK_NODES),MOCK_NODES),noop=()=>{};
 const render=(enabled:string[])=>renderToStaticMarkup(React.createElement(EditPlanReview,{review,nodes:MOCK_NODES,enabled,onToggle:noop,preview:false,onPreview:noop,onApply:noop,onCancel:noop}));
 const html=render([review.proposal.mappings[0].id]);
 assert.match(html,/NOT APPLIED/);assert.match(html,/Inspect exact changes/);assert.match(html,/0 → 999/);assert.match(html,/Discard plan/);
 assert.match(render([]),/<button[^>]*disabled=""[^>]*>Apply reviewed changes/);
});
