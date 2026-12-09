import type {UIElement} from './types';
import {applyPatches,changedPatches,layoutPatches,libraryProposal,proposalPatches,roots,validatePatches,STYLE_KEYS,descendants,type EditProposal,type Patch} from './editing';
import {layerStyleProposal} from './layerStyleReference';
export const ACTION_CATEGORIES=['Colors','Text','Corners','Shadow','Spacing'] as const;
export type ActionCategory=typeof ACTION_CATEGORIES[number]|'Size'|'Layout';
export interface StyleChange {id:string;targetId:string;property:string;before:unknown;after:unknown;category:ActionCategory}
export function propertyCategory(key:string):ActionCategory|undefined{
 if(['bg','color','border'].includes(key))return 'Colors';
 if(['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing'].includes(key))return 'Text';
 if(key==='radius')return 'Corners';if(key==='shadow')return 'Shadow';
 if(['spacing','x','y','w','h'].includes(key))return 'Spacing';
}
export function selectionStyleChanges(ids:string[],nodes:UIElement[],sourceId?:string):StyleChange[]{
 const proposal=sourceId?layerStyleProposal(ids,nodes,sourceId):libraryProposal(ids,nodes);
 const after=applyPatches(nodes,proposalPatches(proposal,proposal.mappings.map(m=>m.id),nodes));
 const changes:StyleChange[]=[];
 for(const node of after){const before=nodes.find(n=>n.id===node.id)!;
  for(const [property,value] of Object.entries(node)){const category=propertyCategory(property);if(category&&before[property as keyof UIElement]!==value)changes.push({id:`${node.id}:${property}`,targetId:node.id,property,before:before[property as keyof UIElement],after:value,category});}
 }
 return changes;
}
export function categoryProposal(ids:string[],nodes:UIElement[],changes:StyleChange[],categories:ActionCategory[],sourceId?:string):EditProposal{
 const patches=changes.filter(c=>categories.includes(c.category)).map(c=>{
  const node=nodes.find(n=>n.id===c.targetId);if(!node||node[c.property as keyof UIElement]!==c.before)throw Error('These styles changed. Choose the categories again.');
  return {id:c.targetId,changes:{[c.property]:c.after}} as Patch;
 });
 validatePatches(nodes,ids,patches);
 if(!patches.length)throw Error('Choose at least one property category.');
 return {title:sourceId?'Copy source styles':'Apply library styles',targetIds:[...ids],sourceId:sourceId||'ds-product-card',mappings:[{id:'selected-categories',label:categories.join(', '),patches}]};
}
export function unevenSpacing(ids:string[],nodes:UIElement[]):{gaps:number[];gap:number;patches:Patch[]}|null{
 const selected=roots(ids,nodes);if(selected.length<3||selected.some(n=>n.library)||new Set(selected.map(n=>n.parent)).size!==1)return null;
 const horizontal=selected.every(n=>Math.abs(n.y-selected[0].y)<1),vertical=selected.every(n=>Math.abs(n.x-selected[0].x)<1);
 if(!horizontal&&!vertical)return null;
 const axis=horizontal?'x':'y',size=horizontal?'w':'h',ordered=[...selected].sort((a,b)=>a[axis]-b[axis]);
 const gaps=ordered.slice(1).map((n,i)=>n[axis]-ordered[i][axis]-ordered[i][size]);
 if(Math.min(...gaps)<0||Math.max(...gaps)-Math.min(...gaps)<1)return null;
 try{const patches=changedPatches(nodes,layoutPatches(ids,nodes,'spacing'));if(!patches.length)return null;return {gaps,gap:gaps.reduce((a,b)=>a+b,0)/gaps.length,patches};}catch{return null;}
}
const LEVEL_NAMES:Record<string,string>={productImage:'Image',productTitle:'Title',primaryCTA:'Button',secondaryCTA:'Button',price:'Price',originalPrice:'Price',rating:'Rating',favorite:'Favorite',badge:'Badge',searchBar:'Search bar',filterChip:'Chip',stepper:'Stepper',navTitle:'Title',tabIcon:'Icon',errorBanner:'Banner'};
const humanize=(value:string)=>value.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
/** "Copy from" levels for a picked source: the object itself, then its direct children that carry their own styles. */
export function sourceLevels(rootId:string,nodes:UIElement[]):{id:string;label:string}[]{
 const root=nodes.find(n=>n.id===rootId);if(!root)return [];
 const styled=(n:UIElement)=>STYLE_KEYS.some(key=>n[key as keyof UIElement]!==undefined&&n[key as keyof UIElement]!=='');
 const seen=new Set<string>(),children=nodes.filter(n=>n.parent===rootId&&styled(n)).flatMap(n=>{const name=LEVEL_NAMES[n.role||'']||(n.type.charAt(0).toUpperCase()+n.type.slice(1));if(seen.has(name))return [];seen.add(name);return [{id:n.id,label:name}];});
 return children.length?[{id:root.id,label:`Whole ${humanize(root.type)}`},...children]:[];
}
/** Targets for a "Copy from" level: the selection itself for the whole object, otherwise the
 *  matching layers inside the selection (same type and role as the chosen child). */
export function levelTargets(ids:string[],nodes:UIElement[],levelId:string|null,rootId:string|null):string[]{
 if(!levelId||!rootId||levelId===rootId)return ids;
 const level=nodes.find(n=>n.id===levelId);if(!level)return ids;
 const matches=descendants(ids,nodes).filter(n=>!ids.includes(n.id)&&n.type===level.type&&(!level.role||n.role===level.role));
 return matches.length?matches.map(n=>n.id):ids;
}

/** Compact effect copy derived only from recorded changes; never changes matching decisions. */
export function describeCategory(category:string,changes:StyleChange[]):string{
 const fallback=`Updates ${changes.length} properties`;
 const average=(values:number[])=>values.reduce((sum,v)=>sum+v,0)/values.length;
 const numeric=(property:string)=>changes.filter(c=>c.property===property&&Number.isFinite(Number(c.before))&&Number.isFinite(Number(c.after)));
 const delta=(items:StyleChange[])=>average(items.map(c=>Number(c.after)-Number(c.before)));
 const pair=(items:StyleChange[])=>items.length&&items.every(c=>c.before===items[0].before&&c.after===items[0].after)?` · ${items[0].before} → ${items[0].after}`:'';
 if(category==='Corners'||category==='Spacing'){
  const items=numeric(category==='Corners'?'radius':'spacing');
  if(!items.length||delta(items)===0)return fallback;
  return (category==='Corners'?(delta(items)>0?'Rounder':'Sharper'):(delta(items)>0?'More padding':'Less padding'))+pair(items);
 }
 if(category==='Text'){
  const sizes=numeric('fontSize'),directions=sizes.map(c=>Math.sign(Number(c.after)-Number(c.before)));
  const up=directions.filter(d=>d>0).length,down=directions.filter(d=>d<0).length;
  const size=up===down?'':up>down?(delta(sizes)>=3?'larger':'slightly larger'):(delta(sizes)<=-3?'smaller':'slightly smaller');
  const family=(v:unknown)=>typeof v==='string'?v.split(',')[0].trim().replace(/^['"]|['"]$/g,''):'Default';
  const fonts=changes.filter(c=>c.property==='fontFamily'&&family(c.before)!==family(c.after));
  const font=fonts.reduce<StyleChange|undefined>((best,c)=>!best||fonts.filter(f=>family(f.before)===family(c.before)).length>fonts.filter(f=>family(f.before)===family(best.before)).length?c:best,undefined);
  if(font)return `${family(font.before)} → ${family(font.after)}${size?', '+size:''}`;
  const weights=numeric('fontWeight');
  if(weights.length&&delta(weights)!==0)return delta(weights)>0?'Bolder':'Lighter';
  return size?size[0].toUpperCase()+size.slice(1):'Spacing and line height';
 }
 if(category==='Shadow'){
  const items=changes.filter(c=>c.property==='shadow');if(!items.length)return fallback;
  const none=(v:unknown)=>v===undefined||v===null||v===''||v==='none';
  if(items.every(c=>none(c.before)&&!none(c.after)))return 'Adds a soft shadow';
  if(items.every(c=>!none(c.before)&&none(c.after)))return 'Removes shadow';
  const blur=(v:unknown)=>{const text=String(v??'').replace(/#[\da-f]+|(?:rgba?|hsla?)\([^)]*\)/gi,'');return Number(text.match(/-?\d+(?:\.\d+)?(?:px)?/g)?.[2]?.replace('px','')||0);};
  return average(items.map(c=>blur(c.after)-blur(c.before)))>=0?'Stronger shadow':'Softer shadow';
 }
 if(category==='Colors'){
  const items=changes.filter(c=>['bg','color','border'].includes(c.property));
  const before=items.flatMap(c=>{const rgb=effectRGB(c.before);return rgb?[rgb]:[];}),after=items.flatMap(c=>{const rgb=effectRGB(c.after);return rgb?[rgb]:[];});
  if(!before.length||!after.length)return fallback;
  const mean=(values:number[][])=>[0,1,2].map(i=>average(values.map(v=>v[i])));
  const b=mean(before),a=mean(after);
  const hue=(rgb:number[])=>{const [r,g,b]=rgb,max=Math.max(...rgb),min=Math.min(...rgb),d=max-min;if(d<4)return null;const h=max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4;return (h*60+360)%360;};
  const distance=(h:number,target:number)=>Math.min(Math.abs(h-target),360-Math.abs(h-target));
  const bh=hue(b),ah=hue(a),hueChange=bh!==null&&ah!==null?distance(bh,ah):0;
  const cooler=ah!==null&&(bh===null||hueChange>5)&&distance(ah,240)<(bh===null?100:distance(bh,240));
  const warmer=ah!==null&&(bh===null||hueChange>5)&&distance(ah,25)<(bh===null?100:distance(bh,25));
  const word=cooler?'Cooler':warmer?'Warmer':average(a)>=average(b)?'Lighter':'Darker';
  const names=['bg','color','border'].filter(p=>items.some(c=>c.property===p)).map(p=>({bg:'fills',color:'text',border:'strokes'})[p]);
  return `${word} ${names.length>1?names.slice(0,-1).join(', ')+' and '+names.at(-1):names[0]}`;
 }
 return fallback;
}
function effectRGB(value:unknown):number[]|null{
 if(typeof value!=='string')return null;
 const named:Record<string,string>={black:'#000000',white:'#ffffff',red:'#ff0000',blue:'#0000ff',green:'#008000',orange:'#ffa500',gray:'#808080',grey:'#808080'};
 const text=value.replace(/\b(black|white|red|blue|green|orange|gray|grey)\b/gi,v=>named[v.toLowerCase()]);
 const hex=text.match(/#([\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b/i)?.[1];
 if(hex){const expanded=hex.length<=4?hex.split('').map(c=>c+c).join(''):hex;if(expanded.length===8&&parseInt(expanded.slice(6),16)===0)return null;return [0,2,4].map(i=>parseInt(expanded.slice(i,i+2),16));}
 const rgb=text.match(/rgba?\(([^)]+)\)/i)?.[1];
 if(rgb){const parts=rgb.split(/[,\s/]+/).filter(Boolean);if(parts.length>=4&&Number(parts[3])===0)return null;const values=parts.slice(0,3).map(v=>v.endsWith('%')?parseFloat(v)*2.55:Number(v));return values.length===3&&values.every(Number.isFinite)?values:null;}
 const hsl=text.match(/hsla?\(([^)]+)\)/i)?.[1];
 if(hsl){const parts=hsl.split(/[,\s/]+/).filter(Boolean);const [h,s,l]=parts.map(parseFloat);if(![h,s,l].every(Number.isFinite))return null;const light=l/100,chroma=(1-Math.abs(2*light-1))*s/100,hue=((h%360)+360)%360/60,x=chroma*(1-Math.abs(hue%2-1));const rgb=[[chroma,x,0],[x,chroma,0],[0,chroma,x],[0,x,chroma],[x,0,chroma],[chroma,0,x]][Math.floor(hue)];return rgb.map(v=>(v+light-chroma/2)*255);}
 return null;
}
