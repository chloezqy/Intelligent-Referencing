import type {UIElement} from './types';
/** Multiline content is limited to authored blocks with room for more than one line. */
export function wrapsMockText(node:UIElement){return !!node.text&&node.role!=='price'&&node.role!=='originalPrice'&&['text','card','rect'].includes(node.type)&&node.h>=(node.fontSize||12)*2;}
export function mockTextLines(node:UIElement){
 const text=node.text||'';if(!wrapsMockText(node))return [text];
 const available=node.id==='home-hero'?node.w*.62:node.w-(node.type==='text'?0:24),capacity=Math.max(8,Math.floor(available/((node.fontSize||12)*.54)));
 const lines:string[]=[];
 for(const paragraph of text.split('\n')){let line='';for(const word of paragraph.split(/\s+/)){if(line&&line.length+word.length+1>capacity){lines.push(line);line=word;}else line+=(line?' ':'')+word;}lines.push(line);}
 return lines;
}

/** Small glyph controls must retain drawable space inside their authored bounds. */
export function mockContentPadding(node:UIElement){
 if(node.type==='icon'||node.role==='favorite'||node.role==='productImage')return 0;
 if(node.type==='text')return node.library&&node.bg?8:0;
 if(node.type==='badge')return 4;
 if(node.type==='chip'||node.type==='stepper')return 6;
 if(node.type==='button')return 8;
 return node.text?12:0;
}

let measuringContext:CanvasRenderingContext2D|null|undefined;
/** Fit displayed text to fixed demo layers without changing document typography tokens. */
export function mockFontSize(node:UIElement){
 const authored=node.fontSize||12;
 if(!node.text||node.role==='productImage'||node.role==='tabIcon')return authored;
 if(measuringContext===undefined&&typeof document!=='undefined')measuringContext=document.createElement('canvas').getContext('2d');
 const available=Math.max(1,node.w-2*mockContentPadding(node)-(node.border?2:0))*.9;
 const width=(text:string,size:number)=>{
  if(measuringContext){measuringContext.font=`${node.fontWeight||400} ${size}px ${node.fontFamily||'Arial'}`;const measured=node.role==='price'||node.role==='originalPrice'?text.replace(/\d/g,'0'):text;return measuringContext.measureText(measured).width+Math.max(0,text.length-1)*(node.letterSpacing||0);}
  return [...text].reduce((sum,c)=>sum+(/[il.,! :'|]/.test(c)?.28:/[MW@]/.test(c)?.85:.56)*size,0)+Math.max(0,text.length-1)*(node.letterSpacing||0);
 };
 let size=authored;
 for(let i=0;i<80;i++){
  const candidate={...node,fontSize:size};
  const lines=mockTextLines(candidate);
  const widest=Math.max(...lines.map(line=>width(line,size)));
  const height=lines.length*size*(node.lineHeight||1.2);
  if(widest<=available&&height<=node.h-1)return size;
  size=Math.max(1,size-.25);
 }
 return size;
}
