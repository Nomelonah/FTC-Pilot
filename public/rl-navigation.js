// Small tabular Q policy for local navigation only, not end-to-end match play.
export const ACTIONS=Array.from({length:8},(_,i)=>({x:Math.sin(i*Math.PI/4),z:Math.cos(i*Math.PI/4)}));
export function observation(sim,goal){const r=sim.robot,angle=Math.atan2(goal.x-r.x,goal.z-r.z);const direction=(Math.round(angle/(Math.PI/4))+8)%8;let mask=0;
 ACTIONS.forEach((a,i)=>{if(!sim.valid(r.x+a.x*.18,r.z+a.z*.18,r.yaw))mask|=1<<i;});return direction*256+mask;}
export function actionMove(sim,action,dt,speed=1){const a=ACTIONS[action],y=sim.robot.yaw;sim.move((a.x*Math.sin(y)+a.z*Math.cos(y))*speed,(-a.x*Math.cos(y)+a.z*Math.sin(y))*speed,0,dt);}
let policy=null;
export function setRecoveryPolicy(data){if(data?.version===1&&Array.isArray(data.q)&&data.q.length===2048)policy=data.q;}
export function recover(sim,goal,dt,speed){if(!policy)return false;const state=observation(sim,goal),row=policy[state];if(!row)return false;
 const available=ACTIONS.map((_,i)=>i).filter(i=>!(state%256&(1<<i)));if(!available.length)return false;
 available.sort((a,b)=>row[b]-row[a]);actionMove(sim,available[0],dt,speed);return true;}
