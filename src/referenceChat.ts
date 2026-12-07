export interface ReferenceChatMessage {role:'user'|'assistant';text:string}
export type ReferenceRefinementResult={status:'success';count:number}|{status:'error';message:string};
/** Feedback reports validated results; it never invents an AI explanation. */
export function referenceRefinementReply(result:ReferenceRefinementResult):string{
 if(result.status==='error')return result.message;
 return result.count?`Found ${result.count} ${result.count===1?'interpretation':'interpretations'}. Choose one above.`:'No additional interpretations. You can still use the local options above.';
}
