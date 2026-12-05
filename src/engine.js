export function matches(board,w,h) {
  const found=new Set();
  for(const [lines,len,index] of [[h,w,(a,b)=>a*w+b],[w,h,(a,b)=>b*w+a]]) {
    for(let a=0;a<lines;a++) for(let b=0;b<len;) {
      const t=board[index(a,b)]; let end=b+1;
      while(t && end<len && board[index(a,end)]?.color===t.color) end++;
      if(t && end-b>=3) for(let j=b;j<end;j++) found.add(index(a,j));
      b=end;
    }
  }
  return [...found].sort((a,b)=>a-b);
}

export function adjacent(a,b,w,h) {
  return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<w*h&&b<w*h&&Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w))===1;
}

export function legalMove(board,w,h) {
  for(let a=0;a<board.length;a++) for(const b of [a+1,a+w]) {
    if(!adjacent(a,b,w,h)||board[a]?.color===board[b]?.color) continue;
    const copy=board.slice(); [copy[a],copy[b]]=[copy[b],copy[a]];
    if(matches(copy,w,h).length) return [a,b];
  }
  return null;
}

export class Game {
  constructor(level,seed=Date.now(),saved=null) {
    this.level={...level}; this.w=level.width;this.h=level.height;
    if(!Number.isInteger(this.w)||!Number.isInteger(this.h)||this.w<3||this.h<3||!Number.isInteger(level.colors)||level.colors<3||level.colors>6) throw Error("Invalid level");
    this.seed=seed>>>0;this.nextId=1;this.score=0;this.moves=level.moves;this.board=[];
    if(saved) {
      this.seed=saved.seed>>>0;this.nextId=saved.nextId;this.score=saved.score;this.moves=saved.moves;this.board=saved.board.map(t=>({...t}));
    } else this.generate();
  }
  random(n) { this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return Math.floor(this.seed/4294967296*n); }
  tile(color=this.random(this.level.colors)) {return {id:this.nextId++,color};}
  generate() {
    for(let attempt=0;attempt<500;attempt++){
      const board=[];
      for(let i=0;i<this.w*this.h;i++){
        const allowed=Array.from({length:this.level.colors},(_,c)=>c).filter(c=>!(i%this.w>=2&&board[i-1].color===c&&board[i-2].color===c)&&!(i>=2*this.w&&board[i-this.w].color===c&&board[i-2*this.w].color===c));
        board.push(this.tile(allowed[this.random(allowed.length)]));
      }
      if(legalMove(board,this.w,this.h)){this.board=board;return;}
    }
    throw Error("Could not generate playable board");
  }
  get status(){return this.score>=this.level.target?"won":this.moves<=0?"lost":"playing";}
  hint(){return this.status==="playing"?legalMove(this.board,this.w,this.h):null;}
  snapshot(){return {seed:this.seed,nextId:this.nextId,score:this.score,moves:this.moves,board:this.board.map(t=>t&&{...t})};}
  move(a,b){
    const events=[];
    const emit=(type,extra={})=>events.push({type,...extra,board:this.board.map(t=>t&&{...t}),score:this.score,moves:this.moves});
    if(this.status!=="playing"||!adjacent(a,b,this.w,this.h)) return {accepted:false,events};
    const swap=()=>{[this.board[a],this.board[b]]=[this.board[b],this.board[a]];};
    swap(); let hit=matches(this.board,this.w,this.h);emit("swap");
    if(!hit.length){swap();emit("undo");return {accepted:false,events};}
    this.moves--;let combo=0;
    while(hit.length){
      combo++;
      for(const i of hit)this.board[i]=null;
      const points=hit.length*10*combo;this.score+=points;
      emit("clear",{points,combo});
      for(let x=0;x<this.w;x++){
        let write=this.h-1;
        for(let y=this.h-1;y>=0;y--){
          const i=y*this.w+x;
          if(this.board[i]){const dest=write*this.w+x;const tile=this.board[i];this.board[i]=null;this.board[dest]=tile;write--;}
        }
      }
      emit("fall");
      for(let i=0;i<this.board.length;i++)if(!this.board[i])this.board[i]=this.tile();
      emit("spawn");hit=matches(this.board,this.w,this.h);
      if(combo>=100&&hit.length){this.generate();emit("shuffle");break;}
    }
    if(this.status==="playing"&&!this.hint()){this.generate();emit("shuffle");}
    return {accepted:true,events};
  }
}
