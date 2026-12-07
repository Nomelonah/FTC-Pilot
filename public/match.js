import {Navigator,DIFFICULTIES,findPath} from './navigation.js';
import {RouteRunner} from './autonomous.js';
import * as C from 'cannon-es';
import {HALF,FLOWERS} from './simulation.js';

// TU03 10.4/10.5. Single-player 1v1 adaptation, not an official 2v2 referee.
export const DURATIONS={AUTO:30,TRANSITION:8,TELEOP:120};
export const VALUES={tip:20,cell:2,garden:1,leave:3,park:5};
const colors=['red','blue'];
// SAT: actual oriented chassis versus loading-zone rectangle, not just its AABB.
export function overlapsZone(r,x,z,hx,hz){
 const c=Math.cos(r.yaw),s=Math.sin(r.yaw),dx=r.x-x,dz=r.z-z;
 return Math.abs(dx)<=hx+Math.abs(c)*.23+Math.abs(s)*.28
 &&Math.abs(dz)<=hz+Math.abs(s)*.23+Math.abs(c)*.28
 &&Math.abs(dx*c-dz*s)<=.23+hx*Math.abs(c)+hz*Math.abs(s)
 &&Math.abs(dx*s+dz*c)<=.28+hx*Math.abs(s)+hz*Math.abs(c);
}
export function inGarden(ball,color){const sign=color==='red'?-1:1,p=ball.body.position;
 const dx=Math.max(0,Math.abs(p.x-sign*1.537)-.292),dz=Math.max(0,Math.abs(p.z-sign*1.8)-.0255);
 return dx*dx+dz*dz<=ball.radius*ball.radius;
}
const actorKeys=['robot','robotBody','alliance','held','stock','cooldown','intakeClock','damage'];
const empty=()=>({autoTips:0,teleopTips:0,leave:0,autoPark:0,park:0,cell:0,garden:0});
export function total(b){return (b.autoTips+b.teleopTips)*VALUES.tip+b.leave+b.autoPark+b.park+b.cell*VALUES.cell+b.garden;}
export function winner(scores){return scores.red===scores.blue?'tie':scores.red>scores.blue?'red':'blue';}
export class Match {
 constructor(sim,difficulty='normal',route=null){this.difficulty=DIFFICULTIES[difficulty]||DIFFICULTIES.normal;this.routeRunner=route?.steps?.length?new RouteRunner(route):null;this.routeName=route?.name||'';this.bots={red:{nav:new Navigator(),shot:0,wait:0,skip:new Map()},blue:{nav:new Navigator(),shot:0,wait:0,skip:new Map()}};this.sim=sim;this.phase='AUTO';this.remaining=30;this.breakdown={red:empty(),blue:empty()};this.final=null;this.reserve={red:5,blue:5};this.events=[];this.settleTime=0;
 const color=sim.alliance==='red'?'blue':'red',sign=color==='red'?-1:1;
 const body=new C.Body({type:C.Body.KINEMATIC,position:new C.Vec3(sign*1.59,.14,-sign*.9144),shape:new C.Box(new C.Vec3(.23,.13,.28))});sim.world.addBody(body);
 this.opponent={robot:{x:sign*1.5898,z:-sign*.9144,yaw:0},robotBody:body,alliance:color,held:4,stock:[],cooldown:0,intakeClock:0};sim.opponent=this.opponent;
 const ownSign=sim.alliance==='red'?-1:1;sim.robot={x:ownSign*1.5898,z:-ownSign*.9144,yaw:0};if(this.routeRunner&&route.startPose){const mirror=route.alliance!==sim.alliance;sim.robot={x:mirror?-route.startPose.x:route.startPose.x,z:mirror?-route.startPose.z:route.startPose.z,yaw:route.startPose.yaw+(mirror?Math.PI:0)};}sim.syncRobot();sim.matchActive=true;
 for(const b of [...sim.balls])sim.remove(b);
 for(const [x,z] of FLOWERS)for(let i=0;i<4;i++)sim.spawn(x,.04+i*.072,z);
 for(const sign of [-1,1])for(let i=0;i<4;i++){sim.spawn(sign*(HALF-.045-i*.074),.04,sign*(HALF-.045));sim.spawn(sign*(HALF-.045),.04,-sign*(.73+i*.074));}
 sim.seedNectar();sim.onTip=color=>{if(this.final)return;this.breakdown[color][this.phase==='AUTO'||this.phase==='TRANSITION'?'autoTips':'teleopTips']++;this.events.push(color+' HIVE TIP +20');if(this.phase!=='SETTLING'&&this.phase!=='FINISHED')this.releaseNectar(color);};
 }
 dispose(){this.sim.world.removeBody(this.opponent.robotBody);this.sim.opponent=null;this.sim.onTip=null;this.sim.matchActive=false;}
 withOpponent(fn){const s=this.sim,saved={};s.playerPose=s.robot;for(const k of actorKeys){saved[k]=s[k];s[k]=this.opponent[k];}s.controllingOpponent=true;try{fn();}finally{for(const k of actorKeys){this.opponent[k]=s[k];s[k]=saved[k];}s.controllingOpponent=false;s.playerPose=null;}}
 releaseNectar(color,count=1){const sign=color==='red'?-1:1,amount=Math.min(count,this.reserve[color]);for(let i=0;i<amount;i++){const index=5-this.reserve[color];this.sim.spawn(sign*1.72,.055,-sign*(.64+index*.105),[0,0,0],false,color);this.reserve[color]--;}}
 parked(r,color){const sign=color==='red'?-1:1;return overlapsZone(r,sign*1.6891,-sign*.9144,.1397,.2921);}
 autoSnapshot(){for(const color of colors){const r=color===this.sim.alliance?this.sim.robot:this.opponent.robot;const ex=Math.abs(Math.cos(r.yaw))*.23+Math.abs(Math.sin(r.yaw))*.28,ez=Math.abs(Math.sin(r.yaw))*.23+Math.abs(Math.cos(r.yaw))*.28;this.breakdown[color].leave=Math.abs(r.x)+ex<HALF-.001&&Math.abs(r.z)+ez<HALF-.001?3:0;this.breakdown[color].autoPark=this.parked(r,color)?5:0;}}
 scores(final=false){const result={};for(const color of colors){const b={...this.breakdown[color]},h=this.sim.hives.find(h=>h.color===color),sign=color==='red'?-1:1;b.cell=this.sim.cellBalls(h).length;b.garden=this.sim.balls.filter(ball=>inGarden(ball,color)).length;const r=color===this.sim.alliance?this.sim.robot:this.opponent.robot;b.park=this.parked(r,color)?5:0;result[color]={...b,total:final?total(b):(b.autoTips+b.teleopTips)*20+b.leave+b.autoPark};}return result;}
 finish(){if(this.final)return this.final;const scores=this.scores(true);this.final={scores,winner:winner({red:scores.red.total,blue:scores.blue.total})};this.phase='FINISHED';this.remaining=0;return this.final;}
 before(dt){this.opponent.cooldown=Math.max(0,this.opponent.cooldown-dt);this.opponent.intakeClock=Math.max(0,this.opponent.intakeClock-dt);if(this.phase==='AUTO'){if(this.routeRunner){const c=this.routeRunner.update(dt);if(!c.finished){this.sim.move(c.forward,c.strafe,c.turn,dt);if(c.collect)this.sim.collect();if(c.eject)this.sim.eject();if(c.shoot)this.sim.launch(true);}}else this.driveBot(dt);}if(this.phase==='AUTO'||this.phase==='TELEOP')this.withOpponent(()=>this.driveBot(dt));}
 after(dt){if(this.phase==='FINISHED')return;if(this.phase==='SETTLING'){this.settleTime+=dt;const moving=this.sim.balls.some(b=>b.body.velocity.length()>.09)||this.sim.hives.some(h=>Math.abs(h.body.angularVelocity.x)>.03);this.still=moving?0:(this.still||0)+dt;if(this.still>.5||this.settleTime>=8)this.finish();return;}this.remaining=Math.max(0,this.remaining-dt);if(this.phase==='TELEOP'&&this.remaining<=60)for(const c of colors)while(this.reserve[c])this.releaseNectar(c);if(this.remaining>1e-6)return;if(this.phase==='AUTO'){this.autoSnapshot();this.phase='TRANSITION';this.remaining=8;}else if(this.phase==='TRANSITION'){this.phase='TELEOP';this.remaining=120;}else{this.phase='SETTLING';this.remaining=0;}}
 driveBot(dt){
 const s=this.sim,r=s.robot,h=s.target(),sign=s.alliance==='red'?-1:1,bot=this.bots[s.actorId||s.alliance],cfg=this.difficulty;
 bot.shot=Math.max(0,bot.shot-dt);bot.search=Math.max(0,(bot.search||0)-dt);
 if(bot.hiveSide!==h.side){bot.hiveSide=h.side;bot.hiveGoal=null;bot.pose=0;bot.nav=new Navigator();}
 if((this.phase==='AUTO'&&this.remaining<6)||(this.phase==='TELEOP'&&this.remaining<7)){bot.nav.move(s,{x:sign*1.48,z:-sign*.9144},dt,cfg.speed);return;}
 if(s.held===0)bot.mode='collect';
 if(s.held>=4||!bot.mode)bot.mode='shoot';
 if(bot.mode==='shoot'&&s.held){
  bot.ball=null;
  // Stay outside the opening: side shots can be blocked by the other Hive.
  const team=s.actors?.filter(a=>a.alliance===s.alliance);
  const lane=team?.length>1?(team.findIndex(a=>a.id===s.actorId)?1:-1):0;
  // Teammates need separate firing lanes, otherwise both request the same
  // occupied destination and the second robot endlessly replans around it.
  const goals=lane?[{x:h.x+lane*.38,z:h.side*1.25},{x:h.x+lane*.48,z:h.side*1.35},{x:h.x+lane*.38,z:h.side*1.45}]:[{x:h.x,z:h.side*1.25},{x:h.x+sign*.20,z:h.side*1.35},{x:h.x-sign*.12,z:h.side*1.45}];
  const goal=goals[(bot.pose||0)%goals.length];
  if(Math.hypot(r.x-goal.x,r.z-goal.z)>.06){bot.nav.move(s,goal,dt,cfg.speed);return;}
  if(h.flipInProgress||bot.shot>0)return;
  const result=s.launch(true);
  if(result==='ok')bot.shot=cfg.shotDelay;
  else if(result==='blocked'){bot.pose=(bot.pose||0)+1;bot.nav=new Navigator();bot.shot=.3;}
  return;
 }
 if(bot.ball&&(!s.balls.includes(bot.ball)||s.time>bot.pickupDeadline)){
  if(s.balls.includes(bot.ball))bot.skip.set(bot.ball,s.time+3);
  bot.ball=null;bot.search=0;
 }
 if(!bot.ball){
  if(bot.search>0)return;
  bot.search=.45;
  const candidates=s.balls.filter(b=>b.body.position.y<.16&&(bot.skip.get(b)||0)<s.time&&!s.actors?.some(a=>a.id!==s.actorId&&a.alliance===s.alliance&&this.bots[a.id]?.ball===b&&this.bots[a.id].pickupDeadline>s.time))
   .sort((a,b)=>a.body.position.distanceSquared(s.robotBody.position)-b.body.position.distanceSquared(s.robotBody.position));
  outer:for(const b of candidates.slice(0,12)){
   const p=b.body.position,near=Math.atan2(r.x-p.x,r.z-p.z);
   for(const offset of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI]){
    const a=near+offset,goal={x:p.x+Math.sin(a)*.43,z:p.z+Math.cos(a)*.43},yaw=a+Math.PI;
    if(s.valid(goal.x,goal.z,yaw)&&s.valid(goal.x,goal.z,r.yaw)&&findPath(s,goal).length){
     bot.ball=b;bot.approach=a;bot.pickupDeadline=s.time+6;bot.nav=new Navigator();break outer;
    }
   }
  }
  if(!bot.ball){if(s.held){bot.mode='shoot';bot.pose=0;}return;}
 }
 const p=bot.ball.body.position,goal={x:p.x+Math.sin(bot.approach)*.43,z:p.z+Math.cos(bot.approach)*.43};
 const wanted=Math.atan2(p.x-r.x,p.z-r.z),error=Math.atan2(Math.sin(wanted-r.yaw),Math.cos(wanted-r.yaw));
 if(Math.hypot(r.x-goal.x,r.z-goal.z)<.05){
  s.move(0,0,Math.max(-1,Math.min(1,error*4)),dt);s.collect();
 }else bot.nav.move(s,goal,dt,cfg.speed);
 if(!s.balls.includes(bot.ball)){bot.ball=null;bot.search=0;}
 }
}
