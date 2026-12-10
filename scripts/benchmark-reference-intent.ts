/** Optional live benchmark: node --env-file=.env --import tsx scripts/benchmark-reference-intent.ts */
import {once} from 'node:events';
import {performance} from 'node:perf_hooks';
import express from 'express';
import {installSemantic} from '../server/semantic';
import {MOCK_NODES} from '../src/data';
import {scopeElements} from '../src/gestureContext';
import {initialMembership} from '../src/referenceMembership';
import {requestReferenceIntent} from '../src/requestReferenceIntent';
import type {IntentContext} from '../src/referenceIntent';

if(process.env.AI_ENABLED!=='true'||!process.env.OPENAI_API_KEY)throw Error('Configure the live provider before running the live benchmark.');
const app=express();
app.use(express.json({limit:'2mb'}));
let upstreamRequests=0;
installSemantic(app,{fetcher:(input,init)=>{upstreamRequests++;return fetch(input,init);},logger:()=>{}});
const server=app.listen(0,'127.0.0.1');
await once(server,'listening');
try{
 const address=server.address();
 if(!address||typeof address==='string')throw Error('No benchmark server port.');
 const url=`http://127.0.0.1:${address.port}/api/semantic/interpret`;
 const examples=['hc1'];
 const context:IntentContext={
  nodes:MOCK_NODES,scope:'screen',examples,activeIds:['hc1','hc2','hc3','hc4'],
  membership:initialMembership(examples,MOCK_NODES),eligibleIds:scopeElements(examples,MOCK_NODES,'screen').map(node=>node.id)
 };
 const rows=[
  {instruction:'Select 3 similar cards',expected:['hc1','hc2','hc3']},
  {instruction:'Only select seating products',expected:['hc1']},
  {instruction:'Find the products in the recorded category for furniture meant for sitting',expected:['hc1']},
  {instruction:'Select chairs rather than lamps or tableware',expected:['hc1','hc3']},
  {instruction:'Find the cards with a popularity cue',expected:['hc1']},
  {instruction:'Select layers with hover animations',expected:null}
 ];
 let passes=0;
 for(const row of rows){
  let endpointRequests=0;
  const started=performance.now(),before=upstreamRequests;
  try{
   const result=await requestReferenceIntent(row.instruction,context,undefined,async body=>{
    endpointRequests++;
    const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    const value=await response.json();
    if(!response.ok)throw Error(value.code??`HTTP ${response.status}`);
    return value;
   });
   const ids=result.status==='success'?result.ids:null;
   const exact=JSON.stringify(ids&&[...ids].sort())===JSON.stringify(row.expected&&[...row.expected].sort());
   const pass=exact&&(row.expected!==null||/does not record hover/.test(result.message));
   passes+=Number(pass);
   console.log(JSON.stringify({instruction:row.instruction,expected:row.expected,ids,pass,message:result.message,
    endpointRequests,upstreamRequests:upstreamRequests-before,ms:Math.round(performance.now()-started)}));
  }catch(error){
   console.log(JSON.stringify({instruction:row.instruction,pass:false,error:(error as Error).message,
    endpointRequests,upstreamRequests:upstreamRequests-before,ms:Math.round(performance.now()-started)}));
  }
 }
 console.log(JSON.stringify({passes,cases:rows.length,upstreamRequests}));
 if(passes!==rows.length)process.exitCode=1;
}finally{server.close();}
