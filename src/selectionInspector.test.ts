import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ComparisonInspector from './components/ComparisonInspector';
import SelectionDetails from './components/SelectionDetails';
import EditingToolbar from './components/EditingToolbar';
// Distinct per-screen styles, so comparisons have real differences to find.
import {buildContrastNodes} from './data';
const MOCK_NODES=buildContrastNodes();
test('Selection inspector has its own identity, details and no implicit comparison UI',()=>{
 const html=renderToStaticMarkup(React.createElement(ComparisonInspector,{mode:'selection',count:1,contentRef:()=>{}},React.createElement(SelectionDetails,{ids:['hc1'],nodes:MOCK_NODES})));
 assert.match(html,/Selection inspector/);assert.match(html,/>Design</);assert.match(html,/Camden Accent Chair/);assert.match(html,/Home/);assert.doesNotMatch(html,/Object B|Comparison purpose|Compare differences/);
 const compare=renderToStaticMarkup(React.createElement(ComparisonInspector,{mode:'compare',count:2,contentRef:()=>{}}));assert.match(compare,/Comparison inspector/);assert.match(compare,/Design/);assert.doesNotMatch(compare,/Close/);
});
test('Selection group details preserve every target, aggregate recorded values and omit absent properties',()=>{
 const html=renderToStaticMarkup(React.createElement(SelectionDetails,{ids:['hc1','hc2'],nodes:MOCK_NODES}));assert.match(html,/2 layers/);assert.match(html,/Camden Accent Chair/);assert.match(html,/Angle Task Lamp/);assert.doesNotMatch(html,/Font family|Unavailable|Object B/);
});
test('Selection actions share the existing editor and present Design system once in its own section',()=>{
 const noop=()=>{};const html=renderToStaticMarkup(React.createElement(EditingToolbar,{selectionInspector:true,inline:true,selection:{selectedIds:['hc1','hc2'],exemplarIds:['hc1','hc2'],label:'Cards',scope:'exemplars'},nodes:MOCK_NODES,onPreview:noop,onApply:noop,onUndo:noop,onRedo:noop,canUndo:false,canRedo:false,sourceId:null,onSource:noop,picking:false,onPicking:noop,onState:noop}));
 assert.match(html,/Position/);assert.match(html,/aria-label="Alignment"/);assert.doesNotMatch(html,/>Ask AI</);assert.match(html,/AI Actions/);assert.doesNotMatch(html,/Suggested actions/);assert.doesNotMatch(html,/selection-design-system/);assert.match(html,/Undo/);assert.match(html,/Mixed/);
});
test('Selection summary reuses actual previews, caps groups, and only calls equal recorded values shared',()=>{
 const ids=['hc1','hc2','hc3','hc4','sc1','sc2','sc3','sc4'];
 const html=renderToStaticMarkup(React.createElement(SelectionDetails,{ids,nodes:MOCK_NODES}));
 assert.equal((html.match(/class="element-preview"/g)||[]).length,3);assert.match(html,/\+5 more/);assert.match(html,/View all properties/);
 const summary=html.slice(0,html.indexOf('View all properties'));assert.doesNotMatch(summary,/<dt>Corner radius<\/dt>|<dt>Dimensions<\/dt>/);
 const single=renderToStaticMarkup(React.createElement(SelectionDetails,{ids:['hc1'],nodes:MOCK_NODES}));assert.equal((single.match(/class="element-preview"/g)||[]).length,1);assert.match(single,/165 × 220 px/);
 const unavailable=renderToStaticMarkup(React.createElement(SelectionDetails,{ids:['hc1','missing'],nodes:MOCK_NODES}));assert.doesNotMatch(unavailable,/selection-shared-properties/);assert.match(unavailable,/1 unavailable layer</);
});
test('Working inspector keeps Selection title and sticky mode switch above its content',()=>{
 const html=renderToStaticMarkup(React.createElement(ComparisonInspector,{mode:'compare',workMode:'compare',onModeChange:()=>{},compareAvailable:true,count:2,contentRef:()=>{}},'Mode content'));
 assert.match(html,/>Compare &amp; match<\/strong>/);assert.match(html,/Back to Design/);assert.ok(html.indexOf('design-compare-navigation')<html.indexOf('comparison-inspector-content'));
 const single=renderToStaticMarkup(React.createElement(ComparisonInspector,{mode:'selection',workMode:'edit',onModeChange:()=>{},compareAvailable:false,count:1,contentRef:()=>{}}));assert.match(single,/role="tablist"/);assert.match(single,/aria-selected="true"[^>]*>Design<\/button>/);assert.match(single,/disabled=""[^>]*>Prototype<\/button>/);assert.doesNotMatch(single,/inspector-mode-switch/);
});
