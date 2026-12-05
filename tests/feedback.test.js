import test from 'node:test';
import assert from 'node:assert/strict';
import {clearFeedback,describeCell,createFeedback} from '../src/feedback.js';

test('clear feedback preserves points and emphasizes combo',()=>{
  const f=clearFeedback({points:180,combo:3,triggered:[{}]});
  assert.equal(f.points,'+180');assert.equal(f.detail,'COMBO ×3');assert.equal(f.kind,'combo');
  assert.equal(clearFeedback({points:30,combo:1,created:[{}]}).detail,'POWER GEM');
});
test('cell tips explain a special and terrain independently',()=>{
  assert.deepEqual(describeCell({color:0},null),[]);
  assert.deepEqual(describeCell({type:'row'},{type:'ice'}).map(e=>e.key),['gem:row','terrain:ice']);
  assert.equal(describeCell(null,{type:'crate'})[0].key,'terrain:crate');
  assert.equal(describeCell(null,{type:'hole'})[0].key,'terrain:hole');
});
test('cell explanations remain available on every tap and do not depend on storage',()=>{
  const mock=()=>({hidden:true,dataset:{},textContent:'',querySelector:()=>mock(),focus(){}});
  const message=mock(),burst=mock(),result=mock();
  const ui=createFeedback({message,burst,result,animate:false});
  const entries=describeCell(null,{type:'stone'});
  assert.equal(ui.explain(entries),true);assert.match(message.textContent,/Stone/);
  ui.status('Match 3 gems to clear them.');
  assert.equal(ui.explain(entries),true);assert.match(message.textContent,/Stone/);
  ui.celebrate(clearFeedback({points:180,combo:3}));
  assert.equal(burst.hidden,false);assert.match(message.textContent,/Stone/);
  ui.reset();assert.equal(burst.hidden,true);
  ui.finish({won:true,last:false,score:1200,moves:2});
  assert.equal(result.hidden,false);assert.equal(result.dataset.kind,'won');
  ui.reset();assert.equal(result.hidden,true);
});

test('selection clears descriptions and temporary notices cannot restore stale tips',async()=>{
  const mock=()=>({hidden:true,dataset:{},textContent:'',querySelector:()=>mock(),focus(){}});
  const message=mock(),ui=createFeedback({message,burst:mock(),result:mock(),animate:false});
  ui.explain(describeCell(null,{type:'stone'}));assert.match(message.textContent,/Stone/);
  ui.notice('Choose another cell',5);assert.equal(message.textContent,'Choose another cell');
  await new Promise(resolve=>setTimeout(resolve,25));assert.match(message.textContent,/Stone/);
  ui.notice('Try again',5);ui.explain([]);await new Promise(resolve=>setTimeout(resolve,25));assert.equal(message.textContent,'');
  ui.explain(describeCell({type:'rainbow'},{type:'ice'}));assert.match(message.textContent,/Rainbow/);
  ui.explain(describeCell({color:1},null));assert.equal(message.textContent,'');
});
