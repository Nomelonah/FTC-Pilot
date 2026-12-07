import {verifyIdentity} from './site-identity.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes,scrypt as hash,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(hash);
export class Accounts{
 constructor(dir){this.dir=dir;fs.mkdirSync(dir,{recursive:true,mode:0o700});this.file=path.join(dir,'accounts.json');this.db=fs.existsSync(this.file)?JSON.parse(fs.readFileSync(this.file,'utf8')):{users:[],results:[]};this.sessions=new Map();this.limits=new Map();}
 save(){const tmp=this.file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(this.db),{mode:0o600});fs.renameSync(tmp,this.file);}
 siteUser(identity){if(!identity)return null;let u=this.db.users.find(u=>u.siteId===identity.id);if(!u){u={id:randomBytes(12).toString('hex'),name:'site_'+identity.id,salt:randomBytes(16).toString('hex'),digest:randomBytes(64).toString('hex'),role:'player',team:'24567',siteId:identity.id,siteProvisioned:true,avatar:''};this.db.users.push(u);}u.siteName=identity.displayName||identity.username;u.avatar=identity.avatar||'';this.save();return u;}
 public(u){return u?{id:u.id,name:u.siteName||u.name,team:u.team,avatar:u.avatar||'',role:u.role,records:this.db.results.filter(r=>r.players.some(p=>p.id===u.id)).slice(-50).reverse()}:null;}
 async create(name,password,role='player'){name=String(name||'').toLowerCase();if(name==='admin'&&role!=='admin')throw Error('此账号名已保留');if(!/^[a-z0-9_]{3,24}$/.test(name)||typeof password!=='string'||password.length<12||password.length>128)throw Error('账号需 3–24 位字母数字下划线，密码需 12–128 位');if(this.db.users.some(u=>u.name===name))throw Error('账号已存在');const salt=randomBytes(16).toString('hex'),digest=(await scrypt(password,salt,64)).toString('hex');if(this.db.users.some(u=>u.name===name))throw Error('账号已存在');const u={id:randomBytes(12).toString('hex'),name,salt,digest,role,team:'24567',avatar:''};this.db.users.push(u);this.save();return u;}
 async login(name,password){const u=this.db.users.find(u=>u.name===String(name).toLowerCase()),salt=u?.salt||'invalid-user-salt';const digest=await scrypt(String(password||'').slice(0,128),salt,64);if(!u||!timingSafeEqual(digest,Buffer.from(u.digest,'hex')))throw Error('账号或密码错误');return u;}
 session(u){const token=randomBytes(32).toString('hex');this.sessions.set(token,{id:u.id,expires:Date.now()+86400000});return token;}
 user(req){if(process.env.SITE_AUTH_SECRET){if(req.siteResolved)return req.siteUser||null;req.siteResolved=true;const identity=verifyIdentity(req.headers,req.url,req.method);req.siteUser=this.siteUser(identity);return req.siteUser;}const token=/bb_session=([a-f0-9]{64})/.exec(req.headers.cookie||'')?.[1],s=this.sessions.get(token);if(!s||s.expires<Date.now()){if(token)this.sessions.delete(token);return null;}return this.db.users.find(u=>u.id===s.id);}
 allow(ip){const now=Date.now();for(const [k,v]of this.limits)if(v.until<now)this.limits.delete(k);let r=this.limits.get(ip);if(!r){r={count:0,until:now+60000};this.limits.set(ip,r);}return ++r.count<=15;}
 record(id,players,result,mode){if(this.db.results.some(r=>r.id===id))return;this.db.results.push({id,players:players.filter(p=>!p.ai).map(p=>({id:p.id,name:p.name,team:p.team,alliance:p.alliance})),result,mode,date:new Date().toISOString()});this.save();}
}
export async function api(req,res,accounts){
 const url=new URL(req.url,'http://local');if(!url.pathname.startsWith('/api/'))return false;
 const send=(code,obj,extra={})=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store',...extra});res.end(JSON.stringify(obj));};
 const expectedOrigins=(process.env.FTC_PUBLIC_ORIGIN||'http://'+req.headers.host).split(',').map(v=>v.trim()).filter(Boolean);
 if(req.method!=='GET'&&req.headers.origin&&!expectedOrigins.includes(req.headers.origin)){send(403,{error:'请求来源不允许'});return true;}
 try{
  if(req.method==='GET'&&url.pathname==='/api/me'){send(200,{user:accounts.public(accounts.user(req)),unified:!!process.env.SITE_AUTH_SECRET});return true;}
  if(req.method!=='POST'){send(404,{error:'Not found'});return true;}
  if(!accounts.allow(req.socket.remoteAddress)){send(429,{error:'操作太频繁，请一分钟后再试'});return true;}
  let text='';for await(const chunk of req){text+=chunk;if(Buffer.byteLength(text)>140000)throw Error('请求过大');}const body=JSON.parse(text||'{}');
  if(process.env.SITE_AUTH_SECRET&&url.pathname==='/api/site-link'){
   const identity=verifyIdentity(req.headers,req.url,req.method);if(!identity)throw Error('请先在主站登录');
   const old=await accounts.login(body.username,body.password);if(old.siteProvisioned)throw Error('请输入原有 FTC 账号');
   if(old.siteId&&old.siteId!==identity.id)throw Error('旧账号已关联其他主站账号');
   const current=accounts.db.users.find(u=>u.siteId===identity.id);
   if(current&&current.id!==old.id&&(!current.siteProvisioned||accounts.db.results.some(r=>r.players.some(p=>p.id===current.id))))throw Error('当前统一账号已有战绩，请联系管理员合并');
   if(current&&current.id!==old.id)delete current.siteId;
   old.siteId=identity.id;accounts.siteUser(identity);send(200,{ok:true,user:accounts.public(old)});return true;
  }
  if(process.env.SITE_AUTH_SECRET&&['/api/register','/api/login','/api/logout'].includes(url.pathname)){send(409,{error:'请在主站账号中心注册或登录'});return true;}
  if(['/api/register','/api/login'].includes(url.pathname)){
   const u=url.pathname.endsWith('register')?await accounts.create(body.name,body.password):await accounts.login(body.name,body.password);
   const token=accounts.session(u);send(200,{user:accounts.public(u)},{'set-cookie':'bb_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400'+(expectedOrigins.some(origin=>origin.startsWith('https:'))?'; Secure':'')});return true;
  }
  const u=accounts.user(req);if(!u){send(401,{error:'请先登录'});return true;}
  if(url.pathname==='/api/logout'){const token=/bb_session=([a-f0-9]{64})/.exec(req.headers.cookie||'')?.[1];accounts.sessions.delete(token);send(200,{ok:true},{'set-cookie':'bb_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});return true;}
  if(url.pathname==='/api/profile'){
   if(!/^\d{1,8}$/.test(body.team))throw Error('队号必须为 1–8 位数字');
   if(process.env.SITE_AUTH_SECRET){u.team=body.team;accounts.save();send(200,{user:accounts.public(u)});return true;}
   if(body.avatar&&(!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(body.avatar)||body.avatar.length>100000||Buffer.from(body.avatar.split(',')[1],'base64').subarray(0,8).toString('hex')!=='89504e470d0a1a0a'))throw Error('头像必须是小于 75 KB 的 PNG');
   u.team=body.team;u.avatar=body.avatar||'';accounts.save();send(200,{user:accounts.public(u)});return true;
  }
  send(404,{error:'Not found'});
 }catch(e){send(400,{error:e.message});}return true;
}
