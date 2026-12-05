// Presentation only: keep feedback and contextual help outside the game engine.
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
export function createFeedback({message,burst,result,animate=true}){
  let burstTimer,animation,messageTimer;
  let context='';
  function status(text,kind='info'){clearTimeout(messageTimer);context=text;message.textContent=text;message.dataset.kind=kind;}
  function notice(text,duration=1800){clearTimeout(messageTimer);message.textContent=text;message.dataset.kind='info';messageTimer=setTimeout(()=>{message.textContent=context;},duration);}
  function hideBurst(){clearTimeout(burstTimer);animation?.cancel();animation=null;burst.hidden=true;burst.parentElement?.classList.remove('celebrating');}
  function celebrate({label,points='',detail='',kind='score'}){
    hideBurst();burst.dataset.kind=kind;
    burst.querySelector('[data-label]').textContent=label;
    burst.querySelector('[data-points]').textContent=points;
    burst.querySelector('[data-detail]').textContent=detail;
    burst.hidden=false;burst.parentElement?.classList.add('celebrating');
    if(animate&&typeof burst.animate==='function')animation=burst.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.78},{opacity:0}],{duration:950,fill:'forwards',easing:'ease-out'});
    burstTimer=setTimeout(hideBurst,950);
  }
  function explain(entries){
    if(!entries.length){status('');return false;}
    status(entries.map(item=>item.text).join('  ·  '));
    return true;
  }
  function reset(){hideBurst();status('');result.hidden=true;}
  function finish({won,last,score,moves}){
    hideBurst();result.dataset.kind=won?'won':'lost';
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
  return {status,notice,celebrate,explain,reset,finish};
}
