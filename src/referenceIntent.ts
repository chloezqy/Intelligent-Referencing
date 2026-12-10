import type {ReferenceMembership,ScopeLevel,UIElement} from './types.js';
import {descendants} from './editing.js';
import {resolveMembership} from './referenceMembership.js';

export const TARGETS=['layers','cards','buttons','purchase actions','primary buttons','secondary buttons','titles','text','images','pricing'] as const;
export const FIELDS=['price','fill','add fill','radius','weight','dimensions','style','screen','featured','category','name','navigation','saved'] as const;
export const OPERATORS=['is','is not','under','over'] as const;
export const BASES=['scope','active','previous pool','children','counterparts'] as const;
export const ORDERS=['first','last','alternate','below'] as const;
type Target=typeof TARGETS[number];
type Condition={field:typeof FIELDS[number];operator:typeof OPERATORS[number];value:string};
export type IntentPlan={
 operation:'select'|'add'|'remove'; base:typeof BASES[number]; target:Target;
 scope:'current'|'this screen'|'other screens'|'all screens'; order:typeof ORDERS[number];
 count:number|null; conditions:Condition[]; semanticIds:string[]|null; semanticLabel:string;
};
export type IntentDecision={status:'execute';plan:IntentPlan}|{status:'clarify'|'unsupported';message:string};
export type IntentContext={
 nodes:UIElement[]; eligibleIds:string[]; scope:ScopeLevel; examples:string[];
 activeIds:string[]; membership:ReferenceMembership; previous?:{instruction:string;poolIds:string[]};
};
export type IntentResolution={status:'success';ids:string[];poolIds:string[];label:string;message:string}|{status:'error';message:string};

export function emptyIntentPlan():IntentPlan{
 return {operation:'select',base:'scope',target:'layers',scope:'current',order:'first',count:null,conditions:[],semanticIds:null,semanticLabel:''};
}
const oneOf=<T extends string>(values:readonly T[],value:unknown):value is T=>values.includes(value as T);
const values={
 operation:['select','add','remove'],base:BASES,target:TARGETS,scope:['current','this screen','other screens','all screens'],order:ORDERS
} as const;

/** Validate the model's allowlisted plan before any evaluation. */
export function validateIntentDecision(value:unknown,eligibleIds:string[]):IntentDecision{
 if(!value||typeof value!=='object')throw Error('Invalid intent response.');
 const result=value as IntentDecision;
 if(result.status==='clarify'||result.status==='unsupported'){
  if(typeof result.message!=='string'||!result.message.trim()||result.message.length>240)throw Error('Invalid intent explanation.');
  return {status:result.status,message:result.message.trim()};
 }
 if(result.status!=='execute'||!result.plan||typeof result.plan!=='object')throw Error('Invalid intent plan.');
 const p=result.plan,allowed=new Set(eligibleIds);
 for(const [key,choices] of Object.entries(values)){
  if(!oneOf(choices,p[key as keyof typeof values]))throw Error('Invalid intent operation.');
 }
 if(p.count!==null&&(!Number.isInteger(p.count)||p.count<1||p.count>1000))throw Error('Invalid intent count.');
 if(!Array.isArray(p.conditions)||p.conditions.length>8||!p.conditions.every(c=>c&&oneOf(FIELDS,c.field)&&oneOf(OPERATORS,c.operator)&&typeof c.value==='string'&&c.value.length<=80))throw Error('Invalid intent conditions.');
 if(typeof p.semanticLabel!=='string'||p.semanticLabel.length>72)throw Error('Invalid semantic label.');
 if(p.semanticIds!==null&&(!Array.isArray(p.semanticIds)||p.semanticIds.length>512||new Set(p.semanticIds).size!==p.semanticIds.length||!p.semanticIds.every(id=>allowed.has(id))))throw Error('Invalid intent objects.');
 return {status:'execute',plan:p};
}

const numbers:Record<string,number>={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12};
const numberPattern=`(?:\\d+|${Object.keys(numbers).join('|')})`;
const countOf=(value:string)=>numbers[value]??Number(value);
const targetAliases:[RegExp,Target][]=[
 [/^(?:similar |matching )?(?:product )?cards?\b/,'cards'],[/^purchase(?:-related)? (?:actions?|buttons?)\b/,'purchase actions'],
 [/^primary (?:actions?|buttons?)\b/,'primary buttons'],[/^secondary (?:actions?|buttons?)\b/,'secondary buttons'],
 [/^(?:product )?titles?\b/,'titles'],[/^text(?: layers?)?\b/,'text'],[/^(?:product )?images?\b/,'images'],
 [/^(?:add |purchase )?buttons?\b/,'buttons'],[/^(?:elements? related to )?pricing\b/,'pricing'],
 [/^products?\b/,'cards']
];

/** Keep literal counts authoritative even when another clause needs model interpretation. */
export function explicitIntentCount(instruction:string):{count:number;additional:boolean}|undefined{
 const prefix="^(?:(?:please|actually|instead|now|just|only)\\b[, ]*)*(?:(?:select|find|show me|choose|give me|keep|add|include|remove|i (?:(?:just|only) )?(?:need|want))\\s+)?(?:(?:only|just|exactly|the|first|last)\\s+)*";
 const match=instruction.trim().toLowerCase().match(new RegExp(prefix+`(${numberPattern})\\b(?:\\s+(more|additional)\\b)?`));
 if(match)return {count:countOf(match[1]),additional:!!match[2]};
}

/** Read explicit wishlist wording even when another clause needs model interpretation. */
export function explicitSavedState(instruction:string):boolean|undefined{
 const text=instruction.toLowerCase().replace(/[’]/g,"'");
 const reject=/\b(?:except|excluding|exclude) (?:the )?(?:(?:ones|cards|products) (?:that are )?)?(unsaved|saved)\b/.exec(text);
 if(reject)return reject[1]==='unsaved';
 if(/\b(?:unsaved|not saved|aren't saved|without (?:a )?filled (?:red )?hearts?)\b/.test(text))return false;
 if(/\b(?:saved (?:product )?(?:cards?|products?|ones)|(?:are|already) saved|with (?:a )?filled (?:red )?hearts?)\b/.test(text))return true;
}
const savedCondition=(saved:boolean):Condition=>({field:'saved',operator:'is',value:String(saved)});

/** Recognize only completely parsed requests. Unknown clauses go to the model intact. */
export function parseLocalIntent(input:string,context:Pick<IntentContext,'previous'|'activeIds'|'nodes'>):IntentDecision|undefined{
 const plan=emptyIntentPlan();
 let text=input.toLowerCase().replace(/[’]/g,"'").replace(/[.!?]+$/,'').trim();
 const take=(re:RegExp)=>{const match=text.match(re);if(match)text=text.slice(match[0].length).trim();return match;};
 const raw=text;
 if(/\b(?:hover animations?|on-hover states?|hover states?|interaction states?)\b/.test(text)){
  return {status:'unsupported',message:'This document does not record hover animations or interaction states. Ask about a recorded appearance property such as fill or corner radius.'};
 }
 if(/\b(?:restore|re-?include)\b/.test(text)&&/\b(?:excluded|removed)\b/.test(text)){
  return {status:'unsupported',message:'Restore explicitly excluded objects on the canvas first, then send your refinement.'};
 }
 take(/^(?:(?:please|actually|instead|now|just|only)\b[, ]*)+/);
 if(take(/^(?:also include|also add|add|include)\b/))plan.operation='add';
 else if(take(/^remove\b/)){plan.operation='remove';plan.base='active';}
 else take(/^(?:i (?:(?:just|only) )?(?:need|want)|select|find|show me|keep|choose|give me)\b/);
 take(/^(?:(?:only|just|exactly)\b\s*)+/);
 take(/^the\s+/);
 if(take(/^first\b/))plan.order='first';
 else if(take(/^last\b/))plan.order='last';
 else if(take(/^every other\b/))plan.order='alternate';
 const count=take(new RegExp(`^(${numberPattern})\\b`));
 if(count){
  plan.count=countOf(count[1]);
  if(!plan.count||plan.count>1000)return {status:'clarify',message:'Enter a count from 1 to 1,000.'};
  if(take(/^(?:more|additional)\b/))plan.operation='add';
 }
 take(/^(?:all|every)\b/);take(/^the\s+/);
 if(take(/^(?:their|those cards'|these cards')\s+/))plan.base='children';
 const saved=take(/^(unsaved|saved) (?=(?:product )?cards?\b|products?\b|ones\b)/);
 if(saved)plan.conditions.push(savedCondition(saved[1]==='saved'));
 const category=take(/^(seating|lighting|woodwork|decor) (?:products?|cards?)\b/);
 if(category){plan.target='cards';plan.conditions.push({field:'category',operator:'is',value:category[1]});}
 if(take(/^corresponding (?:elements?|objects?|layers?)\b/))plan.base='counterparts';
 if(take(/^(?:ones|them|those|these|the previous selection)\b/))plan.base='active';
 else if(plan.target==='layers') {
  for(const [pattern,target] of targetAliases){
   const match=take(pattern);
   if(match){plan.target=target;if(/^add buttons?\b/.test(match[0]))plan.target='purchase actions';break;}
  }
 }
 // A literal product-name word is stronger evidence than an inferred product category.
 if(plan.target==='layers'&&plan.base==='scope'){
  const match=text.match(/^([a-z]+)(?=\s+(?:rather than|except|excluding|on|in|with|under|below)\b|$)/);
  const word=match&&nameWord(match[1]);
  if(word&&context.nodes.some(node=>!node.library&&node.role==='productTitle'&&nameWords(node.text??node.label).includes(word))){
   text=text.slice(match[0].length).trim();
   plan.target='cards';
   plan.conditions.push({field:'name',operator:'is',value:word});
  }
 }
 if(plan.target==='layers'&&plan.base==='scope'&&(context.previous||plan.count!==null||/^(?:only|just|keep)\b/.test(raw)))plan.base=plan.count!==null&&context.previous?'previous pool':'active';
 if(take(/^(?:inside|in) (?:the (?:currently )?selected cards|these cards|those cards|these|them|the current selection)\b/))plan.base='children';
 take(/^like (?:these|those|this one)\b/);
 if(plan.target==='secondary buttons')take(/^,?\s*not primary (?:ones|buttons|actions)\b/);
 while(text){
  take(/^and\s+/);
  let match:RegExpMatchArray|null;
  if(take(/^(?:that )?serve the same purpose as (?:this|that) one\b/))plan.base='counterparts';
  else if(take(/^below (?:this|that) (?:one|card|button)\b/)){plan.order='below';plan.count??=1;}
  else if(take(/^(?:on|across|in) (?:the )?(?:whole file|all screens|all pages)\b/))plan.scope='all screens';
  else if(take(/^on (?:the )?(?:other screens|other pages)\b/))plan.scope='other screens';
  else if(take(/^on this screen\b/))plan.scope='this screen';
  else if((match=take(/^(?:priced |with prices? )?(under|below|less than|over|above|more than)\s*\$?(\d+(?:\.\d+)?)\b/)))plan.conditions.push({field:'price',operator:/^(under|below|less)/.test(match[1])?'under':'over',value:match[2]});
  else if((match=take(/^with (?:the )?(black|white|blue) (?:(?:add(?:[ -]to[ -]bag)?|purchase) )?buttons?\b/)))plan.conditions.push({field:'add fill',operator:'is',value:match[1]});
  else if(take(/^without rounded corners\b/))plan.conditions.push({field:'radius',operator:'is',value:'0'});
  else if(take(/^with (?:a )?(?:regular|normal) font weight\b/))plan.conditions.push({field:'weight',operator:'is',value:'400'});
  else if(take(/^with different dimensions(?: (?:from|than) (?:this one|this example))?\b/))plan.conditions.push({field:'dimensions',operator:'is not',value:'example'});
  else if(take(/^(?:that )?(?:aren't using|are not using|without) (?:the )?design[- ]system blue\b/))plan.conditions.push({field:'fill',operator:'is not',value:'design-system blue'});
  else if(take(/^(?:that )?(?:don't|do not) match (?:this|the) (?:one's color|example's color)\b/))plan.conditions.push({field:'fill',operator:'is not',value:'example'});
  else if(take(/^(?:with a different style from this example|that (?:don't|do not) match (?:this|the) example's style)\b/))plan.conditions.push({field:'style',operator:'is not',value:'example'});
  else if((match=take(/^(?:except|excluding) (?:the )?(?:(?:ones|cards|products) (?:that are )?)?(unsaved|saved)(?: (?:product )?(?:cards?|products?|ones))?\b/)))plan.conditions.push(savedCondition(match[1]==='unsaved'));
  else if((match=take(/^(?:that (?:are |aren't )?)?(not saved|aren't saved|unsaved|saved)(?! screen)\b/)))plan.conditions.push(savedCondition(match[1]==='saved'&&!/aren't/.test(match[0])));
  else if(plan.conditions.some(c=>c.field==='name')&&(match=take(/^(?:rather than|except|excluding) ([a-z]+)(?: or ([a-z]+))?\b/))){
   for(const word of match.slice(1).filter(Boolean))plan.conditions.push({field:'name',operator:'is not',value:nameWord(word)});
  }
  else if(take(/^(?:except|excluding) (?:the )?navigation (?:buttons?|actions?|icons?)\b/))plan.conditions.push({field:'navigation',operator:'is not',value:'true'});
  else if(take(/^(?:except|excluding) (?:the )?featured card\b/))plan.conditions.push({field:'featured',operator:'is not',value:'true'});
  else if((match=take(/^(?:except|excluding) (?:the ones )?(?:on )?(?:the )?(home|search|detail|favorites|cart|checkout) screen\b/)))plan.conditions.push({field:'screen',operator:'is not',value:match[1]});
  else return undefined;
 }
 if(plan.target==='layers'&&!plan.conditions.length&&plan.count===null&&plan.order==='first'&&plan.base!=='children'&&plan.base!=='counterparts')return undefined;
 if(plan.target==='layers'&&plan.base==='scope'&&plan.conditions.length&&plan.operation==='select')plan.base='active';
 if(plan.operation==='add'&&plan.target==='layers'&&['active','previous pool'].includes(plan.base))plan.base='scope';
 return {status:'execute',plan};
}

const isPurchase=(n:UIElement)=>n.type==='button'&&n.role==='primaryCTA'&&/\b(add|bag|checkout|order|buy|purchase)\b/i.test(`${n.text??''} ${n.label}`);
function matchesTarget(n:UIElement,target:Target):boolean{
 switch(target){
  case 'cards':return n.type==='card'&&n.component==='ProductCard';
  case 'buttons':return n.type==='button';
  case 'purchase actions':return isPurchase(n);
  case 'primary buttons':return n.type==='button'&&n.role==='primaryCTA';
  case 'secondary buttons':return ['button','icon'].includes(n.type)&&n.role==='secondaryCTA';
  case 'titles':return n.type==='text'&&n.role==='productTitle';
  case 'text':return n.type==='text';
  case 'images':return n.type==='image';
  case 'pricing':return n.role==='price'||n.role==='originalPrice';
  default:return true;
 }
}
const screens=['home','search','detail','favorites','cart','checkout','design system'];
const normalize=(value:string)=>value.trim().toLowerCase();
const nameWord=(value:string)=>value.length>3?value.replace(/s$/,''):value;
const nameWords=(value:string)=>normalize(value).split(/[^a-z0-9]+/).filter(Boolean).map(nameWord);
const fill=(value:string)=>{const n=normalize(value);return /^#[0-9a-f]{3}$/.test(n)?'#'+[...n.slice(1)].map(c=>c+c).join(''):n;};
function colorMatch(actual:string,wanted:string,blue?:string):boolean{
 const color=fill(actual),query=normalize(wanted);
 if(query==='design-system blue')return !!blue&&color===fill(blue);
 if(query==='black')return ['black','#000000','#09090b','#222222','#242424','#18181b'].includes(color);
 if(query==='white')return ['white','#ffffff'].includes(color);
 if(query==='blue')return ['blue','#0000ff','#4967ad','#0d99ff'].includes(color);
 return color===fill(wanted);
}

export function resolveReferenceIntent(plan:IntentPlan,context:IntentContext):IntentResolution{
 const {nodes,examples,activeIds,membership}=context,eligible=new Set(context.eligibleIds);
 // An explicit intent filters the gesture's examples like any other candidate. Keep their
 // provenance in stored membership, but don't force them back into the requested result.
 const intentMembership={...membership,touchedIds:[]};
 const problem=(message:string):IntentResolution=>({status:'error',message});
 if(plan.scope==='this screen'&&context.scope==='exemplars')return problem('Choose This screen, then send again to select beyond the drawn area.');
 if((plan.scope==='all screens'||plan.scope==='other screens')&&!['document','flow'].includes(context.scope))return problem('Choose All screens, then send again to include other screens.');
 const byId=new Map(nodes.map(node=>[node.id,node]));
 const example=examples.map(id=>byId.get(id)).find(Boolean);
 if((plan.scope==='this screen'||plan.scope==='other screens'||plan.order==='below')&&!example)return problem('Point to an example so I know which screen or object you mean.');
 const active=activeIds.filter(id=>eligible.has(id));
 const withinScope=(n:UIElement)=>eligible.has(n.id)&&!n.library&&n.type!=='screen'&&
  (plan.scope==='this screen'?n.screen===example?.screen:plan.scope==='other screens'?n.screen!==example?.screen:true);
 const treeIds=plan.base==='children'?new Set(descendants(active,nodes).filter(n=>!active.includes(n.id)).map(n=>n.id)):undefined;
 const previously=new Set(context.previous?.poolIds||active);
 const activeSet=new Set(active);
 const semantic=plan.semanticIds===null?null:new Set(plan.semanticIds);
 const impliedKinds=plan.operation==='add'&&plan.target==='layers'&&!semantic
  ?active.map(id=>byId.get(id)).filter((n):n is UIElement=>!!n):[];
 const peers=examples.map(id=>byId.get(id)).filter((n):n is UIElement=>!!n);
 const blue=nodes.find(n=>n.library&&n.token==='Color / Primary')?.bg;
 const referenceFor=(n:UIElement)=>peers.find(p=>p.type===n.type&&p.role===n.role)??descendants(examples,nodes).find(p=>p.type===n.type&&p.role===n.role);
 const expected=numericFields(plan.conditions);
 if(expected)return problem(expected);
 if(plan.conditions.some(c=>c.value==='example'&&['fill','dimensions','style'].includes(c.field))&&(!example||!examples.length))return problem('Point to an example to compare styles or dimensions.');
 let pool=nodes.filter(n=>withinScope(n)&&matchesTarget(n,plan.target)&&(!semantic||semantic.has(n.id))&&
  (!impliedKinds.length||impliedKinds.some(kind=>kind.type===n.type&&kind.role===n.role&&kind.component===n.component))&&
  (plan.base==='active'?activeSet.has(n.id):plan.base==='previous pool'?previously.has(n.id):treeIds?treeIds.has(n.id):
   plan.base==='counterparts'?peers.some(p=>p.id!==n.id&&p.type===n.type&&p.role===n.role&&p.component===n.component):true));
 pool=pool.filter(n=>plan.conditions.every(c=>{
  let equal:boolean|undefined;
  const children=()=>descendants([n.id],nodes).filter(child=>child.id!==n.id);
  const ref=c.value==='example'?referenceFor(n):undefined;
  switch(c.field){
   case 'price':{
    const price=(n.role==='price'?n:children().find(child=>child.role==='price'))?.text?.match(/\$([\d,]+(?:\.\d+)?)/);
    if(!price)return false;
    const amount=Number(price[1].replaceAll(',','')),limit=Number(c.value);
    if(c.operator==='under')return amount<limit;
    if(c.operator==='over')return amount>limit;
    equal=amount===limit;break;
   }
   case 'fill':equal=n.bg&&(c.value!=='example'||ref?.bg)&&(c.value!=='design-system blue'||blue)?colorMatch(n.bg,ref?.bg??c.value,blue):undefined;break;
   case 'add fill':{
    const fills=children().filter(isPurchase).flatMap(child=>child.bg?[child.bg]:[]);
    equal=fills.length?fills.some(bg=>colorMatch(bg,c.value,blue)):undefined;break;
   }
   case 'radius':equal=(n.radius??0)===Number(c.value);break;
   case 'weight':equal=n.fontWeight?Number(n.fontWeight==='normal'?'400':n.fontWeight)===Number(c.value):undefined;break;
   case 'dimensions':equal=ref?n.w===ref.w&&n.h===ref.h:undefined;break;
   case 'style':equal=ref?(['bg','color','radius','border','shadow','fontFamily','fontSize','fontWeight'] as const).every(key=>n[key]===ref[key]):undefined;break;
   case 'screen':equal=n.screen?normalize(n.screen)===normalize(c.value):undefined;break;
   case 'saved':{
    let card:UIElement|undefined=n;
    while(card&&!(card.type==='card'&&card.component==='ProductCard'))card=card.parent?byId.get(card.parent):undefined;
    const hearts=(n.role==='favorite'?[n]:card?descendants([card.id],nodes).filter(child=>child.role==='favorite'):[])
     .map(heart=>heart.selected).filter((value):value is boolean=>typeof value==='boolean');
    equal=hearts.length&&hearts.every(value=>value===hearts[0])?hearts[0]===(c.value==='true'):undefined;
    break;
   }
   case 'featured':equal=[n,...children()].some(child=>child.type==='badge'&&/\b(featured|popular)\b/i.test(child.text||child.label));break;
   case 'name':{
    const query=normalize(c.value);
    const title=n.role==='productTitle'?n.text:children().find(child=>child.role==='productTitle')?.text;
    const words=nameWords(title??n.label);
    equal=!!query&&words.includes(nameWord(query));break;
   }
   case 'navigation':{
    const parent=byId.get(n.parent??'');
    equal=n.role==='tabIcon'||parent?.type==='header'||parent?.type==='tabbar';break;
   }
   case 'category':{
    const known=[n,...children()].find(child=>child.role==='productImage'&&child.text&&normalize(child.text)!=='item');
    const crossScreen=known??nodes.find(child=>child.role==='productImage'&&child.text&&normalize(child.text)!=='item'&&[n,...children()].some(item=>item.role==='productImage'&&item.label===child.label));
    equal=crossScreen?.text?normalize(crossScreen.text)===normalize(c.value):undefined;break;
   }
  }
  return equal!==undefined&&(c.operator==='is not'?!equal:equal);
 }));
 // Resolve exclusions before counting, with manual inclusions handled separately below.
 const allowed=new Set(resolveMembership({...intentMembership,includedIds:[]},pool.map(n=>n.id),nodes).selectedIds);
 pool=pool.filter(n=>allowed.has(n.id));
 pool.sort((a,b)=>(screens.indexOf(normalize(a.screen||''))-screens.indexOf(normalize(b.screen||'')))||a.y-b.y||a.x-b.x||a.id.localeCompare(b.id));
 if(plan.order==='below'&&example){
  pool=pool.filter(n=>n.id!==example.id&&n.screen===example.screen&&n.y>=example.y+example.h&&n.x<example.x+example.w&&n.x+n.w>example.x);
  pool.sort((a,b)=>a.y-b.y||Math.abs(a.x-example.x)-Math.abs(b.x-example.x));
 }
 const poolIds=pool.map(n=>n.id);
 let candidates=plan.order==='alternate'?poolIds.filter((_,index)=>index%2===0):poolIds;
 if(plan.operation==='add')candidates=candidates.filter(id=>!activeSet.has(id));
 if(plan.operation==='remove')candidates=candidates.filter(id=>activeSet.has(id));
 const limit=plan.count??(plan.order==='below'?1:null);
 const mandatory=resolveMembership(intentMembership,[],nodes).selectedIds;
 if(mandatory.some(id=>!candidates.includes(id)&&(plan.operation==='select'||!activeSet.has(id))))return problem('This request conflicts with objects you manually added. Remove the conflicting objects on the canvas, then try again.');
 const forced=plan.operation==='select'?mandatory:[];
 if(limit!==null&&(limit>candidates.length||forced.length>limit)){
  if(forced.length>limit)return problem(`You manually added ${forced.length} objects. Remove some on the canvas to select exactly ${limit}.`);
  const scope=plan.scope==='this screen'?'This screen':context.scope==='exemplars'?'Drawn area':context.scope==='screen'?'This screen':'All screens';
  const next=plan.scope==='this screen'?' Try a smaller count, or ask for all screens and choose All screens.':
   context.scope==='exemplars'?' Try This screen or All screens.':context.scope==='screen'?' Try All screens.':' Try a smaller count or fewer conditions.';
  return problem(`Only ${candidates.length} eligible ${candidates.length===1?'object matches':'objects match'} in ${scope}. You requested ${limit}.${next}`);
 }
 const ordered=plan.order==='last'?[...candidates].reverse():candidates;
 let chosen=limit===null?ordered:[...forced,...ordered.filter(id=>!forced.includes(id)).slice(0,limit-forced.length)];
 if(!chosen.length)return problem('No objects match those conditions in the current scope.');
 let expectedCount=limit??chosen.length;
 if(plan.operation==='add'){expectedCount+=active.length;chosen=[...active,...chosen];}
 if(plan.operation==='remove'){const removal=new Set(chosen);expectedCount=active.length-removal.size;chosen=active.filter(id=>!removal.has(id));}
 const ids=resolveMembership(intentMembership,chosen,nodes).selectedIds;
 if(!ids.length)return problem('That would leave no objects. Adjust the request or remove the reference.');
 if(ids.length!==expectedCount||ids.some(id=>!eligible.has(id)))return problem('The request conflicts with the current scope, layer hierarchy or manual membership. Adjust those choices and try again.');
 const selected=ids.map(id=>byId.get(id)!);
 let noun=plan.target==='cards'?'product cards':plan.target==='layers'?'objects':plan.target;
 if(plan.target==='layers'){
  if(selected.every(n=>matchesTarget(n,'cards')))noun='product cards';
  else if(selected.every(n=>n.type==='button'))noun='buttons';
  else if(selected.every(n=>n.type==='image'))noun='images';
  else if(selected.every(n=>n.type==='text'))noun='text';
 }
 const details=plan.conditions.map(c=>conditionText(c));
 if(plan.semanticLabel.trim())details.push(plan.semanticLabel.trim());
 const displayDetails=details.length?` · ${details.join(' · ')}`:'';
 const label=(noun==='objects'?'Refined selection':noun==='text'?'Text layers':noun[0].toUpperCase()+noun.slice(1))+displayDetails;
 const orderNote=plan.order==='alternate'?' Every other match in reading order.':plan.order==='below'?' Nearest match below the example.':limit!==null?` ${plan.order==='last'?'Last matches':'First matches'} in reading order.`:'';
 const action=plan.operation==='add'?`Added ${ids.length-active.length}. `:plan.operation==='remove'?`Removed ${active.length-ids.length}. `:'';
 return {status:'success',ids,poolIds:plan.operation==='select'?poolIds:ids,label,message:`${action}${ids.length} ${ids.length===1?singular(noun):noun==='text'?'text layers':noun}${displayDetails}.${orderNote}`};
}
function singular(noun:string){return noun==='pricing'?'pricing layer':noun==='text'?'text layer':noun.replace(/s$/,'');}
function numericFields(conditions:Condition[]){
 for(const c of conditions){
  if(['price','radius','weight'].includes(c.field)&&(!c.value.trim()||!Number.isFinite(Number(c.value))))return 'That condition needs a recorded numeric value.';
  if(c.operator==='under'||c.operator==='over'){if(c.field!=='price')return 'I can compare price thresholds, and exact values for the other properties.';}
  if(['style','dimensions'].includes(c.field)&&c.value!=='example')return 'Point to an example to compare styles or dimensions.';
  if(c.field==='featured'&&c.value!=='true')return 'Featured cards require a recorded Featured or Popular badge.';
  if(c.field==='navigation'&&c.value!=='true')return 'Navigation is based on recorded tab and header roles.';
  if(c.field==='saved'&&!['true','false'].includes(c.value))return 'Wishlist status must be saved or unsaved.';
  if(c.field==='screen'&&!screens.includes(normalize(c.value)))return 'That screen is not in this document.';
 }
}
function conditionText(c:Condition){
 const negative=c.operator==='is not';
 switch(c.field){
  case 'price':return `${c.operator==='is'?'priced at':c.operator==='is not'?'not priced at':c.operator} $${c.value}`;
  case 'add fill':return `${negative?'without':'with'} ${c.value} Add buttons`;
  case 'fill':return `${negative?'different':'matching'} fill${c.value==='example'?' from the example':` (${c.value})`}`;
  case 'radius':return c.value==='0'&&!negative?'square corners':`radius ${negative?'≠':'='} ${c.value}`;
  case 'weight':return `font weight ${negative?'≠':'='} ${c.value}`;
  case 'featured':return negative?'excluding featured':'featured';
  case 'saved':return (c.value==='true')!==negative?'saved':'unsaved';
  case 'name':return negative?`title without ${c.value}`:`title contains ${c.value}`;
  case 'navigation':return negative?'excluding navigation':'navigation';
  default:return `${negative?'excluding':'matching'} ${c.field==='style'||c.field==='dimensions'?`example ${c.field}`:c.value}`;
 }
}
