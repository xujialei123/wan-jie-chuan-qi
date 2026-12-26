import assert from "node:assert/strict"
import {WebSocket} from 'ws'
import {Reader} from '../shared/wire.ts'
import {Store} from '../server/store.ts'
import {Hub} from '../server/hub.ts'
import {network} from '../server/net.ts'
import type {Data} from '../server/economy.ts'
import {resolve} from 'node:path'
const wait=(n:number)=>new Promise(r=>setTimeout(r,n))
async function test(){
 const s=new Store(':memory:'),h=new Hub(s),server=network(h,'127.0.0.1',0,resolve('public')),base=await server.start()
 let n=0
 async function socket(identity=''){
  const res=await fetch(base,{headers:{Cookie:identity}})
  const cookie=res.headers.get('set-cookie')!.split(';')[0]
  assert.equal(res.status,200);assert.ok(cookie.length>45)
  const ws=new WebSocket(base.replace('http','ws')+'/game',{headers:{cookie,origin:base}})
  const feed:Record<string,any>={}
  const reader=new Reader()
  ws.on('message',b=>{const d=reader.decode(b.toString());feed[d.t]=d})
  const send=(t:string,d:Data={})=>ws.send(JSON.stringify({seq:++n,t,rid:'call-0000-'+n,...d}))
  async function until(fn:()=>boolean){
   for(let i=0;i<200;i++){if(fn())return;await wait(15)}
   throw Error('timeout '+fn.toString()+' '+JSON.stringify(feed.toast))
  }
  await until(()=>!!feed.hello)
  return {feed,send,ws,cookie,until}
 }
 try{
  assert.equal((await fetch(base+'/server/main.ts')).status,404)
  assert.equal((await fetch(base+'/data/wanjie.sqlite')).status,404)
  const a=await socket(),b=await socket()
  a.send('create',{name:'云隐客',job:0});b.send('create',{name:'春山月',job:3})
  await a.until(()=>a.feed.town?.players.length===2)
  const x=a.feed.profile.p.id,y=b.feed.profile.p.id
  a.send('chat',{channel:'world',text:'桃溪见'})
  await b.until(()=>b.feed.chat?.msg.text==='桃溪见')
  const ask=async(kind:string)=>{
   a.send('invite',{kind,id:y})
   await b.until(()=>b.feed.people.soc.inbox[0]?.kind===kind)
   b.send('respond',{id:b.feed.people.soc.inbox[0].id,yes:true})
  }
  await ask('trade')
  await a.until(()=>!!a.feed.people.soc.deal)
  const id=a.feed.people.soc.deal.id
  a.send('trade',{id,act:'propose',rev:0,offer:{gold:0,items:{herb:3}}})
  await b.until(()=>b.feed.people.soc.deal.rev===1)
  b.send('trade',{id,act:'propose',rev:1,offer:{gold:0,items:{ore:2}}})
  await a.until(()=>a.feed.people.soc.deal.rev===2)
  for(const u of [a,b])u.send('trade',{id,act:'lock',rev:2})
  await a.until(()=>a.feed.people.soc.deal.locked.every(Boolean))
  for(const u of [a,b])u.send('trade',{id,act:'confirm',rev:2})
  await a.until(()=>a.feed.profile.p.bag.ore===5)
  await b.until(()=>b.feed.profile.p.bag.herb===9)
  await wait(340);await ask('party')
  await a.until(()=>a.feed.people.soc.party.ids.length===2)
  b.send('party',{act:'ready'})
  await a.until(()=>a.feed.people.soc.party.ready.length===2)
  a.send('start')
  await a.until(()=>!!a.feed.frame);await b.until(()=>!!b.feed.frame)
  assert.equal(a.feed.frame.f.room,b.feed.frame.f.room)
  assert.equal(a.feed.frame.f.actors.filter((x:any)=>x.i===-1).length,2)
  const r=h.online.get(x)!.room!;r.countdown=0
  b.send('input',{x:.68,y:0,held:false})
  const bx=r.players.get(y)!.x
  await a.until(()=>a.feed.frame.f.actors.find((u:any)=>u.id===y).x>bx+15)
  b.ws.close()
  await a.until(()=>a.feed.people.soc.members.find((u:any)=>u.id===y).online===false)
  const again=await socket(b.cookie)
  again.send('enter',{id:y});await again.until(()=>!!again.feed.frame)
  assert.equal(again.feed.frame.f.room,a.feed.frame.f.room)
  a.send('home');again.send('home')
  await again.until(()=>!h.online.get(y)?.room)
  await wait(330)
  a.send('invite',{kind:'trade',id:y});await again.until(()=>again.feed.people.soc.inbox.length===1)
  again.send('respond',{id:again.feed.people.soc.inbox[0].id,yes:true})
  await a.until(()=>!!a.feed.people.soc.deal)
  again.ws.close();await a.until(()=>!a.feed.people.soc.deal)
  assert.equal(s.all("SELECT * FROM swaps").length,1)
  console.log("PASS HTTP/ws: isolated accounts, chat, barter, ready, shared movement, room reconnect, trade disconnect, static allowlist")
 }finally{await server.close();s.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
