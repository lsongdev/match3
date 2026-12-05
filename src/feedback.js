// Presentation only: keep feedback and first-use help outside the game engine.
export function describeCell(tile,terrain){
  const gems={
    row:'Row gem · Clears the entire row when activated.',
    column:'Column gem · Clears the entire column when activated.',
    bomb:'Bomb gem · Clears the surrounding 3×3 area.',
    rainbow:'Rainbow gem · Swap with any gem to clear its color.',
  };
  const cells={
    ice:'Ice · Match on this cell to break a layer.',
    crate:'Crate · Match beside it or hit it with a tool.',
    stone:'Stone · Needs direct hits from tools or special blasts.',
    hole:'Hole · A permanent gap in the board.',
  };
  return [
    ...(gems[tile?.type]?[{key:'gem:'+tile.type,text:gems[tile.type]}]:[]),
    ...(cells[terrain?.type]?[{key:'terrain:'+terrain.type,text:cells[terrain.type]}]:[]),
  ];
}
export function clearFeedback(event){
  const combo=event.combo||1;
  const label=combo>=5?'Incredible!':combo===4?'Amazing!':combo===3?'Fantastic!':combo===2?'Sweet!':event.triggered?.length?'Boom!':event.created?.length?'Power gem!':event.damaged?.length?'Breakthrough!':'Nice!';
  return {label,points:'+'+event.points.toLocaleString(),detail:combo>1?'COMBO ×'+combo:event.created?.length?'POWER GEM':event.triggered?.length?'CHAIN REACTION':event.damaged?.length?'OBSTACLE HIT':'MATCH',kind:combo>1?'combo':'score'};
}
export function createFeedback({message,burst,tip,result,storage,animate=true}){
  let seen=new Set(),burstTimer,tipTimer,animation;
  try{const value=JSON.parse(storage.getItem('match3.tips.v1'));if(Array.isArray(value))seen=new Set(value.filter(v=>typeof v==='string'));}catch{}
  function status(text,kind='info'){message.textContent=text;message.dataset.kind=kind;}
  function hideBurst(){clearTimeout(burstTimer);animation?.cancel();burst.hidden=true;}
  function celebrate({label,points='',detail='',kind='score'}){
    hideBurst();burst.dataset.kind=kind;
    burst.querySelector('[data-label]').textContent=label;
    burst.querySelector('[data-points]').textContent=points;
    burst.querySelector('[data-detail]').textContent=detail;
    burst.hidden=false;
    if(animate&&typeof burst.animate==='function')animation=burst.animate([{opacity:0,transform:'translateY(12px) scale(.8)'},{opacity:1,transform:'translateY(0) scale(1.08)',offset:.18},{opacity:1,transform:'translateY(0) scale(1)',offset:.75},{opacity:0,transform:'translateY(-18px) scale(.98)'}],{duration:1100,fill:'forwards',easing:'ease-out'});
    burstTimer=setTimeout(hideBurst,1100);
  }
  function hideTip(){clearTimeout(tipTimer);tip.hidden=true;}
  function explain(entries){
    const fresh=entries.filter(item=>!seen.has(item.key));if(!fresh.length)return false;
    for(const entry of fresh)seen.add(entry.key);
    try{storage.setItem('match3.tips.v1',JSON.stringify([...seen]));}catch{}
    clearTimeout(tipTimer);tip.textContent=fresh.map(item=>item.text).join('  ·  ');tip.hidden=false;
    tipTimer=setTimeout(hideTip,4500);return true;
  }
  function reset(){hideBurst();hideTip();result.hidden=true;}
  function finish({won,last,score,moves}){
    hideBurst();hideTip();result.dataset.kind=won?'won':'lost';
    result.querySelector('[data-result-icon]').textContent=won?'★':'↻';
    result.querySelector('[data-result-title]').textContent=won?(last?'All levels complete!':'Level complete!'):'Out of moves';
    result.querySelector('[data-result-meta]').textContent=won?'Score '+score.toLocaleString()+' · '+moves+' moves left':'Score '+score.toLocaleString()+' · Give it another try!';
    result.querySelector('[data-result-next]').hidden=!won;
    result.querySelector('[data-result-next]').textContent=last?'Play again →':'Next level →';
    result.querySelector('[data-result-retry]').textContent=won?'Replay':'Try again';
    status(won?'Well played!':'So close!',''+(won?'win':'warn'));
    result.hidden=false;
    (won?result.querySelector('[data-result-next]'):result.querySelector('[data-result-retry]')).focus({preventScroll:true});
  }
  return {status,celebrate,explain,hideTip,reset,finish};
}
