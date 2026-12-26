import {createServer,type IncomingMessage} from 'node:http'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {WebSocketServer, WebSocket} from 'ws'
import type {Hub} from './hub.ts'
import {RuleError} from '../shared/model.ts'
import {version} from '../shared/protocol.ts'
import {Writer} from '../shared/wire.ts'
import {isIPv4} from 'node:net'
import {Access,identity,setIdentity,clientIP,visitorSeat} from './access.ts'
import {Wechat,bearer} from './wechat.ts'
export function localIp(host:string){
 return isIPv4(host)&&/^(127\.0\.0\.1$|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)
}
// Only bind one local adapter. The game has no public file browser or remote administration endpoint.
export function network(hub:Hub,host:string,port:number,web:string,mask="255.255.255.0",access?:Access){
 if(!localIp(host))throw Error("请选择本机局域网 IPv4 或 127.0.0.1")
 if(access&&host!=='127.0.0.1')throw Error('公网游戏服务必须只绑定本机回环接口')
 let authority=host+':'+port
 const approved=(req:IncomingMessage)=>{
  if(access)return access.trusted(req)||(req.socket.remoteAddress==='127.0.0.1'&&req.headers.host===authority&&req.url==='/health'&&!req.headers['x-forwarded-proto'])
  const ip=req.socket.remoteAddress||''
  if(req.headers.host!==authority||!isIPv4(ip))return false
  if(host==='127.0.0.1')return ip===host
  const src=ip.split('.'),target=host.split('.')
  return mask.split('.').every((s,i)=>(Number(src[i])&Number(s))===(Number(target[i])&Number(s)))
 }
 const wxLogin=new Wechat(hub.db,access)
 const cached=new Map<string,Buffer>()
 // Freeze the HTML and browser bundle for a given running server. Local rebuilds must not mix two protocol versions.
 for(const a of ['index.html','play.js','admit.html','admit.js'])if(existsSync(join(web,a)))cached.set(a,readFileSync(join(web,a)))
 const mime:Record<string,string>={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',wav:'audio/wav',mp3:'audio/mpeg',webp:'image/webp',jpg:'image/jpeg',png:'image/png',woff2:'font/woff2'}
 const app=createServer((req,res)=>{
  res.setHeader("X-Content-Type-Options","nosniff")
  res.setHeader("X-Frame-Options","DENY")
  res.setHeader("Referrer-Policy","no-referrer")
  res.setHeader("Content-Security-Policy","default-src 'self'; connect-src 'self' "+(access?'wss://'+access.authority:'ws://'+authority)+"; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; frame-ancestors 'none'; base-uri 'none'")
  if(!approved(req)){res.writeHead(403);res.end();return}
  if(req.url==='/api/wx/session'){void wxLogin.request(req,res);return}
  if(access&&req.url==='/api/admit'){void access.admit(req,res,hub.db);return}
  if(!['GET','HEAD'].includes(req.method||'')){res.writeHead(405);res.end();return}
  const path=(req.url||'/').split('?')[0]
  if(path==='/health'){
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
   res.end(JSON.stringify({version,online:[...hub.online.values()].filter(x=>x.link).length,active:hub.occupied}));return
  }
  const main=path==='/'||path==='/play'||path==='/index.html'
  if(!main&&path!=='/play.js'&&!(access&&path==='/admit.js')&&!/^\/(art|audio)\/[a-zA-Z0-9_-]+\.(wav|mp3|webp|woff2|png|jpg)$/.test(path)){
   res.writeHead(404);res.end();return
  }
  let filename=main?'index.html':path.slice(1)
  try{
   if(main&&access){
    if(!hub.db.admitted(identity(req,true)))filename='admit.html'
   }else if(main&&req.method==='GET'){
    setIdentity(res,hub.db.login(identity(req,false)).key,false)
   }
   const raw=cached.get(filename)||readFileSync(join(web,filename))
   const data=filename==='admit.html'&&visitorSeat(req)?Buffer.from(raw.toString().replace('<main class="gate">','<main class="gate" data-guest="1">')):raw
   if(!main&&path!=='/play.js'&&!(access&&path==='/admit.js'))cached.set(filename,data)
   const headers:Record<string,string|number>={'Content-Type':mime[filename.split('.').pop()!],
    'Cache-Control':main||path==='/play.js'||path==='/admit.js'?'no-store':/\?v=[0-9a-f]{16}$/.test(req.url||'')?'private, max-age=2592000, immutable':'private, max-age=3600','Content-Length':data.length}
   if(req.headers.range&&(filename.endsWith('.wav')||filename.endsWith('.mp3'))){
    const parts=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
    if(parts){
     const a=Number(parts[1]),b=Math.min(data.length-1,Number(parts[2]||data.length-1))
     if(a>b){res.writeHead(416);res.end();return}
     res.writeHead(206,{...headers,'Content-Range':'bytes '+a+'-'+b+'/'+data.length,'Accept-Ranges':'bytes','Content-Length':b-a+1})
     res.end(data.subarray(a,b+1));return
    }
   }
   res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:data)
  }catch(e){if(main)console.error('读取入口失败',e);res.writeHead(404);res.end()}
 })
 const wss=new WebSocketServer({noServer:true,maxPayload:8192,perMessageDeflate:false})
 // One ordered queue for all sockets. Return to the game clock between batches of
 // expensive database requests, without reordering two offers or competing buyers.
 const tasks:(()=>void)[]=[]
 let queued=false
 function drain(){
  const until=performance.now()+6
  while(tasks.length){
   tasks.shift()!()
   if(performance.now()>=until&&tasks.length){setImmediate(drain);return}
  }
  queued=false
 }
 function schedule(task:()=>void){
  tasks.push(task)
  if(queued)return
  queued=true;setImmediate(drain)
 }
 app.on('upgrade',(req,socket,head)=>{
  const origin=req.headers.origin
  const mini=req.url==='/wx-game'
  if(!approved(req)||!mini&&(req.url!=='/game'||origin!==(access?.origin||'http://'+authority))||wss.clients.size>=64){socket.destroy();return}
  if(access&&!access.rate.allow('connect:'+clientIP(req),120)){socket.destroy();return}
  const key=mini?bearer(req):identity(req,!!access),aid=mini?wxLogin.device(key):access?hub.db.admitted(key):hub.db.device(key)
  if(!aid){socket.destroy();return}
  wss.handleUpgrade(req,socket,head,ws=>{
   const writer=new Writer()
   const l=hub.open(aid,key,data=>{
    if(ws.readyState!==WebSocket.OPEN)return
    if(ws.bufferedAmount>1024*1024){ws.close(1013,'slow');return}
    if(ws.bufferedAmount>131072&&(data.t==='frame'||data.t==='town'))return
    ws.send(writer.encode(data))
   })
   let pong=Date.now(),bad=0,pending=0
   const ping=setInterval(()=>{
    if(Date.now()-pong>32000)ws.terminate()
    else if(ws.readyState===WebSocket.OPEN)ws.ping()
   },10000)
   ws.on('pong',()=>pong=Date.now())
   ws.on('message',(buf,binary)=>{
    if(binary){ws.close(1003);return}
    if(pending>=80||tasks.length>=1536){ws.close(1013,'busy');return}
    pending++
    schedule(()=>{
     pending--
     if(l.closed)return
     try{hub.dispatch(l,JSON.parse(buf.toString()))}
     catch(e){
      if(e instanceof RuleError){l.toast(e.message,true)}
      else if(e instanceof SyntaxError){if(++bad>4)ws.close(1008)}
      else{console.error('指令错误',e);l.toast('操作未完成，请重试',true)}
     }
    })
   })
   ws.on('error',()=>ws.terminate())
   ws.on('close',()=>{clearInterval(ping);if(hub.db.available)hub.close(l)})
  })
 })
 let logic:NodeJS.Timeout,town:NodeJS.Timeout
 const start=()=>new Promise<string>((resolve,reject)=>{
  app.once('error',reject);app.listen(port,host,()=>{
   const address=app.address()
   if(address&&typeof address!=='string')authority=host+':'+address.port
   // Keep the 20 Hz send clock independent of Windows timer rounding, and never burst after a stall.
   let next=performance.now()+50
   logic=setInterval(()=>{
    hub.pump()
    const now=performance.now()
    if(now>=next){next+=50;if(next<=now)next=now+50;hub.frames()}
   },1000/60)
   town=setInterval(()=>hub.town(),85)
   resolve('http://'+authority)
  })
 })
 const close=()=>new Promise<void>(resolve=>{
  clearInterval(logic);clearInterval(town)
  for(const w of wss.clients)w.terminate()
  wss.close(()=>{app.close(()=>resolve());app.closeAllConnections()})
 })
 return {start,close}
}
