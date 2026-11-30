import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {usePopPresence} from './usePopPresence';

function Panel({open}:{open:boolean}){const pop=usePopPresence(open);return pop.mounted?React.createElement('div',{className:pop.className},'Panel'):null;}

test('an open panel mounts with the bounce-in class and a closed one renders nothing',()=>{
 assert.equal(renderToStaticMarkup(React.createElement(Panel,{open:true})),'<div class="is-popping-in">Panel</div>');
 assert.equal(renderToStaticMarkup(React.createElement(Panel,{open:false})),'');
});
