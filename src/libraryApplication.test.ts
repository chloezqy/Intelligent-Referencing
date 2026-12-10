import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MOCK_NODES} from './data';
import {buildLibrary,COMPONENT_STYLES,TYPOGRAPHY,COLORS} from './designSystem';
import {matchStyles,libraryProposal,proposalPatches,applyPatches,changedPatches,descendants} from './editing';
import EditingToolbar from './components/EditingToolbar';
import {localReferenceCandidates} from './localReference';
import {scopeElements} from './gestureContext';
import {confirmMembership,editMembership,initialMembership} from './referenceMembership';
import {ACTION_CATEGORIES,categoryProposal,selectionStyleChanges} from './selectionAIActions';
const ids=['hc1','hc2','hc3','hc4'];
test('complete card application changes every card and nested styles with real library values',()=>{
 const p=libraryProposal(ids,MOCK_NODES),patches=proposalPatches(p,p.mappings.map(m=>m.id),MOCK_NODES),after=applyPatches(MOCK_NODES,patches);
 for(const id of ids){
  const card=after.find(n=>n.id===id)!;
  for(const [key,value] of Object.entries(COMPONENT_STYLES['Product Card']))assert.equal(card[key],value);
  for(const suffix of ['title','price','cta']){const source=MOCK_NODES.find(n=>n.id===`ds-product-card-${suffix}`)!,target=after.find(n=>n.id===`${id}-${suffix}`)!;for(const key of ['bg','color','radius','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','border'])if(source[key]!==undefined)assert.equal(target[key],source[key]);}
  assert.equal(after.find(n=>n.id===`${id}-img`)!.radius,MOCK_NODES.find(n=>n.id==='ds-product-card-img')!.radius);
  assert.equal(after.find(n=>n.id===`${id}-img`)!.bg,MOCK_NODES.find(n=>n.id===`${id}-img`)!.bg);
  assert.equal(after.find(n=>n.id===`${id}-title`)!.x,card.x+card.spacing!);
 }
 const allowed=new Set(descendants(ids,MOCK_NODES).map(n=>n.id));
 for(const n of after){const before=MOCK_NODES.find(b=>b.id===n.id)!;if(!allowed.has(n.id))assert.deepEqual(n,before);for(const key of ['text','label','parent','role','component'])assert.equal(n[key],before[key]);}
 const repeat=libraryProposal(ids,after);assert.equal(changedPatches(after,proposalPatches(repeat,repeat.mappings.map(m=>m.id),after)).length,0);
});
test('library source is authoritative, including missing properties and image corner styling',()=>{
 const nodes=structuredClone(MOCK_NODES);nodes.find(n=>n.id==='ds-product-card')!.shadow='0 4px 12px #11111122';nodes.find(n=>n.id==='ds-product-card-img')!.radius=7;nodes.find(n=>n.id==='ds-product-card-title')!.fontSize=15;
 const p=libraryProposal(ids,nodes),after=applyPatches(nodes,proposalPatches(p,p.mappings.map(m=>m.id),nodes));
 for(const id of ids){assert.equal(after.find(n=>n.id===id)!.shadow,'0 4px 12px #11111122');assert.equal(after.find(n=>n.id===`${id}-img`)!.radius,7);assert.equal(after.find(n=>n.id===`${id}-title`)!.fontSize,15);}
});
test('organized library samples match exported palettes, typography and component styles',()=>{
 const library=buildLibrary(),frame=library[0];
 Object.entries(COLORS).forEach(([name,value],i)=>{const swatch=library.find(n=>n.id===`ds-color-${i}`)!;assert.equal(swatch.token,`Color / ${name}`);assert.equal(swatch.bg,value);assert.ok(library.some(n=>n.text===value));});
 Object.entries(TYPOGRAPHY).forEach(([name,style],i)=>{const sample=library.find(n=>n.id===`ds-type-${i}`)!;assert.equal(sample.token,`Typography / ${name}`);for(const [key,value] of Object.entries(style))assert.equal(sample[key],value);});
 for(const n of library.slice(1)){const parent=library.find(p=>p.id===n.parent)!;assert.ok(parent,n.id);assert.ok(n.x>=parent.x&&n.y>=parent.y&&n.x+n.w<=parent.x+parent.w&&n.y+n.h<=parent.y+parent.h,n.id);assert.equal(n.library,true);}
 const buttonType=library.find(n=>n.token==='Typography / Button Label')!;assert.equal(buttonType.color,'#ffffff');assert.equal(buttonType.bg,COLORS.Primary);
 assert.equal(frame.y+frame.h-Math.max(...library.slice(1).map(n=>n.y+n.h)),28);assert.ok(!library.some(n=>n.id==='ds-footer'));assert.equal(library.find(n=>n.id==='ds-heading')!.textAlign,'left');assert.equal(library.find(n=>n.id==='ds-property-2')!.shadow,COMPONENT_STYLES['Product Card'].shadow);
});
test('normal Design inspector exposes full library application and source navigation without AI',()=>{
 const html=renderToStaticMarkup(React.createElement(EditingToolbar,{selectionInspector:true,inline:true,selection:{selectedIds:ids,exemplarIds:ids,scope:'screen',selectionMethod:'conventional',label:'Home cards'},nodes:MOCK_NODES,onPreview:()=>{},onApply:()=>{},onUndo:()=>{},onRedo:()=>{},canUndo:false,canRedo:false,sourceId:null,onSource:()=>{},picking:false,onPicking:()=>{},onState:()=>{},onLocateLibrary:()=>{}}));
 assert.match(html,/AI Actions/);assert.match(html,/>Match library</);assert.doesNotMatch(html,/View design system/);assert.doesNotMatch(html,/selection-library-action|Apply complete design system/);
});

test('refined library has compatible grid and list sources with complete semantic children',()=>{
 const library=buildLibrary();
 const grid=library.find(n=>n.id==='ds-product-card')!,home=MOCK_NODES.find(n=>n.id==='hc1')!;
 const list=library.find(n=>n.id==='ds-product-card-list')!,search=MOCK_NODES.find(n=>n.id==='sc1')!;
 assert.equal(grid.w/grid.h,home.w/home.h);assert.ok(grid.w>=home.w);
 assert.equal(list.w,search.w);assert.equal(list.h,search.h);
 for(const card of [grid,list]){
  const children=library.filter(n=>n.parent===card.id);
  for(const role of ['productImage','productTitle','rating','price','primaryCTA'])assert.ok(children.some(n=>n.role===role),`${card.id}: ${role}`);
 }
 for(const group of library.filter(n=>n.type==='group')){
  assert.equal(group.bg,'transparent');assert.equal(group.border,undefined);assert.equal(group.shadow,undefined);
 }
});

test('list specimen transfers styles without changing target dimensions or unrelated cards',()=>{
 const proposal=matchStyles(['sc1'],MOCK_NODES,'ds-product-card-list');
 const after=applyPatches(MOCK_NODES,proposalPatches(proposal,proposal.mappings.map(m=>m.id),MOCK_NODES));
 const before=MOCK_NODES.find(n=>n.id==='sc1')!,updated=after.find(n=>n.id==='sc1')!;
 assert.notEqual(updated.bg,before.bg);assert.equal(updated.radius,COMPONENT_STYLES['Product Card'].radius);
 for(const key of ['x','y','w','h','text','label'] as const)assert.equal(updated[key],before[key]);
 const eligible=new Set(descendants(['sc1'],MOCK_NODES).map(n=>n.id));
 for(const node of MOCK_NODES.filter(n=>!eligible.has(n.id)))assert.deepEqual(after.find(n=>n.id===node.id),node);
});

test('library filter chips render every commerce label at one compact text size',async()=>{
 const {mockFontSize}=await import('./mockPresentation');
 const ids=MOCK_NODES.filter(n=>!n.library&&n.type==='chip').map(n=>n.id);
 const proposal=libraryProposal(ids,MOCK_NODES);
 const after=applyPatches(MOCK_NODES,proposalPatches(proposal,proposal.mappings.map(m=>m.id),MOCK_NODES));
 const source=MOCK_NODES.find(n=>n.id==='ds-component-2')!;
 assert.equal(source.fontSize,COMPONENT_STYLES['Filter Chip'].fontSize);
 for(const id of ids){const node=after.find(n=>n.id===id)!;assert.equal(node.fontSize,source.fontSize,id);assert.equal(mockFontSize(node),source.fontSize,id);}
});

test('library matching preserves selected filter state and consistent chip typography',()=>{
 const ids=['search-filter-0','search-filter-1','search-filter-2','search-filter-3'];
 const p=libraryProposal(ids,MOCK_NODES),after=applyPatches(MOCK_NODES,proposalPatches(p,p.mappings.map(m=>m.id),MOCK_NODES));
 const selected=after.find(n=>n.id==='search-filter-1')!,source=MOCK_NODES.find(n=>n.id==='ds-component-chip-selected')!;
 assert.equal(selected.selected,true);assert.equal(selected.bg,source.bg);assert.equal(selected.color,source.color);assert.equal(selected.text,'Price < $300');
 for(const id of ids){const chip=after.find(n=>n.id===id)!;assert.equal(chip.fontSize,source.fontSize);if(id!==selected.id)assert.notEqual(chip.bg,selected.bg);}
});


test('all-screen card matching includes both wishlist states and applies library styles to negotiated targets only',()=>{
 const nodes=MOCK_NODES,exemplarIds=['hc2'],scope='document';
 const candidate=localReferenceCandidates({
  contextId:'card-demo',selectedIds:exemplarIds,exemplarIds,scope,elements:scopeElements(exemplarIds,nodes,scope)
 })[0];
 const cards=nodes.filter(node=>node.type==='card'&&node.component==='ProductCard'&&!node.library);
 assert.deepEqual(new Set(candidate.elementIds),new Set(cards.map(card=>card.id)));
 const saved=nodes.find(node=>node.id==='ds-product-card-list-fav')!;
 const unsaved=nodes.find(node=>node.id==='ds-product-card-fav')!;
 assert.equal(saved.selected,true);assert.equal(unsaved.selected,false);
 assert.notEqual(saved.color,unsaved.color);
 const membership=editMembership(initialMembership(exemplarIds,nodes),'fav1',false,nodes);
 const reference=confirmMembership({selectedIds:exemplarIds,exemplarIds,scope,label:'Cards',membership},{
  id:candidate.id,label:'Product cards',description:'',reasoning:candidate.reason,source:candidate.source,
  selectedIds:candidate.elementIds,exemplarIds,inferredIds:candidate.elementIds.filter(id=>!exemplarIds.includes(id)),scope,confidence:'medium'
 },nodes);
 const changes=selectionStyleChanges(reference.selectedIds,nodes);
 const proposal=categoryProposal(reference.selectedIds,nodes,changes,[...ACTION_CATEGORIES]);
 const patches=proposalPatches(proposal,proposal.mappings.map(mapping=>mapping.id),nodes);
 const after=applyPatches(nodes,patches);
 for(const excluded of descendants(['fav1'],nodes))assert.deepEqual(after.find(node=>node.id===excluded.id),excluded);
 assert.equal(after.find(node=>node.id==='sc1-fav')!.color,saved.color);
 assert.equal(after.find(node=>node.id==='hc2-fav')!.color,unsaved.color);
 assert.equal(after.find(node=>node.id==='sc1-fav')!.selected,true);
 assert.equal(after.find(node=>node.id==='hc2-fav')!.selected,false);
});
