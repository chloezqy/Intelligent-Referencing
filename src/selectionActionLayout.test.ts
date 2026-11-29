import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectionActionLayout} from './selectionActionLayout';
const camera={x:0,y:0,scale:1};
test('floating panels prefer the right of the selected object',()=>{
 assert.deepEqual(selectionActionLayout({x:300,y:300,w:200,h:100},camera,{width:1000,height:700},{width:360,height:38}),{left:512,top:300});
});
test('right edge falls back to the left without covering the object',()=>{
 assert.deepEqual(selectionActionLayout({x:850,y:580,w:100,h:100},camera,{width:1000,height:700},{width:292,height:196}),{left:546,top:496});
});
test('when neither side fits, use clear space above or below',()=>{
 const viewport={width:600,height:800},size={width:336,height:200};
 assert.deepEqual(selectionActionLayout({x:200,y:300,w:200,h:100},camera,viewport,size),{left:132,top:88});
 assert.deepEqual(selectionActionLayout({x:200,y:50,w:200,h:100},camera,viewport,size),{left:132,top:162});
});
test('panels remain within narrow viewports at every zoom',()=>{
 for(const viewport of [{width:723,height:635},{width:360,height:500},{width:240,height:300}])for(const scale of [.1,.5,1.5])for(const size of [{width:460,height:38},{width:336,height:460}]){
  const point=selectionActionLayout({x:2000,y:800,w:375,h:812},{x:-100,y:-20,scale},viewport,size);
  assert.ok(point.left>=8&&point.top>=8);
  assert.ok(point.left+Math.min(size.width,viewport.width-16)<=viewport.width-8);
  assert.ok(point.top+Math.min(size.height,viewport.height-16)<=viewport.height-8);
 }
});
test('expanding interpretation preserves its right-side anchor when space permits',()=>{
 const box={x:200,y:200,w:300,h:100},viewport={width:1200,height:800};
 const row=selectionActionLayout(box,camera,viewport,{width:360,height:38});
 const panel=selectionActionLayout(box,camera,viewport,{width:336,height:400});
 assert.equal(row.left,panel.left);assert.equal(row.top,panel.top);
});
