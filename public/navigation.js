export const DIFFICULTIES={
 easy:{label:'入门',speed:.42,shotDelay:1.6},
 normal:{label:'标准',speed:.68,shotDelay:.8},
 hard:{label:'挑战',speed:.9,shotDelay:.48}
};
// The old grid ended 38 cm short of each wall; bots could then approach a
// perimeter ball but had no legal graph node to finish the pickup.
const STEP=.16,MIN=-1.60,N=21;
export function clearSegment(sim,a,b,yaw=sim.robot.yaw){
 const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.035));
 for(let i=1;i<=n;i++)if(!sim.valid(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,yaw))return false;
 return true;
}
// Deterministic A* replans around the frame, FLOWERS, perimeter and other robot.
export function findPath(sim,goal){
 const start=sim.robot;if(clearSegment(sim,start,goal))return [goal];
 const nodes=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++){const p={x:MIN+i*STEP,z:MIN+j*STEP};if(sim.valid(p.x,p.z,start.yaw))nodes.push({...p,key:i*N+j,i,j,g:Infinity});}
 const map=new Map(nodes.map(n=>[n.key,n]));
 const starts=nodes.filter(n=>Math.hypot(n.x-start.x,n.z-start.z)<.35&&clearSegment(sim,start,n));
 const ends=new Set(nodes.filter(n=>Math.hypot(n.x-goal.x,n.z-goal.z)<.35&&clearSegment(sim,n,goal)).map(n=>n.key));
 const open=[];for(const n of starts){n.g=Math.hypot(n.x-start.x,n.z-start.z);n.f=n.g+Math.hypot(n.x-goal.x,n.z-goal.z);open.push(n);}
 const closed=new Set();while(open.length){open.sort((a,b)=>a.f-b.f);const n=open.shift();if(closed.has(n.key))continue;if(ends.has(n.key)){const path=[goal];let p=n;while(p){path.unshift({x:p.x,z:p.z});p=p.parent;}return path;}closed.add(n.key);
 for(const [di,dj]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const v=map.get((n.i+di)*N+n.j+dj);if(!v||v.i!==n.i+di||v.j!==n.j+dj||closed.has(v.key)||!clearSegment(sim,n,v))continue;const g=n.g+STEP*Math.hypot(di,dj);if(g<v.g){v.g=g;v.f=g+Math.hypot(v.x-goal.x,v.z-goal.z);v.parent=n;open.push(v);}}}return [];
}
import {recover} from './rl-navigation.js';
export class Navigator{
 constructor(){this.path=[];this.age=99;this.stuck=0;this.last=null;this.recoveryCooldown=0;}
 move(sim,goal,dt,speed){const r=sim.robot;this.age+=dt;const changed=!this.goal||Math.hypot(goal.x-this.goal.x,goal.z-this.goal.z)>.15;
 if(this.last&&Math.hypot(r.x-this.last.x,r.z-this.last.z)<.0005)this.stuck+=dt;else this.stuck=0;this.last={x:r.x,z:r.z};
 this.recoveryCooldown=Math.max(0,this.recoveryCooldown-dt);
 if(this.stuck>.7&&this.recoveryCooldown===0){this.recoveryCooldown=.28;if(recover(sim,goal,dt,speed))return true;}
 // Stuck robots must not run a full A* on every 120 Hz physics step.
 if(changed||this.age>.7||(this.stuck>.7&&this.age>=.25)){this.goal={...goal};this.path=findPath(sim,goal);this.age=0;}
 while(this.path.length&&Math.hypot(r.x-this.path[0].x,r.z-this.path[0].z)<.055)this.path.shift();
 let p=this.path[0];if(!p){
  // Turn to a legal cardinal heading to fit narrow passages before retreating.
  const yaw=Math.round(r.yaw/(Math.PI/2))*Math.PI/2;
  if(Math.abs(yaw-r.yaw)>.03&&sim.valid(r.x,r.z,yaw)){sim.move(0,0,Math.max(-1,Math.min(1,(yaw-r.yaw)*4)),dt);return true;}
  if(recover(sim,goal,dt,speed))return true;
  if(!this.escape||Math.hypot(r.x-this.escape.x,r.z-this.escape.z)<.04||!clearSegment(sim,r,this.escape)){
   const options=Array.from({length:16},(_,i)=>({x:r.x+Math.sin(i*Math.PI/8)*.24,z:r.z+Math.cos(i*Math.PI/8)*.24})).filter(q=>clearSegment(sim,r,q));
   options.sort((a,b)=>Math.hypot(a.x-goal.x,a.z-goal.z)-Math.hypot(b.x-goal.x,b.z-goal.z));this.escape=options[0];
  }
  p=this.escape;if(!p)return false;
 }
 const dx=p.x-r.x,dz=p.z-r.z,d=Math.max(.08,Math.hypot(dx,dz));
 sim.move((dx*Math.sin(r.yaw)+dz*Math.cos(r.yaw))/d*speed,(-dx*Math.cos(r.yaw)+dz*Math.sin(r.yaw))/d*speed,0,dt);return true;}
}
