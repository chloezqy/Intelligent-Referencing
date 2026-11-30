import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {UIElement} from './types';
import {gestureSeed,inkPathD,isClosedLoop,jitterCopies,readingOrder,readingStatus,spreadDelays} from './gestureInk';

const loop=[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100},{x:10,y:12}];
const diagonal=[{x:0,y:0},{x:50,y:40},{x:100,y:100}];

test('only loops are closed with Z; open strokes never get a chord',()=>{
 assert.equal(isClosedLoop(loop),true);
 assert.match(inkPathD(loop),/ Z$/);
 assert.equal(isClosedLoop(diagonal),false);
 assert.doesNotMatch(inkPathD(diagonal),/Z/);
 // A U-shape whose ends are far apart stays open.
 assert.equal(isClosedLoop([{x:0,y:0},{x:0,y:100},{x:100,y:100},{x:100,y:0}]),false);
 assert.equal(isClosedLoop([{x:0,y:0},{x:5,y:5}]),false);
});

test('jitter copies are deterministic for a seed and stay within the amount',()=>{
 const seed=gestureSeed(loop);
 assert.equal(seed,gestureSeed(loop.map(p=>({...p}))));
 const a=jitterCopies(loop,seed,1.5),b=jitterCopies(loop,seed,1.5);
 assert.equal(a.length,3);assert.deepEqual(a,b);
 assert.notDeepEqual(a[0],a[1]);
 assert.notDeepEqual(a,jitterCopies(loop,seed+1,1.5));
 for(const copy of a)copy.forEach((p,i)=>{assert.ok(Math.abs(p.x-loop[i].x)<=1.5);assert.ok(Math.abs(p.y-loop[i].y)<=1.5);});
});

const node=(id:string,x:number,y:number)=>({id,type:'card',label:id,x,y,w:20,h:20}) as UIElement;

test('spread delays grow with distance from the nearest exemplar and cap at 600ms',()=>{
 const nodes=[node('ex',0,0),node('near',200,0),node('mid',600,0),node('far',5000,0),node('ex2',5200,0)];
 const delays=spreadDelays(['ex','near','mid','far'],['ex'],nodes);
 assert.equal(delays.ex,0);assert.equal(delays.near,90);
 assert.ok(delays.mid>delays.near);
 assert.equal(delays.far,600);
 // The nearest exemplar wins.
 assert.equal(spreadDelays(['far'],['ex','ex2'],nodes).far,90);
});

test('reading order runs top to bottom, then left to right within a row',()=>{
 const nodes=[node('b',200,5),node('c',0,300),node('a',0,0)];
 assert.deepEqual(readingOrder(['c','b','a'],nodes),['a','b','c']);
});

test('reading status steps from counting layers to looking for similar ones',()=>{
 assert.equal(readingStatus(2,0),'Reading 2 layers…');
 assert.equal(readingStatus(1,0),'Reading 1 layer…');
 assert.equal(readingStatus(2,1),'Looking for similar layers…');
});

test('the ink renders bounding-box sized layers, no chord on open strokes, and sweeps only while reading',async()=>{
 const React=(await import('react')).default;const {renderToStaticMarkup}=await import('react-dom/server');
 const GestureInk=(await import('./components/GestureInk')).default;
 const render=(props:Record<string,unknown>)=>renderToStaticMarkup(React.createElement('svg',null,React.createElement(GestureInk,{paths:[diagonal],scale:2,reading:false,...props})));
 const open=render({});
 assert.doesNotMatch(open,/5000|foreignObject|filter=/);
 assert.doesNotMatch(open,/d="[^"]*Z"/);
 assert.match(open,/stroke-width="8"/,'open strokes clip to a 16px band on screen');
 assert.doesNotMatch(open,/animateTransform/);
 assert.match(render({reading:true}),/<animateTransform attributeName="gradientTransform" type="translate"/);
 assert.doesNotMatch(render({reading:true,reducedMotion:true}),/animateTransform/);
 const closed=render({paths:[loop]});
 assert.match(closed,/d="[^"]*Z" fill="white"/);
});

test('reading order groups rows before sorting left to right, even when rows are uneven',()=>{
 const nodes=[node('chipA',0,100),node('chipB',100,110),node('chipC',200,104),node('cardB',200,300),node('cardA',0,300)];
 assert.deepEqual(readingOrder(['cardB','chipC','cardA','chipB','chipA'],nodes),['chipA','chipB','chipC','cardA','cardB']);
});

test('outline points trace the rectangle corners and edges in order, and each layer jitters its own way',async()=>{
 const {rectOutlinePoints,idSeed}=await import('./gestureInk');
 const points=rectOutlinePoints(0,0,30,30);
 assert.equal(points.length,12);
 assert.deepEqual([points[0],points[3],points[6],points[9]],[{x:0,y:0},{x:30,y:0},{x:30,y:30},{x:0,y:30}]);
 assert.equal(idSeed('hc1'),idSeed('hc1'));assert.notEqual(idSeed('hc1'),idSeed('hc2'));
});
