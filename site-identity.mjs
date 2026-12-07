import {createHmac,timingSafeEqual} from 'node:crypto';
export function signIdentity(user,path,method,secret){
 const payload=Buffer.from(JSON.stringify({user,path,method,at:Date.now()})).toString('base64url');
 return {payload,signature:createHmac('sha256',secret).update(payload).digest('hex')};
}
export function verifyIdentity(headers,path,method,secret=process.env.SITE_AUTH_SECRET){
 if(!secret||secret.length<32)return null;
 const payload=headers['x-site-identity'],signature=headers['x-site-signature'];
 if(typeof payload!=='string'||typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature))return null;
 const expected=createHmac('sha256',secret).update(payload).digest();
 if(!timingSafeEqual(expected,Buffer.from(signature,'hex')))return null;
 try{const v=JSON.parse(Buffer.from(payload,'base64url').toString());if(v.path!==path||v.method!==method||Math.abs(Date.now()-v.at)>30000)return null;return v.user&&/^[a-f0-9]{32}$/.test(v.user.id)?v.user:null;}catch{return null;}
}
