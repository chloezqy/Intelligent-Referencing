import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {validateDesignReference,DESIGN_REFERENCE_PURPOSE} from './collaboration';
// Distinct per-screen styles, so comparisons have real differences to find.
import {buildContrastNodes} from './data';
const MOCK_NODES=buildContrastNodes();
import {localComparison} from './comparisonSides';
import {referenceProperties,unifiedReferenceProposal,unifiedPatches,referenceSharingContext} from './unifiedReference';
import {applyPatches,validatePatches} from './editing';
import {tokenFacts,type TokenSuggestion} from './designSystemReferencing';
import PairStyleMatch from './components/PairStyleMatch';
import {pairStyleFacts,defaultPairKeys} from './pairStyleMatching';
import {ruleBasedRecommendations} from './comparisonRecommendations';
const pair=(nodes=MOCK_NODES)=>localComparison('A',['hc1','sc2'],'unified',nodes);
const noop=()=>{};
test('Only recorded compatible differing properties transfer; content stays informational',()=>{
 const c=pair(),props=referenceProperties(c,MOCK_NODES,'A');
 assert.ok(props.transferable.some(r=>r.key==='radius'));assert.ok(props.transferable.some(r=>r.key==='dimensions'));
 assert.ok(props.other.some(r=>r.key==='label'));assert.ok(!props.transferable.some(r=>['text','label','location'].includes(r.key)));
 const before=JSON.stringify(MOCK_NODES),p=unifiedReferenceProposal(c,MOCK_NODES,'A',['radius','dimensions'],[])!;
 const after=applyPatches(MOCK_NODES,unifiedPatches(p));assert.equal(JSON.stringify(MOCK_NODES),before);
 assert.deepEqual(after.find(n=>n.id==='hc1'),MOCK_NODES.find(n=>n.id==='hc1'));
 assert.equal(after.find(n=>n.id==='sc2')!.radius,16);assert.equal(after.find(n=>n.id==='sc2-title')!.text,MOCK_NODES.find(n=>n.id==='sc2-title')!.text);
 assert.equal(unifiedReferenceProposal(c,MOCK_NODES,'A',[],[]),null);
});
test('Swap changes only transfer direction and proposal target; missing values are never invented',()=>{
 const c=pair(),p=unifiedReferenceProposal(c,MOCK_NODES,'B',['radius'],[])!;
 assert.deepEqual(p.targetIds,['hc1']);assert.equal(unifiedPatches(p)[0].changes.radius,14);
 const nodes=MOCK_NODES.map(n=>n.id==='sc2'?{...n,radius:undefined}:n);
 assert.ok(!referenceProperties(pair(nodes),nodes,'A').transferable.some(r=>r.key==='radius'));
 assert.equal(unifiedReferenceProposal(pair(nodes),nodes,'A',['radius'],[]),null);
});
test('Library overrides affect only their layer/property and deselection restores reference-derived values',()=>{
 const nodes=MOCK_NODES.map(n=>n.id==='hc1'?{...n,radius:18,bg:'#112233'}:n.id==='sc2'?{...n,radius:14,bg:'#445566'}:n),c=pair(nodes);
 const fact=tokenFacts(['sc2'],nodes).find(f=>f.targetId==='sc2'&&f.property==='radius'&&!f.exact)!;assert.ok(fact);
 const override:TokenSuggestion={fact,source:'model',reason:'Existing library radius.'};
 const proposal=unifiedReferenceProposal(c,nodes,'A',['radius','background'],[override])!,after=applyPatches(nodes,unifiedPatches(proposal));
 assert.equal(after.find(n=>n.id==='sc2')!.radius,fact.proposed);assert.equal(after.find(n=>n.id==='sc2')!.bg,'#112233');
 assert.equal(after.find(n=>n.id==='hc1')!.radius,18);
 const restored=applyPatches(nodes,unifiedPatches(unifiedReferenceProposal(c,nodes,'A',['radius','background'],[])));
 assert.equal(restored.find(n=>n.id==='sc2')!.radius,18);
 assert.throws(()=>unifiedReferenceProposal(c,nodes,'A',[],[{...override,fact:{...fact,proposed:999}}]),/Unsupported or stale/);
});
test('Groups retain read-only comparison; one reference supports multiple independent targets',()=>{
 const c=pair();c.sides!.B.elementIds=['sc2','sc3'];
 assert.ok(referenceProperties(c,MOCK_NODES,'A').transferable.some(r=>r.key==='radius'));
 assert.deepEqual(unifiedReferenceProposal(c,MOCK_NODES,'A',['radius'],[])!.targetIds,['sc2','sc3']);
 assert.equal(referenceProperties(c,MOCK_NODES,'B').transferable.length,0);
 const same=localComparison('A',['hc1','hc2'],'same',MOCK_NODES);
 assert.equal(referenceProperties(same,MOCK_NODES,'A').transferable.length,0);
 assert.ok(referenceProperties(same,MOCK_NODES,'A').other.length);
});
test('Pair presentation shares category rows, chips and canvas controls without a separate panel',()=>{
 const html=renderToStaticMarkup(React.createElement(PairStyleMatch,{context:pair(),nodes:MOCK_NODES,onPreview:noop,onApply:()=>true,onDismiss:noop,onShare:noop}));
 assert.match(html,/Style reference and target/);assert.match(html,/>From</);assert.match(html,/>To</);assert.match(html,/Swap reference and target/);
 assert.match(html,/role="checkbox"/);assert.match(html,/Layout · usually kept as is/);assert.match(html,/Canvas appearance/);assert.doesNotMatch(html,/Share comparison/);
 assert.doesNotMatch(html,/Back to Design|Compare &amp; match|Other actions|reference-workflow-footer|Suggested match|type="checkbox"|Undo|Redo/);
});
test('Actual fill swatches and atomic patch validation preserve unrelated properties',()=>{
 const nodes=MOCK_NODES.map(n=>n.id==='hc1'?{...n,bg:'#123456'}:n.id==='sc2'?{...n,bg:'#abcdef'}:n),c=pair(nodes);
 const html=renderToStaticMarkup(React.createElement(PairStyleMatch,{context:c,nodes,onPreview:noop,onApply:()=>true,onDismiss:noop,onShare:noop}));
 assert.match(html,/background-color:#123456/);assert.match(html,/background-color:#abcdef/);
 const p=unifiedReferenceProposal(c,nodes,'A',['background'],[])!,patches=unifiedPatches(p),after=applyPatches(nodes,patches);
 assert.equal(after.find(n=>n.id==='sc2')!.bg,'#123456');assert.equal(after.find(n=>n.id==='sc2')!.radius,nodes.find(n=>n.id==='sc2')!.radius);
 assert.throws(()=>validatePatches(nodes,p.targetIds,[...patches,{id:'hc1',changes:{radius:5}}]),/outside/);
 const matched=referenceProperties(c,after,'A');assert.ok(!matched.transferable.some(r=>r.key==='background'));
});

test('Sharing preserves swapped roles using the existing validated comparison format',()=>{
 const c=pair(),shared=referenceSharingContext(c,{summary:'Reference B to target A',direction:'B',keys:['radius','fontSize']});
 assert.equal(shared.purpose,DESIGN_REFERENCE_PURPOSE);assert.equal(shared.designReference!.direction.referenceSide,'B');
 assert.deepEqual(shared.designReference!.properties,['cornerRadius','typography']);
 assert.deepEqual(validateDesignReference(shared.purpose,shared.designReference,shared.selections,shared.sides),shared.designReference);
 const sizeOnly=referenceSharingContext(shared,{summary:'Size',direction:'A',keys:['dimensions']});
 assert.equal(sizeOnly.designReference,undefined);assert.notEqual(sizeOnly.purpose,DESIGN_REFERENCE_PURPOSE);
 assert.equal(c.designReference,undefined);assert.deepEqual(shared.sides,c.sides);
});
test('External preview footer has no duplicate Apply or Cancel and renders every target',async()=>{
 const {default:ComparisonPreview}=await import('./components/ComparisonPreview');
 const c=pair();c.sides!.B.elementIds=['sc2','sc3'];const proposal=unifiedReferenceProposal(c,MOCK_NODES,'A',['radius'],[])!;
 const html=renderToStaticMarkup(React.createElement(ComparisonPreview,{proposal,enabled:proposal.mappings.map(m=>m.id),nodes:MOCK_NODES,hideActions:true,selectable:false,onToggle:noop,onApply:noop,onDismiss:noop,supportingMessage:null}));
 assert.equal((html.match(/>Before</g)||[]).length,2);assert.equal((html.match(/>After</g)||[]).length,2);
 assert.doesNotMatch(html,/Apply changes|>Cancel<|type="checkbox"/);assert.doesNotMatch(html,/Only selected properties will change|confirmation-note/);
});

test('Saved reference direction is honored by pair chips',()=>{
 const context=pair();context.purpose=DESIGN_REFERENCE_PURPOSE;context.designReference={direction:{referenceSide:'B',targetSide:'A',referenceUser:'A',targetUser:'A'},properties:['cornerRadius']};
 const html=renderToStaticMarkup(React.createElement(PairStyleMatch,{context,nodes:MOCK_NODES,onPreview:noop,onApply:()=>true,onDismiss:noop}));
 const from=html.match(/ai-pair-chip is-from[\s\S]*?<strong>(.*?)<\/strong>/)![1];
 assert.equal(from,MOCK_NODES.find(n=>n.id==='sc2')!.label);
});
test('Size is separate and unchecked by default; checked categories commit only their properties',()=>{
 const c=pair(),facts=pairStyleFacts(c,MOCK_NODES,'A'),keys=defaultPairKeys(facts,ruleBasedRecommendations(c,MOCK_NODES));
 assert.ok(facts.categoryKeys.get('Size')?.includes('dimensions'));assert.ok(!keys.includes('dimensions'));
 const proposal=unifiedReferenceProposal(c,MOCK_NODES,'A',keys,[])!;
 assert.ok(unifiedPatches(proposal).every(p=>p.changes.w===undefined&&p.changes.h===undefined));
 const html=renderToStaticMarkup(React.createElement(PairStyleMatch,{context:c,nodes:MOCK_NODES,onPreview:noop,onApply:()=>true,onDismiss:noop}));
 assert.match(html,/aria-checked="false" aria-label="Size"/);
});
test('Pair mismatch is compact and no longer suppresses selectable style rows',()=>{
 const c=localComparison('A',['hc1','sc2-img'],'mismatch',MOCK_NODES);
 const html=renderToStaticMarkup(React.createElement(PairStyleMatch,{context:c,nodes:MOCK_NODES,onPreview:noop,onApply:()=>true,onDismiss:noop}));
 assert.match(html,/A card and an image\. Only shared styles are shown\./);assert.match(html,/ai-match-notice/);
 assert.doesNotMatch(html,/Suggested match/);
});
test('Matching pair retains status without redundant Done or sharing buttons',()=>{
 const c=localComparison('A',['hc1','hc2'],'matching',MOCK_NODES);
 const html=renderToStaticMarkup(React.createElement(PairStyleMatch,{context:c,nodes:MOCK_NODES,onPreview:noop,onApply:()=>true,onDismiss:noop}));
 assert.match(html,/<strong>Styles match<\/strong><p>No changes needed\.<\/p>/);assert.doesNotMatch(html,/>Done<|Share comparison/);
});
