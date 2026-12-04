import test from 'node:test';
import assert from 'node:assert/strict';
import {semanticSuggestionPresentation,selectionOptionLabel} from './semanticSuggestionPresentation';
import {SemanticCandidate} from './semanticInterpretation';
import {UIElement} from './types';
const candidate:SemanticCandidate={id:'mock',label:'Poor design consistency',reason:'A long model explanation with technical IDs fav1 and fav2.',elementIds:['fav1','fav2'],evidenceIds:['fav1'],source:'model',level:'semantic'};
const nodes:UIElement[]=[{id:'fav1',type:'button',role:'favorite',screen:'Search',label:'Save',x:0,y:0,w:20,h:20},{id:'fav2',type:'button',role:'favorite',screen:'Favorites',label:'Saved',x:0,y:0,w:20,h:20}];
test('AI cards describe actual objects instead of repeating model design judgments',()=>{
 const before=JSON.stringify(candidate);
 const summary=semanticSuggestionPresentation(candidate,nodes);
 assert.deepEqual(summary,{title:'Matching favorite buttons',context:'Search + Favorites',count:2});
 assert.equal(JSON.stringify(candidate),before);
 assert.ok(!('reason' in summary));
});
test('mixed roles describe the proposed selection, with unique screens and exact count',()=>{
 const summary=semanticSuggestionPresentation(candidate,[nodes[0],{...nodes[1],role:'primaryCTA',screen:'Search'}]);
 assert.equal(summary.title,'favorite buttons + primary actions');
 assert.equal(summary.context,'Search');
 assert.equal(summary.count,2);
});
test('unavailable objects never expose model explanations or technical IDs',()=>{
 const summary=semanticSuggestionPresentation(candidate,[]);
 assert.deepEqual(summary,{title:'Related design layers',context:'Selected design layers',count:2});
});
test('compact selection options distinguish whole cards from specific contents',()=>{
 const kinds:[Partial<UIElement>,string][]=[
  [{type:'card',role:'card',component:'ProductCard'},'Whole product cards'],
  [{type:'text',role:'productTitle'},'Product titles only'],
  [{type:'button',role:'primaryCTA'},'Primary buttons only'],
  [{type:'image',role:'productImage'},'Product images only'],
  [{type:'button',role:'favorite'},'Favorite buttons only']
 ];
 for(const [properties,label] of kinds){
  const objects=nodes.map(n=>({...n,...properties}));
  assert.equal(selectionOptionLabel(candidate,objects),label);
 }
 assert.equal(selectionOptionLabel(candidate,[]),'Related layers');
});
