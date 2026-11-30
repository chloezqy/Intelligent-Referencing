import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import AIActionsPanel from './components/AIActionsPanel';
import EditingToolbar from './components/EditingToolbar';
import PageInspector from './components/PageInspector';
import {MOCK_NODES} from './data';
const noop=()=>{};
function render(ids:string[]){return renderToStaticMarkup(React.createElement(EditingToolbar,{selectionInspector:true,inline:true,selection:{selectedIds:ids,exemplarIds:ids,label:'Selection',scope:'exemplars'},nodes:MOCK_NODES,onPreview:noop,onApply:noop,onUndo:noop,onRedo:noop,canUndo:false,canRedo:false,sourceId:null,onSource:noop,picking:false,onPicking:noop,onState:noop}));}
test('selection actions appear above properties with library, source, layout and an enabled command field',()=>{
 for(const ids of [['hc2-title'],['hc2-img'],['hc2'],['hc1','hc2']]){
  const html=render(ids),start=html.indexOf('aria-label="AI Actions"');
  assert.equal((html.match(/aria-label="AI Actions"/g)||[]).length,1);
  assert.ok(start>html.indexOf('design-selection-preview'));
  assert.ok(start<html.indexOf('<summary>Position'));
  assert.match(html,/Match library/);assert.match(html,/Pick source/);if(ids.length>1)assert.match(html,/aria-label="Alignment"/);
  // Layout controls live in Position now, not inside the AI panel.
  assert.doesNotMatch(html,/More layout options/);
  assert.doesNotMatch(html,/coming soon|Find existing color styles|Match text styles|design-smart-row/);
  assert.match(html,/<input aria-label="Ask AI to change selection"[^>]*value=""/);
  assert.doesNotMatch(html,/<input aria-label="Ask AI to change selection"[^>]*disabled/);
 }
});
test('empty inspector places a compact AI prompt below Page',()=>{
 const html=renderToStaticMarkup(React.createElement(PageInspector));
 assert.match(html,/Select layers to see AI suggestions/);
 assert.ok(html.indexOf('AI Actions')>html.indexOf('page-background-section'));
 assert.ok(html.indexOf('AI Actions')<html.indexOf('>Styles<'));
 assert.doesNotMatch(html,/ai-command|No selection/);
 const shell=renderToStaticMarkup(React.createElement(AIActionsPanel,{count:3},'Actions'));
 assert.match(shell,/3 layers/);
});
test('panel header has the AI icon, title and a muted selection count and a segmented mode switch that opens on Match library',()=>{
 const html=render(['hc2']);
 assert.match(html,/<strong>AI actions<\/strong><small>1 layer selected<\/small>/);
 assert.match(html,/ai-actions-emblem/);
 assert.match(html,/<div class="ai-flow-modes" role="group" aria-label="AI action mode"><button[^>]*aria-pressed="true"[^>]*>Match library<\/button><button[^>]*aria-pressed="false"[^>]*>Pick source<\/button><\/div>/);
 assert.equal((html.match(/prototype-ai-icon/g)||[]).length,2,'sparkles only in the header and the composer');
});
test('review and preview share one box: updates list first, then "Preview on canvas" directly above Apply, with every change in a scrolling list',()=>{
 const html=render(['hc1','hc2']);
 const n=Number(html.match(/See all (\d+) updates/)?.[1]);
 assert.ok(n>4,'library mode offers several updates');
 const box=html.indexOf('class="ai-flow-check"'),review=html.indexOf('See all'),toggle=html.indexOf('Preview on canvas'),apply=html.indexOf('Apply styles');
 assert.ok(box>=0&&box<review&&review<toggle&&toggle<apply);
 // Every change is listed; the list scrolls inside the box instead of a Show more link.
 assert.equal((html.match(/class="ai-flow-change"/g)||[]).length,n);
 assert.doesNotMatch(html,/Show \d+ more/);
 assert.match(html,/role="switch" aria-checked="true"/);
 // Only the AI panel: the Fill row below has its own eye icon.
 const panel=html.slice(html.indexOf('aria-label="AI Actions"'),html.indexOf('<summary>Position'));
 assert.doesNotMatch(panel,/Preview changes|style updates|lucide-eye|lucide-file-search/);
});
