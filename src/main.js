import {blocked,createTerrain} from './terrain.js?v=0.6.2';
import {Game,adjacent} from './engine.js?v=0.6.2';
import {Renderer} from './renderer.js?v=0.6.2';
import {levels} from './levels.js?v=0.6.2';

import {createFeedback,describeCell,clearFeedback} from './feedback.js?v=0.6.2';

import {createAudio} from './audio.js?v=0.6.2';

const $=id=>document.getElementById(id);
const canvas=$('board'),key='match3.v1';
const audio=createAudio({storage:{getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)}});
function soundButton(){
  const button=$('sound');
  button.setAttribute('aria-pressed',String(!audio.enabled));
  button.setAttribute('aria-label',audio.enabled?'Mute sound':'Enable sound');
  button.title=audio.enabled?'Mute sound':'Enable sound';
  button.classList.toggle('muted',!audio.enabled);
}
$('sound').onclick=()=>{
  audio.setEnabled(!audio.enabled);soundButton();
  if(audio.enabled){audio.unlock();audio.play('tool');feedback.notice('Sound on');}else feedback.notice('Sound off');
};
soundButton();
// AudioContext creation/resume must originate from a real user gesture, especially on iOS.
// Touch activation is browser-dependent; capture the release before the board
// handles its swap. Retrying is safe even if an earlier resume is still pending.
for(const type of ['pointerdown','pointerup','touchstart','touchend','click','keydown']){
  document.addEventListener(type,()=>{audio.unlock();},{capture:true,passive:true});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.stop();});
const feedback=createFeedback({message:$('message'),burst:$('burst'),result:$('result'),animate:!matchMedia('(prefers-reduced-motion: reduce)').matches});
const toolTips={
  hint:'Highlights a possible match.',
  shuffle:'Rearranges the gems without spending a move.',
  hammer:'Tap a gem or obstacle to hit it once.',
  bomb:'Tap a cell to blast its surrounding 3×3 area.',
};
function explainTool(name){feedback.explain([{key:'tool:'+name,text:name[0].toUpperCase()+name.slice(1)+' · '+toolTips[name]}]);}
let saved;
try{saved=JSON.parse(localStorage.getItem(key));}catch{}
let index=Number.isInteger(saved?.index)&&levels[saved.index]?saved.index:0;
let game,renderer,busy=false,selected=null,gesture=null,tool=null;
const toolNames=['shuffle','hammer','bomb'];
const names=['Red','Yellow','Green','Blue','Purple','Orange'];
const colors=['#f9858b','#ffda78','#77d6a2','#78c9fc','#c5a3f9','#ffaf77'];
function persist(){try{localStorage.setItem(key,JSON.stringify({index,state:game.snapshot()}));}catch{}}
function tools(state=game){
  for(const name of toolNames){
    const button=$(name);
    button.disabled=busy||game.status!=='playing'||state.tools[name]<=0;
    button.setAttribute('aria-pressed',String(tool===name));
    button.querySelector('span').textContent=state.tools[name];
    button.setAttribute('aria-label',name+', '+state.tools[name]+' remaining');
  }
  $('hint').disabled=busy||game.status!=='playing';
  canvas.classList.toggle('targeting',!!tool);
}
function hud(state=game){
  $('level').textContent=String(index+1).padStart(2,'0');
  $('score').textContent=state.score.toLocaleString();
  $('moves').textContent=state.moves;
  $('target').textContent=game.level.target.toLocaleString();
  $('progress').value=Math.min(state.score,game.level.target);$('progress').max=game.level.target;
  const goals=game.level.collect||[];
  const terrain=state.terrain||game.terrain;
  const obstacles=['ice','crate','stone'].filter(type=>createTerrain(game.level).some(t=>t?.type===type));
  $('collect').replaceChildren(...goals.map(g=>{
    const item=document.createElement('span'),gem=document.createElement('i');
    gem.style.background=colors[g.color];gem.setAttribute('aria-hidden','true');
    item.setAttribute('aria-label',names[g.color]+' gems');
    item.append(gem,Math.min(state.collected[g.color],g.target)+'/'+g.target);
    return item;
  }),...obstacles.map(type=>{
    const item=document.createElement('span'),icon=document.createElement('i');
    icon.className='terrain-icon '+type;icon.setAttribute('aria-hidden','true');
    const count=terrain.filter(t=>t?.type===type).length;
    item.setAttribute('aria-label',type+' remaining: '+count);item.append(icon,String(count));return item;
  }));
  $('collect').hidden=!goals.length&&!obstacles.length;tools(state);
}
async function finish(celebrate=false){
  tools();
  if(game.status==='playing')return;
  // The board is already settled; allow the final clear/refill to be seen.
  if(celebrate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(resolve=>setTimeout(resolve,450));
  if(celebrate)audio.play(game.status==='won'?'win':'lose');
  feedback.finish({won:game.status==='won',last:index===levels.length-1,score:game.score,moves:game.moves});
}
function start(state){
  audio.stop();feedback.reset();renderer?.dispose();const level=levels[index];
  try{
    if(state){
      const initial=createTerrain(level),terrain=state.terrain||initial;
      if(!Array.isArray(state.board)||state.board.length!==initial.length||!Array.isArray(terrain)||terrain.length!==initial.length||terrain.some((t,i)=>initial[i]?.type==='hole'?t?.type!=='hole':t&&(!initial[i]||t.type!==initial[i].type||!Number.isInteger(t.hp)||t.hp<1||t.hp>initial[i].hp))||state.board.some((t,i)=>blocked(terrain[i])?t!==null:(!t||!Number.isInteger(t.color)||t.color<0||t.color>=level.colors||(t.type&&!['row','column','bomb','rainbow'].includes(t.type)))))state=null;
    }
    game=new Game(level,Date.now(),state);
  }catch{game=new Game(level);}
  canvas.style.aspectRatio=game.w+'/'+game.h;
  renderer=new Renderer(canvas,game.w,game.h);renderer.setBoard(game.board,game.terrain);
  selected=null;gesture=null;tool=null;busy=false;selectCell(null);
  hud();finish();persist();
}
async function perform(action,toolName=null){
  if(busy||game.status!=='playing')return;
  busy=true;tool=null;selectCell(null);tools();$('restart').disabled=true;
  try{
    const result=action();persist();
    if(!result.accepted){feedback.notice('Try another move.');if(!result.events.some(e=>e.type==='undo'))audio.play('undo');}
    for(const event of result.events){
      if(event.type==='clear'){
        const effect=clearFeedback(event);
        feedback.celebrate(effect);
        audio.play('clear',{...event,tool:event.combo===1?toolName:null});
      }
      if(event.type==='shuffle'){
        feedback.notice('Shuffled · A fresh board!');
        audio.play('shuffle');
      }
      if(event.type==='swap'||event.type==='undo')audio.play(event.type);
      hud(event);await renderer.play(event);
    }
  }finally{renderer.setBoard(game.board,game.terrain);hud();try{await finish(true);}finally{busy=false;$('restart').disabled=false;tools();}}
}
function move(a,b){return perform(()=>game.move(a,b));}
function useTool(name,i){return perform(()=>game.useTool(name,i),name);}
function selectCell(i){
  selected=i;
  renderer.select(i);
  feedback.explain(i===null?[]:describeCell(game.board[i],game.terrain[i]));
}
function choose(i){
  if(i===null){if(!tool)selectCell(null);return;}
  if(tool){
    if(game.terrain[i]?.type==='hole'){feedback.notice('Choose a gem or obstacle.');return;}
    useTool(tool,i);return;
  }
  if(selected===i){selectCell(null);return;}
  if(selected!==null&&game.board[selected]&&game.board[i]&&adjacent(selected,i,game.w,game.h)){
    move(selected,i);return;
  }
  selectCell(i);audio.play('select');
}
canvas.addEventListener('pointerdown',e=>{
  if(busy||game.status!=='playing'||gesture)return;
  const i=renderer.pick(e.clientX,e.clientY);if(i===null)return;
  gesture={id:e.pointerId,i,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const g=gesture;gesture=null;
  if(tool){choose(renderer.pick(e.clientX,e.clientY));return;}
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  const threshold=canvas.getBoundingClientRect().width/game.w*.22;
  if(Math.max(Math.abs(dx),Math.abs(dy))>=threshold){
    const dest=g.i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*game.w);
    if(game.board[g.i]&&game.board[dest]&&adjacent(g.i,dest,game.w,game.h))move(g.i,dest);
    else{selectCell(null);feedback.notice('Choose adjacent gems.');audio.play('undo');}
  }else choose(g.i);
});
canvas.addEventListener('pointercancel',()=>{gesture=null;if(!busy&&!tool)selectCell(null);});
document.addEventListener('pointerdown',e=>{
  if(!busy&&!tool&&game.status==='playing'&&!canvas.contains(e.target)&&!e.target.closest('.toolbar'))selectCell(null);
});
$('hint').onclick=()=>{if(!busy){tool=null;selectCell(null);renderer.showHint(game.hint());tools();feedback.notice('Try the highlighted gems.');audio.play('hint');}};
$('shuffle').onclick=()=>useTool('shuffle');
for(const name of ['hammer','bomb'])$(name).onclick=()=>{
  if(busy||game.status!=='playing'||!game.tools[name])return;
  tool=tool===name?null:name;selectCell(null);tools();
  if(tool){explainTool(tool);audio.play('tool');}
};
$('restart').onclick=()=>{if(!busy)start();};
$('result-retry').onclick=()=>{if(!busy)start();};
$('result-next').onclick=()=>{if(!busy&&game.status==='won'){index=(index+1)%levels.length;start();}};
start(saved?.state);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?v=0.6.2',{updateViaCache:'none'}).catch(()=>{});
