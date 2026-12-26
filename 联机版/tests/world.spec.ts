import assert from 'node:assert/strict'
import {Hub} from '../server/hub.ts'
import {Store} from '../server/store.ts'
import {Wild} from '../server/outdoors.ts'
import {strike} from '../server/impact.ts'
import {layout,provinces,perTown,tileKey} from '../shared/world.ts'
import {dist} from '../shared/ground.ts'
import {mobs} from '../shared/data.ts'
import {dayStamp} from '../shared/economy.ts'
import {createParty} from '../server/party.ts'
import type {Packet} from '../shared/protocol.ts'
import type {Data} from '../server/economy.ts'

const db=new Store(':memory:'),h=new Hub(db)
function player(name:string,j=0){
 const user=db.login(''),packets:Packet[]=[]
 const l=h.open(user.aid,user.key,q=>packets.push(q))
 let seq=0
 function dispatch(t:string,d:Data={}){
  h.dispatch(l,{t,seq:++seq,rid:'quest-case-'+seq,...d})
 }
 dispatch('create',{name,job:j})
 return {l,dispatch,u:l.member!,packets}
}
const a=player('阿林'),b=player('白鹭',3),v=player('苍山',1)
try{
 a.dispatch('offering',{zone:0})
 assert.equal(a.u.p.counts[perTown(0)],dayStamp())
 assert.equal(a.u.p.bag.pot,9)
 assert.throws(()=>a.dispatch('offering',{zone:0}))
 assert.throws(()=>a.dispatch('travel',{zone:8}))
 assert.throws(()=>a.dispatch('roam',{zone:4}))
 const party=createParty(a.u)
 b.u.party=party;party.ids.push(b.u.id)
 for(const [zone,q] of provinces.entries()){
  const g=layout('field',zone)
  for(const z of [...q.nests,...q.mines])assert.ok(g.valid(z,'i'in z?mobs[z.i][7]:2),q.name+' 位置 '+JSON.stringify(z))
  for(const o of q.obstacles){
   const start={x:o.x-o.r-49,y:o.y,r:21},end={x:o.x+o.r+49,y:o.y}
   assert.equal(g.clear(start,end),false)
   assert.equal(g.move(start,{x:1,y:0},120,false),false);assert.ok(g.valid(start,start.r))
   for(let i=0;i<100&&dist(start,end)>7;i++)g.move(start,g.seek(start,end),6)
   assert.ok(dist(start,end)<10,q.name+' 绕路未抵达 '+JSON.stringify(o))
  }
  for(const x of [a,b,v]){
   if(zone)x.dispatch('travel',{zone})
   assert.equal(x.u.p.counts['visit'+zone],1)
   x.dispatch('roam',{zone})
  }
  const r=a.u.room as Wild
  assert.ok(r instanceof Wild);assert.equal(r,b.u.room);assert.equal(v.u.room,r)
  assert.equal(r.mobs.length,q.nests.length)
  assert.throws(()=>a.dispatch('travel',{zone:0}))
  assert.throws(()=>a.dispatch('gather',{i:2}))
  const p=a.u.fighter!,medic=b.u.fighter!,mine=q.mines[0]
  Object.assign(p,{x:mine.x,y:mine.y})
  a.dispatch('gather',{i:0});assert.ok(db.profile(p.id).counts[tileKey(zone,0)]>Date.now())
  assert.throws(()=>a.dispatch('gather',{i:0}))
  const boss=r.mobs.find(m=>m.boss)!
  const loc={x:boss.x-100,y:boss.y}
  Object.assign(p,loc);Object.assign(medic,loc);Object.assign(v.u.fighter!,loc)
  strike(r,p,boss,1500)
  assert.equal(db.profile(p.id).counts.world,zone+1)
  assert.equal(db.profile(medic.id).counts.world,zone+1)
  assert.equal(db.profile(v.u.id).counts.world,undefined)
  r.step()
  assert.equal(r.timers.size,1)
  for(const x of [a,b,v])x.dispatch('home')
  assert.equal(h.rooms.size,0)
  a.dispatch('roam',{zone})
  const again=a.u.room as Wild
  assert.ok(!again.mobs.some(m=>m.boss))
  again.refresh(Date.now()+151000)
  assert.ok(again.mobs.some(m=>m.boss))
  a.dispatch('home')
 }
 a.dispatch('view',{tab:'atlas'})
 assert.equal(a.packets.at(-1)?.t,'atlas')
 assert.ok(a.u.p.mail.seal>=10);assert.ok(!v.u.p.mail.seal)
 console.log('PASS 5 public maps, 20 colliders and routing, timed harvest, boss participants, cooldowns across re-entry, daily supplies')
}finally{db.close()}
