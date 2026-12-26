import {timingSafeEqual} from 'node:crypto'
import {isIP} from 'node:net'
import type {IncomingMessage,ServerResponse} from 'node:http'
import {check,RuleError} from '../shared/model.ts'
import {digest,type Store} from './store.ts'

export class Throttle{
 private entries=new Map<string,{until:number,n:number}>()
 allow(id:string,max:number,windowMs=60000){
  const now=Date.now()
  if(this.entries.size>2048){
   for(const [key,row] of this.entries)if(row.until<=now)this.entries.delete(key)
   if(this.entries.size>2048&&!this.entries.has(id))return false
  }
  let row=this.entries.get(id)
  if(!row||row.until<=now){row={until:now+windowMs,n:0};this.entries.set(id,row)}
  return ++row.n<=max
 }
}
export function json(res:ServerResponse,status:number,value:unknown){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
 res.end(JSON.stringify(value))
}
export async function readJson(req:IncomingMessage,max=2048){
 check(/^application\/json(?:\s*;.*)?$/i.test(req.headers['content-type']||''),'需要 JSON 请求')
 check(Number(req.headers['content-length']||0)<=max,'内容过长')
 const chunks:Buffer[]=[]
 let size=0
 for await(const b of req){
  size+=b.length;check(size<=max,'内容过长');chunks.push(b)
 }
 const value:unknown=JSON.parse(Buffer.concat(chunks).toString('utf8'))
 check(value&&typeof value==='object'&&!Array.isArray(value),'内容错误')
 return value as Record<string,unknown>
}
export const clientIP=(req:IncomingMessage)=>String(req.headers['x-real-ip']||'')
export function identity(req:IncomingMessage,secure:boolean){
 const pattern=secure?/(?:^|;\s*)__Host-wj_device=([0-9a-zA-Z_-]{43})(?:;|$)/:/(?:^|;\s*)wj_device=([0-9a-zA-Z_-]{43})(?:;|$)/
 return req.headers.cookie?.match(pattern)?.[1]||''
}
export function setIdentity(res:ServerResponse,key:string,secure:boolean){
 res.setHeader('Set-Cookie',(secure?'__Host-':'')+'wj_device='+key+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000'+(secure?'; Secure':''))
}
// The loopback edge strips incoming X-WJ-Seat and sets it only for a current private browser invitation.
export function visitorSeat(req:IncomingMessage){
 const token=req.headers['x-wj-seat']
 return typeof token==='string'&&/^[a-zA-Z0-9_-]{43}$/.test(token)?digest('browser-entry:'+token):''
}
export class Access{
 readonly origin:string
 readonly authority:string
 readonly rate=new Throttle()
 constructor(origin:string,private hash:string,private seats=64){
  const url=new URL(origin)
  if(url.origin!==origin||url.protocol!=='https:')throw Error('公网入口需要完整 HTTPS 来源')
  if(!/^[a-f0-9]{64}$/.test(hash)||!Number.isSafeInteger(seats)||seats<=0||seats>5000)throw Error('未正确配置测试邀请凭据或名额')
  this.origin=origin;this.authority=url.host
 }
 trusted(req:IncomingMessage){
  return req.socket.remoteAddress==='127.0.0.1'&&req.headers.host===this.authority&&req.headers['x-forwarded-proto']==='https'&&!!isIP(clientIP(req))
 }
 verify(code:unknown){
  return typeof code==='string'&&/^[a-zA-Z0-9_-]{12,64}$/.test(code)&&timingSafeEqual(Buffer.from(this.hash,'hex'),Buffer.from(digest(code),'hex'))
 }
 enroll(db:Store,code:unknown){
  return db.tx(()=>this.enrollWithin(db,code))
 }
 enrollWithin(db:Store,code:unknown){
  check(this.verify(code),'邀请码有误或已失效')
  return db.admitDevice(this.hash,this.seats)
 }
 async admit(req:IncomingMessage,res:ServerResponse,db:Store){
  if(req.method!=='POST'||req.headers.origin!==this.origin){json(res,403,{error:'请从游戏入口重新进入'});return}
  if(!this.rate.allow('invite:'+clientIP(req),12)){json(res,429,{error:'请稍后再试'});return}
  try{
   const {code,guest}=await readJson(req)
   const current=identity(req,true)
   if(!db.admitted(current)){
    const ticket=visitorSeat(req)
    if(guest===true)check(ticket,'该邀请已过期，请重新打开专属链接')
    if(ticket){
     check(guest===true,'请使用自己的专属链接')
     const session=db.tx(()=>{
      check(!db.get('SELECT device FROM admissions WHERE source=?',ticket),'此链接已在其他浏览器激活，请回到首次使用的浏览器')
      return db.admitDevice(ticket,1)
     })
     setIdentity(res,session.key,true)
    }else setIdentity(res,this.enroll(db,code).key,true)
   }
   json(res,200,{ok:true})
  }catch(e){json(res,400,{error:e instanceof RuleError?e.message:'请求未完成'})}
 }
}
