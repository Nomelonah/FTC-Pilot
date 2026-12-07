import {randomBytes} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {Simulation} from './public/simulation.js';
import {TeamMatch} from './public/team-match.js';
import {sanitizeAutoRoute} from './online-route.mjs';
import {snapshotPosition,sendRealtime} from './online-performance.mjs';
export function onlineServer(server,accounts){
 const rooms=new Map(),clients=new Map();
 const metrics={ticks:0,tickMs:0,maxTickMs:0,snapshotBytes:0,droppedSnapshots:0};
 const wss=new WebSocketServer({server,path:'/online',maxPayload:65536,verifyClient:({req})=>(process.env.FTC_PUBLIC_ORIGIN||'http://'+req.headers.host).split(',').map(v=>v.trim()).includes(req.headers.origin)&&!!accounts.user(req)});
 const sendRaw=(ws,data)=>{if(ws.readyState!==1||ws.bufferedAmount>=512000)return false;ws.send(data);return true;};
 const send=(ws,data)=>sendRaw(ws,JSON.stringify(data));
 const view=r=>({id:r.id,host:r.host,mode:r.mode,damage:r.damage,difficulty:r.difficulty,status:r.game?'playing':'lobby',slots:r.slots.map(a=>a&&({...a,autoName:r.autos.get(a.id)?.name||'内置 AI 自动',autoCustom:r.autos.has(a.id)}))});
 const broadcast=()=>{for(const ws of clients.values())send(ws,{type:'lobby',rooms:[...rooms.values()].map(view),room:ws.room?view(rooms.get(ws.room)):null});};
 const leave=ws=>{const r=rooms.get(ws.room);ws.room=null;if(!r)return;if(r.game){const a=r.game.actors.find(a=>a.id===ws.uid);if(a)a.ai=true;}else r.slots=r.slots.map(a=>a?.id===ws.uid?null:a);
  r.autos.delete(ws.uid);const humans=[...clients.values()].filter(c=>c!==ws&&c.room===r.id);if(!humans.length){r.game?.dispose();rooms.delete(r.id);}else if(r.host===ws.uid)r.host=humans[0].uid;broadcast();};
 wss.on('connection',(ws,req)=>{
  const user=accounts.user(req);if(clients.has(user.id)){ws.close(1008,'账号已在另一窗口连接');return;}ws.uid=user.id;clients.set(user.id,ws);ws.inputs={};ws.lastInput=0;ws.alive=true;ws.on('pong',()=>ws.alive=true);
  send(ws,{type:'me',user:accounts.public(user)});broadcast();
  ws.on('message',raw=>{try{
   if(!accounts.user(req))throw Error('登录已过期，请重新登录');
   const now=Date.now();if(now-(ws.rateAt||0)>1000){ws.rateAt=now;ws.rate=0;}if(++ws.rate>80)throw Error('消息过于频繁');
   const m=JSON.parse(raw),r=rooms.get(ws.room);
   if(m.type==='ping'){if(Number.isFinite(m.at))send(ws,{type:'pong',at:m.at});return;}
   if(m.type==='input'){if(r?.game){ws.inputs=m.controls||{};ws.lastInput=now;}return;}
   if(m.type==='leave'){leave(ws);return;}
   if(m.type==='create'){
    if(ws.room)throw Error('请先退出当前房间');if(rooms.size>=8)throw Error('服务器房间已满');
    const mode=m.mode==='1v1'?'1v1':'2v2',id=randomBytes(3).toString('hex').toUpperCase(),n=mode==='1v1'?2:4;
    const room={id,host:user.id,mode,damage:!!m.damage,difficulty:['easy','normal','hard'].includes(m.difficulty)?m.difficulty:'normal',slots:Array(n).fill(null),autos:new Map()};
    room.slots[0]={id:user.id,name:user.siteName||user.name,team:user.team,avatar:user.avatar,role:user.role,alliance:'red',ready:false,ai:false};rooms.set(id,room);ws.room=id;
   }else if(m.type==='join'){
    if(ws.room)throw Error('请先退出当前房间');const room=rooms.get(String(m.id));if(!room||room.game)throw Error('房间不可加入');const index=room.slots.findIndex(a=>!a);if(index<0)throw Error('房间已满');room.slots[index]={id:user.id,name:user.siteName||user.name,team:user.team,avatar:user.avatar,role:user.role,alliance:index%2?'blue':'red',ready:false,ai:false};ws.room=room.id;
   }else{
    if(!r)throw Error('请先进入房间');if(r.game)throw Error('比赛进行中');
    const own=r.slots.find(a=>a?.id===user.id);
    if(m.type==='ready'){if(own)own.ready=!own.ready;}
    else if(m.type==='auto'){
     const i=Number(m.index),slot=r.slots[i];if(!Number.isInteger(i)||!slot)throw Error('自动路线位置无效');
     if(slot.ai?r.host!==user.id:slot.id!==user.id)throw Error(slot.ai?'只有房主能设置 AI 自动':'只能设置自己的自动路线');
     const route=sanitizeAutoRoute(m.route);if(route)r.autos.set(slot.id,route);else r.autos.delete(slot.id);
     for(const a of r.slots)if(a&&!a.ai)a.ready=false;
    }
    else if(m.type==='seat'){const i=Number(m.index);if(!Number.isInteger(i)||i<0||i>=r.slots.length||r.slots[i])throw Error('位置不可用');r.slots[r.slots.indexOf(own)]=null;r.slots[i]={...own,alliance:i%2?'blue':'red',ready:false};}
    else{
     if(r.host!==user.id)throw Error('只有房主可以操作');
     if(m.type==='ai'){const i=Number(m.index);if(!Number.isInteger(i)||i<0||i>=r.slots.length||r.slots[i]&&!r.slots[i].ai)throw Error('不能替换真人');if(r.slots[i]){r.autos.delete(r.slots[i].id);r.slots[i]=null;}else r.slots[i]={id:'ai-'+randomBytes(6).toString('hex'),name:'AI',team:'AI-'+(i+1),avatar:'',role:'bot',alliance:i%2?'blue':'red',ai:true,ready:true};for(const a of r.slots)if(a&&!a.ai)a.ready=false;}
     else if(m.type==='start'){
      if(r.mode==='1v1'&&r.slots.filter(Boolean).length===1&&r.slots.find(Boolean)?.ready){const i=r.slots.findIndex(a=>!a);r.slots[i]={id:'ai-'+randomBytes(6).toString('hex'),name:'AI',team:'AI-'+(i+1),avatar:'',role:'bot',alliance:i%2?'blue':'red',ai:true,ready:true};}
      if(r.slots.some(a=>!a||!a.ready))throw Error('请补齐位置，所有真人准备后再开始');
      r.sim=new Simulation();r.sim.reset('red');r.game=new TeamMatch(r.sim,r.slots.map(a=>({...a,autoRoute:r.autos.get(a.id)||null})),r.difficulty,r.damage);r.matchId=randomBytes(12).toString('hex');r.ballIds=new WeakMap();r.nextBall=1;r.done=false;
     }
     else throw Error('未知操作');
    }
   }broadcast();
  }catch(e){send(ws,{type:'error',error:e.message});}});
  ws.on('close',()=>{leave(ws);clients.delete(user.id);});ws.on('error',()=>{});
 });
 let frame=0,lastTick=performance.now();
 const timer=setInterval(()=>{
  const started=performance.now(),now=started,elapsed=Math.min(.1,(now-lastTick)/1000);lastTick=now;
  for(const r of rooms.values()){if(!r.game)continue;const g=r.game,inputs={};
   for(const ws of clients.values())if(ws.room===r.id&&Date.now()-ws.lastInput<300)inputs[ws.uid]=ws.inputs;
   try{
    r.acc=(r.acc||0)+elapsed;while(r.acc>=1/120&&!g.final){g.before(1/120,inputs);r.sim.step(1/120);g.after(1/120);r.acc-=1/120;}
    if(g.final&&!r.done){accounts.record(r.matchId,r.slots,g.final,r.mode);r.done=true;}
    if(frame%3===0||g.final){
     const data={type:'snapshot',matchId:r.matchId,phase:g.phase,remaining:g.remaining,mode:r.mode,actors:g.actors.map(a=>({id:a.id,team:a.team,name:a.name,avatar:a.avatar,alliance:a.alliance,ai:!!a.ai,robot:snapshotPosition(a.robot),held:a.held,stock:a.stock})),balls:r.sim.balls.map(b=>{if(!r.ballIds.has(b))r.ballIds.set(b,r.nextBall++);return {id:r.ballIds.get(b),kind:b.kind,p:snapshotPosition(b.body.position)};}),hives:r.sim.hives.map(h=>({color:h.color,angle:h.angle,side:h.side,tips:h.tips})),scores:g.final?.scores||g.scores(),final:g.final};
     // Avatars can be tens of KB. Send them once per player and match, and
     // again for the result screen, rather than in every 20 Hz snapshot.
     let full;
     const lean=JSON.stringify({...data,actors:data.actors.map(({avatar,...actor})=>actor)});
     for(const ws of clients.values())if(ws.room===r.id){
      const initial=ws.lastSnapshotMatchId!==r.matchId;
      const payload=initial||g.final?(full??=JSON.stringify(data)):lean;
      // Only disposable movement snapshots may be dropped; deliver initial/final state reliably.
      const sent=initial||g.final?sendRaw(ws,payload):sendRealtime(ws,payload);
      if(sent){metrics.snapshotBytes+=Buffer.byteLength(payload);if(initial)ws.lastSnapshotMatchId=r.matchId;}else metrics.droppedSnapshots++;
     }
    }
    if(g.final){g.dispose();r.game=null;r.slots=r.slots.map(a=>a&&!a.ai&&!clients.has(a.id)?null:a);for(const a of r.slots)if(a&&!a.ai)a.ready=false;broadcast();}
   }catch(e){for(const ws of clients.values())if(ws.room===r.id)send(ws,{type:'error',error:'比赛已停止，请重新准备'});g.dispose();r.game=null;for(const a of r.slots)if(a&&!a.ai)a.ready=false;console.error('Match failed',e);broadcast();}
  }frame++;metrics.ticks++;const cost=performance.now()-started;metrics.tickMs+=cost;metrics.maxTickMs=Math.max(metrics.maxTickMs,cost);
 },1000/60);timer.unref();
 const heartbeat=setInterval(()=>{for(const ws of clients.values()){if(!ws.alive){ws.terminate();continue;}ws.alive=false;ws.ping();}},15000);heartbeat.unref();
 return {rooms,stats(){return {activeRooms:[...rooms.values()].filter(r=>r.game).length,clients:clients.size,averageTickMs:Number((metrics.tickMs/Math.max(1,metrics.ticks)).toFixed(2)),maxTickMs:Number(metrics.maxTickMs.toFixed(2)),snapshotBytes:metrics.snapshotBytes,droppedSnapshots:metrics.droppedSnapshots};},close(){clearInterval(timer);clearInterval(heartbeat);for(const ws of clients.values())ws.terminate();wss.close();}};
}
