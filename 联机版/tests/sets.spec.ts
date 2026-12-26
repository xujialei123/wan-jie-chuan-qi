import {Store} from '../server/store.ts'
import {Battle} from '../server/battle.ts'
import {Player,Mob} from '../server/actors.ts'
import {change} from '../server/economy.ts'
import {monsterHurt,strike,restore} from '../server/impact.ts'
import {settleKill} from '../server/outlaw.ts'
import {sellOrder,buyOrder,listMarket} from '../server/trade.ts'
import {recipes,setRecipes} from '../shared/economy.ts'
import {gkey,describe,statBlock,pieces} from '../shared/model.ts'
import {regalia,changes,grants,group,wornSets} from '../shared/sets.ts'
import {stats} from '../shared/loot.ts'
import assert from 'node:assert/strict'

const db=new Store(':memory:')
try{
 const ids=regalia.map((v,i)=>db.create(db.login('').aid,'朝暮'+i,i).id)
 assert.deepEqual(regalia.flatMap(t=>t.items).sort((a,b)=>a-b),Array.from({length:20},(_,i)=>i))
 for(const [i,set] of regalia.entries()){
  assert.equal(new Set(set.items.map(v=>Math.floor(v/2))).size,5)
  const gear=set.items.map((id,j)=>describe(gkey(id,2+j%3)).gear!)
  for(const g of gear){
   assert.equal(group(g),i)
   assert.equal(group({...g,q:1}),-1)
   const output=describe(recipes[setRecipes[g.id]].output)
   assert.equal(output.gear!.id,g.id);assert.equal(output.q,2)
  }
  for(const n of [1,2,3,4,5]){
   const counts=wornSets(gear.slice(0,n))
   assert.equal(counts[i],n)
   assert.equal(changes(counts,[0,0,0,0]).lost.length,n>=5?3:n>=4?2:n>=2?1:0)
   assert.equal(changes([0,0,0,0],counts).gained.length,changes(counts,[0,0,0,0]).lost.length)
   const boosts=grants(counts)
   assert.equal(Object.keys(boosts).length,n>=4?2:n>=2?1:0)
  }
  assert.equal(wornSets([gear[0],gear[0]])[i],1)
  const id=ids[i]
  db.mutate(id,'equip','测试',p=>{
   p.equipped.fill(null);p.gold=1000
   for(const g of gear)p.equipped[g.slot]=gkey(g.id,g.q)
  })
  const profile=db.profile(id)
  assert.equal(pieces(profile.equipped)[i],5)
  const uniform=new Player(profile,{x:200,y:500},1,true)
  assert.deepEqual(uniform.stats,stats(i,[]))
  assert.ok(uniform.sets.every(n=>n===0))
 }
 const w=new Battle(db,'trial',0,0,ids),[tank,hit,med,dragon]=[...w.players.values()]
 const e=new Mob(-77,7,610,901,10)
 w.mobs=[e]
 assert.equal(tank.stats.def,statBlock(db.profile(tank.id)).def)
 tank.hp=130;monsterHurt(w,e,tank,37)
 assert.equal(tank.shield,Math.round(tank.max*.13));tank.shield=0
 monsterHurt(w,e,tank,10);assert.equal(tank.shield,0)
 restore(w,med,tank,12);assert.equal(tank.shield,45)
 tank.shield=0;restore(w,med,tank,12);assert.equal(tank.shield,0)
 w.elapsed=7;restore(w,med,tank,20);assert.equal(tank.shield,45)
 strike(w,hit,e,1);const last=hit.birdAt;assert.equal(last,14)
 strike(w,hit,e,1);assert.equal(hit.birdAt,last)
 assert.equal(w.events.filter(x=>x.label==='赤羽').length,1)
 dragon.cold[1]=5;dragon.cold[2]=1
 strike(w,dragon,e,1);assert.equal(dragon.cold[1],3.5);assert.equal(dragon.cold[2],0)
 strike(w,dragon,e,1);assert.equal(dragon.cold[1],3.5)
 const death=settleKill(db,{id:'proof',room:'box',winner:hit.id,fallen:tank.id,point:{x:611,y:915},land:'断旌原',free:true,defense:false},()=>0)!
 tank.update(death.lost)
 assert.equal(tank.sets[0],4)
 assert.ok(changes([5,0,0,0],tank.sets).lost.includes('玄武镇岳 · 不动'))
 db.rescue()
 const k=death.drops[0].sku
 change(db,hit.id,'receive','receive',{k})
 sellOrder(db,hit.id,'list',k,1,100)
 buyOrder(db,tank.id,listMarket(db,tank.id)[0].id,'buy')
 change(db,tank.id,'wear','equip',{k})
 assert.equal(pieces(db.profile(tank.id).equipped)[0],5)
 const ri=setRecipes[14]
 db.mutate(tank.id,'cash','测试',p=>{p.bag={ore:18,feather:4}})
 const first=change(db,tank.id,'smith','craft',{i:ri})
 assert.equal(first.bag[recipes[ri].output],1)
 assert.deepEqual(first,change(db,tank.id,'smith','craft',{i:ri}))
 console.log('PASS 20 item identities, 4 sets, 2/4/5 tiers, mixed rarities, duplicates, proc and cooldowns, arena exclusion, loss/trade/re-equip and craft once')
}finally{db.close()}
