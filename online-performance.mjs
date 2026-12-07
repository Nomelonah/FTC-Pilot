// 0.1 mm wire precision is below the simulator's collision tolerance.
const rounded=value=>Math.round(value*10000)/10000;
export function snapshotPosition(position){
 const result={x:rounded(position.x),z:rounded(position.z)};
 if(position.y!==undefined)result.y=rounded(position.y);
 if(position.yaw!==undefined)result.yaw=rounded(position.yaw);
 return result;
}
// Do not add stale poses to a congested TCP queue. The next snapshot replaces them.
export function sendRealtime(socket,payload){
 if(socket.readyState!==1||socket.bufferedAmount>32768)return false;
 socket.send(payload);return true;
}
