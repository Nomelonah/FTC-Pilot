// FTC TU03 figures 9-8 through 9-11. The 18.84 in dimension is the clear gap
// between the cells, NOT their centre spacing. All dimensions are metres.
export const PIVOT=1.1165, TILT=Math.PI/6;
export const CELL_WIDTH=.508, CELL_HEIGHT=.3555, CELL_DEPTH=.3058;
export const CELL_GAP=.4785, CELL_CENTER=(CELL_GAP+CELL_DEPTH)/2;
export const CELL_MOUTH=CELL_CENTER+CELL_DEPTH/2, CELL_FLOOR=-.035;
export const CELL_SHOULDER=.1935, HIVE_SEPARATION=.6475;
export const FRAME_LEGS=[-1,1].flatMap(x=>[-1,1].map(z=>({a:[x*.62825,.015,z*.49475],b:[x*HIVE_SEPARATION/2,PIVOT,0],radius:.0125})));
export const CELL_PROFILE=[[-.254,CELL_FLOOR],[.254,CELL_FLOOR],[.254,CELL_FLOOR+CELL_SHOULDER],[0,CELL_FLOOR+CELL_HEIGHT],[-.254,CELL_FLOOR+CELL_SHOULDER]];
export function transform(h,p){const a=h.angle??-h.side*TILT,c=Math.cos(a),s=Math.sin(a);return [h.x+p[0],PIVOT+c*p[1]-s*p[2],s*p[1]+c*p[2]];}
export function local(h,p){const a=h.angle??-h.side*TILT,c=Math.cos(a),s=Math.sin(a),y=p.y-PIVOT;return [p.x-h.x,c*y+s*p.z,-s*y+c*p.z];}
export function cellRoof(x){return CELL_FLOOR+CELL_HEIGHT-(CELL_HEIGHT-CELL_SHOULDER)*Math.abs(x)/.254;}
// Closed pentagonal shell with exactly one open outer face. No retaining lip:
// after tipping, the same opening lets pieces roll out under gravity (G409).
export function hivePanels(h){
 const panels=[],thickness=.006,roofRise=CELL_HEIGHT-CELL_SHOULDER,roofLength=Math.hypot(.254,roofRise);
 for(const end of [-1,1]){
  const z=end*CELL_CENTER;
  panels.push({p:[0,CELL_FLOOR-thickness/2,z],size:[CELL_WIDTH,thickness,CELL_DEPTH],kind:'base'});
  for(const side of [-1,1]){
   panels.push({p:[side*(.254+thickness/2),CELL_FLOOR+CELL_SHOULDER/2,z],size:[thickness,CELL_SHOULDER,CELL_DEPTH],kind:'side'});
   panels.push({p:[side*.127,CELL_FLOOR+(CELL_SHOULDER+CELL_HEIGHT)/2,z],size:[roofLength,thickness,CELL_DEPTH],rotZ:-side*Math.atan2(roofRise,.254),kind:'roof'});
  }
  panels.push({p:[0,0,end*CELL_GAP/2],polygon:CELL_PROFILE,depth:thickness,kind:'back'});
 }
 return panels;
}
export function aimPoint(h){return transform(h,[0,CELL_FLOOR+.12,h.side*(CELL_MOUTH-.025)]);}
