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

import {planMatches,expandSpecials} from '../src/rules.js';
const tiles=colors=>colors.map((color,id)=>({id:id+1,color}));
test('four and five matches create one special at preferred destination',()=>{
  const a=tiles([0,0,0,0,1,1,2,3,4,0,2,3,4,1,2]);
  assert.deepEqual(planMatches(a,5,3,[3]).created,[{index:3,type:'row'}]);
  a[4].color=0;
  assert.deepEqual(planMatches(a,5,3,[3]).created,[{index:3,type:'rainbow'}]);
});
test('cross match creates bomb and effects deduplicate chain reactions',()=>{
  const b=tiles([0,1,2,3,4,1,2,0,4,1,0,0,0,1,2,3,4,0,2,3,4,1,2,3,4]);
  assert.ok(planMatches(b,5,5).created.some(c=>c.type==='bomb'));
  b[0].type='row';b[2].type='column';
  const r=expandSpecials(b,5,5,[0,0]);
  assert.equal(r.hit.length,9);assert.equal(r.triggered.length,2);
});
test('shuffle preserves identities, consumes a tool but no move',()=>{
  const g=new Game(level,42),before=g.snapshot();
  assert.ok(g.useTool('shuffle').accepted);
  assert.deepEqual(g.board.map(t=>t.id).sort(),before.board.map(t=>t.id).sort());
  assert.equal(g.tools.shuffle,before.tools.shuffle-1);assert.equal(g.moves,before.moves);assert.equal(g.score,before.score);
  assert.equal(matches(g.board,8,8).length,0);assert.ok(g.hint());
});
test('hammer and bomb share cascade settlement and persist inventory',()=>{
  const g=new Game(level,42);
  for(const name of ['hammer','bomb']){
    const before=g.snapshot();assert.equal(g.useTool(name,-1).accepted,false);assert.deepEqual(g.snapshot(),before);
    const r=g.useTool(name,0);assert.ok(r.accepted);assert.equal(g.moves,before.moves);
    assert.equal(g.tools[name],before.tools[name]-1);assert.ok(g.score>before.score);assert.equal(matches(g.board,8,8).length,0);
  }
  assert.equal(g.useTool('bomb',0).accepted,false);
  assert.deepEqual(new Game(level,0,g.snapshot()).snapshot(),g.snapshot());
});
test('collection objectives are required and rainbow swaps activate without match',()=>{
  const g=new Game({...level,target:1,collect:[{color:0,target:999}]},42);
  g.score=1;assert.equal(g.status,'playing');
  g.board[0].type='rainbow';const color=g.board[1].color;
  const r=g.move(0,1);assert.ok(r.accepted);
  assert.ok(r.events.some(e=>e.triggered?.some(t=>t.type==='rainbow')));
  assert.ok(g.collected[color]>0);assert.equal(g.status,'playing');
});

import {createTerrain,damageTerrain,blocked} from '../src/terrain.js';
import {levels} from '../src/levels.js';
test('terrain damage is deduplicated and crates take adjacent damage',()=>{
  const t=createTerrain({width:3,height:3,layout:['.I.','.C.','..s']});
  assert.equal(damageTerrain(t,3,3,[1,3,5]).length,2);
  assert.equal(t[1].hp,1);assert.equal(t[4].hp,1);assert.equal(t[8].hp,2);
  damageTerrain(t,3,3,[4,8]);assert.equal(t[4],null);assert.equal(t[8].hp,1);
});
test('holes, blockers, gravity, persistence and tools remain consistent',()=>{
  for(const level of levels.slice(6))for(let seed=0;seed<12;seed++){
    const g=new Game(level,seed);
    const validate=()=>{assert.equal(matches(g.board,g.w,g.h).length,0);assert.ok(g.board.every((t,i)=>blocked(g.terrain[i])?!t:!!t));assert.equal(new Set(g.board.filter(Boolean).map(t=>t.id)).size,g.board.filter(Boolean).length);};
    validate();
    const hole=g.terrain.findIndex(t=>t?.type==='hole');
    if(hole>=0){const before=g.snapshot();assert.equal(g.useTool('hammer',hole).accepted,false);assert.deepEqual(g.snapshot(),before);}
    const target=g.terrain.findIndex(t=>t&&t.type!=='hole');
    if(target>=0){const hp=g.terrain[target].hp;assert.ok(g.useTool('hammer',target).accepted);assert.ok(!g.terrain[target]||g.terrain[target].hp<hp);validate();}
    while(g.status==='playing'){
      const copy=new Game(level,0,g.snapshot());const m=g.hint();assert.ok(m);assert.deepEqual(g.move(...m),copy.move(...m));validate();
    }
  }
});
test('stone requires direct damage and all obstacles are required to win',()=>{
  const g=new Game({width:5,height:5,colors:5,moves:10,target:1,layout:['.....','.....','..s..','.....','.....']},42);
  g.score=1;assert.equal(g.status,'playing');
  assert.ok(g.useTool('hammer',12).accepted);assert.ok(!g.terrain[12]||g.terrain[12].hp===1);
  if(g.terrain[12])assert.ok(g.useTool('hammer',12).accepted);
  assert.equal(g.terrain[12],null);assert.equal(g.status,'won');
});
