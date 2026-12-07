import {SemanticCandidate} from './semanticInterpretation';
import {UIElement} from './types';

const roleNames:Record<string,string>={favorite:'favorite buttons',primaryCTA:'primary actions',secondaryCTA:'secondary actions',productTitle:'product titles',productImage:'product images',price:'prices',rating:'ratings',filterChip:'filters',card:'product cards'};
const selectionNames:Record<string,string>={favorite:'Favorite buttons',primaryCTA:'Primary buttons',secondaryCTA:'Secondary buttons',productTitle:'Product titles',productImage:'Product images',price:'Prices',originalPrice:'Original prices',rating:'Ratings',filterChip:'Filter chips'};
/** Short options name the selected contents, rather than an unspecified similarity. */
export function selectionOptionLabel(candidate:SemanticCandidate,nodes:UIElement[]){
 const targets=candidate.elementIds.flatMap(id=>{const node=nodes.find(n=>n.id===id);return node?[node]:[];});
 if(!targets.length)return 'Related layers';
 const first=targets[0];
 if(targets.every(n=>n.type==='card'))return targets.every(n=>n.component==='ProductCard')?'Product cards':'Cards';
 if(first.role&&targets.every(n=>n.role===first.role)&&selectionNames[first.role])return selectionNames[first.role];
 if(targets.every(n=>n.type===first.type)){
  const names:Partial<Record<UIElement['type'],string>>={text:'Text layers',image:'Images',button:'Buttons',icon:'Icons',group:'Whole groups',chip:'Chips'};
  if(names[first.type])return names[first.type]!;
 }
 const title=semanticSuggestionPresentation(candidate,nodes).title.replace(/^Matching /,'');
 return title.charAt(0).toUpperCase()+title.slice(1);
}
function shortText(text:string,limit:number){
 const words=text.trim().split(/\s+/).filter(Boolean);
 return words.slice(0,limit).map(word=>word.length>36?`${word.slice(0,33)}…`:word).join(' ')+(words.length>limit?'…':'');
}
/** Presentation only: keep the original candidate and its validated targets intact. */
export function semanticSuggestionPresentation(candidate:SemanticCandidate,nodes:UIElement[]){
 const targets=candidate.elementIds.map(id=>nodes.find(node=>node.id===id)).filter((node):node is UIElement=>!!node);
 const roles=new Set(targets.map(node=>node.role));
 const role=roles.size===1?targets[0]?.role:undefined;
 const kinds=[...new Set(targets.map(node=>roleNames[node.role||'']||({text:'text layers',button:'buttons',image:'images',icon:'icons',card:'cards',chip:'filters'}[node.type]||'design layers')))];
 // Derive visible titles from actual targets, never from model design judgments.
 const title=role&&roleNames[role]?`Matching ${roleNames[role]}`:kinds.length?shortText(kinds.slice(0,2).join(' + ')+(kinds.length>2?' + related layers':''),8):'Related design layers';
 const screens=[...new Set(targets.map(node=>node.screen).filter(Boolean))];
 return {title,context:screens.join(' + ')||'Selected design layers',count:candidate.elementIds.length};
}
