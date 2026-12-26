import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {Hub} from '../server/hub.ts'
import {Rift} from '../server/rift.ts'
import {monsterHurt,strike,restore,giveShield} from '../server/impact.ts'
import {createParty} from '../server/party.ts'
import {gkey} from '../shared/model.ts'
import {ancients} from '../shared/loot.ts'
import {rifts} from '../shared/rifts.ts'
import type {Data} from '../server/economy.ts'
import type {Packet} from '../shared/protocol.ts'
import {history} from '../server/outlaw.ts'
import {dist} from '../shared/ground.ts'
const db=new Store(':memory:'),h=new Hub(db)
function player(name:string,j=0){
 const account=db.login(''),packets:Packet[]=[]
 const l=h.open(account.aid,account.key,p=>packets.push(p))
 let seq=0
 const dispatch=(t:string,d:Data={})=>h.dispatch(l,{t,seq:++seq,rid:'riftcase_'+seq,...d})
 dispatch('create',{name,job:j})
 return {u:l.member!,dispatch,packets}
}
const a=player('山海'),b=player('灯客',3),c=player('北风',2),d=player('听雨',1)
try{
 assert.throws(()=>a.dispatch('rift',{zone:0,accept:true}),/2 级/)
 assert.throws(()=>a.dispatch('rift',{zone:0}),/交战/)
 assert.throws(()=>a.dispatch('rift',{zone:3,accept:true}))
 const party=createParty(a.u)
 party.ids.push(b.u.id);b.u.party=party
 const players=[a,b,c,d]
 for(const v of players)v.u.setProfile(db.mutate(v.u.id,'level-up','测试',p=>{p.xp=110;p.equipped[1]=gkey(2,1)}))
 for(const [zone,land] of rifts.entries()){
  const r=new Rift(h,zone,()=>0)
  h.rooms.add(r)
  for(const v of players)v.dispatch('rift',{zone,accept:true})
  const [p,m,q,idle]=players.map(v=>v.u.fighter!)
  const e=r.boss!
  assert.ok(e&&r.mobs.every(v=>r.ground.valid(v,v.r)))
  assert.ok([...r.players.values()].every(v=>r.ground.valid(v,v.r)))
  assert.ok(land.points.every(v=>r.ground.valid(v,24)))
  assert.ok(players.every(v=>v.u.room===r))
  assert.ok(r.snapshot(p).danger?.free)
  assert.equal(p.camp,m.camp);assert.notEqual(m.camp,q.camp)
  assert.throws(()=>a.dispatch('stance',{room:r.id,open:false}),/始终/)
  r.elapsed=6.2;r.frame=372
  for(const v of [p,m,q,idle])Object.assign(v,{x:e.x-70,y:e.y,immune:0})
  assert.ok(r.mayStrike(p,q));assert.ok(!r.mayStrike(p,m))
  if(zone===0){
   strike(r,q,p,500)
   const duel=history(db,q.id)[0]
   assert.equal(duel.rate,30);assert.equal(duel.why,'自由争夺')
   assert.equal(duel.crime,0);assert.ok(duel.sku)
   r.revive(p);p.immune=0
   r.elapsed=19;r.frame=1140
  }
  e.alerted=true
  // PvP wounds and overhealing never count toward the boss.
  strike(r,q,p,.21)
  restore(r,m,p,999)
  assert.equal(r.marks.size,0)
  monsterHurt(r,e,p,156)
  assert.equal(r.marks.has(p.id),false)
  r.press(p,5,e.id)
  monsterHurt(r,e,p,16)
  assert.ok(r.marks.get(p.id)!.help>0)
  restore(r,m,p,999)
  giveShield(r,m,p,145)
  const before=r.marks.get(m.id)!.help
  monsterHurt(r,e,p,78)
  assert.ok(before>0&&r.marks.get(m.id)!.help>before)
  assert.equal(r.snapshot(m).rite!.eligible,true)
  strike(r,p,e,12)
  assert.ok(r.snapshot(p).rite!.eligible)
  assert.ok(!r.snapshot(idle).rite!.eligible)
  const stock=r.board.for(p.id).length
  if(zone===0){
   const prepare=r.board.prepare.bind(r.board)
   let i=0
   r.board.prepare=(...args:Parameters<typeof prepare>)=>{
    const v=prepare(...args)
    if(++i===2)throw new Error('test-rollback')
    return v
   }
   assert.throws(()=>strike(r,p,e,5000),/test-rollback/)
   assert.equal(r.board.for(p.id).length,stock)
   assert.equal(db.profile(p.id).counts.mob15,undefined)
   assert.equal(db.all('SELECT * FROM myth_kills').length,0)
   assert.equal(db.all('SELECT * FROM respawns WHERE zone=200').length,0)
   r.board.prepare=prepare
   e.immune=0
  }
  // An unrelated player taking just the final hit does not steal the reward.
  e.hp=1;strike(r,q,e,10)
  assert.ok(!e.hp);assert.ok(!r.boss)
  assert.equal(r.report.length,2)
  assert.ok(r.snapshot(m).rite!.finished)
  assert.equal(db.profile(q.id).counts['mob'+e.i],undefined)
  assert.equal(db.profile(m.id).counts['mob'+e.i],1)
  assert.equal(db.profile(idle.id).counts['mob'+e.i],undefined)
  assert.equal(r.board.for(idle.id).length,0)
  assert.ok(r.board.for(p.id).some(t=>t.sku===ancients[e.i].resource))
  assert.ok(r.board.for(m.id).some(t=>t.sku.split('.')[2]==='4'))
  r.down(e,p)
  assert.equal(db.profile(p.id).counts['mob'+e.i],1)
  assert.ok(new Rift(h,zone).remaining>land.cooldown-1)
  a.dispatch('riftInfo')
  const info=a.packets.at(-1)!
  assert.ok(info.t==='riftInfo'&&info.lands[zone].top.length===2&&info.lands[zone].hp===0&&info.lands[zone].population===4)
  assert.equal(dist(p,e),70)
  a.dispatch('pick',{all:true})
  r.elapsed+=12
  for(const v of players)v.dispatch('home')
  assert.equal(b.u.p.mail[ancients[e.i].resource],1)
  assert.equal(db.all('SELECT * FROM pending').length,0)
  const again=new Rift(h,zone)
  assert.equal(!!again.boss,false)
  again.refresh(Date.now()+(land.cooldown+2)*1000)
  assert.equal(again.boss?.i,land.boss)
 }
 assert.equal(db.all('SELECT * FROM myth_kills').length,3)
 for(const [act,k] of [['glow','wisp'],['learn','lore']]){
  a.dispatch('item',{act,k});assert.equal(a.u.p.counts[k],1)
  assert.throws(()=>a.dispatch('item',{act,k}),/解锁|不足|包裹/)
 }
 assert.ok(a.u.pose().aura)
 a.dispatch('prefs',{prefs:{aura:false}})
 assert.ok(!a.u.pose().aura)
 console.log('PASS 3 shared rifts: level, consent, team, PK loss, support, no PK farm, last hit, rollback, private myth drops, rank, cooldown, mail and unlocks')
}finally{db.close()}
