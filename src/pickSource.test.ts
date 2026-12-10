import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MOCK_NODES,buildContrastNodes} from './data';
import {pickSourceTarget} from './selectionInteraction';
import {levelTargets,selectionStyleChanges,sourceLevels} from './selectionAIActions';
import {SuggestedSource} from './components/SelectionAIActions';

test('a single click while picking picks the whole card, not the image under the pointer',()=>{
 assert.equal(pickSourceTarget('sc1-img',MOCK_NODES,{selected:['hc1']})?.id,'sc1');
 assert.equal(pickSourceTarget('sc1',MOCK_NODES,{selected:['hc1']})?.id,'sc1');
});

test('double-click while picking drills into the child; Cmd/Ctrl-click picks the layer under the pointer',()=>{
 assert.equal(pickSourceTarget('sc1-img',MOCK_NODES,{drill:true,current:'sc1',selected:['hc1']})?.id,'sc1-img');
 assert.equal(pickSourceTarget('sc1-img',MOCK_NODES,{deep:true,selected:['hc1']})?.id,'sc1-img');
});

test('picking ignores screens and layers inside the current selection',()=>{
 const screen=MOCK_NODES.find(n=>n.type==='screen')!;
 assert.equal(pickSourceTarget(screen.id,MOCK_NODES),undefined);
 assert.equal(pickSourceTarget('hc1-img',MOCK_NODES,{selected:['hc1']}),undefined);
});

// The panel no longer shows a level switcher, but the level helpers remain; check them on cards whose styles differ.
test('source levels list the whole card then its styled children, and each level gives its own change count',()=>{
 const MOCK_NODES=buildContrastNodes();
 const levels=sourceLevels('sc1',MOCK_NODES);
 assert.deepEqual(levels.slice(0,2).map(l=>l.label),['Whole card','Image']);
 assert.ok(levels.some(l=>l.label==='Title')&&levels.some(l=>l.label==='Button'));
 const count=(levelId:string)=>selectionStyleChanges(levelTargets(['hc1'],MOCK_NODES,levelId,'sc1'),MOCK_NODES,levelId).length;
 const whole=count('sc1'),image=count('sc1-img');
 assert.ok(whole>0&&image>0);
 assert.notEqual(whole,image);
 assert.deepEqual(levelTargets(['hc1'],MOCK_NODES,'sc1-img','sc1'),['hc1-img']);
});

test('the suggestion shows the actual card with an explicit Use source action',()=>{
 const node=MOCK_NODES.find(n=>n.id==='sc1')!;let used:string|null=null;
 const element=SuggestedSource({node,nodes:MOCK_NODES,onUse:id=>{used=id;}});
 const html=renderToStaticMarkup(element);
 assert.match(html,/Suggested · Search/);assert.match(html,/class="element-preview"/);assert.match(html,/<image/);assert.match(html,/>Use source</);assert.match(html,/aria-label="Use suggested source:/);
 (element.props as {onClick:()=>void}).onClick();
 assert.equal(used,'sc1');
});
