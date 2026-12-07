// Visual-only extrapolation; collisions and scoring stay authoritative on the server.
export function projectedPose(previous,current,interval,age){
 if(!previous||interval<15||interval>250||age<0||age>200)return current;
 const dx=current.x-previous.x,dz=current.z-previous.z;
 if(Math.hypot(dx,dz)>.8)return current;
 const scale=Math.min(age,60)/interval;
 const angle=Math.atan2(Math.sin(current.yaw-previous.yaw),Math.cos(current.yaw-previous.yaw));
 return {x:current.x+dx*scale,z:current.z+dz*scale,yaw:current.yaw+angle*scale};
}
