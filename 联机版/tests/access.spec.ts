import assert from 'node:assert/strict'
import {request} from 'node:http'
import {randomBytes} from 'node:crypto'
import {WebSocket} from 'ws'
import {Store} from './storage.ts'
import {digest} from '../server/store.ts'
import {Access,Throttle} from '../server/access.ts'
import {Hub} from '../server/hub.ts'
import {network} from '../server/net.ts'

const key=randomBytes(18).toString('base64url'),domain='qa.example.test',origin='https://'+domain
const db=new Store(':memory:'),h=new Hub(db),gate=new Access(origin,digest(key),2)
const server=network(h,'127.0.0.1',0,'public',undefined,gate)
const via={host:domain,origin,'x-real-ip':'127.0.0.1','x-forwarded-proto':'https','content-type':'application/json'}
async function run(){
 const base=await server.start()
 function visit(path:string,headers:Record<string,string>={},payload?:unknown){
  return new Promise<{body:string,status:number,cookie:string}>((resolve,reject)=>{
   const q=request(base+path,{method:payload===undefined?'GET':'POST',headers:{...via,...headers}},r=>{
    let body=''
    r.setEncoding('utf8');r.on('data',d=>body+=d)
    r.on('end',()=>resolve({body,status:r.statusCode!,cookie:r.headers['set-cookie']?.[0]||''}))
   })
   q.on('error',reject);q.end(JSON.stringify(payload))
  })
 }
 function connect(cookie:string,source=origin){
  return new Promise<boolean>((resolve,reject)=>{
   const ws=new WebSocket(base.replace('http','ws')+'/game',{headers:{...via,origin:source,cookie}})
   ws.once('error',()=>resolve(false))
   ws.once('message',data=>{ws.close();try{resolve(JSON.parse(String(data)).t==='hello')}catch(e){reject(e)}})
  })
 }
 try{
  const fresh=await visit('/play')
  assert.equal(fresh.cookie,'');assert.match(fresh.body,/输入测试邀请码/)
  assert.equal(db.get('SELECT count(*) n FROM accounts')!.n,0)
  assert.equal((await visit('/play',{host:'bad.example.test'})).status,403)
  assert.equal((await visit('/play',{'x-forwarded-proto':'http'})).status,403)
  assert.equal((await visit('/api/admit',{origin:'https://other.invalid'},{code:key})).status,403)
  assert.equal((await visit('/api/admit',{},{})).status,400)
  assert.equal((await visit('/api/admit',{}, {code:'wrong'})).status,400)
  assert.equal((await visit('/api/admit',{}, {code:key.repeat(500)})).status,400)
  assert.equal((await visit('/api/admit',{'content-type':'text/plain'},{code:key})).status,400)
  assert.equal(db.get('SELECT count(*) n FROM devices')!.n,0)
  const response=await visit('/api/admit',{}, {code:key})
  assert.equal(response.status,200);assert.ok(!response.body.includes(key))
  assert.match(response.cookie,/^__Host-wj_device=/)
  assert.match(response.cookie,/HttpOnly/)
  assert.match(response.cookie,/Secure/)
  const cookie=response.cookie.split(';')[0]
  assert.match((await visit('/play',{cookie})).body,/canvas/)
  assert.equal((await visit('/api/admit',{cookie},{code:key})).cookie,'')
  assert.ok(await connect(cookie));assert.ok(!await connect(cookie,'https://other.invalid'))
  assert.ok(!await connect(cookie.replace('__Host-','')))
  const outsider=db.login('')
  assert.ok(!await connect('__Host-wj_device='+outsider.key))
  assert.equal((await visit('/api/admit',{}, {code:key})).status,200)
  assert.equal((await visit('/api/admit',{}, {code:key})).status,400)
  assert.equal(db.get('SELECT count(*) n FROM admissions')!.n,2)
  assert.equal(db.get('SELECT source FROM admissions LIMIT 1')!.source,digest(key))
  const guest=randomBytes(32).toString('base64url'),second=randomBytes(32).toString('base64url')
  const ticket={'x-wj-seat':guest}
  const page=await visit('/play',ticket)
  assert.ok(page.body.includes('data-guest="1"')&&!page.body.includes(guest))
  assert.equal((await visit('/api/admit',{}, {guest:true})).status,400)
  const [a,b]=await Promise.all([visit('/api/admit',ticket,{guest:true}),visit('/api/admit',ticket,{guest:true})])
  assert.deepEqual([a.status,b.status].sort(),[200,400])
  const winner=a.status===200?a:b,friend=winner.cookie.split(';')[0]
  assert.ok(friend!==cookie&&!winner.body.includes(guest))
  assert.ok(await connect(friend))
  assert.equal((await visit('/api/admit',{...ticket,cookie:friend},{guest:true})).cookie,'')
  const row=await visit('/api/admit',{'x-wj-seat':second,'x-real-ip':'127.0.0.2'},{guest:true})
  assert.equal(row.status,200)
  assert.ok(await connect(row.cookie.split(';')[0]))
  assert.equal(db.get('SELECT count(*) n FROM admissions')!.n,4)
  assert.equal(db.get('SELECT count(*) n FROM admissions WHERE source=?',guest)!.n,0)
  const th=new Throttle()
  assert.ok(th.allow('a',1)&&!th.allow('a',1)&&th.allow('b',1))
  assert.throws(()=>new Access('http://'+domain,digest(key)))
  assert.throws(()=>new Access(origin,''))
  console.log('PASS invitation: separate credentials and cookie, session persistence, proxy origin, quotas, revoked and anonymous access denied')
 }finally{await server.close();db.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
