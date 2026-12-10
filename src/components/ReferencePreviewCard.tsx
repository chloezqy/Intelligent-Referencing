import MockSymbol,{isMockSymbol} from './MockSymbol';
import ProductIllustration from './ProductIllustration';
import {mockTextLines,mockFontSize} from '../mockPresentation';
import React from 'react';
import {Layers} from 'lucide-react';
import type {UIElement} from '../types';
import type {UserId} from '../collaboration';
import {previewElements} from '../visualComparison';
import {userName} from '../collaboration';

export function ElementPreview({element,nodes}:{element:UIElement;nodes:UIElement[]}){
 // SVG scales authored coordinates without a live canvas, screenshots or external assets.
 return <svg className="element-preview" viewBox={`0 0 ${Math.max(1,element.w)} ${Math.max(1,element.h)}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Preview of ${element.label}`}>
  {previewElements(element,nodes).map(node=><svg key={node.id} x={node.x-element.x} y={node.y-element.y} width={Math.max(1,node.w)} height={Math.max(1,node.h)} overflow="hidden">
   <rect width="100%" height="100%" rx={node.role==='favorite'?Math.min(node.w,node.h)/2:Math.min(node.radius||0,node.w/2,node.h/2)} fill={node.bg||'transparent'} stroke={node.border?.match(/#[0-9a-f]{3,8}|rgba?\([^)]+\)/i)?.[0]||'none'}/>
   {isMockSymbol(node)&&<MockSymbol node={node}/>}
   {node.role==='productImage'&&<ProductIllustration label={node.label}/>}
   {!isMockSymbol(node)&&node.role!=='productImage'&&node.text&&<text x={node.textAlign==='left'?0:node.textAlign==='right'?node.w:'50%'} y={node.textVerticalAlign==='top'?0:node.textVerticalAlign==='bottom'?node.h:'50%'} dominantBaseline={node.textVerticalAlign==='top'?'text-before-edge':node.textVerticalAlign==='bottom'?'text-after-edge':'central'} textAnchor={node.textAlign==='left'?'start':node.textAlign==='right'?'end':'middle'} fill={node.color||'#18181b'} fontSize={mockFontSize(node)} fontWeight={node.fontWeight||400} fontFamily={node.fontFamily} letterSpacing={node.letterSpacing}>{mockTextLines({...node,fontSize:mockFontSize(node)}).map((line,index,lines)=><tspan key={index} x={node.textAlign==='left'?0:node.textAlign==='right'?node.w:'50%'} dy={index?mockFontSize(node)*(node.lineHeight||1.35):-(lines.length-1)*mockFontSize(node)*(node.lineHeight||1.35)/2}>{line}</tspan>)}</text>}
  </svg>)}
 </svg>;
}
interface Props {title?:string;key?:string;ids:string[];nodes:UIElement[];user?:UserId;self?:UserId}
export default function ReferencePreviewCard({ids,nodes,user,self,title}:Props){
 const selected=ids.map(id=>nodes.find(node=>node.id===id));
 const screens=[...new Set(selected.flatMap(node=>node?.screen?[node.screen]:[]))];
 return <article className={`reference-preview-card ${user?`user-${user}`:'unowned-reference-card'}`} aria-label={title?`${title} selected by ${userName(user)}`:user?`${userName(user)} references`:'Selected references'}>
  <header><span className="preview-identity" aria-hidden="true">{user||<Layers size={13}/>}</span><div><strong>{title||(user?`${userName(user)}`:'Selected references')}{user&&user===self&&<small> · You</small>}</strong><p>{screens.join(', ')||'Screen unavailable'}{title&&user?` · Selected by ${userName(user)}`:''}</p></div><span className="preview-count">{ids.length} {ids.length===1?'layer':'layers'}</span></header>
  <div className="reference-preview-tiles">{selected.slice(0,3).map((node,index)=><figure key={ids[index]}>
   <div className="reference-preview-art">{node?<ElementPreview element={node} nodes={nodes}/>:<span>Layer unavailable</span>}</div>
   <figcaption title={node?.label||ids[index]}>{node?.label||`Unavailable · ${ids[index]}`}</figcaption>
  </figure>)}</div>
  {!ids.length&&<p className="subtle">No selected layers</p>}
  {ids.length>3&&<p className="preview-more">+{ids.length-3} more selected</p>}
 </article>;
}
