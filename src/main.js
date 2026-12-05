import {blocked,createTerrain} from './terrain.js?v=0.4.0';
import {Game,adjacent} from './engine.js?v=0.4.0';
import {Renderer} from './renderer.js?v=0.4.0';
import {levels} from './levels.js?v=0.4.0';

import {createFeedback,describeCell,clearFeedback} from './feedback.js?v=0.4.0';

const $=id=>document.getElementById(id);
const canvas=$('board'),key='match3.v1';
const feedback=createFeedback({message:$('message'),burst:$('burst'),tip:$('cell-tip'),result:$('result'),storage:{getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)},animate:!matchMedia('(prefers-reduced-motion: reduce)').matches});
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
  feedback.finish({won:game.status==='won',last:index===levels.length-1,score:game.score,moves:game.moves});
}
function start(state){
  feedback.reset();renderer?.dispose();const level=levels[index];
  try{
    if(state){
      const initial=createTerrain(level),terrain=state.terrain||initial;
      if(!Array.isArray(state.board)||state.board.length!==initial.length||!Array.isArray(terrain)||terrain.length!==initial.length||terrain.some((t,i)=>initial[i]?.type==='hole'?t?.type!=='hole':t&&(!initial[i]||t.type!==initial[i].type||!Number.isInteger(t.hp)||t.hp<1||t.hp>initial[i].hp))||state.board.some((t,i)=>blocked(terrain[i])?t!==null:(!t||!Number.isInteger(t.color)||t.color<0||t.color>=level.colors||(t.type&&!['row','column','bomb','rainbow'].includes(t.type)))))state=null;
    }
    game=new Game(level,Date.now(),state);
  }catch{game=new Game(level);}
  canvas.style.aspectRatio=game.w+'/'+game.h;
  renderer=new Renderer(canvas,game.w,game.h);renderer.setBoard(game.board,game.terrain);
  selected=null;gesture=null;tool=null;busy=false;feedback.status('Match 3 gems to clear them.');
  hud();finish();persist();
}
async function perform(action){
  if(busy||game.status!=='playing')return;
  busy=true;selected=null;tool=null;feedback.hideTip();renderer.select(null);tools();$('restart').disabled=true;
  try{
    const result=action();persist();
    feedback.status(result.accepted?'Nice match!':'Try another move.',result.accepted?'good':'info');
    for(const event of result.events){
      if(event.type==='clear'){
        const effect=clearFeedback(event);
        feedback.celebrate(effect);
        feedback.status(effect.detail==='MATCH'?'Nice match! '+effect.points:effect.detail+' · '+effect.points,'good');
      }
      if(event.type==='shuffle'){
        feedback.celebrate({label:'Shuffled!',kind:'info'});
        feedback.status('A fresh board!','good');
      }
      hud(event);await renderer.play(event);
    }
  }finally{renderer.setBoard(game.board,game.terrain);hud();try{await finish(true);}finally{busy=false;$('restart').disabled=false;tools();}}
}
function move(a,b){return perform(()=>game.move(a,b));}
function useTool(name,i){return perform(()=>game.useTool(name,i));}
function choose(i){
  if(i===null)return;
  if(tool){if(game.terrain[i]?.type!=='hole')useTool(tool,i);return;}
  feedback.explain(describeCell(game.board[i],game.terrain[i]));
  if(!game.board[i])return;
  if(selected!==null&&adjacent(selected,i,game.w,game.h)){move(selected,i);return;}
  selected=selected===i?null:i;renderer.select(selected);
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
  }else choose(g.i);
});
canvas.addEventListener('pointercancel',()=>gesture=null);
$('hint').onclick=()=>{if(!busy){tool=null;selected=null;renderer.select(null);renderer.showHint(game.hint());tools();feedback.status('Try the highlighted gems.');explainTool('hint');}};
$('shuffle').onclick=async()=>{if(busy)return;await useTool('shuffle');if(game.status==='playing')explainTool('shuffle');};
for(const name of ['hammer','bomb'])$(name).onclick=()=>{
  if(busy||game.status!=='playing'||!game.tools[name])return;
  tool=tool===name?null:name;selected=null;renderer.select(null);tools();
  feedback.status(tool?toolTips[tool]:'Match 3 gems to clear them.');if(tool)explainTool(tool);else feedback.hideTip();
};
$('restart').onclick=()=>{if(!busy)start();};
$('result-retry').onclick=()=>{if(!busy)start();};
$('result-next').onclick=()=>{if(!busy&&game.status==='won'){index=(index+1)%levels.length;start();}};
start(saved?.state);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?v=0.4.0',{updateViaCache:'none'}).catch(()=>{});
