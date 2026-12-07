// Optional arcade rule, never an official FTC scoring rule. No health-bar UI.
export function newDamage(){return {impacts:0,lastImpact:-10,armed:true,clearTime:0};}
export function impact(d,speed,time){if(!d.armed||speed<1.2||time-d.lastImpact<.8)return false;d.impacts++;d.lastImpact=time;d.armed=false;d.clearTime=0;return true;}
export function clearContact(d,dt){d.clearTime+=dt;if(d.clearTime>.35)d.armed=true;}
export function performanceFactor(d){return Math.max(.65,1-Math.max(0,(d?.impacts||0)-5)*.035);}
