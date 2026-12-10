import type {UIElement} from './types.js';
export const COLORS = {Primary:'#4967ad',Secondary:'#6c849d',Surface:'#ffffff','Text Primary':'#2d3b51','Text Secondary':'#6d7b90',Border:'#dfe5ef','On Primary':'#ffffff',Background:'#f5f7fb'};
export const TYPOGRAPHY = {
 Heading:{fontFamily:'Inter, sans-serif',fontSize:32,fontWeight:'600',lineHeight:1.15,letterSpacing:-1,color:COLORS['Text Primary']},
 Body:{fontFamily:'Inter, sans-serif',fontSize:14,fontWeight:'600',lineHeight:1.35,letterSpacing:-.2,color:COLORS['Text Primary']},
 Caption:{fontFamily:'Inter, sans-serif',fontSize:12,fontWeight:'400',lineHeight:1.5,letterSpacing:.1,color:COLORS['Text Secondary']},
 'Button Label':{fontFamily:'Inter, sans-serif',fontSize:12,fontWeight:'600',lineHeight:1.2,letterSpacing:.1,color:COLORS['On Primary']},
 Price:{fontFamily:'Inter, sans-serif',fontSize:18,fontWeight:'600',lineHeight:1.2,letterSpacing:-.3,color:COLORS['Text Primary']},
};
export const COMPONENT_STYLES = {
 'Primary Button':{bg:COLORS.Primary,color:COLORS['On Primary'],radius:10,border:'1px solid transparent',...TYPOGRAPHY['Button Label']},
 'Secondary Button':{bg:'#edf1f8',radius:10,border:'1px solid #dce4f1',...TYPOGRAPHY['Button Label'],color:COLORS.Primary},
 'Product Card':{bg:COLORS.Surface,radius:20,border:`1px solid ${COLORS.Border}`,shadow:'0 4px 16px #193a6d12',spacing:16},
 'Filter Chip':{bg:'#edf1f8',color:COLORS.Primary,radius:8,border:'1px solid #dce4f1',fontSize:9,fontWeight:'600',lineHeight:1.3,letterSpacing:0},
 'Input Field':{bg:COLORS.Background,color:COLORS['Text Primary'],radius:12,border:`1px solid ${COLORS.Border}`},
};
export const SELECTED_FILTER_CHIP_STYLE={...COMPONENT_STYLES['Filter Chip'],bg:COLORS.Primary,color:COLORS['On Primary'],border:`1px solid ${COLORS.Primary}`};
/** These samples are also the authoritative style sources consumed by the editor. */
export const PRODUCT_IMAGE_STYLE={bg:'#edf1f8',radius:14};
export function buildLibrary():UIElement[]{
 const x=80,y=1120,screen='Design System' as const;
 const frame:UIElement={id:'screen-design-system',type:'screen',x,y,w:1420,h:1,label:'Design System · Library',screen,bg:'#ffffff',radius:0,library:true};
 const nodes:UIElement[]=[frame];let section=frame.id;
 const add=(n:Omit<UIElement,'parent'|'screen'|'library'> & {parent?:string})=>nodes.push({fontFamily:'Inter, sans-serif',...n,parent:n.parent||section,screen,library:true});
 const text=(id:string,value:string,dx:number,dy:number,w:number,size=14,color=COLORS['Text Secondary'],weight='400',h=24)=>add({id,type:'text',x:x+dx,y:y+dy,w,h,label:value,text:value,fontSize:size,fontWeight:weight,color,textAlign:'left',lineHeight:1.3});
 const group=(id:string,dx:number,dy:number,w:number,h:number)=>{add({id,parent:frame.id,type:'group',x:x+dx,y:y+dy,w,h,label:id.replace('ds-panel-',''),bg:'transparent'});section=id;};
 const rule=(id:string,dy:number)=>add({id,parent:frame.id,type:'rect',x:x+48,y:y+dy,w:1324,h:1,label:'Section divider',bg:'#e4e9f1'});
 group('ds-masthead',48,32,1324,68);
 text('ds-heading','Studio Blue',48,32,420,30,COLORS['Text Primary'],'600',40);
 text('ds-intro','Commerce Design System',48,74,500,14);
 text('ds-version','v1.0  /  Core library',1120,48,252,14,COLORS['Text Secondary'],'500');
 rule('ds-divider-foundations',116);
 group('ds-panel-palette',48,140,1324,166);
 text('ds-colors-heading','Foundations',48,140,320,20,COLORS['Text Primary'],'600',28);
 Object.entries(COLORS).forEach(([name,bg],i)=>{
  const dx=48+i*168;
  add({id:`ds-color-${i}`,type:'rect',x:x+dx,y:y+190,w:148,h:48,label:`Color / ${name}`,bg,border:`1px solid ${COLORS.Border}`,radius:4,token:`Color / ${name}`});
  text(`ds-color-name-${i}`,name,dx,246,148,13,COLORS['Text Primary'],'500');
  text(`ds-color-value-${i}`,bg,dx,272,148,12);
 });
 group('ds-panel-type',48,328,1324,126);
 Object.entries(TYPOGRAPHY).forEach(([name,style],i)=>{
  const dx=48+i*270;
  text(`ds-type-label-${i}`,name,dx,328,244,13,COLORS['Text Secondary'],'500');
  const sample=name==='Heading'?'New arrivals':name==='Body'?'Camden Accent Chair':name==='Caption'?'Natural linen · Oak':name==='Price'?'$289.00':'Add to bag';
  add({id:`ds-type-${i}`,type:'text',x:x+dx,y:y+362,w:244,h:44,label:`Typography / ${name}`,text:sample,...style,textAlign:'left',...(name==='Button Label'?{bg:COLORS.Primary,radius:10}:{}),token:`Typography / ${name}`});
  text(`ds-type-meta-${i}`,`${style.fontSize} / ${style.fontWeight}`,dx,418,244,12);
 });
 rule('ds-divider-components',478);
 group('ds-panel-card',48,504,678,400);
 text('ds-card-heading','Components',48,504,500,20,COLORS['Text Primary'],'600',28);
 text('ds-card-caption','Product card / Unsaved',48,550,300,13);
 const cardId='ds-product-card',cx=48,cy=590;
 add({id:cardId,type:'card',x:x+cx,y:y+cy,w:198,h:264,label:'Product Card / Unsaved',component:'ProductCard',role:'card',...COMPONENT_STYLES['Product Card']});
 add({id:`${cardId}-img`,parent:cardId,type:'image',x:x+cx+12,y:y+cy+12,w:174,h:112,label:'Image · Camden Accent Chair',role:'productImage',...PRODUCT_IMAGE_STYLE});
 add({id:`${cardId}-title`,parent:cardId,type:'text',x:x+cx+12,y:y+cy+132,w:174,h:22,label:'Library Product Title',role:'productTitle',text:'Camden Accent Chair',...TYPOGRAPHY.Body,textAlign:'left'});
 add({id:`${cardId}-rating`,parent:cardId,type:'text',x:x+cx+12,y:y+cy+156,w:174,h:18,label:'Library Product Rating',role:'rating',text:'★ 4.9  (128)',...TYPOGRAPHY.Caption,color:COLORS.Secondary,textAlign:'left'});
 add({id:`${cardId}-price`,parent:cardId,type:'text',x:x+cx+12,y:y+cy+180,w:174,h:24,label:'Library Price',role:'price',text:'$289.00',...TYPOGRAPHY.Price,textAlign:'left'});
 add({id:`${cardId}-cta`,parent:cardId,type:'button',x:x+cx+12,y:y+cy+216,w:174,h:36,label:'Library Primary Button',role:'primaryCTA',text:'Add to bag',...COMPONENT_STYLES['Primary Button']});
 text('ds-card-metrics','198 × 264  /  Grid',48,872,260,13);
 text('ds-list-heading','Product card / Saved',294,550,400,13);
 const list='ds-product-card-list',lx=294,ly=590;
 add({id:list,type:'card',x:x+lx,y:y+ly,w:343,h:110,label:'Product Card / Saved',component:'ProductCard',role:'card',...COMPONENT_STYLES['Product Card']});
 add({id:`list}-img`,parent:list,type:'image',x:x+lx+12,y:y+ly+12,w:80,h:86,label:'Image · Camden Accent Chair',role:'productImage',...PRODUCT_IMAGE_STYLE});
 add({id:`list}-title`,parent:list,type:'text',x:x+lx+104,y:y+ly+12,w:192,h:22,label:'List Product Title',role:'productTitle',text:'Camden Accent Chair',...TYPOGRAPHY.Body,textAlign:'left'});
 add({id:`list}-rating`,parent:list,type:'text',x:x+lx+104,y:y+ly+36,w:227,h:18,label:'List Product Rating',role:'rating',text:'★ 4.9  (128)',...TYPOGRAPHY.Caption,color:COLORS.Secondary,textAlign:'left'});
 add({id:`list}-price`,parent:list,type:'text',x:x+lx+104,y:y+ly+70,w:110,h:26,label:'List Product Price',role:'price',text:'$289.00',...TYPOGRAPHY.Price,textAlign:'left'});
 add({id:`list}-cta`,parent:list,type:'button',x:x+lx+247,y:y+ly+66,w:84,h:32,label:'List Primary Button',role:'primaryCTA',text:'Add',...COMPONENT_STYLES['Primary Button']});
 text('ds-list-metrics','343 × 110  /  List',294,716,400,13);
 const addHeart=(parent:string,dx:number,dy:number,saved:boolean)=>add({
  id:`${parent}-fav`,parent,type:'button',role:'favorite',selected:saved,
  x:x+dx,y:y+dy,w:24,h:24,label:saved?'Wishlist heart / Saved':'Wishlist heart / Unsaved',
  bg:saved?'#fff0f3':COLORS.Surface,color:saved?'#c83349':COLORS['Text Secondary'],
  radius:12,border:`1px solid ${saved?'#f4c8d1':COLORS.Border}`
 });
 addHeart(cardId,cx+154,cy+20,false);
 addHeart(list,lx+307,ly+10,true);
 // Controls share a single open column, without surrounding cards.
 group('ds-panel-controls',774,504,598,400);
 text('ds-components-heading','Controls & navigation',774,550,598,13);
 Object.entries(COMPONENT_STYLES).filter(([name])=>name!=='Product Card').forEach(([name,style],i)=>{
  const coords=[[774,590,180,40],[978,590,180,40],[1206,590,130,28],[774,676,562,44]][i];
  const [dx,dy,w,h]=coords;
  add({id:`ds-component-${i}`,type:name==='Input Field'?'input':name==='Filter Chip'?'chip':'button',x:x+dx,y:y+dy,w,h,label:`Component / ${name}`,text:name==='Primary Button'?'Add to bag':name==='Secondary Button'?'Save for later':name==='Filter Chip'?'In stock':'Search furniture & lighting',fontFamily:'Inter, sans-serif',fontSize:13,...style});
  if(name!=='Filter Chip')text(`ds-component-meta-${i}`,name,dx,dy+h+10,w,12);
 });
 add({id:'ds-component-chip-selected',type:'chip',x:x+1206,y:y+628,w:130,h:28,label:'Filter Chip / Selected',text:'Price < $300',role:'filterChip',selected:true,...SELECTED_FILTER_CHIP_STYLE});
 text('ds-chip-states','Filter states',1206,550,130,13);
 add({id:'ds-example-nav',type:'tabbar',x:x+774,y:y+792,w:562,h:56,label:'Navigation / Bottom bar',bg:COLORS.Background,radius:10,border:`1px solid ${COLORS.Border}`});
 ['Discover','Search','Saved','Bag'].forEach((name,i)=>add({id:`ds-nav-${i}`,parent:'ds-example-nav',type:'text',x:x+786+i*136,y:y+808,w:130,h:24,label:`Navigation / ${name}`,text:name,...TYPOGRAPHY.Body,color:i===0?COLORS.Primary:COLORS['Text Secondary'],textAlign:'center'}));
 text('ds-nav-label','Navigation / Default',774,872,562,13);
 rule('ds-divider-properties',928);
 group('ds-panel-tokens',48,952,1324,196);
 text('ds-tokens-heading','Component properties',48,952,800,20,COLORS['Text Primary'],'600',28);
 text('ds-spacing-label','Spacing',48,1000,440,13);
 [4,8,12,16,24,32].forEach((value,i)=>{
  add({id:`ds-spacing-scale-${value}`,type:'rect',x:x+48+i*68,y:y+1042,w:value,h:24,bg:COLORS.Primary,spacing:value,token:`Spacing / ${value}`,label:`Spacing / ${value}`});
  text(`ds-spacing-scale-label-${value}`,`${value}`,48+i*68,1084,60,13);
 });
 text('ds-radius-heading','Corners',510,1000,220,13);
 add({id:'ds-property-0',type:'rect',x:x+510,y:y+1040,w:112,h:64,label:'Radius / Large · 20px',text:'20',bg:'#edf1f8',radius:20,fontSize:20,color:COLORS.Primary,fontWeight:'600',token:'Radius / Large'});
 add({id:'ds-property-1',type:'rect',x:x+664,y:y+1040,w:112,h:64,label:'Spacing / Default · 16px',text:'16',bg:'#edf1f8',spacing:16,radius:10,fontSize:20,color:COLORS.Primary,token:'Spacing / Default'});
 text('ds-inset-label','Inset',664,1000,112,13);
 add({id:'ds-property-2',type:'rect',x:x+818,y:y+1040,w:112,h:64,label:'Shadow / Small',text:'01',bg:COLORS.Surface,radius:20,shadow:COMPONENT_STYLES['Product Card'].shadow,fontSize:20,color:COLORS['Text Primary'],token:'Shadow / Small'});
 text('ds-shadow-label','Elevation',818,1000,170,13);
 text('ds-surface-label','Surface / Border',1014,1000,320,13);
 add({id:'ds-surface-sample',type:'rect',x:x+1014,y:y+1040,w:322,h:64,label:'Surface / Default',bg:COLORS.Surface,border:`1px solid ${COLORS.Border}`,radius:10,token:'Surface / Default'});
 text('ds-surface-value',`${COLORS.Surface}  /  ${COLORS.Border}`,1030,1060,290,13);
 frame.h=Math.max(...nodes.slice(1).map(n=>n.y+n.h))-y+28;
 return nodes;
}
