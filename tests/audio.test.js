import test from 'node:test';
import assert from 'node:assert/strict';
import {soundPattern,createAudio} from '../src/audio.js';
test('sound patterns are distinct and combo pitch increases within a bound',()=>{
  const first=soundPattern('clear',{combo:1});
  assert.ok(soundPattern('clear',{combo:3})[0].frequency>first[0].frequency);
  assert.deepEqual(soundPattern('clear',{combo:100}),soundPattern('clear',{combo:7}));
  assert.ok(soundPattern('clear',{triggered:[{type:'bomb'}]}).length>first.length);
  assert.ok(soundPattern('clear',{created:[{}]}).length>first.length);
  assert.ok(soundPattern('win').length>soundPattern('lose').length);
  assert.deepEqual(soundPattern('unknown'),[]);
  for(const name of ['select','swap','undo','clear','shuffle','tool','hint','win','lose'])for(const n of soundPattern(name)){
    assert.ok(n.frequency>0&&n.end>0&&n.duration>.008&&n.volume>0&&n.volume<=1&&n.start>=0);
  }
});
test('unsupported audio and storage failures do not break gameplay',async()=>{
  const a=createAudio({Context:null,storage:{getItem(){throw Error()},setItem(){throw Error()}}});
  assert.equal(await a.unlock(),false);assert.equal(a.play('clear'),false);
  assert.equal(a.setEnabled(false),false);
});
test('audio is gesture unlocked, muted instantly and persisted',async()=>{
  const saved=new Map(),storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
  let created=0,stopped=0,starts=0;
  class Context{
    constructor(){created++;this.state='suspended';this.currentTime=1;this.destination={};}
    resume(){this.state='running';return Promise.resolve();}
    createGain(){return {gain:param(),connect(){},disconnect(){}};}
    createOscillator(){return {frequency:param(),connect(){},disconnect(){},start(){starts++;},stop(){stopped++;}};}
  }
  const a=createAudio({Context,storage});
  assert.equal(created,0);assert.equal(a.play('clear'),false);
  assert.equal(await a.unlock(),true);assert.equal(created,1);
  assert.ok(a.play('clear'));assert.ok(starts>0);
  const old=stopped;a.setEnabled(false);assert.ok(stopped>old);assert.equal(a.play('win'),false);
  assert.equal(saved.get('match3.sound.v1'),'off');
  const b=createAudio({Context,storage});assert.equal(b.enabled,false);assert.equal(await b.unlock(),false);
  b.setEnabled(true);assert.equal(await b.unlock(),true);
});

test('a later gesture retries a stalled resume and plays the latest pending sound',async()=>{
  let attempts=0,starts=0;
  const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
  class Context{
    constructor(){this.state='suspended';this.currentTime=1;this.destination={};}
    resume(){attempts++;if(attempts===1)return new Promise(()=>{});this.state='running';return Promise.resolve();}
    createGain(){return {gain:param(),connect(){},disconnect(){}};}
    createOscillator(){return {frequency:param(),connect(){},disconnect(){},start(){starts++;},stop(){}};}
  }
  const a=createAudio({Context});
  a.unlock();assert.equal(a.play('select'),false);assert.equal(starts,0);
  assert.equal(await a.unlock(),true);assert.equal(attempts,2);assert.equal(starts,1);
  assert.equal(a.ready,true);
});
test('muting clears pending effects before a subsequent unlock',async()=>{
  const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
  let attempts=0,starts=0;
  class Context{
    constructor(){this.state='suspended';this.currentTime=1;this.destination={};}
    resume(){if(++attempts===1)return new Promise(()=>{});this.state='running';return Promise.resolve();}
    createGain(){return {gain:param(),connect(){},disconnect(){}};}
    createOscillator(){return {frequency:param(),connect(){},disconnect(){},start(){starts++;},stop(){}};}
  }
  const a=createAudio({Context});a.unlock();a.play('win');a.setEnabled(false);a.setEnabled(true);
  await a.unlock();assert.equal(starts,0);
});
