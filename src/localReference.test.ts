import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MOCK_NODES} from './data';
import {scopeElements} from './gestureContext';
import {localReferenceCandidates} from './localReference';
import {validSemanticCandidate} from './semanticInterpretation';
import type {ScopeLevel} from './types';

function request(scope:ScopeLevel,ids=['hc1','hc2']){return {contextId:'local-test',selectedIds:ids,exemplarIds:ids,scope,elements:scopeElements(ids,MOCK_NODES,scope)};}
test('local interpretations expose different granularities and remain inside scope without a provider',()=>{
 for(const scope of ['exemplars','screen','document'] as const){
  const context=request(scope),candidates=localReferenceCandidates(context);
  assert.ok(candidates.length>=3);
  assert.ok(candidates.every(c=>c.source==='rule-based'&&validSemanticCandidate(c,context)));
  assert.ok(candidates.every(c=>c.elementIds.every(id=>!MOCK_NODES.find(n=>n.id===id)?.library)));
  const actions=candidates.find(c=>c.id==='local-primaryCTA')!;
  assert.ok(actions.elementIds.length>=2);
  assert.ok(actions.elementIds.every(id=>MOCK_NODES.find(n=>n.id===id)?.role==='primaryCTA'));
  if(scope==='exemplars')assert.ok(actions.elementIds.every(id=>id.startsWith('hc1-')||id.startsWith('hc2-')));
  if(scope==='screen')assert.ok(actions.elementIds.every(id=>MOCK_NODES.find(n=>n.id===id)?.screen==='Home'));
  if(scope==='document')assert.ok(actions.elementIds.some(id=>MOCK_NODES.find(n=>n.id===id)?.screen!=='Home'));
 }
});
test('nested evidence resolves to canonical roots and no duplicate candidate sets',()=>{
 const candidates=localReferenceCandidates(request('exemplars',['hc1','hc1-title','hc2','hc2-title']));
 assert.deepEqual(candidates[0].elementIds,['hc1','hc2']);
 assert.equal(new Set(candidates.map(c=>[...c.elementIds].sort().join('|'))).size,candidates.length);
 assert.deepEqual(localReferenceCandidates(request('document',['missing'])),[]);
});
