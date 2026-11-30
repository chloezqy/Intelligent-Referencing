/** Width of the Adjust interpretation panel; the Share reference panel uses the same width. */
export const INTERPRETATION_PANEL_WIDTH=336;
/** Prefer the selection's right edge, then a side with enough room to keep it visible. */
export function selectionActionLayout(box:{x:number;y:number;w:number;h:number}|null,camera:{x:number;y:number;scale:number},viewport:{width:number;height:number},size:{width:number;height:number}){
 const gap=12,margin=8,width=Math.min(size.width,Math.max(0,viewport.width-margin*2)),height=Math.min(size.height,Math.max(0,viewport.height-margin*2));
 const clampX=(left:number)=>Math.max(margin,Math.min(viewport.width-width-margin,left));
 const clampY=(top:number)=>Math.max(margin,Math.min(viewport.height-height-margin,top));
 if(!box)return {left:clampX((viewport.width-width)/2),top:margin};
 const left=box.x*camera.scale+camera.x,right=(box.x+box.w)*camera.scale+camera.x;
 const top=box.y*camera.scale+camera.y,bottom=(box.y+box.h)*camera.scale+camera.y;
 if(right+gap+width<=viewport.width-margin&&right+gap>=margin)return {left:right+gap,top:clampY(top)};
 if(left-gap-width>=margin&&left-gap<=viewport.width-margin)return {left:left-gap-width,top:clampY(top)};
 const centered=clampX((left+right-width)/2);
 if(top-gap-height>=margin)return {left:centered,top:clampY(top-gap-height)};
 if(bottom+gap+height<=viewport.height-margin)return {left:centered,top:clampY(bottom+gap)};
 // A very small viewport cannot always avoid overlap; retain access to the panel.
 return {left:clampX(viewport.width-right>=left?right+gap:left-gap-width),top:clampY(top)};
}
