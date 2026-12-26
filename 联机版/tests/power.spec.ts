import assert from 'node:assert/strict'
import {Store} from './storage.ts'
import {change,preferences} from '../server/economy.ts'
import {leaders} from '../server/society.ts'
import {power,sources,recommend,exchange,breakdown,compareItem,discoveries} from '../shared/power.ts'
import {describe,gkey,grant,pack,pieces,safe,statBlock,type Profile} from '../shared/model.ts'
import {changes} from '../shared/sets.ts'
import {rng} from '../shared/loot.ts'
const db=new Store(':memory:'),random=rng(796)
const blank=()=>Array<string|null>(10).fill(null)
function held(p:Profile){
 const counts={...p.bag}
 for(const k of p.equipped)if(k)counts[k]=(counts[k]||0)+1
 return counts
}
try{
 const original=db.create(db.login('').aid,'江畔风',0),id=original.id
 assert.equal(original.counts.power,power(original))
 for(let i=0;i<7;i++){
  const p={...original,job:i,equipped:blank()}
  assert.equal(power(p),1000)
  assert.ok(power({...p,rank:1})>power(p))
  assert.ok(power({...p,xp:80})>power(p))
  assert.ok(power({...p,skills:[1,0,0]})>power(p))
  assert.equal(power({...p,gold:9999,counts:{wisp:1,tonic:1,crime:300}}),1000)
 }
 const heal=describe(gkey(3,3))
 assert.ok(compareItem({...original,job:3},heal).delta>compareItem(original,heal).delta)
 const p=db.mutate(id,'setup','test',p=>{
  p.gold=999;p.xp=809;p.focus=3
  p.equipped=blank()
  for(const id of [0,4,12,16,14])p.equipped[id/2]=gkey(id,2,2)
  p.bag={}
  for(const id of [0,1,3,7,9,10,15,19])grant(p,gkey(id,4,id%9,3),1,false)
  p.locked=[gkey(9,4,0,3)]
 })
 const preview=recommend(p),before=held(p)
 assert.equal(preview.lost.length,0);assert.equal(preview.worn[4],null)
 assert.ok(preview.delta>0&&preview.parts.length>=4)
 assert.equal(pieces(preview.worn)[0],5)
 const breakSet=p.equipped.slice();breakSet[0]=gkey(1,4,1,3)
 const stale={worn:preview.worn,revision:p.revision-1}
 const attempt=(data:unknown)=>change(db,id,'test','autoWear',data as Record<string,unknown>)
 assert.throws(()=>attempt(stale),/重新预览/)
 for(const worn of [[],[1,2],{},null,breakSet,[...preview.worn.slice(1),null],Array(10).fill(gkey(0)),p.equipped]){
  assert.throws(()=>attempt({worn,revision:p.revision}))
  assert.equal(db.profile(id).revision,p.revision)
 }
 const locked=preview.worn.slice();locked[4]=p.locked[0]
 assert.throws(()=>attempt({worn:locked,revision:p.revision}),/锁/)
 assert.equal(db.seen(id,'test'),false)
 const after=attempt({worn:preview.worn,revision:p.revision})
 assert.deepEqual(held(after),before)
 assert.equal(after.counts.power,preview.after)
 assert.equal(after.counts.equip,preview.parts.length)
 assert.deepEqual(attempt(stale),after)
 assert.equal(leaders(db).power[0].value,power(after))
 for(const row of sources(after)){
  assert.equal(row.total,+(row.data.reduce((x,y)=>x+y,0)-row.clipped).toFixed(1))
 }
 const capped={...after,equipped:blank()}
 for(const k of [3,15,19])capped.equipped[Math.floor(k/2)]=gkey(k,4,2,5)
 assert.equal(statBlock(capped).cdr,30)
 assert.ok(sources(capped).find(r=>r.k==='cdr')!.clipped>0)
 assert.equal(breakdown(capped).effects,26)
 const newKey=gkey(2,4,1,4),given={...original,bag:{...original.bag,[newKey]:1}}
 assert.equal(discoveries(original,given).length,1)
 assert.equal(discoveries({...original,bank:{[newKey]:1}},given).length,0)
 assert.equal(discoveries(given,{...given,bag:{...given.bag,[gkey(14,1)]:1}}).length,0)
 preferences(given,{notify:'up'})
 assert.equal(discoveries(original,given).length,1)
 preferences(given,{notify:'off'})
 assert.equal(discoveries(original,given).length,0)
 assert.throws(()=>preferences(given,{notify:7 as any}))
 // Filled pack. Swapping one of two stacked weapons for the worn item would require another slot.
 const full={...original,bag:{[gkey(0,4)]:2},equipped:original.equipped.slice()}
 for(let i=0;i<23;i++)full.bag[gkey(16,2,i%8,Math.floor(i/8))]=1
 safe(full)
 const withWeapon=full.equipped.slice();withWeapon[0]=gkey(0,4)
 assert.throws(()=>exchange(full,withWeapon,full.revision),/格数/)
 const best=recommend(full)
 assert.equal(best.worn[0],gkey(0,4))
 exchange(full,best.worn,full.revision);safe(full)
 assert.equal(pack(full).used,24)
 let tested=0
 for(let run=0;run<100;run++){
  const v:Profile={...original,job:run%7,equipped:blank(),stretch:5,bag:{},locked:[],counts:{}}
  for(let i=0;i<24;i++){
   const k=gkey(Math.floor(random()*20),Math.floor(random()*5),Math.floor(random()*10)-1,Math.floor(random()*6))
   if(i<6)v.equipped[describe(k).gear!.slot]=k
   else grant(v,k,1,true)
   if(i%11===1)v.locked.push(k)
  }
  safe(v)
  const items=held(v),typed=recommend(v),was=pieces(v.equipped),old=power(v)
  assert.ok(typed.delta>=0)
  if(typed.delta){
   exchange(v,typed.worn,v.revision)
   assert.equal(power(v),typed.after);assert.ok(power(v)>old)
   assert.equal(changes(was,pieces(v.equipped)).lost.length,0)
   assert.deepEqual(held(v),items);safe(v)
   tested++
  }
 }
 assert.ok(tested>=90)
 console.log('PASS power: seven careers, skill levels, effective caps, duplicate proc, active tiers, revision and lock checks, filled pack, inbox, board, 100 generated loadouts')
}finally{db.close()}
