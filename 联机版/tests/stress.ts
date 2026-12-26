import {Store} from '../server/store.ts'
import {network} from '../server/net.ts'
import {Hub} from '../server/hub.ts'
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {WebSocket} from 'ws'
import {Reader} from '../shared/wire.ts'
import type {Packet,BattleFrame} from '../shared/protocol.ts'
import {monitorEventLoopDelay} from 'node:perf_hooks'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'wj-scale-'))
const db=new Store(join(dir,'live.sqlite')),h=new Hub(db),server=network(h,'127.0.0.1',0,'public')
const n=16,delay=monitorEventLoopDelay({resolution:10})
const world=process.env.WJ_STRESS_RIFT==='1'
const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms))
type Client={ws:WebSocket,id:number,frame?:BattleFrame,packets:number,rx:number,send:(t:string,d?:Record<string,unknown>)=>void}
async function run(){
 const base=await server.start(),errors:string[]=[]
 try{
  const users=await Promise.all(Array.from({length:n},async(_,i)=>{
   const res=await fetch(base),cookie=res.headers.get('set-cookie')!.split(';')[0]
   await res.text()
   const ws=new WebSocket(base.replace('http','ws')+'/game',{headers:{cookie,origin:base}})
   let seq=0
   const user:Client={ws,id:0,packets:0,rx:0,send:(t,d)=>ws.send(JSON.stringify({seq:++seq,t,...d}))}
   const reader=new Reader()
   ws.on('message',raw=>{
    const v:Packet=reader.decode(String(raw))
    if(v.t==='hello'&&!v.heroes.length)user.send('create',{name:'云中客'+i,job:i%4})
    if(v.t==='profile')user.id=v.p.id
    if(v.t==='toast'&&v.bad)errors.push(v.text)
    if(v.t==='frame'){user.frame=v.f;user.packets++;user.rx+=Buffer.byteLength(String(raw))}
   })
   return user
  }))
  for(let i=0;i<100&&!users.every(p=>p.id);i++)await wait(30)
  assert.equal(h.online.size,n)
  users.forEach((v,i)=>{
   if(world){
    h.online.get(v.id)!.setProfile(db.mutate(v.id,'stress','压测',p=>{p.xp=500;p.equipped[1]='g.2.2.1.1'}))
    v.send('rift',{zone:2,accept:true})
   }else v.send('start',{zone:i%2,hard:0})
  })
  for(let i=0;i<100&&!users.every(p=>p.frame);i++)await wait(30)
  assert.equal(h.rooms.size,world?1:n)
  if(world){
   const room=[...h.rooms][0]
   assert.equal(room.mode,'rift');assert.equal(room.players.size,n)
   assert.ok(users.every(p=>p.frame?.room===room.id))
   const e=room.mobs.find(a=>a.boss)!
   for(const [i,v] of users.entries()){
    const theta=i*2*Math.PI/n
    Object.assign(room.players.get(v.id)!,{x:e.x+104*Math.cos(theta),y:e.y+104*Math.sin(theta),lock:e.id})
   }
  }
  delay.enable();const start=performance.now()
  for(let k=0;k<(world?160:110);k++){
   users.forEach((u,i)=>{
    const p=u.frame!.actors.find(x=>x.id===u.id)
    if(!p?.hp||u.frame?.outcome)return
    u.send('input',{x:world&&k<65?0:k<13?.62:Math.cos(k/17),y:world&&k<65?0:k<13?0:Math.sin(k/17),held:true})
    if(k%20===1)u.send('press',{k:k%40>1?1:2})
    if(k%19===3)u.send('pick',{all:true})
   })
   await wait(85)
  }
  const elapsed=(performance.now()-start)/1000;delay.disable()
  const ticks=users.map(v=>v.packets/elapsed)
  const stats={clients:n,rooms:h.rooms.size,seconds:+elapsed.toFixed(2),perClientMinFPS:+Math.min(...ticks).toFixed(2),perClientMeanFPS:+(ticks.reduce((a,b)=>a+b)/n).toFixed(2),
    KiBpsPerClient:+(users.reduce((a,b)=>a+b.rx,0)/n/elapsed/1024).toFixed(2),loopP99ms:+(delay.percentile(99)/1e6).toFixed(2),lagOver200ms:h.lagged,errors:errors.length,
    savedKills:db.get("SELECT count(*) n FROM journal WHERE label='击败'")!.n}
  console.log(stats)
  assert.ok(stats.perClientMinFPS>=15)
  assert.ok(stats.savedKills>0);assert.equal(errors.length,0)
  assert.equal(db.get('PRAGMA integrity_check')?.integrity_check,'ok')
  assert.equal(db.all('PRAGMA foreign_key_check').length,0)
  mkdirSync('验证',{recursive:true})
  if(world){
   assert.equal(db.get('SELECT COUNT(*) n FROM myth_kills WHERE zone=2')!.n,1)
   assert.ok(db.all('SELECT * FROM field_kills').length>0)
   assert.ok(users.every(v=>v.frame!.drops.every(d=>db.get('SELECT owner FROM pending WHERE uid=?',d.uid)?.owner===v.id||!db.get('SELECT 1 FROM pending WHERE uid=?',d.uid))))
  }
  writeFileSync(world?'验证/首领并发实测.json':'验证/并发实测.json',JSON.stringify(stats,null,2))
 }finally{delay.disable();await server.close();db.close();rmSync(dir,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
