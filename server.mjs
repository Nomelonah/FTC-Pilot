import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {Accounts,api} from "./accounts.mjs";
import {onlineServer} from "./online-server.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "public");
const host = process.env.FTC_HOST || "127.0.0.1";
const port = Number(process.env.FTC_PORT || 3002);
const vendorRoot=path.resolve(root,'../node_modules');
const vendors={ '/vendor/three.module.js':path.join(vendorRoot,'three/build/three.module.js'), '/vendor/three.core.js':path.join(vendorRoot,'three/build/three.core.js'), '/vendor/cannon-es.js':path.join(vendorRoot,'cannon-es/dist/cannon-es.js') };
const accounts=new Accounts(path.resolve(path.dirname(fileURLToPath(import.meta.url)),process.env.FTC_DATA_DIR||'data'));
let online;
const types = { ".html":"text/html; charset=utf-8", ".js":"text/javascript", ".css":"text/css", ".json":"application/json", ".wasm":"application/wasm", ".data":"application/octet-stream", ".unityweb":"application/octet-stream", ".png":"image/png", ".jpg":"image/jpeg", ".svg":"image/svg+xml" };

function safeFile(url) {
  const pathname = decodeURIComponent(new URL(url, "http://local").pathname);
  const requested = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const file = path.resolve(root, requested);
  return file.startsWith(root + path.sep) || file === root ? file : null;
}

const server = http.createServer(async (req, res) => {
  if(await api(req,res,accounts))return;
  if (req.url === "/health") {
    res.writeHead(200, { "content-type":"application/json", "cache-control":"no-store" });
    return res.end(JSON.stringify({ ok:true, rooms:online.rooms.size, uptime:Math.floor(process.uptime()), performance:online.stats() }));
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
  let file;try{file=vendors[new URL(req.url,'http://local').pathname] || safeFile(req.url || '/');}catch{res.writeHead(400);return res.end('Bad path');}
  if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {res.writeHead(404);return res.end('Not found');}
  const ext = path.extname(file).toLowerCase();
  const headers = { "content-type":types[ext] || "application/octet-stream", "x-content-type-options":"nosniff" };
  if (file.endsWith(".br")) headers["content-encoding"] = "br";
  if (file.endsWith(".gz")) headers["content-encoding"] = "gzip";
  headers['cache-control']='no-cache';res.writeHead(200, headers);if(req.method==='HEAD')return res.end();fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});

online=onlineServer(server,accounts);
server.listen(port,host,()=>console.log(`FTC Pilot web + lobby: http://${host}:${port}`));
