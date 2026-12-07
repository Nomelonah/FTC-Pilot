const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Finite, compositor-only celebration. Never blocks the result controls.
export function victoryHero(winner,players=[]){
 const side=['red','blue'].includes(winner)?winner:'tie';
 const winners=players.filter(p=>side==='tie'||p.alliance===side);
 const particles=Array.from({length:48},(_,i)=>{
  const angle=i*2.39996323,reach=125+(i%7)*31;
  return '<i style="--dx:'+Math.round(Math.cos(angle)*reach)+'px;--dy:'+Math.round(Math.sin(angle)*reach)+'px;--spin:'+(i*73)+'deg;--delay:'+(180+(i%6)*45)+'ms;--tone:'+(i%3===0?'#ffe6a2':'var(--victory-color)')+'"></i>';
 }).join('');
 return '<section class="victory-stage '+side+'" aria-label="比赛结果"><div class="victory-fx" aria-hidden="true"><div class="victory-ring"></div><div class="victory-ring second"></div><div class="victory-rays"></div>'+particles+'</div><div class="victory-content"><div class="victory-kicker">FTC PILOT · '+(side==='tie'?'HONORS SHARED':'ALLIANCE CHAMPIONS')+'</div><div class="victory-emblem" aria-hidden="true">'+(side==='tie'?'＝':'★')+'</div><h2>'+(side==='tie'?'双方战平':side==='red'?'红方获胜':'蓝方获胜')+'</h2><div class="victory-word">'+(side==='tie'?'DRAW':'VICTORY')+'</div><div class="victory-roster">'+winners.map(p=>'<div class="victory-player">'+(p.avatar&&/^(?:data:image\/png;base64,|\/account\/avatar\/[a-f0-9]{32}\?v=\d+$)/.test(p.avatar)?'<img alt="玩家头像" class="player-avatar" src="'+escape(p.avatar)+'">':'<span class="player-avatar fallback">'+escape(p.name?.[0]?.toUpperCase()||'★')+'</span>')+'<div><small>TEAM '+escape(p.team)+'</small><strong>'+escape(p.name||'DRIVER')+'</strong></div></div>').join('')+'</div></div></section>';
}
