export function readPad(pads,deadzone=.15,bindings={},axes={}){
 const pad=Array.from(pads||[]).find(p=>p&&p.connected!==false);
 const axis=v=>Math.abs(v||0)<=deadzone?0:Math.sign(v)*Math.min(1,(Math.abs(v)-deadzone)/(1-deadzone));
 if(!pad)return {connected:false,forward:0,strafe:0,turn:0,collect:false,eject:false,shoot:false,camera:false,buttons:[]};
 const pressed=i=>!!pad.buttons[i]?.pressed,moveBase=axes.move==='right'?2:0,turnAxis=axes.turn==='left'?0:2;
 const button=(name,fallback)=>pressed(Number.isInteger(bindings[name])?bindings[name]:fallback);
 return {connected:true,id:pad.id,mapping:pad.mapping,forward:-axis(pad.axes[moveBase+1]),strafe:axis(pad.axes[moveBase]),turn:-axis(pad.axes[turnAxis]),collect:button('collect',0),eject:button('eject',1),shoot:button('shoot',7),camera:button('camera',3),aim:button('aim',2),slow:button('slow',4),buttons:pad.buttons.map((b,i)=>b.pressed?i:null).filter(i=>i!==null)};
}
export const PAD_TASKS=['前进','后退','左移','右移','左转','右转','吸球键','吐球键','发射键'];
export function recordPractice(pad,done){if(!pad.connected)return;[pad.forward>.5,pad.forward<-.5,pad.strafe<-.5,pad.strafe>.5,pad.turn>.5,pad.turn<-.5,pad.collect,pad.eject,pad.shoot].forEach((yes,i)=>{if(yes)done.add(i);});}
