import React from 'react';
import {ArrowRight,Check} from 'lucide-react';
import {ACTION_CATEGORIES,type ActionCategory,type StyleChange} from '../selectionAIActions';
import type {UIElement} from '../types';
const display=(v:unknown)=>v===undefined?'Default':String(v);
const common=(values:unknown[])=>values.reduce<unknown>((best,value)=>values.filter(v=>v===value).length>values.filter(v=>v===best).length?value:best,values[0]);
const color=(v:unknown)=>typeof v==='string'?v.match(/#[\da-f]{3,8}\b|(?:rgba?|hsla?)\([^)]*\)|\b(?:transparent|white|black|red|blue|green)\b/i)?.[0]:undefined;
export function categorySubtitle(changes:StyleChange[],name:(id:string)=>string){
 const names=[...new Set(changes.map(c=>name(c.targetId)))];
 const targets=names.slice(0,3).join(', ')+(names.length>3?` and ${names.length-3} more`:'');
 const same=changes.every(c=>c.before===changes[0].before&&c.after===changes[0].after);
 const pair=`${display(changes[0].before)} → ${display(changes[0].after)}`;
 return `${targets} · ${same&&pair.length<=28?pair:changes.length}`;
}
function Visual({category,changes}:{category:ActionCategory;changes:StyleChange[]}){
 const side=(key:'before'|'after')=>{
  const samples=category==='Spacing'&&changes.some(c=>c.property==='spacing')?changes.filter(c=>c.property==='spacing'):changes;
  const value=common(samples.map(c=>c[key]));
  if(category==='Colors')return <span className="ai-category-swatches">{[...new Set(changes.map(c=>color(c[key])).filter(Boolean))].slice(0,3).map(v=><i key={v} style={{backgroundColor:v}}/>)}</span>;
  if(category==='Text'){const prop=(p:string)=>common(changes.filter(c=>c.property===p).map(c=>c[key]));return <span style={{fontFamily:prop('fontFamily') as string|undefined,fontWeight:prop('fontWeight') as React.CSSProperties['fontWeight']}}>Aa</span>;}
  if(category==='Corners')return <i className="ai-category-corner" style={{borderTopLeftRadius:Math.min(10,Math.max(0,Number(value)||0)),borderColor:key==='after'?'#0d99ff':undefined}}/>;
  if(category==='Shadow')return <i className="ai-category-shadow" style={{boxShadow:typeof value==='string'?value.replace(/(^|\s)(-?\d+(?:\.\d+)?)(?=\s|$)/g,'$1$2px'):'none'}}/>;
  if(category==='Spacing')return <i className="ai-category-spacing" style={{padding:Math.min(6,Math.max(0,Number(value)||0)/4)}}><i/></i>;
  return <span>{display(value)}</span>;
 };
 return <span className="ai-category-visual" role="img" aria-label={`${category==='Text'?'Typography':category}: ${changes.length} ${category==='Colors'?'colors change':'style changes'}`}><span aria-hidden="true">{side('before')}<ArrowRight size={12}/>{side('after')}</span></span>;
}
export function CanvasComparison({preview,empty,onChange}:{preview:boolean;empty:boolean;onChange:(on:boolean)=>void}){
 return <div className="ai-category-canvas"><span>Canvas</span><div className="ai-canvas-segments" role="radiogroup" aria-label="Canvas appearance" aria-disabled={empty} title={empty?'Select a category to compare canvas appearances':undefined}>{[false,true].map(on=><button key={String(on)} type="button" role="radio" aria-checked={preview===on} aria-disabled={empty} onClick={()=>{if(!empty)onChange(on);}}>{on?'After':'Before'}</button>)}</div></div>;
}
export default function StyleCategoryRows({changes,categories,nodes,onToggle}:{changes:StyleChange[];categories:ActionCategory[];nodes:UIElement[];onToggle:(category:ActionCategory)=>void}){
 const roles:Record<string,string>={productTitle:'Title',productImage:'Image',primaryCTA:'Button',secondaryCTA:'Button',price:'Price',originalPrice:'Price',rating:'Rating',card:'Card',badge:'Badge',favorite:'Favorite'};
 const name=(id:string)=>{const n=nodes.find(n=>n.id===id);return roles[n?.role||'']||(n?.type==='card'?'Card':(n?.label||'Layer').replace(/\s*\(.*\)\s*$/,'').split(' · ')[0]);};
 return <div className="ai-category-rows">{ACTION_CATEGORIES.map(category=>{const group=changes.filter(c=>c.category===category);if(!group.length)return null;const on=categories.includes(category),label=category==='Text'?'Typography':category;return <button key={category} type="button" role="checkbox" aria-checked={on} aria-label={label} className="ai-category-row" title={group.map(c=>`${name(c.targetId)} · ${c.property}: ${display(c.before)} → ${display(c.after)}`).join('\n')} onClick={()=>onToggle(category)}><span className="ai-category-check" aria-hidden="true">{on&&<Check size={12}/>}</span><span className="ai-category-copy"><span>{label}</span><small>{categorySubtitle(group,name)}</small></span><Visual category={category} changes={group}/></button>;})}</div>;
}
