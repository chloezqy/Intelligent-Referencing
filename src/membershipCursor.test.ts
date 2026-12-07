import {test} from 'node:test';
import assert from 'node:assert/strict';
import {membershipCursor} from './membershipCursor';
const svg=(cursor:string)=>decodeURIComponent(cursor.split('data:image/svg+xml,')[1].split('")')[0]);
test('editable included/excluded objects use minus/plus cursors with a centered hotspot',()=>{
 const remove=membershipCursor('Click to remove',true)!,restore=membershipCursor('Click to restore',true)!;
 assert.match(svg(remove),/d="M5 12h14"/);assert.match(svg(restore),/d="M5 12h14M12 5v14"/);
 assert.match(remove,/12 12, pointer$/);assert.match(restore,/12 12, copy$/);
 assert.match(svg(remove),/stroke="#0d99ff"/);
});
test('ordinary selection, panning and source picking keep their existing cursor',()=>{
 for(const action of ['Click to remove','Click to restore','Click to add',undefined])assert.equal(membershipCursor(action,false),undefined);
 assert.equal(membershipCursor('Click to add',true),membershipCursor('Click to restore',true));
 assert.match(svg(membershipCursor('Click to add',true)!),/stroke="#0d99ff"/);
 assert.equal(membershipCursor(undefined,true),undefined);
});
