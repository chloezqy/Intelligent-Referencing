import {test} from 'node:test';
import assert from 'node:assert/strict';
import {describeCategory,type StyleChange} from './selectionAIActions';
const c=(property:string,before:unknown,after:unknown):StyleChange=>({id:property,targetId:'card',property,before,after,category:'Colors'});
test('corners and padding describe numeric direction and uniform pairs',()=>{
 assert.equal(describeCategory('Corners',[c('radius',0,20)]),'Rounder · 0 → 20');
 assert.equal(describeCategory('Corners',[c('radius',20,4),c('radius',10,2)]),'Sharper');
 assert.equal(describeCategory('Spacing',[c('spacing',10,16),c('x',100,106)]),'More padding · 10 → 16');
 assert.equal(describeCategory('Spacing',[c('spacing',16,8)]),'Less padding · 16 → 8');
});
test('typography strips fallbacks and uses family, weight, size, then rhythm',()=>{
 assert.equal(describeCategory('Text',[c('fontFamily','Arial, sans-serif','Inter, sans-serif'),c('fontSize',12,13)]),'Arial → Inter, slightly larger');
 assert.equal(describeCategory('Text',[c('fontFamily',undefined,'Inter'),c('fontSize',12,16)]),'Default → Inter, larger');
 assert.equal(describeCategory('Text',[c('fontWeight',400,600)]),'Bolder');
 assert.equal(describeCategory('Text',[c('fontWeight',600,400)]),'Lighter');
 assert.equal(describeCategory('Text',[c('fontSize',14,13)]),'Slightly smaller');
 assert.equal(describeCategory('Text',[c('fontSize',12,16)]),'Larger');
 assert.equal(describeCategory('Text',[c('lineHeight',1.2,1.5)]),'Spacing and line height');
 assert.equal(describeCategory('Text',[c('fontSize',12,13),c('fontSize',12,13),c('fontSize',14,13)]),'Slightly larger');
});
test('shadow describes addition, removal and blur direction',()=>{
 assert.equal(describeCategory('Shadow',[c('shadow',undefined,'0 4px 16px #0002')]),'Adds a soft shadow');
 assert.equal(describeCategory('Shadow',[c('shadow','0 4px 16px #0002','none')]),'Removes shadow');
 assert.equal(describeCategory('Shadow',[c('shadow','0 2px 4px #0002','0 2px 8px #0002')]),'Stronger shadow');
 assert.equal(describeCategory('Shadow',[c('shadow','0 2px 8px #0002','0 2px 4px #0002')]),'Softer shadow');
});
test('colors use real parsed values and identify affected properties',()=>{
 assert.equal(describeCategory('Colors',[c('bg','#ff8800','#0066ff'),c('color','rgb(200, 100, 0)','rgb(0, 100, 200)')]),'Cooler fills and text');
 assert.equal(describeCategory('Colors',[c('border','1px solid blue','1px solid orange')]),'Warmer strokes');
 assert.equal(describeCategory('Colors',[c('bg','#333','#aaa')]),'Lighter fills');
 assert.equal(describeCategory('Colors',[c('bg','#800000','#ff0000')]),'Lighter fills');
 assert.equal(describeCategory('Colors',[c('color','hsl(0, 0%, 80%)','hsl(0, 0%, 20%)')]),'Darker text');
});
test('unsupported or invalid values get neutral fallback',()=>{
 assert.equal(describeCategory('Unknown',[c('unknown',1,2)]),'Updates 1 properties');
 assert.equal(describeCategory('Colors',[c('bg','missing','missing')]),'Updates 1 properties');
 assert.equal(describeCategory('Corners',[]),'Updates 0 properties');
});
