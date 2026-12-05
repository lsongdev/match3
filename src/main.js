import {Game,adjacent} from './engine.js';
import {Renderer} from './renderer.js';
import {levels} from './levels.js';

const $=id=>document.getElementById(id);
const canvas=$('board'),key='match3.v1';
let saved;
try{saved=JSON.parse(localStorage.getItem(key));}catch{}
let index=Number.isInteger(saved?.index)&&levels[saved.index]?saved.index:0;
let game,renderer,busy=false,selected=null,gesture=null;
function persist(){try{localStorage.setItem(key,JSON.stringify({index,state:game.snapshot()}));}catch{}}
function hud(state=game){
  $('level').textContent=String(index+1).padStart(2,'0');
  $('score').textContent=state.score.toLocaleString();
  $('moves').textContent=state.moves;
  $('target').textContent=game.level.target.toLocaleString();
  $('progress').value=Math.min(state.score,game.level.target);$('progress').max=game.level.target;
}
function finish(){
  $('next').hidden=game.status!=='won';$('retry').hidden=game.status!=='lost';
  $('hint').disabled=game.status!=='playing';
  if(game.status==='won')$('message').textContent=index===levels.length-1?'All levels complete!':'Level complete!';
  else if(game.status==='lost')$('message').textContent='Out of moves. Try again!';
}
function start(state){
  renderer?.dispose();const level=levels[index];
  try{
    if(state&&(!Array.isArray(state.board)||state.board.length!==level.width*level.height||state.board.some(t=>!t||!Number.isInteger(t.color)||t.color<0||t.color>=level.colors)))state=null;
    game=new Game(level,Date.now(),state);
  }catch{game=new Game(level);}
  canvas.style.aspectRatio=game.w+'/'+game.h;
  renderer=new Renderer(canvas,game.w,game.h);renderer.setBoard(game.board);
  selected=null;gesture=null;busy=false;$('message').textContent='Swap adjacent gems to match three.';
  hud();finish();persist();
}
async function move(a,b){
  if(busy||game.status!=='playing')return;
  busy=true;selected=null;renderer.select(null);$('hint').disabled=true;
  $('restart').disabled=true;
  try{
    const result=game.move(a,b);persist();
    $('message').textContent=result.accepted?'Nice match!':'Try another swap.';
    for(const event of result.events){
      if(event.type==='clear')$('message').textContent=event.combo>1?'Combo ×'+event.combo+'! +'+event.points:'+'+event.points;
      if(event.type==='shuffle')$('message').textContent='New playable board!';
      hud(event);await renderer.play(event);
    }
  }finally{renderer.setBoard(game.board);busy=false;$('restart').disabled=false;hud();finish();}
}
function choose(i){
  if(i===null)return;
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
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  const threshold=canvas.getBoundingClientRect().width/game.w*.22;
  if(Math.max(Math.abs(dx),Math.abs(dy))>=threshold){
    const dest=g.i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*game.w);
    if(adjacent(g.i,dest,game.w,game.h))move(g.i,dest);
  }else choose(g.i);
});
canvas.addEventListener('pointercancel',()=>gesture=null);
$('hint').onclick=()=>{if(!busy){selected=null;renderer.select(null);renderer.showHint(game.hint());}};
$('restart').onclick=()=>{if(!busy)start();};
$('retry').onclick=()=>{if(!busy)start();};
$('next').onclick=()=>{if(!busy&&game.status==='won'){index=(index+1)%levels.length;start();}};
start(saved?.state);
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
