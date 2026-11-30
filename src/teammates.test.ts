import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ShareRecipients from './components/ShareRecipients';
import {userInitial,userName} from './collaboration';

test('the two demo identities show as Hilary and Chloe with their initials',()=>{
 assert.equal(userName('A'),'Hilary');assert.equal(userName('B'),'Chloe');
 assert.equal(userInitial('A'),'H');assert.equal(userInitial('B'),'C');
});

test('Jenny is listed as an offline teammate who cannot be selected',()=>{
 const html=renderToStaticMarkup(React.createElement(ShareRecipients,{quick:true,members:[{userId:'A',online:true},{userId:'B',online:true}],self:'A',selected:[],onChange:()=>{}}));
 assert.match(html,/aria-label="Share with Chloe"/);
 assert.match(html,/class="quick-teammate-avatar user-B">C</);
 assert.match(html,/class="is-unavailable" aria-disabled="true"[^>]*>.*<strong>Jenny<\/strong><small>Offline<\/small>/);
 assert.doesNotMatch(html,/Share with Jenny/);
});
