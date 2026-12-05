const palette = [
  ['#f9858b','#b83250'], ['#ffda78','#c87a20'], ['#77d6a2','#258259'],
  ['#78c9fc','#3268c5'], ['#c5a3f9','#7751b5'], ['#ffaf77','#d35c29'],
];
const duration = { swap:110, undo:110, clear:150, fall:160, spawn:170, shuffle:220 };
const ease = t => 1-(1-t)**3;
export class Renderer {
  constructor(canvas,w,h){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.w=w;this.h=h;
    this.board=[];this.terrain=[];this.selected=null;this.hint=[];this.motion=null;
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.resize();
  }
  resize(){
    const r=this.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,3);
    this.canvas.width=Math.max(1,Math.round(r.width*d));this.canvas.height=Math.max(1,Math.round(r.height*d));this.draw();
  }
  dispose(){this.observer.disconnect();}
  cell(i){return {x:i%this.w,y:Math.floor(i/this.w)};}
  pick(x,y){
    const r=this.canvas.getBoundingClientRect();
    const cx=Math.floor((x-r.left)/r.width*this.w),cy=Math.floor((y-r.top)/r.height*this.h);
    return cx>=0&&cy>=0&&cx<this.w&&cy<this.h?cy*this.w+cx:null;
  }
  setBoard(board,terrain=this.terrain){this.board=board;this.terrain=terrain;this.draw();}
  select(i){this.selected=i;this.hint=[];this.draw();}
  showHint(hint){this.hint=hint||[];this.draw();}
  play(event){
    const old=new Map(this.board.flatMap((tile,i)=>tile?[[tile.id,{tile,...this.cell(i)}]]:[]));
    const next=new Map(event.board.flatMap((tile,i)=>tile?[[tile.id,{tile,...this.cell(i)}]]:[]));
    const motions=[];
    for(const [id,p] of next){
      const from=old.get(id)||{...p,y:event.type==='spawn'&&!this.terrain.some(t=>t&&t.type!=='ice')?p.y-this.h:p.y,opacity:0};
      motions.push({tile:p.tile,from,to:p,vanish:false});
    }
    for(const [id,p] of old)if(!next.has(id))motions.push({tile:p.tile,from:p,to:p,vanish:true});
    this.selected=null;this.hint=[];
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    return new Promise(resolve=>{
      let start;
      const frame=now=>{
        start??=now;const t=reduced?1:Math.min(1,(now-start)/(duration[event.type]||120));
        this.motion={motions,t,type:event.type};this.draw();
        if(t<1)requestAnimationFrame(frame);
        else{this.motion=null;this.board=event.board;this.terrain=event.terrain;this.draw();resolve();}
      };
      requestAnimationFrame(frame);
    });
  }
  draw(){
    const {ctx:c,canvas}=this,sx=canvas.width/this.w,sy=canvas.height/this.h;
    c.setTransform(sx,0,0,sy,0,0);c.clearRect(0,0,this.w,this.h);
    for(let i=0;i<this.w*this.h;i++){
      if(this.terrain[i]?.type==='hole'){
        if(this.selected===i){const {x,y}=this.cell(i);c.strokeStyle='#fff5b4';c.lineWidth=.045;c.beginPath();c.roundRect(x+.035,y+.035,.93,.93,.13);c.stroke();}
        continue;
      }
      const {x,y}=this.cell(i);c.fillStyle=(x+y)%2?'#253451':'#2c3d5b';
      c.beginPath();c.roundRect(x+.035,y+.035,.93,.93,.13);c.fill();
      if(this.selected===i||this.hint.includes(i)){c.strokeStyle=this.selected===i?'#fff5b4':'#83eac1';c.lineWidth=.045;c.stroke();}
    }
    if(this.motion){
      const {motions,t,type}=this.motion,k=ease(t);
      for(const m of motions){
        const x=m.from.x+(m.to.x-m.from.x)*k,y=m.from.y+(m.to.y-m.from.y)*k;
        this.gem(m.tile,x,y,m.vanish?1-t*.65:1,m.vanish?1-t:(m.from.opacity===0?t:1));
        if(m.vanish&&type==='clear')for(let j=0;j<7;j++){
          const a=j*Math.PI*2/7,r=.14+t*.55;c.globalAlpha=(1-t)*.9;c.fillStyle=palette[m.tile.color][0];c.beginPath();c.arc(x+.5+Math.cos(a)*r,y+.5+Math.sin(a)*r,.045*(1-t),0,Math.PI*2);c.fill();
        }
      }
      c.globalAlpha=1;
    }else this.board.forEach((tile,i)=>{if(tile){const {x,y}=this.cell(i);this.gem(tile,x,y);}});
    this.terrain.forEach((cell,i)=>{
      if(!cell||cell.type==='hole')return;
      const {x,y}=this.cell(i);this.drawTerrain(cell,x,y);
    });
    if(this.selected!==null&&this.terrain[this.selected]&&this.terrain[this.selected].type!=='hole'){
      const {x,y}=this.cell(this.selected);c.strokeStyle='#fff5b4';c.lineWidth=.045;c.beginPath();c.roundRect(x+.035,y+.035,.93,.93,.13);c.stroke();
    }
  }
  drawTerrain(cell,x,y){
    const c=this.ctx;c.save();c.translate(x+.5,y+.5);
    c.beginPath();c.roundRect(-.42,-.42,.84,.84,.12);
    if(cell.type==='ice'){
      c.fillStyle=cell.hp>1?'#99e3ff66':'#99e3ff2b';c.fill();
      c.strokeStyle='#c2f2ff';c.lineWidth=.045;c.stroke();
      c.beginPath();c.moveTo(-.37,-.08);c.lineTo(-.16,-.21);c.lineTo(-.23,-.38);
      c.moveTo(.37,.08);c.lineTo(.18,.22);c.lineTo(.29,.38);c.stroke();
    }else if(cell.type==='crate'){
      c.fillStyle=cell.hp>1?'#8f572b':'#b77a43';c.fill();c.strokeStyle='#e6b879';c.lineWidth=.065;c.stroke();
      c.beginPath();c.moveTo(-.32,-.32);c.lineTo(.32,.32);c.moveTo(.32,-.32);c.lineTo(-.32,.32);c.stroke();
    }else{
      c.fillStyle=cell.hp>1?'#687386':'#8c98a9';c.fill();c.strokeStyle='#b9c3d2';c.lineWidth=.035;c.stroke();
      c.beginPath();c.moveTo(-.3,-.13);c.lineTo(-.04,-.23);c.lineTo(.18,-.08);c.lineTo(.08,.14);c.lineTo(.29,.27);c.stroke();
    }
    c.restore();
  }
  gem(tile,x,y,scale=1,opacity=1){
    const {color,type}=tile;
    const c=this.ctx,[light,dark]=palette[color];
    c.save();c.globalAlpha=opacity;c.translate(x+.5,y+.5);c.scale(scale,scale);
    const shape=()=>{
      c.beginPath();
      if(color===0)c.roundRect(-.34,-.34,.68,.68,.18);
      else if(color===1)c.arc(0,0,.35,0,Math.PI*2);
      else{
        const n=[0,0,6,5,4,3][color];
        for(let j=0;j<n;j++){const a=j*Math.PI*2/n-Math.PI/2;const px=Math.cos(a)*.39,py=Math.sin(a)*.39;j?c.lineTo(px,py):c.moveTo(px,py);}
        c.closePath();
      }
    };
    c.translate(0,.055);shape();c.fillStyle=dark;c.fill();c.translate(0,-.055);
    shape();const g=c.createLinearGradient(-.2,-.4,.2,.4);g.addColorStop(0,light);g.addColorStop(1,dark);c.fillStyle=g;c.fill();
    c.strokeStyle=light;c.lineWidth=.025;c.stroke();
    c.beginPath();c.ellipse(-.11,-.16,.13,.055,-.35,0,Math.PI*2);c.fillStyle='#ffffff88';c.fill();
    if(type){
      c.strokeStyle='#fff';c.fillStyle='#fff';c.lineWidth=.065;c.lineCap='round';
      c.beginPath();
      if(type==='row'){c.moveTo(-.22,0);c.lineTo(.22,0);c.stroke();}
      if(type==='column'){c.moveTo(0,-.22);c.lineTo(0,.22);c.stroke();}
      if(type==='bomb'){c.arc(0,0,.15,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(.08,-.1);c.lineTo(.2,-.23);c.stroke();}
      if(type==='rainbow'){
        c.beginPath();c.arc(0,0,.26,0,Math.PI*2);c.fillStyle='#16213a';c.fill();
        palette.forEach(([light],i)=>{c.fillStyle=light;c.beginPath();c.arc(Math.cos(i*Math.PI/3)*.14,Math.sin(i*Math.PI/3)*.14,.075,0,Math.PI*2);c.fill();});
      }
    }
    c.restore();
  }
}
