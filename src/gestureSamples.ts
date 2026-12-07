import type {Point} from './types';
interface PointerSample {clientX:number;clientY:number;timeStamp:number}
interface SampleEvent extends PointerSample {getCoalescedEvents?:()=>PointerSample[]}
export interface GestureSamples {screenPoints:Point[];path:Point[];lastSampleTime:number}
/** Raw and coalesced events can overlap. Retain their ordered hardware samples,
 * including the dispatched endpoint, without replaying older points. */
export function appendGestureSamples(target:GestureSamples,event:SampleEvent,toCanvas:(point:PointerSample)=>Point){
 const samples=[...(event.getCoalescedEvents?.()||[]),event];
 for(const point of samples){
  if(!Number.isFinite(point.clientX)||!Number.isFinite(point.clientY)||point.timeStamp<target.lastSampleTime)continue;
  const previous=target.screenPoints.at(-1);
  if(point.timeStamp===target.lastSampleTime&&previous?.x===point.clientX&&previous?.y===point.clientY)continue;
  target.screenPoints.push({x:point.clientX,y:point.clientY});target.path.push(toCanvas(point));target.lastSampleTime=point.timeStamp;
 }
}

/** Small rapid loops can travel a meaningful distance without a distant endpoint. */
export function isSmartGestureStroke(points:Point[]):boolean{
 if(points.length<2)return false;
 const first=points[0];let travel=0;
 for(let i=1;i<points.length;i++){
  if(Math.hypot(points[i].x-first.x,points[i].y-first.y)>6)return true;
  travel+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);
 }
 let area=0;
 for(let i=0;i<points.length;i++){const next=points[(i+1)%points.length];area+=points[i].x*next.y-next.x*points[i].y;}
 return points.length>=3&&travel>=12&&Math.abs(area)/2>=4;
}
