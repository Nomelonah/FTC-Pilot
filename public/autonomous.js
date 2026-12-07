const STORAGE_KEY='biobuzz-autonomous-routes-v1';
const SAMPLE=.1;
export function loadRoutes(){try{const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');return Array.isArray(value)?value.filter(r=>r&&r.id&&Array.isArray(r.steps)&&Array.isArray(r.map)):[];}catch{return [];}}
export function saveRoute(route){const routes=loadRoutes().filter(r=>r.id!==route.id);routes.unshift(route);localStorage.setItem(STORAGE_KEY,JSON.stringify(routes.slice(0,30)));return routes.slice(0,30);}
export class RouteRecorder{
 constructor(){this.route=null;this.acc=0;this.pending={shoot:false,eject:false};}
 start(alliance,pose){this.route={id:globalThis.crypto?.randomUUID?.()||String(Date.now()),alliance,startPose:{x:round(pose.x),z:round(pose.z),yaw:round(pose.yaw)},createdAt:new Date().toISOString(),duration:0,steps:[],map:[]};this.acc=0;this.pending={shoot:false,eject:false};this.finished=false;}
 sample(dt,input,pose,events={}){if(!this.route)return;const accepted=Math.min(dt,Math.max(0,30-this.route.duration));if(!accepted)return;this.route.duration=Math.min(30,this.route.duration+accepted);this.acc+=accepted;this.pending.shoot||=!!events.shoot;this.pending.eject||=!!events.eject;if(this.acc<SAMPLE&&this.route.duration<30)return;this.acc%=SAMPLE;const t=this.route.duration;this.route.steps.push({t,f:round(input.forward),s:round(input.strafe),r:round(input.turn),i:!!input.collect,e:this.pending.eject,sh:this.pending.shoot});this.pending={shoot:false,eject:false};const prev=this.route.map.at(-1);if(!prev||Math.hypot(pose.x-prev.x,pose.z-prev.z)>.035||t-(prev.t||0)>.6)this.route.map.push({t,x:round(pose.x),z:round(pose.z),event:events.label||''});if(this.route.duration>=30&&!this.finished){this.finished=true;this.onLimit?.();}}
 stop(name){if(!this.route)return null;const result={...this.route,name:(name||'My Auto').trim().slice(0,32)||'My Auto'};this.route=null;return result;}
}
export class RouteRunner{
 constructor(route){this.route=route;this.time=0;this.index=0;this.lastShotTime=-1;}
 update(dt){this.time+=dt;while(this.index<this.route.steps.length-1&&this.route.steps[this.index+1].t<=this.time)this.index++;const step=this.route.steps[this.index];if(!step||this.time>this.route.duration+.25)return {forward:0,strafe:0,turn:0,collect:false,eject:false,shoot:false,finished:true};const shoot=step.sh&&this.lastShotTime!==step.t;if(shoot)this.lastShotTime=step.t;return {forward:step.f,strafe:step.s,turn:step.r,collect:step.i,eject:step.e,shoot,finished:false};}
}
function round(n){return Math.round((Number(n)||0)*1000)/1000;}
