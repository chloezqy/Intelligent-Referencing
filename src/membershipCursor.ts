/** Small native cursors: no floating control, tooltip, or interaction state. */
function cursor(restore:boolean){
 const path=`M5 12h14${restore?'M12 5v14':''}`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="${path}" fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#0d99ff" stroke-width="2.2" stroke-linecap="round"/></svg>`;
 return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 12 12, ${restore?'copy':'pointer'}`;
}
const remove=cursor(false),restore=cursor(true);
export function membershipCursor(action:string|undefined,enabled:boolean):string|undefined{
 if(!enabled)return undefined;
 return action==='Click to remove'?remove:action==='Click to restore'||action==='Click to add'?restore:undefined;
}
