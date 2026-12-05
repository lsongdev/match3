import {blocked,createTerrain} from './terrain.js?v=0.3.0';
import {Game,adjacent} from './engine.js?v=0.3.0';
import {Renderer} from './renderer.js?v=0.3.0';
import {levels} from './levels.js?v=0.3.0';

const $=id=>document.getElementById(id);
const canvas=$('board'),key='match3.v1';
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
function finish(){
  $('next').hidden=game.status!=='won';$('retry').hidden=game.status!=='lost';
  tools();
  if(game.status==='won')$('message').textContent=index===levels.length-1?'All levels complete!':'Level complete!';
  else if(game.status==='lost')$('message').textContent='Out of moves. Try again!';
}
function start(state){
  renderer?.dispose();const level=levels[index];
  try{
    if(state){
      const initial=createTerrain(level),terrain=state.terrain||initial;
      if(!Array.isArray(state.board)||state.board.length!==initial.length||!Array.isArray(terrain)||terrain.length!==initial.length||terrain.some((t,i)=>initial[i]?.type==='hole'?t?.type!=='hole':t&&(!initial[i]||t.type!==initial[i].type||!Number.isInteger(t.hp)||t.hp<1||t.hp>initial[i].hp))||state.board.some((t,i)=>blocked(terrain[i])?t!==null:(!t||!Number.isInteger(t.color)||t.color<0||t.color>=level.colors||(t.type&&!['row','column','bomb','rainbow'].includes(t.type)))))state=null;
    }
    game=new Game(level,Date.now(),state);
  }catch{game=new Game(level);}
  canvas.style.aspectRatio=game.w+'/'+game.h;
  renderer=new Renderer(canvas,game.w,game.h);renderer.setBoard(game.board,game.terrain);
  selected=null;gesture=null;tool=null;busy=false;$('message').textContent='Swap adjacent gems to match three.';
  hud();finish();persist();
}
async function perform(action){
  if(busy||game.status!=='playing')return;
  busy=true;selected=null;tool=null;renderer.select(null);tools();$('restart').disabled=true;
  try{
    const result=action();persist();
    $('message').textContent=result.accepted?'Nice match!':'Try another move.';
    for(const event of result.events){
      if(event.type==='clear'){
        const special=event.created?.length?'Power gem! ':event.triggered?.length?'Blast! ':'';
        $('message').textContent=special+(event.combo>1?'Combo ×'+event.combo+'! +':'+')+event.points;
      }
      if(event.type==='shuffle')$('message').textContent='Shuffled!';
      hud(event);await renderer.play(event);
    }
  }finally{renderer.setBoard(game.board,game.terrain);busy=false;$('restart').disabled=false;hud();finish();}
}
function move(a,b){return perform(()=>game.move(a,b));}
function useTool(name,i){return perform(()=>game.useTool(name,i));}
function choose(i){
  if(i===null||game.terrain[i]?.type==='hole')return;
  if(tool){useTool(tool,i);return;}
  if(!game.board[i])return;
  if(selected!==null&&adjacent(selected,i,game.w,game.h)){move(selected,i);return;}
  selected=selected===i?null:i;renderer.select(selected);
}
canvas.addEventListener('pointerdown',e=>{
  if(busy||game.status!=='playing'||gesture)return;
  const i=renderer.pick(e.clientX,e.clientY);if(i===null||game.terrain[i]?.type==='hole'||(!tool&&!game.board[i]))return;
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
    if(adjacent(g.i,dest,game.w,game.h))move(g.i,dest);
  }else choose(g.i);
});
canvas.addEventListener('pointercancel',()=>gesture=null);
$('hint').onclick=()=>{if(!busy){tool=null;selected=null;renderer.select(null);renderer.showHint(game.hint());tools();$('message').textContent='Try the highlighted gems.';}};
$('shuffle').onclick=()=>useTool('shuffle');
for(const name of ['hammer','bomb'])$(name).onclick=()=>{
  if(busy||game.status!=='playing'||!game.tools[name])return;
  tool=tool===name?null:name;selected=null;renderer.select(null);tools();
  $('message').textContent=tool?'Tap a gem to '+(tool==='hammer'?'remove it.':'blast its neighbors.'):'Swap adjacent gems to match three.';
};
$('restart').onclick=()=>{if(!busy)start();};
$('retry').onclick=()=>{if(!busy)start();};
$('next').onclick=()=>{if(!busy&&game.status==='won'){index=(index+1)%levels.length;start();}};
start(saved?.state);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?v=0.3.0',{updateViaCache:'none'}).catch(()=>{});
