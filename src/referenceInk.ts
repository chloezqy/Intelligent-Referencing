import type {Point,UIElement} from './types';
import {rectOutlinePoints} from './gestureInk';
/** Reuse the user's ink only for its own evidence; other references animate their actual objects. */
export function referenceInkPaths(paths:Point[][],gestureEvidence:string[],activeEvidence:string[],nodes:UIElement[]):Point[][]{
 const signature=(ids:string[])=>[...new Set(ids)].sort().join('|');
 if(paths.length&&signature(gestureEvidence)===signature(activeEvidence))return paths;
 return nodes.filter(node=>activeEvidence.includes(node.id)).map(node=>rectOutlinePoints(node.x,node.y,node.w,node.h));
}
