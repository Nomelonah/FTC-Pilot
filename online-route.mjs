const clamp=n=>Math.max(-1,Math.min(1,n));

export function sanitizeAutoRoute(value){
 if(value==null)return null;
 if(!value||typeof value!=='object'||!Array.isArray(value.steps)||!value.steps.length||value.steps.length>305)throw Error('自动路线无效或采样点过多');
 const duration=Number(value.duration),pose=value.startPose;
 if(!Number.isFinite(duration)||duration<=0||duration>30||!pose||![pose.x,pose.z,pose.yaw].every(Number.isFinite))throw Error('自动路线时间或起点无效');
 let previous=-1;
 const steps=value.steps.map(step=>{
  const t=Number(step.t),f=Number(step.f),s=Number(step.s),r=Number(step.r);
  if(![t,f,s,r].every(Number.isFinite)||t<previous||t<0||t>30)throw Error('自动路线采样无效');
  previous=t;
  return {t,f:clamp(f),s:clamp(s),r:clamp(r),i:!!step.i,e:!!step.e,sh:!!step.sh};
 });
 return {name:String(value.name||'My Auto').trim().slice(0,32)||'My Auto',alliance:value.alliance==='blue'?'blue':'red',duration,startPose:{x:Number(pose.x),z:Number(pose.z),yaw:Number(pose.yaw)},steps};
}
