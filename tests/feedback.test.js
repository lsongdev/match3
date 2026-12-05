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
test('tips are nonblocking, persisted and only shown once',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const mock=()=>({hidden:true,dataset:{},textContent:'',querySelector:()=>mock(),focus(){}});
  const message=mock(),burst=mock(),tip=mock(),result=mock();
  const ui=createFeedback({message,burst,tip,result,storage,animate:false});
  const entries=describeCell(null,{type:'stone'});
  assert.equal(ui.explain(entries),true);assert.equal(tip.hidden,false);
  ui.status('Score!','good');assert.equal(tip.hidden,false);
  assert.equal(ui.explain(entries),false);ui.reset();assert.equal(tip.hidden,true);
  const reopened=createFeedback({message,burst,tip,result,storage,animate:false});
  assert.equal(reopened.explain(entries),false);
  reopened.finish({won:true,last:false,score:1200,moves:2});assert.equal(result.hidden,false);assert.equal(result.dataset.kind,'won');
  reopened.reset();assert.equal(result.hidden,true);
});
