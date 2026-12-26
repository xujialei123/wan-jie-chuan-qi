import type {IncomingMessage,ServerResponse} from 'node:http'
import {Throttle,readJson,json,clientIP,type Access} from './access.ts'
import {type Store,digest} from './store.ts'
import {check,RuleError} from '../shared/model.ts'

type Session={key:string,aid:number}
const limit=new Throttle()
export const bearer=(r:IncomingMessage)=>r.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1]||''
export class Wechat{
 constructor(readonly db:Store,readonly access?:Access,private appid=process.env.WJ_WX_APPID,private secret=process.env.WJ_WX_SECRET,private exchange=fetch){}
 get official(){return !!(this.appid?.match(/^wx[0-9a-f]{16}$/)&&this.secret&&this.access)}
 device(key:string,mode?:unknown){
  if(!/^[A-Za-z0-9_-]{43}$/.test(key))return
  const row=this.db.get<{aid:number,kind:string,last_seen:number}>('SELECT d.aid,d.last_seen,m.kind FROM devices d JOIN wx_devices m ON d.key=m.device WHERE d.key=?',digest(key))
  if(!row||this.access&&(row.kind==='local'||!this.db.admitted(key)))return
  if(mode!==undefined&&(mode==='wechat'?!['wechat'].includes(row.kind):mode!=='test'||row.kind==='wechat'))return
  if(row.kind==='wechat'&&(!this.official||row.last_seen+30*86400000<Date.now()))return
  return row.aid
 }
 private async subject(code:unknown){
  check(this.official,'微信登录未配置，请使用测试入口')
  check(typeof code==='string'&&code.length>=6&&code.length<=256,'微信登录凭据无效')
  const url=new URL('https://api.weixin.qq.com/sns/jscode2session')
  url.search=new URLSearchParams({appid:this.appid!,secret:this.secret!,js_code:code,grant_type:'authorization_code'}).toString()
  const response=await this.exchange(url,{signal:AbortSignal.timeout(6000),redirect:'error'})
  check(response.ok,'微信登录服务暂不可用')
  const info=await response.json() as {openid?:unknown,errcode?:number}
  check(!info.errcode&&typeof info.openid==='string'&&info.openid.length>6&&info.openid.length<200,'微信登录失败，请重新登录')
  // Only a scoped identifier is persisted. Never return openid or session_key to a device.
  return digest(this.appid+':'+info.openid)
 }
 async create(data:Record<string,unknown>,prior=''){
  const db=this.db
  const aid=this.device(prior,data.mode)
  if(prior&&!aid&&data.mode==='test')throw new RuleError('设备已失效，请重新连接')
  if(aid){
   db.run('UPDATE devices SET last_seen=? WHERE key=?',Date.now(),digest(prior))
   return {aid,key:prior}
  }
  const subject=data.mode==='wechat'?await this.subject(data.code):undefined
  check(subject||data.mode==='test','请选择登录方式')
  return db.tx(()=>{
   const linked=subject&&db.get<{aid:number}>('SELECT aid FROM wx_accounts WHERE subject=?',subject)
   let session:Session
   if(linked){
    session=db.createDevice(linked.aid)
    db.run('INSERT INTO admissions VALUES(?,?,?)',digest(session.key),'wechat',Date.now())
   }else{
    session=this.access?this.access.enrollWithin(db,data.invite):db.createDevice()
    if(subject)db.run('INSERT INTO wx_accounts VALUES(?,?,?)',subject,session.aid,Date.now())
   }
   db.run('INSERT INTO wx_devices VALUES(?,?,?)',digest(session.key),subject?'wechat':this.access?'test':'local',Date.now())
   return session
  })
 }
 async request(req:IncomingMessage,res:ServerResponse){
  if(req.method!=='POST'){json(res,405,{error:'请使用小游戏进入'});return}
  const ip=this.access?clientIP(req):req.socket.remoteAddress||''
  if(!limit.allow(ip,64)){json(res,429,{error:'操作过于频繁，请稍后进入'});return}
  try{
   const data=await readJson(req)
   const {key}=await this.create(data,bearer(req))
   json(res,200,{key})
  }catch(e){json(res,400,{error:e instanceof RuleError?e.message:'登录暂不可用，请稍后重试'})}
 }
}
