import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import StyleCategoryRows,{CanvasComparison} from './components/StyleCategoryRows';
import {type StyleChange} from './selectionAIActions';
const changes:StyleChange[]=[{id:'a',targetId:'card',property:'radius',before:0,after:20,category:'Corners'},{id:'b',targetId:'button',property:'radius',before:0,after:20,category:'Corners'},{id:'c',targetId:'card',property:'fontFamily',before:'Georgia',after:'Arial',category:'Text'}];
test('one accessible visual row per nonempty category, with Typography label',()=>{
 const html=renderToStaticMarkup(React.createElement(StyleCategoryRows,{changes,categories:['Corners'],nodes:[],onToggle:()=>{}}));
 assert.equal((html.match(/role="checkbox"/g)||[]).length,2);
 assert.match(html,/aria-checked="false" aria-label="Typography"/);
 assert.match(html,/aria-checked="true" aria-label="Corners"/);
});
test('canvas comparison exposes Before and After as radios and remains focusable when empty',()=>{
 for(const preview of [false,true]){
  const html=renderToStaticMarkup(React.createElement(CanvasComparison,{preview,empty:false,onChange:()=>{}}));
  assert.match(html,new RegExp(`aria-checked="true" aria-disabled="false">${preview?'After':'Before'}`));
 }
 const html=renderToStaticMarkup(React.createElement(CanvasComparison,{preview:true,empty:true,onChange:()=>{}}));
 assert.match(html,/Select a category to compare/);assert.doesNotMatch(html,/<button[^>]* disabled=/);
});
test('category row click delegates toggling and rerender reflects selection',()=>{
 let selected:['Corners']|[]=['Corners'];
 const props={changes:changes.slice(0,2),categories:selected,nodes:[],onToggle:()=>{selected=[];}};
 const tree=StyleCategoryRows(props);
 const row=tree.props.children.find(Boolean);
 row.props.onClick();
 assert.deepEqual(selected,[]);
 const html=renderToStaticMarkup(React.createElement(StyleCategoryRows,{...props,categories:selected}));
 assert.match(html,/aria-checked="false"/);
});
test('canvas radio callbacks map Before to false and After to true, empty selection blocks switching',()=>{
 const calls:boolean[]=[];
 const tree=CanvasComparison({preview:true,empty:false,onChange:on=>calls.push(on)});
 const buttons=tree.props.children[1].props.children;
 buttons[0].props.onClick();buttons[1].props.onClick();assert.deepEqual(calls,[false,true]);
 const empty=CanvasComparison({preview:true,empty:true,onChange:on=>calls.push(on)});
 empty.props.children[1].props.children[0].props.onClick();assert.deepEqual(calls,[false,true]);
});
test('category rows have no tooltip and hover/focus highlight unique targets with cleanup',()=>{
 const calls:(string[]|null)[]=[];
 const tree=StyleCategoryRows({changes:[...changes.slice(0,2),{...changes[0],id:'duplicate'}],categories:['Corners'],onToggle:()=>{},onHover:ids=>calls.push(ids)});
 const row=tree.props.children.find(Boolean);
 assert.equal(row.props.title,undefined);
 row.props.onMouseEnter();row.props.onMouseLeave();row.props.onFocus();row.props.onBlur();
 assert.deepEqual(calls,[['card','button'],null,['card','button'],null]);
});
