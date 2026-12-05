import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,matches,adjacent,legalMove} from '../src/engine.js';
const level={width:8,height:8,colors:5,moves:25,target:4000};
test('horizontal and vertical intersections are deduplicated',()=>{
  const b=[0,1,2,1,1,1,2,1,0].map((color,id)=>({color,id}));
  assert.deepEqual(matches(b,3,3),[1,3,4,5,7]);
});
test('adjacency excludes wraparound and invalid coordinates',()=>{
  assert.equal(adjacent(7,8,8,8),false);assert.equal(adjacent(0,8,8,8),true);
  assert.equal(adjacent(-1,0,8,8),false);assert.equal(adjacent(0,1.5,8,8),false);
});
test('invalid swap restores board and does not cost a move',()=>{
  const g=new Game(level,42),before=g.snapshot();
  let bad;
  for(let i=0;i<64&&!bad;i++)for(const j of [i+1,i+8]){
    if(!adjacent(i,j,8,8))continue;
    const b=g.board.slice();[b[i],b[j]]=[b[j],b[i]];
    if(!matches(b,8,8).length){bad=[i,j];break;}
  }
  assert.ok(bad);const r=g.move(...bad);assert.equal(r.accepted,false);
  assert.deepEqual(r.events.map(e=>e.type),['swap','undo']);assert.deepEqual(g.snapshot(),before);
});
test('seeded playable boards and deterministic cascades',()=>{
  for(let seed=0;seed<100;seed++){
    const g=new Game(level,seed);
    assert.deepEqual(matches(g.board,8,8),[]);assert.ok(legalMove(g.board,8,8));
    while(g.status==='playing'){
      const before=g.snapshot(),copy=new Game(level,0,before),hint=g.hint();
      const result=g.move(...hint);assert.ok(result.accepted);
      assert.deepEqual(result,copy.move(...hint));assert.equal(g.moves,before.moves-1);
      assert.equal(g.board.filter(Boolean).length,64);assert.equal(new Set(g.board.map(t=>t.id)).size,64);
      assert.deepEqual(matches(g.board,8,8),[]);assert.ok(g.score>before.score);
      if(g.status==='playing')assert.ok(g.hint());
    }
  }
});
test('win takes priority on final move and terminal game rejects input',()=>{
  const g=new Game({...level,moves:1,target:1},42);
  assert.ok(g.move(...g.hint()).accepted);assert.equal(g.status,'won');
  assert.equal(g.move(0,1).accepted,false);
});
