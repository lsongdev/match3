export function runs(board,w,h) {
  const result=[];
  for(const [axis,lines,len,index] of [['row',h,w,(a,b)=>a*w+b],['column',w,h,(a,b)=>b*w+a]]) {
    for(let a=0;a<lines;a++) for(let b=0;b<len;){
      const tile=board[index(a,b)];let end=b+1;
      if(tile && tile.type!=='rainbow') while(end<len){
        const next=board[index(a,end)];
        if(!next||next.type==='rainbow'||next.color!==tile.color)break;
        end++;
      }
      if(tile&&tile.type!=='rainbow'&&end-b>=3)result.push({axis,cells:Array.from({length:end-b},(_,j)=>index(a,b+j))});
      b=end;
    }
  }
  return result;
}
export function matches(board,w,h){return [...new Set(runs(board,w,h).flatMap(r=>r.cells))].sort((a,b)=>a-b);}
export function adjacent(a,b,w,h){return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<w*h&&b<w*h&&Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w))===1;}
export function specialSwap(a,b){return !!(a&&b&&(a.type==='rainbow'||b.type==='rainbow'||(a.type&&b.type)));}
export function legalMove(board,w,h){
  for(let a=0;a<board.length;a++)for(const b of [a+1,a+w]){
    if(!adjacent(a,b,w,h)||!board[a]||!board[b])continue;
    if(specialSwap(board[a],board[b]))return [a,b];
    if(board[a].color===board[b].color)continue;
    const copy=board.slice();[copy[a],copy[b]]=[copy[b],copy[a]];
    if(matches(copy,w,h).length)return [a,b];
  }
  return null;
}
export function planMatches(board,w,h,preferred=[]){
  const groups=[];
  for(const run of runs(board,w,h)){
    const group={cells:new Set(run.cells),runs:[run]};
    for(let i=groups.length-1;i>=0;i--){
      if([...groups[i].cells].some(c=>group.cells.has(c))){
        for(const c of groups[i].cells)group.cells.add(c);
        group.runs.push(...groups[i].runs);groups.splice(i,1);
      }
    }
    groups.push(group);
  }
  const hit=new Set(),created=[];
  for(const group of groups){
    for(const c of group.cells)hit.add(c);
    const longest=group.runs.reduce((a,b)=>a.cells.length>=b.cells.length?a:b);
    const cross=group.runs.some(r=>r.axis==='row')&&group.runs.some(r=>r.axis==='column');
    const type=longest.cells.length>=5?'rainbow':cross?'bomb':longest.cells.length>=4?longest.axis:null;
    if(!type)continue;
    const intersections=[...group.cells].filter(c=>group.runs.filter(r=>r.cells.includes(c)).length>1);
    const anchor=[...preferred,...intersections,...longest.cells.slice(1),...group.cells].find(c=>group.cells.has(c)&&!board[c].type);
    if(anchor!==undefined){hit.delete(anchor);created.push({index:anchor,type});}
  }
  return {hit:[...hit],created};
}
export function area(index,w,h){
  const x=index%w,y=Math.floor(index/w),cells=[];
  for(let yy=Math.max(0,y-1);yy<=Math.min(h-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(w-1,x+1);xx++)cells.push(yy*w+xx);
  return cells;
}
export function expandSpecials(board,w,h,initial,protectedCells=[],targets={},impact=()=>false){
  const protectedSet=new Set(protectedCells),hit=new Set(),queue=[],triggered=[];
  const add=i=>{if((board[i]||impact(i))&&!protectedSet.has(i)&&!hit.has(i)){hit.add(i);queue.push(i);}};
  initial.forEach(add);
  for(let cursor=0;cursor<queue.length;cursor++){
    const i=queue[cursor],tile=board[i];if(!tile?.type)continue;
    const x=i%w,y=Math.floor(i/w);triggered.push({index:i,type:tile.type,color:tile.color});
    if(tile.type==='row')for(let j=0;j<w;j++)add(y*w+j);
    if(tile.type==='column')for(let j=0;j<h;j++)add(j*w+x);
    if(tile.type==='bomb')area(i,w,h).forEach(add);
    if(tile.type==='rainbow')for(let j=0;j<board.length;j++)if(targets[i]==='all'||board[j]?.color===(targets[i]??tile.color))add(j);
  }
  return {hit:[...hit].sort((a,b)=>a-b),triggered};
}
