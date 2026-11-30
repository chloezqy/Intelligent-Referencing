import {USER_NAMES,userName,type SharedReference,type UserId} from './collaboration.js';
// Mentions use display names (@Hilary); legacy "@User A" tokens still resolve.
const NAME_IDS=new Map(Object.entries(USER_NAMES).map(([id,name])=>[name.toLowerCase(),id as UserId]));
const NAMES=Object.values(USER_NAMES).join('|'); // plain names, no regex characters
const MENTION=new RegExp(`(?:^|[\\s([{])@(?:User[ \\t]+([AB])|(${NAMES}))(?=$|[\\s.,!?;:)\\]}])`,'gi');
const COMPLETED=new RegExp(`^(?:User [AB]|${NAMES})\\s`,'i');
export interface MentionParticipant {userId:UserId;online:boolean}
/** Plain text canonical tokens; server resolves only identities actually in the room. */
export function mentionedUsers(text:string,members:readonly {userId:UserId}[]):UserId[]{
 const available=new Set(members.map(m=>m.userId)),found=new Set<UserId>();
 for(const match of text.matchAll(MENTION)){const id=(match[1]?match[1].toUpperCase():NAME_IDS.get(match[2].toLowerCase())) as UserId|undefined;if(id&&available.has(id))found.add(id);}
 return [...found];
}
export function mentionQueryAt(text:string,caret:number):{start:number;query:string}|null{
 const prefix=text.slice(0,caret),match=prefix.match(/(?:^|[\s([{])@([^@\n]{0,40})$/);
 if(!match||COMPLETED.test(match[1]))return null;
 return {start:prefix.lastIndexOf('@'),query:match[1]};
}
export function insertMention(text:string,start:number,end:number,userId:UserId){
 const token=`@${userName(userId)} `;return {text:text.slice(0,start)+token+text.slice(end),caret:start+token.length};
}
export function unreadMention(reference:SharedReference,user?:UserId){return !!user&&!!reference.notificationRecipients?.includes(user)&&!reference.archivedAt&&!reference.activity?.some(e=>e.userId===user&&e.kind==='opened');}
export function needsReferenceNotification(reference:SharedReference,user?:UserId){
 if(!user||reference.archivedAt)return false;
 if(reference.attention?.some(invitation=>invitation.targetUser===user&&!invitation.viewedAt))return true;
 if(reference.status==='reviewed')return false;
 if(reference.simulated||reference.notificationRecipients===undefined)return reference.targetUser===user&&!reference.activity?.some(event=>event.userId===user&&event.kind==='opened');
 return unreadMention(reference,user);
}

/** Explicit picker recipients use the existing two-person room identities. */
export function validateShareRecipients(value:unknown,self:UserId,members:readonly {userId:UserId}[]):UserId[]|undefined{
 if(value===undefined)return undefined;
 if(!Array.isArray(value)||!value.length||value.length>1||new Set(value).size!==value.length||value.some(id=>id===self||!members.some(m=>m.userId===id)))throw Error('Choose an available recipient.');
 return value as UserId[];
}
