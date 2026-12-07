import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ReferenceInterpretationPanel from './components/ReferenceInterpretationPanel';

const noop=()=>{};
const props={choices:[{id:'cards',label:'Product cards',count:8},{id:'titles',label:'Product titles',count:8}],interpretationId:'cards',scope:'document' as const,total:8,onInterpretation:noop,onScope:noop,onDismiss:noop,editor:React.createElement('p',null,'Object details'),input:'Keep this draft',onInput:noop,onSubmit:noop,loading:false,messages:[],onStop:noop};
test('interpretations, scope segments and AI input are immediately available without a mandatory confirmation',()=>{
 let requests=0;
 const html=renderToStaticMarkup(React.createElement(ReferenceInterpretationPanel,{...props,onSubmit:()=>{requests++;}}));
 assert.doesNotMatch(html,/<select|>Review<|>Refine with AI<|>Use 8 objects</);
 for(const label of ['Drawn area','This screen','All screens','Product cards','Product titles'])assert.ok(html.includes(label));
 assert.match(html,/aria-label="Refine reference with AI"/);assert.match(html,/Keep this draft/);
 assert.match(html,/8 objects/);assert.match(html,/aria-expanded="false"/);
 assert.doesNotMatch(html,/Object details/);assert.equal(requests,0);
});
test('empty evidence stays recoverable and exposes no invalid continuation',()=>{
 const html=renderToStaticMarkup(React.createElement(ReferenceInterpretationPanel,{...props,choices:[],total:0}));
 assert.match(html,/No active examples/);assert.match(html,/Edit 0 selected objects/);
 assert.doesNotMatch(html,/Product cards|Use 0/);
});
