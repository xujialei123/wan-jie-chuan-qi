import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {Store} from './storage.ts'
import {digest} from '../server/store.ts'
import {Wechat} from '../server/wechat.ts'
import {Access} from '../server/access.ts'
import {Hub} from '../server/hub.ts'
import {network} from '../server/net.ts'
import {WebSocket} from 'ws'

const db=new Store(':memory:'),h=new Hub(db),server=network(h,'127.0.0.1',0,'public')
const code=()=>randomBytes(18).toString('base64url'),invite=code()
const gate=new Access('https://qa.example.test',digest(invite),4)
async function run(){
 const app='wx'+randomBytes(8).toString('hex'),secret=code(),openid=code(),ticket=code(),wxSecret=code()
 let calls=0
 const mock=async(input:URL|string|Request)=>{
  calls++
  const url=new URL(String(input))
  assert.equal(url.origin,'https://api.weixin.qq.com')
  assert.equal(url.pathname,'/sns/jscode2session')
  assert.equal(url.searchParams.get('secret'),secret)
  assert.equal(url.searchParams.get('appid'),app)
  assert.equal(url.searchParams.get('grant_type'),'authorization_code')
  const good=url.searchParams.get('js_code')===ticket
  return Response.json(good?{openid,session_key:wxSecret}:{errcode:40029})
 }
 try{
  const wx=new Wechat(db,gate,app,secret,mock),preview=new Wechat(db,gate,app,'',mock)
  assert.equal(preview.official,false)
  await assert.rejects(()=>preview.create({mode:'wechat',code:ticket}),/未配置/)
  await assert.rejects(()=>preview.create({mode:'test'}),/邀请/)
  await assert.rejects(()=>wx.create({mode:'wechat',invite,code:code()}),/登录失败/)
  await assert.rejects(()=>wx.create({mode:'wechat',code:ticket}),/邀请/)
  assert.equal(db.get('SELECT count(*) n FROM accounts')!.n,0)
  const {aid,key}=await wx.create({mode:'wechat',code:ticket,invite})
  const user=db.create(aid,'云中鹤',3)
  assert.equal(wx.device(key),aid)
  const previous=calls
  assert.deepEqual(await wx.create({mode:'wechat'},key),{aid,key})
  assert.equal(previous,calls)
  const again=await wx.create({mode:'wechat',code:ticket})
  await assert.rejects(()=>wx.create({mode:'test'},key),/设备已失效/)
  assert.equal(again.aid,aid);assert.notEqual(again.key,key)
  assert.equal(db.profile(user.id).job,3)
  assert.equal(db.get('SELECT count(*) n FROM wx_accounts')!.n,1)
  const saved=JSON.stringify(db.all('SELECT * FROM wx_accounts'))
  for(const word of [wxSecret,secret,openid,key,app])assert.ok(!saved.includes(word))
  const browser=db.admit(digest(invite),4);assert.ok(!wx.device(browser.key))
  assert.equal(preview.device(key),undefined)
  const test=await preview.create({mode:'test',invite})
  assert.notEqual(test.aid,aid);assert.ok(wx.device(test.key))
  assert.equal(wx.device(test.key,'wechat'),undefined)
  await assert.rejects(()=>wx.create({mode:'wechat'},test.key),/凭据无效/)
  db.run('UPDATE devices SET last_seen=0 WHERE key=?',digest(key))
  assert.equal(wx.device(key),undefined)
  const base=await server.start()
  const res=await fetch(base+'/api/wx/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'test'})})
  const auth=await res.json() as {key:string}
  assert.deepEqual(Object.keys(auth),['key'])
  assert.equal(auth.key.length,43)
  assert.ok(!wx.device(auth.key))
  const connect=(token:string,path='/wx-game')=>new Promise<boolean>(resolve=>{
   const socket=new WebSocket(base.replace('http','ws')+path,{headers:{Authorization:'Bearer '+token}})
   socket.once('error',()=>resolve(false))
   socket.once('message',raw=>{const data=JSON.parse(String(raw));socket.close();resolve(data.t==='hello')})
  })
  assert.ok(await connect(auth.key))
  assert.ok(!await connect(auth.key,'/game'))
  assert.ok(!await connect(db.login('').key))
  assert.ok(!await connect(browser.key))
  console.log('PASS wx: code exchange with local stub, identity reuse, no openid or platform keys persisted in responses, test ticket, socket separation, expiry and LAN')
 }finally{await server.close();db.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
