import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {buildContrastNodes} from './data';
import {localComparison} from './comparisonSides';
import {pairStyleFacts,defaultPairKeys,pairMismatch,pairFromLabel,sharedReferencePair} from './pairStyleMatching';
import {PairChips} from './components/PairStyleMatch';
import SelectionAIActions from './components/SelectionAIActions';
import {unifiedReferenceProposal,unifiedPatches} from './unifiedReference';
import {applyPatches} from './editing';
import {userName,type SharedReference} from './collaboration';
const nodes=buildContrastNodes(),noop=()=>{};
test('pair chips swap From and To without changing the document',()=>{
 const context=localComparison('A',['hc1','sc2'],'chips',nodes),before=JSON.stringify(nodes);
 let direction:'A'|'B'='A';
 const chips=()=>PairChips({context,nodes,direction,onSwap:()=>{direction=direction==='A'?'B':'A';}});
 const first=renderToStaticMarkup(chips());chips().props.children[1].props.onClick();
 const second=renderToStaticMarkup(chips());
 const from=(html:string)=>html.match(/ai-pair-chip is-from[\s\S]*?<strong>(.*?)<\/strong>/)![1];
 assert.equal(from(first),nodes.find(n=>n.id==='hc1')!.label);
 assert.equal(from(second),nodes.find(n=>n.id==='sc2')!.label);
 assert.equal(JSON.stringify(nodes),before);
});
test('suggested style categories default on while layout remains off; empty recommendations select all styles',()=>{
 const context=localComparison('A',['hc1','sc2'],'defaults',nodes),facts=pairStyleFacts(context,nodes,'A');
 const keys=defaultPairKeys(facts,[{key:'radius',category:'suggested',reason:'style_consistency',source:'model'}]);
 assert.deepEqual(keys,['radius']);assert.ok(!keys.includes('dimensions'));
 const fallback=defaultPairKeys(facts,[]);assert.ok(fallback.includes('radius'));assert.ok(!fallback.includes('dimensions'));
});
test('checked categories produce target-only patches, preserving content and excluded dimensions',()=>{
 const context=localComparison('A',['hc1','sc2'],'apply',nodes);
 const patches=unifiedPatches(unifiedReferenceProposal(context,nodes,'A',['radius'],[]));
 const after=applyPatches(nodes,patches);
 assert.ok(patches.every(p=>Object.keys(p.changes).every(key=>key==='radius')));
 assert.deepEqual(after.find(n=>n.id==='hc1'),nodes.find(n=>n.id==='hc1'));
 assert.equal(after.find(n=>n.id==='sc2-title')!.text,nodes.find(n=>n.id==='sc2-title')!.text);
});
test('banner semantic type gets amber mismatch even when stored as a card',()=>{
 assert.match(pairMismatch(nodes.find(n=>n.id==='hc2'),nodes.find(n=>n.id==='home-hero'))!,/A card and a banner\. Only shared styles are shown\./);
});
test('teammate label uses actual side ownership and saved shared pairs reopen unchanged',()=>{
 const context=localComparison('A',['hc1','sc2'],'peer',nodes);context.sides!.B.selectedBy='B';
 assert.equal(pairFromLabel(context,'A','B'),`From ${userName('A')}'s selection`);
 assert.equal(pairFromLabel(context,'B','B'),'From');
 const reference={id:'shared',elementIds:['hc1','sc2'],sourceUser:'A',comparison:context} as SharedReference;
 assert.equal(sharedReferencePair(reference,['hc3'],'B',nodes),context);
 const quick={id:'quick',elementIds:['hc1'],sourceUser:'A'} as SharedReference;
 const pair=sharedReferencePair(quick,['sc2'],'B',nodes);
 assert.deepEqual(pair.sides!.A,{elementIds:['hc1'],selectedBy:'A'});assert.deepEqual(pair.sides!.B,{elementIds:['sc2'],selectedBy:'B'});
});
test('comparison entry renders inside AI Actions with no separate right-side view',()=>{
 const context=localComparison('A',['hc2','home-hero'],'entry',nodes);
 const html=renderToStaticMarkup(React.createElement(SelectionAIActions,{comparison:context,ids:['hc2','home-hero'],nodes,sourceId:null,onSource:noop,picking:false,onPicking:noop,onPreview:noop,onApply:()=>true,onUndo:noop,canUndo:false,onState:noop}));
 assert.equal((html.match(/aria-label="AI Actions"/g)||[]).length,1);
 assert.match(html,/Match styles/);assert.match(html,/Style reference and target/);assert.match(html,/Apply \d+ styles?/);
 assert.doesNotMatch(html,/Back to Design|Compare &amp; match|reference-workflow-footer/);
 const app=readFileSync(new URL('./App.tsx',import.meta.url),'utf8');
 assert.doesNotMatch(app,/UnifiedReferenceWorkflow|renderReferenceWorkflow/);
 assert.match(app,/comparisonPair=\{pairComparison\|\|undefined\}/);
});
