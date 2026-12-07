import * as C from 'cannon-es';
import {Match,total} from './match.js';
import {Navigator} from './navigation.js';
import {newDamage} from './damage.js';
import {RouteRunner} from './autonomous.js';
const keys=['robot','robotBody','alliance','held','stock','cooldown','intakeClock','damage','actorId'];
export class TeamMatch extends Match{
 constructor(sim,slots,difficulty='normal',damage=false){
  super(sim,difficulty);this.slots=slots;this.actors=[];sim.damageEnabled=damage;
  // Replace the single-player actors with independent 1v1 or 2v2 slots.
  sim.world.removeBody(this.opponent.robotBody);sim.world.removeBody(sim.robotBody);sim.opponent=null;
  for(let i=0;i<slots.length;i++){
   const slot=slots[i],sign=slot.alliance==='red'?-1:1,index=slots.slice(0,i).filter(a=>a.alliance===slot.alliance).length;
   // ±0.9 overlapped the perimeter FLOWER at two of the four slots.
   // Start clear of its expanded chassis collision envelope on both alliances.
   const robot={x:sign*1.50,z:index?-1.10:1.10,yaw:0};
   const body=new C.Body({type:C.Body.KINEMATIC,shape:new C.Box(new C.Vec3(.23,.13,.28)),position:new C.Vec3(robot.x,.14,robot.z)});sim.world.addBody(body);
   const actor={...slot,robot,robotBody:body,held:4,stock:[],cooldown:0,intakeClock:0,damage:newDamage(),actorId:slot.id,autoRunner:slot.autoRoute?.steps?.length?new RouteRunner(slot.autoRoute):null};
   if(actor.autoRunner&&slot.autoRoute.startPose){const mirror=slot.autoRoute.alliance!==slot.alliance;actor.robot.yaw=slot.autoRoute.startPose.yaw+(mirror?Math.PI:0);body.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),actor.robot.yaw);}
   this.actors.push(actor);this.bots[slot.id]={nav:new Navigator(),shot:0,skip:new Map()};
  }
  if(slots.length===4){for(const color of ['red','blue']){const sign=color==='red'?-1:1;const loose=sim.balls.filter(b=>b.kind==='pollen'&&Math.sign(b.body.position.x)===sign&&Math.sign(b.body.position.z)===-sign&&Math.abs(b.body.position.x)>1.7);for(const b of loose.slice(0,4))sim.remove(b);}}
  sim.actors=this.actors;Object.assign(sim,Object.fromEntries(keys.map(k=>[k,this.actors[0][k]])));
  for(const a of this.actors)this.withActor(a,()=>{if(!sim.valid(a.robot.x,a.robot.z,a.robot.yaw))throw Error('Invalid team spawn: '+a.id);});
 }
 withActor(a,fn){const s=this.sim,saved=Object.fromEntries(keys.map(k=>[k,s[k]]));for(const k of keys)s[k]=a[k];try{return fn();}finally{for(const k of keys)a[k]=s[k];Object.assign(s,saved);}}
 before(dt,inputs={}){
  if(!['AUTO','TELEOP'].includes(this.phase))return;
  for(const a of this.actors)this.withActor(a,()=>{
   this.sim.cooldown=Math.max(0,a.cooldown-dt);this.sim.intakeClock=Math.max(0,a.intakeClock-dt);
   if(this.phase==='AUTO'){
    if(a.autoRunner){const c=a.autoRunner.update(dt);if(!c.finished){this.sim.move(c.forward,c.strafe,c.turn,dt);if(c.collect)this.sim.collect();if(c.eject)this.sim.eject();if(c.shoot)this.sim.launch(true);}}
    else this.driveBot(dt);
    return;
   }
   if(a.ai){this.driveBot(dt);return;}
   const c=inputs[a.id]||{},n=v=>Number.isFinite(v)?Math.max(-1,Math.min(1,v)):0;
   this.sim.move(n(c.forward),n(c.strafe),n(c.turn),dt,!!c.slow);
   if(c.collect)this.sim.collect();if(c.eject)this.sim.eject();if(c.shoot)this.sim.launch(c.auto!==false);
  });
 }
 autoSnapshot(){for(const color of ['red','blue']){const actors=this.actors.filter(a=>a.alliance===color);this.breakdown[color].leave=actors.filter(a=>Math.abs(a.robot.x)+Math.abs(Math.cos(a.robot.yaw))*.23+Math.abs(Math.sin(a.robot.yaw))*.28<1.8278&&Math.abs(a.robot.z)+Math.abs(Math.sin(a.robot.yaw))*.23+Math.abs(Math.cos(a.robot.yaw))*.28<1.8278).length*3;this.breakdown[color].autoPark=actors.filter(a=>this.parked(a.robot,color)).length*5;}}
 scores(final=false){const r=super.scores(false);for(const color of ['red','blue']){r[color].park=this.actors.filter(a=>a.alliance===color&&this.parked(a.robot,color)).length*5;if(final)r[color].total=total(r[color]);}return r;}
 dispose(){for(const a of this.actors)this.sim.world.removeBody(a.robotBody);this.sim.actors=null;this.sim.actorId=null;this.sim.onTip=null;this.sim.matchActive=false;}
}
