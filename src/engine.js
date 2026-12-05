import {blocked,obstacle,createTerrain,damageTerrain} from './terrain.js?v=0.4.0';
import {matches,adjacent,legalMove,specialSwap,planMatches,expandSpecials,area} from './rules.js?v=0.4.0';
export {matches,adjacent,legalMove} from './rules.js?v=0.4.0';

export class Game {
  constructor(level,seed=Date.now(),saved=null) {
    this.level={...level}; this.w=level.width;this.h=level.height;
    if(!Number.isInteger(this.w)||!Number.isInteger(this.h)||this.w<3||this.h<3||!Number.isInteger(level.colors)||level.colors<3||level.colors>6) throw Error("Invalid level");
    this.seed=seed>>>0;this.nextId=1;this.score=0;this.moves=level.moves;this.board=[];this.terrain=createTerrain(level);this.collected=Array(level.colors).fill(0);this.tools={shuffle:2,hammer:3,bomb:1,...level.tools};
    if(saved) {
      this.seed=saved.seed>>>0;this.nextId=saved.nextId;this.score=saved.score;this.moves=saved.moves;this.board=saved.board.map(t=>t&&{...t});
      if(saved.terrain)this.terrain=saved.terrain.map(t=>t&&{...t});
      this.collected=this.collected.map((_,i)=>Math.max(0,Number(saved.collected?.[i])||0));
      for(const key of Object.keys(this.tools))if(Number.isInteger(saved.tools?.[key]))this.tools[key]=Math.max(0,saved.tools[key]);
    } else this.generate();
  }
  random(n) { this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return Math.floor(this.seed/4294967296*n); }
  tile(color=this.random(this.level.colors)) {return {id:this.nextId++,color};}
  generate() {
    for(let attempt=0;attempt<500;attempt++){
      const board=[];
      for(let i=0;i<this.w*this.h;i++){
        if(blocked(this.terrain[i])){board.push(null);continue;}
        const allowed=Array.from({length:this.level.colors},(_,c)=>c).filter(c=>!(i%this.w>=2&&board[i-1]?.color===c&&board[i-2]?.color===c)&&!(i>=2*this.w&&board[i-this.w]?.color===c&&board[i-2*this.w]?.color===c));
        board.push(this.tile(allowed[this.random(allowed.length)]));
      }
      if(legalMove(board,this.w,this.h)){this.board=board;return;}
    }
    throw Error("Could not generate playable board");
  }
  get status(){return this.score>=this.level.target&&(this.level.collect||[]).every(g=>this.collected[g.color]>=g.target)&&!this.terrain.some(obstacle)?"won":this.moves<=0?"lost":"playing";}
  hint(){return this.status==="playing"?legalMove(this.board,this.w,this.h):null;}
  snapshot(){return {seed:this.seed,nextId:this.nextId,score:this.score,moves:this.moves,collected:[...this.collected],tools:{...this.tools},terrain:this.terrain.map(t=>t&&{...t}),board:this.board.map(t=>t&&{...t})};}
  // Randomized constructive permutation: reject immediate matches during placement.
  shuffle(){
    for(let attempt=0;attempt<300;attempt++){
      const remaining=this.board.filter(Boolean),board=[];
      for(let i=0;i<this.board.length;i++){
        if(blocked(this.terrain[i])){board.push(null);continue;}
        const allowed=remaining.map((tile,j)=>({tile,j})).filter(({tile})=>{
          if(tile.type==='rainbow')return true;
          const same=t=>t&&t.type!=='rainbow'&&t.color===tile.color;
          return !(i%this.w>=2&&same(board[i-1])&&same(board[i-2]))&&!(i>=2*this.w&&same(board[i-this.w])&&same(board[i-2*this.w]));
        });
        if(!allowed.length)break;
        const {j}=allowed[this.random(allowed.length)];board.push(remaining.splice(j,1)[0]);
      }
      if(board.length===this.board.length&&legalMove(board,this.w,this.h)&&board.some((t,i)=>t?.id!==this.board[i]?.id)){this.board=board;return true;}
    }
    return false;
  }
  event(type,extra={}){return {type,...extra,...this.snapshot()};}
  move(a,b){
    const events=[];
    if(this.status!=='playing'||!adjacent(a,b,this.w,this.h)||!this.board[a]||!this.board[b])return {accepted:false,events};
    const swap=()=>{[this.board[a],this.board[b]]=[this.board[b],this.board[a]];};
    swap();events.push(this.event('swap'));
    const direct=specialSwap(this.board[a],this.board[b]);
    const plan=direct?{hit:[a,b,...matches(this.board,this.w,this.h)],created:[]}:planMatches(this.board,this.w,this.h,[b,a]);
    const targets={};
    if(direct){
      const both=this.board[a].type==='rainbow'&&this.board[b].type==='rainbow';
      if(this.board[a].type==='rainbow')targets[a]=both?'all':this.board[b].color;
      if(this.board[b].type==='rainbow')targets[b]=both?'all':this.board[a].color;
    }
    if(!plan.hit.length){swap();events.push(this.event('undo'));return {accepted:false,events};}
    this.moves--;this.resolve(plan,events,targets);
    return {accepted:true,events};
  }
  useTool(name,index){
    const events=[];
    if(this.status!=='playing'||!Object.hasOwn(this.tools,name)||this.tools[name]<=0)return {accepted:false,events};
    if(name==='shuffle'){
      const seed=this.seed;
      if(!this.shuffle()){this.seed=seed;return {accepted:false,events};}
      this.tools[name]--;events.push(this.event('shuffle'));return {accepted:true,events};
    }
    if(!Number.isInteger(index)||(!this.board[index]&&!obstacle(this.terrain[index]))||!['hammer','bomb'].includes(name))return {accepted:false,events};
    this.tools[name]--;
    this.resolve({hit:name==='bomb'?area(index,this.w,this.h):[index],created:[]},events);
    return {accepted:true,events};
  }
  resolve(plan,events,targets={}){
    let combo=0;
    while(plan.hit.length){
      combo++;
      const {hit,triggered}=expandSpecials(this.board,this.w,this.h,plan.hit,plan.created.map(c=>c.index),targets,i=>obstacle(this.terrain[i]));
      const damaged=damageTerrain(this.terrain,this.w,this.h,hit,plan.created.map(c=>c.index));
      let removed=0;
      for(const i of hit){const tile=this.board[i];if(!tile)continue;if(tile.type!=='rainbow')this.collected[tile.color]++;this.board[i]=null;removed++;}
      for(const {index,type} of plan.created)this.board[index]={...this.board[index],type};
      const points=(removed*10+damaged.length*10)*combo;this.score+=points;
      events.push(this.event('clear',{points,combo,created:plan.created,triggered,damaged}));
      for(let x=0;x<this.w;x++){
        let write=this.h-1;
        for(let y=this.h-1;y>=0;y--){
          const i=y*this.w+x;
          if(blocked(this.terrain[i])){write=y-1;continue;}
          if(this.board[i]){const dest=write*this.w+x,tile=this.board[i];this.board[i]=null;this.board[dest]=tile;write--;}
        }
      }
      events.push(this.event('fall'));
      for(let i=0;i<this.board.length;i++)if(!this.board[i]&&!blocked(this.terrain[i]))this.board[i]=this.tile();
      events.push(this.event('spawn'));plan=planMatches(this.board,this.w,this.h);targets={};
      if(combo>=100&&plan.hit.length){this.generate();events.push(this.event('shuffle'));break;}
    }
    if(this.status==='playing'&&!this.hint()){if(!this.shuffle())this.generate();events.push(this.event('shuffle'));}
  }
}
