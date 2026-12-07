import {newDamage,impact,clearContact,performanceFactor} from './damage.js';
import * as C from 'cannon-es';
import {hivePanels,aimPoint,local,transform,PIVOT,TILT,CELL_WIDTH,CELL_HEIGHT,CELL_DEPTH,CELL_CENTER,CELL_MOUTH,CELL_FLOOR,CELL_GAP,cellRoof,FRAME_LEGS,HIVE_SEPARATION} from './hive.js';
export const HALF=1.8288, RADIUS=.03556;
export const FLOWERS=[[-1.7643,-.6096],[-.6096,1.7643],[1.7643,.6096],[.6096,-1.7643]];
// Keep a robot-width walk-through open between the two HIVE frames.
export const HIVES=[{x:-HIVE_SEPARATION/2,side:-1,color:'red'},{x:HIVE_SEPARATION/2,side:1,color:'blue'}];
export class Simulation {
 constructor(){this.world=new C.World({gravity:new C.Vec3(0,-9.81,0)});this.world.solver.iterations=15;this.world.defaultContactMaterial.friction=.38;this.world.defaultContactMaterial.restitution=.22;this.balls=[];this.bodies=[];this.hives=HIVES.map(h=>({...h,angle:-h.side*TILT,tips:0,stableSign:-h.side}));this.robot={x:1.30,z:.95,yaw:-Math.PI/2};this.held=4;this.hits={red:0,blue:0};this.shots=0;this.cooldown=0;this.intakeClock=0;this.time=0;this.staticBox([0,-.055,0],[HALF*2,.1,HALF*2]);for(const s of [-1,1]){this.staticBox([s*(HALF+.025),.19,0],[.05,.38,3.76]);this.staticBox([0,.19,s*(HALF+.025)],[3.76,.38,.05]);}for(const [x,z]of FLOWERS)for(const [dx,dz]of [[-.063,0],[.063,0],[0,-.063],[0,.063]])this.staticBox([x+dx,.35,z+dz],[.008,.40,.008]);
 // Render and collision geometry share these four thin, inclined members.
 for(const {a,b,radius} of FRAME_LEGS){const pa=new C.Vec3(...a),pb=new C.Vec3(...b),delta=pb.vsub(pa);const leg=this.staticBox(pa.vadd(pb).scale(.5).toArray(),[radius*2,delta.length(),radius*2]);leg.quaternion.setFromVectors(new C.Vec3(0,1,0),delta.unit());}
 this.staticBox([0,PIVOT,0],[HIVE_SEPARATION,.025,.025]);
 for(const h of this.hives){const pivot=new C.Body({mass:0,position:new C.Vec3(h.x,PIVOT,0)});this.world.addBody(pivot);
 const body=new C.Body({mass:1.8,position:pivot.position.clone(),angularDamping:.3});
 for(const panel of hivePanels(h)){
  const q=new C.Quaternion();if(panel.rotZ)q.setFromAxisAngle(new C.Vec3(0,0,1),panel.rotZ);
  let shape;
  if(panel.polygon){
   const n=panel.polygon.length,vertices=[-.5,.5].flatMap(sign=>panel.polygon.map(([x,y])=>new C.Vec3(x,y,sign*panel.depth)));
   const faces=[Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>n+i)];
   for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([i,j,j+n,i+n]);}
   shape=new C.ConvexPolyhedron({vertices,faces});
  }else shape=new C.Box(new C.Vec3(...panel.size.map(v=>v/2)));
  body.addShape(shape,new C.Vec3(...panel.p),q);
 }
 body.quaternion.setFromAxisAngle(new C.Vec3(1,0,0),h.angle);
 this.world.addBody(body);h.hinge=new C.HingeConstraint(pivot,body,{axisA:new C.Vec3(1,0,0),axisB:new C.Vec3(1,0,0),collideConnected:false});this.world.addConstraint(h.hinge);h.body=body;}
 this.robotBody=new C.Body({type:C.Body.KINEMATIC,position:new C.Vec3(1.3,.14,.95)});this.robotBody.addShape(new C.Box(new C.Vec3(.23,.13,.28)));// The launcher rails form a shallow pocket on top of the chassis.
 for(const x of [-.105,.105])this.robotBody.addShape(new C.Box(new C.Vec3(.012,.037,.095)),new C.Vec3(x,.157,-.025));
 this.robotBody.addShape(new C.Box(new C.Vec3(.11,.025,.012)),new C.Vec3(0,.149,-.12));
 this.world.addBody(this.robotBody);this.reset('blue'); }
 setScoop(open){
  if(Boolean(this.scoop)===open)return;
  if(!open){this.world.removeBody(this.scoop);this.scoop=null;return;}
  this.scoop=new C.Body({type:C.Body.KINEMATIC});
  const tilt=new C.Quaternion();
  tilt.setFromAxisAngle(new C.Vec3(1,0,0),.20);
  this.scoop.addShape(new C.Box(new C.Vec3(.105,.008,.145)),new C.Vec3(0,.041,.395),tilt);
  this.world.addBody(this.scoop);
  this.syncScoop();
 }
 syncScoop(){
  if(!this.scoop)return;
  const {x,z,yaw}=this.robot;
  this.scoop.position.set(x,0,z);
  this.scoop.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),yaw);
  this.scoop.aabbNeedsUpdate=true;
 }
 rakeFlower(dt){
  if(!this.scoop)return;
  const {x,z,yaw}=this.robot,fx=Math.sin(yaw),fz=Math.cos(yaw);
  for(const ball of this.balls){
   const p=ball.body.position,dx=p.x-x,dz=p.z-z,forward=dx*fx+dz*fz;
   if(p.y>.13||forward<.29||forward>.55||Math.abs(dx*fz-dz*fx)>.105)continue;
   if(!FLOWERS.some(([cx,cz])=>Math.hypot(p.x-cx,p.z-cz)<.16))continue;
   // Powered rake draws the lowest ball through the open base of the flower.
   ball.body.wakeUp();
   ball.body.applyImpulse(new C.Vec3(-fx*4,.6,-fz*4).scale(ball.body.mass*dt));
  }
 }
 staticBox(p,s){const b=new C.Body({mass:0,shape:new C.Box(new C.Vec3(s[0]/2,s[1]/2,s[2]/2)),position:new C.Vec3(...p)});this.world.addBody(b);this.bodies.push({body:b,size:s});return b;}
 spawn(x,y,z,v=[0,0,0],shot=false,kind='pollen'){const radius=kind==='pollen'?RADIUS:.0455;const b=new C.Body({mass:kind==='pollen'?.025:.045,shape:new C.Sphere(radius),position:new C.Vec3(x,y,z),linearDamping:shot?0:.18,angularDamping:.3});b.velocity.set(...v);b.allowSleep=true;b.sleepSpeedLimit=.04;this.world.addBody(b);const ball={body:b,shot,kind,radius,previousY:y,scored:false};this.balls.push(ball);return ball;}
 remove(ball){this.world.removeBody(ball.body);this.balls.splice(this.balls.indexOf(ball),1);}
 reset(alliance='red',shoot=false){this.setScoop(false);for(const b of [...this.balls])this.remove(b);this.alliance=alliance;this.damage=newDamage();this.held=4;this.stock=[];this.matchActive=false;for(const h of this.hives){h.side=HIVES.find(x=>x.color===h.color).side;h.angle=-h.side*TILT;h.stableSign=Math.sign(h.angle);h.tips=0;h.armed=false;h.flipInProgress=false;h.flipTargetSign=0;h.hinge.disableMotor();h.body.position.set(h.x,PIVOT,0);h.body.quaternion.setFromAxisAngle(new C.Vec3(1,0,0),h.angle);h.body.velocity.setZero();h.body.angularVelocity.setZero();h.body.force.setZero();h.body.torque.setZero();h.body.aabbNeedsUpdate=true;}this.hits={red:0,blue:0};this.shots=0;this.cooldown=0;this.intakeClock=0;this.time=0;const red=alliance==='red';this.robot={x:red?-1.3:1.3,z:red?-.95:.95,yaw:red?Math.PI/2:-Math.PI/2};if(shoot)this.robot={x:red?-.324:.324,z:red?-1.3:1.3,yaw:red?0:Math.PI};this.syncRobot();for(let i=0;i<4;i++){this.spawn(-HALF+.045+i*.074,.04,-HALF+.045);this.spawn(HALF-.045-i*.074,.04,HALF-.045);this.spawn(HALF-.045,.04,-1.04+i*.074);}for(let i=0;i<8;i++)this.spawn(-HALF+.045,.04,.65+i*.074);}
 syncRobot(){const r=this.robot;this.robotBody.position.set(r.x,.14,r.z);this.robotBody.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),r.yaw);this.robotBody.aabbNeedsUpdate=true;}
 valid(x,z,yaw){
  const co=Math.cos(yaw),si=Math.sin(yaw),ex=Math.abs(co)*.23+Math.abs(si)*.28,ez=Math.abs(si)*.23+Math.abs(co)*.28;
  if(Math.abs(x)+ex>HALF-.009||Math.abs(z)+ez>HALF-.009)return false;
  if(this.actors?.some(a=>a.robotBody!==this.robotBody&&Math.hypot(x-a.robot.x,z-a.robot.z)<.64))return false;
  const other=this.actors?null:(this.controllingOpponent?this.playerPose:this.opponent?.robot);
  if(other&&Math.hypot(x-other.x,z-other.z)<.64)return false;
  for(const [fx,fz]of FLOWERS){
   const dx=fx-x,dz=fz-z,lx=dx*co-dz*si,lz=dx*si+dz*co;
   if(Math.abs(lx)<.23+.069&&Math.abs(lz)<.28+.069)return false;
  }
  // The CELL bottoms are >0.77 m high: a 0.42 m robot can drive below them.
  // Clip only the actual leg segments below the robot roof against its OBB.
  for(const leg of FRAME_LEGS){
   const f=(.42-leg.a[1])/(leg.b[1]-leg.a[1]);
   const pts=[leg.a,[leg.a[0]+(leg.b[0]-leg.a[0])*f,.42,leg.a[2]+(leg.b[2]-leg.a[2])*f]]
    .map(p=>{const dx=p[0]-x,dz=p[2]-z;return [dx*co-dz*si,dx*si+dz*co];});
   let lo=0,hi=1;
   for(let axis=0;axis<2;axis++){
    const min=-(axis===0?.23:.28)-leg.radius,max=-min,d=pts[1][axis]-pts[0][axis];
    if(Math.abs(d)<1e-9){if(pts[0][axis]<min||pts[0][axis]>max){hi=-1;break;}}
    else{const p=(min-pts[0][axis])/d,q=(max-pts[0][axis])/d;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));}
   }
   if(lo<=hi)return false;
  }
  return true;
 }
 move(forward,strafe,turn,dt,slow=false){const r=this.robot;const yaw=r.yaw+turn*2.3*dt;if(this.valid(r.x,r.z,yaw))r.yaw=yaw;const length=Math.max(1,Math.hypot(forward,strafe)),speed=(slow?.55:1.5)*(this.damageEnabled?performanceFactor(this.damage):1);let dx=(Math.sin(r.yaw)*forward-Math.cos(r.yaw)*strafe)*speed*dt/length,dz=(Math.cos(r.yaw)*forward+Math.sin(r.yaw)*strafe)*speed*dt/length;const blocked=!this.valid(r.x+dx,r.z+dz,r.yaw);if(this.damageEnabled){this.damage??=newDamage();if(blocked){if(impact(this.damage,Math.hypot(dx,dz)/dt,this.time)){for(const a of this.actors||[])if(a.robotBody!==this.robotBody&&Math.hypot(a.robot.x-r.x,a.robot.z-r.z)<.72){a.damage??=newDamage();impact(a.damage,1.5,this.time);}}}else clearContact(this.damage,dt);}if(this.valid(r.x+dx,r.z,r.yaw))r.x+=dx;if(this.valid(r.x,r.z+dz,r.yaw))r.z+=dz;this.syncRobot();return Math.hypot(dx,dz)/dt;}
 target(){return this.hives.find(h=>h.color===this.alliance);}
 allowed(){const h=this.target(),r=this.robot,dx=r.x-h.x,dz=r.z;const d=Math.hypot(dx,dz);return d>.45&&h.side*dz/d>=Math.cos(67.5*Math.PI/180);}
 launch(auto=true){
  if(this.cooldown>0)return 'cooldown';if(!this.held)return 'empty';if(!this.allowed())return 'side';
  const h=this.target(),r=this.robot;if(h.flipInProgress)return 'tipping';
  const [tx,ty,tz]=aimPoint(h),yaw=auto?Math.atan2(tx-r.x,tz-r.z):r.yaw;
  const origin=new C.Vec3(r.x+Math.sin(yaw)*.30,.38,r.z+Math.cos(yaw)*.30);
  let velocity;
  if(auto){
   const time=Math.sqrt(Math.max(.08,(ty-origin.y+Math.tan(TILT)*Math.abs(tz-origin.z))/4.905));
   velocity=[(tx-origin.x)/time,(ty-origin.y+4.905*time*time)/time,(tz-origin.z)/time];
   let last=origin,blocked=false;
   for(let i=1;i<=48&&!blocked;i++){
    const t=time*i/48,next=new C.Vec3(origin.x+velocity[0]*t,origin.y+velocity[1]*t-4.905*t*t,origin.z+velocity[2]*t);
    this.world.raycastAll(last,next,{skipBackfaces:false},hit=>{
     if(hit.body!==this.robotBody&&(this.bodies.some(x=>x.body===hit.body)||this.hives.some(x=>x.body===hit.body)||hit.body===this.opponent?.robotBody||this.actors?.some(a=>a.robotBody!==this.robotBody&&a.robotBody===hit.body)))blocked=true;
    });last=next;
   }
   if(blocked)return 'blocked';
  }else{const speed=5.3,angle=53*Math.PI/180;velocity=[Math.sin(yaw)*speed*Math.cos(angle),speed*Math.sin(angle),Math.cos(yaw)*speed*Math.cos(angle)];}
  if(this.damageEnabled){const factor=performanceFactor(this.damage);velocity=velocity.map(v=>v*factor);}
  this.spawn(origin.x,origin.y,origin.z,velocity,true,this.stock.shift()||'pollen');this.held--;this.shots++;this.cooldown=.45;return 'ok';
 }
 collect(){if(this.intakeClock>0||this.held>=4)return;const r=this.robot,fx=Math.sin(r.yaw),fz=Math.cos(r.yaw);for(const b of [...this.balls]){const p=b.body.position;if(p.y>.16)continue;const dx=p.x-r.x,dz=p.z-r.z;const f=dx*fx+dz*fz,s=dx*fz-dz*fx;if(f>.12&&f<.53&&Math.abs(s)<.30){this.stock.push(b.kind);this.remove(b);this.held++;this.intakeClock=.16;break;}}}
 eject(){if(!this.held||this.intakeClock>0)return;const r=this.robot,fx=Math.sin(r.yaw),fz=Math.cos(r.yaw);const x=r.x+fx*.34,z=r.z+fz*.34;if(Math.abs(x)>HALF-RADIUS||Math.abs(z)>HALF-RADIUS)return;this.spawn(x,.07,z,[fx*.7,.2,fz*.7],false,this.stock.shift()||'pollen');this.held--;this.intakeClock=.3;}
 step(dt){
  const count=Math.max(1,Math.ceil(dt/(1/120)));for(let i=0;i<count;i++)this.advance(dt/count);
 }
 advance(dt){
  this.time+=dt;this.cooldown=Math.max(0,this.cooldown-dt);this.intakeClock=Math.max(0,this.intakeClock-dt);
  for(const b of this.balls)b.previousPosition=b.body.position.clone();
  for(const h of this.hives){
   h.previousAngle=h.angle;
   // A calibrated release followed by a bounded joint drive approximates the
   // bistable damper mechanism. Balls remain free rigid bodies throughout.
   if(h.flipInProgress)h.body.angularVelocity.x=h.flipTargetSign*1.25;
   else {h.body.angularVelocity.setZero();h.body.torque.setZero();}
  }
  this.rakeFlower(dt);
  this.world.step(dt);this.updateHives();
  for(const ball of this.balls){
   const p=ball.body.position;
   if(ball.shot&&!ball.scored)for(const h of this.hives){
    if(h.flipInProgress)continue;
    const q=local(h,p),prev=local({...h,angle:h.previousAngle},ball.previousPosition),side=h.side;
    const before=prev[2]*side-CELL_MOUTH,after=q[2]*side-CELL_MOUTH;
    if(before>=0&&after<0){
     const f=before/(before-after),x=prev[0]+(q[0]-prev[0])*f,y=prev[1]+(q[1]-prev[1])*f;
     if(Math.abs(x)<CELL_WIDTH/2-ball.radius&&y>CELL_FLOOR+ball.radius&&y<cellRoof(x)-ball.radius){
      ball.scored=true;ball.shot=false;this.hits[h.color]++;
      if(this.calibrationReady(h,side)){h.armed=true;h.flipInProgress=true;h.flipTargetSign=-h.stableSign;h.body.wakeUp();}
      break;
     }
    }
   }
   // A final sphere-vs-boundary guard prevents kinematic chassis contacts
   // from tunnelling a ground ball through the thin perimeter.
   const edge=HALF-ball.radius-.006;
   for(const axis of ['x','z'])if(Math.abs(p[axis])>edge){
    const sign=Math.sign(p[axis]);p[axis]=sign*edge;
    if(ball.body.velocity[axis]*sign>0)ball.body.velocity[axis]*=-.15;
    ball.body.aabbNeedsUpdate=true;ball.body.wakeUp();
   }
   if(p.y<ball.radius-.025){p.y=ball.radius;ball.body.velocity.y=Math.max(0,ball.body.velocity.y);ball.body.aabbNeedsUpdate=true;}
  }
 }
 // CELL panels share a hinged rigid body. A calibrated latch/drive approximates
 // the bi-stable mechanism; this is not a measured passive CAD mass model.
 updateHives(){for(const h of this.hives){let a=2*Math.atan2(h.body.quaternion.x,h.body.quaternion.w);a=Math.atan2(Math.sin(a),Math.cos(a));if(!h.flipInProgress){a=h.stableSign*TILT;h.body.quaternion.setFromAxisAngle(new C.Vec3(1,0,0),a);h.body.angularVelocity.setZero();}if(Math.abs(a)>=TILT){a=Math.sign(a)*TILT;h.body.quaternion.setFromAxisAngle(new C.Vec3(1,0,0),a);if(h.body.angularVelocity.x*Math.sign(a)>0)h.body.angularVelocity.x=0;}h.angle=a;h.side=a<0?1:-1;
 const sign=Math.sign(a);if(h.flipInProgress&&sign===h.flipTargetSign&&Math.abs(a)>=TILT-.015){h.flipInProgress=false;h.tips++;h.stableSign=sign;h.armed=false;this.onTip?.(h.color);}else if(Math.abs(a)>TILT-.06&&sign!==h.stableSign){h.stableSign=sign;}h.body.aabbNeedsUpdate=true;}}
 cellBalls(h,side=h.side){return this.balls.filter(b=>{const q=local(h,b.body.position);return Math.abs(q[0])<CELL_WIDTH/2&&q[1]>CELL_FLOOR-.005&&q[1]<cellRoof(q[0])+.005&&Math.abs(q[2]-side*CELL_CENTER)<CELL_DEPTH/2;});}
 calibrationReady(h,side){
  const weight=items=>items.reduce((sum,b)=>sum+(b.kind==='pollen'?1:5/3),0);
  // Reference tests: 3N+2P and 7P hold; 3N+3P and 8P release.
  return weight(this.cellBalls(h,side))-weight(this.cellBalls(h,-side))>=8-1e-6;
 }
 seedNectar(){for(const h of this.hives)for(let i=0;i<3;i++){const p=transform(h,[(i-1)*.10,CELL_FLOOR+.052,h.side*(CELL_GAP/2+.065)]);this.spawn(...p,[0,0,0],false,h.color);}}

}
