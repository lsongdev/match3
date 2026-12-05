// Terrain belongs to cells, not moving gems.
export const blocked = cell => cell?.type==='hole'||cell?.type==='crate'||cell?.type==='stone';
export const obstacle = cell => !!cell&&cell.type!=='hole';
export function createTerrain(level){
  const n=level.width*level.height;
  if(!level.layout)return Array(n).fill(null);
  if(level.layout.length!==level.height||level.layout.some(row=>row.length!==level.width))throw Error('Invalid layout dimensions');
  const legend={'.':null,'#':{type:'hole'},'i':{type:'ice',hp:1},'I':{type:'ice',hp:2},'c':{type:'crate',hp:1},'C':{type:'crate',hp:2},'s':{type:'stone',hp:2}};
  return level.layout.flatMap(row=>[...row].map(ch=>{
    if(!Object.hasOwn(legend,ch))throw Error('Invalid terrain symbol: '+ch);
    return legend[ch]?{...legend[ch]}:null;
  }));
}
export function damageTerrain(terrain,w,h,hit,anchors=[]){
  const damaged=new Set([...hit,...anchors].filter(i=>obstacle(terrain[i])));
  for(const i of hit){
    if(blocked(terrain[i]))continue;
    for(const j of [i-1,i+1,i-w,i+w]){
      if(j>=0&&j<w*h&&Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))===1&&terrain[j]?.type==='crate')damaged.add(j);
    }
  }
  const changes=[];
  for(const i of damaged){
    const cell=terrain[i],hp=cell.hp-1;
    terrain[i]=hp>0?{...cell,hp}:null;
    changes.push({index:i,type:cell.type,hp});
  }
  return changes;
}
