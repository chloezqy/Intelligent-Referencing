import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ReferenceAIChat from './components/ReferenceAIChat';
import {referenceRefinementReply} from './referenceChat';
import {referenceInkPaths} from './referenceInk';
import GestureInk from './components/GestureInk';
import {MOCK_NODES} from './data';
const noop=()=>{};
const props={messages:[],loading:false,input:'',onInput:noop,onSubmit:noop,onStop:noop};
test('reference chat shares AI Actions bubbles, preserves conversation and renders a stop state only while working',()=>{
 const messages=[{role:'user' as const,text:'Only titles'},{role:'assistant' as const,text:'Found 1 interpretation. Choose one above.'},{role:'user' as const,text:'Try buttons'}];
 const html=renderToStaticMarkup(React.createElement(ReferenceAIChat,{...props,messages,loading:true,input:'unsent draft'}));
 assert.match(html,/role="log" aria-label="AI reference conversation"/);
 assert.equal((html.match(/ai-edit-message is-user/g)||[]).length,2);assert.match(html,/ai-edit-message is-assistant/);
 assert.match(html,/Understanding your selection…/);assert.match(html,/aria-label="Stop generating"/);assert.match(html,/unsent draft/);
 assert.doesNotMatch(html,/Previous request|aria-label="Send refinement"/);
 const idle=renderToStaticMarkup(React.createElement(ReferenceAIChat,props));
 assert.doesNotMatch(idle,/role="log"|Thinking|Stop generating/);assert.match(idle,/aria-label="Send refinement"/);
});
test('chat replies report real outcome counts and provider errors without inventing interpretations',()=>{
 assert.equal(referenceRefinementReply({status:'success',count:1}),'Found 1 interpretation. Choose one above.');
 assert.match(referenceRefinementReply({status:'success',count:2}),/2 interpretations/);
 assert.match(referenceRefinementReply({status:'success',count:0}),/No additional interpretations/);
 assert.equal(referenceRefinementReply({status:'error',message:'AI unavailable. Try again.'}),'AI unavailable. Try again.');
});
test('reading ink replays the gesture only for its own examples and animates actual objects otherwise',()=>{
 const paths=[[{x:1,y:2},{x:4,y:5},{x:1,y:2}]];
 assert.equal(referenceInkPaths(paths,['hc1','hc2'],['hc2','hc1'],MOCK_NODES),paths);
 const fallback=referenceInkPaths(paths,['hc1'],['sc1'],MOCK_NODES),node=MOCK_NODES.find(n=>n.id==='sc1')!;
 assert.equal(fallback[0][0].x,node.x);assert.equal(fallback[0][0].y,node.y);
 assert.deepEqual(referenceInkPaths(paths,['hc1'],[],MOCK_NODES),[]);
 const html=renderToStaticMarkup(React.createElement('svg',null,React.createElement(GestureInk,{paths:fallback,scale:1,reading:true})));
 assert.match(html,/data-gesture-ink="reading"/);assert.match(html,/animateTransform/);
 const reduced=renderToStaticMarkup(React.createElement('svg',null,React.createElement(GestureInk,{paths:fallback,scale:1,reading:true,reducedMotion:true})));
 assert.doesNotMatch(reduced,/animateTransform/);
});

test('chat counts match the displayed AI-plus-local pills after deduplication',async()=>{
 const {referenceCandidates}=await import('./referenceCandidates');
 const candidate=(id:string,elementIds:string[],source:'model'|'rule-based')=>({id,label:id,elementIds,evidenceIds:[],level:'semantic' as const,source,reason:''});
 const model=[candidate('ai-cards',['a','b'],'model'),candidate('ai-images',['c'],'model'),candidate('ai-text',['d'],'model'),candidate('ai-buttons',['e'],'model')];
 const local=[candidate('local-cards',['b','a'],'rule-based'),candidate('local-titles',['f'],'rule-based')];
 const displayed=referenceCandidates(model,local);
 assert.equal(model.length,4);assert.equal(displayed.length,5);
 assert.deepEqual(displayed.map(c=>c.id),['ai-cards','ai-images','ai-text','ai-buttons','local-titles']);
 assert.equal(referenceRefinementReply({status:'success',count:displayed.length}),'Found 5 interpretations. Choose one above.');
 assert.deepEqual(referenceCandidates(structuredClone(model),local),displayed,'cached and fresh results use the same displayed list');
});

test('resolved unfinished circles fill the whole region instead of a stroke-width band',()=>{
 // These endpoints are too far apart for the freehand closed-loop heuristic.
 const arc=[{x:10,y:80},{x:0,y:40},{x:30,y:0},{x:80,y:0},{x:110,y:40},{x:95,y:80}];
 const snapshot=structuredClone(arc);
 const filled=renderToStaticMarkup(React.createElement('svg',null,React.createElement(GestureInk,{paths:[arc],scale:1,reading:true,fillRegion:true})));
 assert.match(filled,/<path d="[^"]* Z" fill="white"/);
 assert.doesNotMatch(filled,/stroke="white" stroke-width="16"/);
 assert.match(filled,/data-gesture-ink="reading"/);assert.match(filled,/animateTransform/);
 assert.deepEqual(arc,snapshot,'closing the fill must preserve the original gesture samples');
});

test('straight gestures retain their visible band, even when initial samples repeat',()=>{
 const line=[{x:0,y:0},{x:0,y:0},{x:10,y:10},{x:20,y:20}];
 const html=renderToStaticMarkup(React.createElement('svg',null,React.createElement(GestureInk,{paths:[line],scale:1,reading:true,fillRegion:true})));
 assert.match(html,/stroke="white" stroke-width="16"/);
});

test('refinement Send is disabled for empty or whitespace input and enabled for a request',()=>{
 for(const input of ['', '   ', 'Select cards']){
  const html=renderToStaticMarkup(React.createElement(ReferenceAIChat,{...props,input}));
  const button=html.match(/<button[^>]*aria-label="Send refinement"[^>]*>/)![0];
  assert.match(button,/class="chat-send-button"/);
  assert.equal(button.includes('disabled'),!input.trim());
 }
});
