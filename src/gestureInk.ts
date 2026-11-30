import type {Point,UIElement} from './types.js';

/** Pure geometry for the Smart Gesture ink: loop detection, jitter copies, spread timing and reading order. */

export type Bounds={x:number;y:number;w:number;h:number};

export function pathBounds(paths:Point[][],pad=0):Bounds|null{
 const points=paths.flat().filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));
 if(!points.length)return null;
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const x=Math.min(...xs)-pad,y=Math.min(...ys)-pad;
 return {x,y,w:Math.max(...xs)+pad-x,h:Math.max(...ys)+pad-y};
}

/** A stroke counts as a loop when its ends meet within 25% of its bounding-box diagonal. */
export function isClosedLoop(path:Point[]){
 if(path.length<3)return false;
 const box=pathBounds([path])!,diagonal=Math.hypot(box.w,box.h);
 if(!diagonal)return false;
 const first=path[0],last=path[path.length-1];
 return Math.hypot(last.x-first.x,last.y-first.y)<=diagonal*.25;
}

/** SVG path data; only loops get a closing Z, so an open stroke never draws a chord. */
export function inkPathD(path:Point[],closed=isClosedLoop(path)){
 if(!path.length)return '';
 return `M ${path.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')}${closed?' Z':''}`;
}

/** Stable seed from the gesture's own points, so the same gesture always jitters the same way. */
export function gestureSeed(path:Point[]){
 let hash=2166136261;
 for(const p of path){for(const v of [Math.round(p.x*10),Math.round(p.y*10)]){hash^=v;hash=Math.imul(hash,16777619);}}
 return hash>>>0;
}

function mulberry32(seed:number){
 let a=seed>>>0;
 return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
}

/** `count` copies of the path with every point nudged by up to ±amount on each axis. */
export function jitterCopies(path:Point[],seed:number,amount:number,count=3):Point[][]{
 const random=mulberry32(seed);
 return Array.from({length:count},()=>path.map(p=>({x:p.x+(random()*2-1)*amount,y:p.y+(random()*2-1)*amount})));
}

/** Points around a rectangle (corners plus `perEdge` points along each side), for a hand-drawn outline. */
export function rectOutlinePoints(x:number,y:number,w:number,h:number,perEdge=2):Point[]{
 const corners=[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 return corners.flatMap((a,i)=>{const b=corners[(i+1)%4];return Array.from({length:perEdge+1},(_,k)=>({x:a.x+(b.x-a.x)*k/(perEdge+1),y:a.y+(b.y-a.y)*k/(perEdge+1)}));});
}

/** Stable seed from a layer id, so each outline jitters its own way. */
export function idSeed(id:string){let hash=2166136261;for(let i=0;i<id.length;i++){hash^=id.charCodeAt(i);hash=Math.imul(hash,16777619);}return hash>>>0;}

const center=(n:UIElement)=>({x:n.x+n.w/2,y:n.y+n.h/2});

/** Reveal delay per layer: 90ms per ~200 canvas units from the nearest exemplar, capped at 600ms. */
export function spreadDelays(ids:string[],exemplarIds:string[],nodes:UIElement[],step=90,unit=200,cap=600){
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const origins=exemplarIds.map(id=>byId.get(id)).filter((n):n is UIElement=>!!n).map(center);
 const delays:Record<string,number>={};
 for(const id of ids){
  const node=byId.get(id);
  if(!node||!origins.length||exemplarIds.includes(id)){delays[id]=0;continue;}
  const c=center(node),distance=Math.min(...origins.map(o=>Math.hypot(c.x-o.x,c.y-o.y)));
  delays[id]=Math.min(cap,Math.round(distance/unit*step));
 }
 return delays;
}

/** Top to bottom, then left to right; layers whose tops are within `rowTolerance` share a row. */
export function readingOrder(ids:string[],nodes:UIElement[],rowTolerance=24){
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const sorted=ids.filter(id=>byId.has(id)).map(id=>byId.get(id)!).sort((a,b)=>a.y-b.y);
 const rows:UIElement[][]=[];
 for(const n of sorted){const row=rows[rows.length-1];if(row&&n.y-row[0].y<=rowTolerance)row.push(n);else rows.push([n]);}
 return rows.flatMap(row=>row.sort((a,b)=>a.x-b.x).map(n=>n.id));
}

/** Stepped status while the AI reads the gesture. */
export function readingStatus(count:number,step:number){
 return step===0?`Reading ${count} ${count===1?'layer':'layers'}…`:'Looking for similar layers…';
}
