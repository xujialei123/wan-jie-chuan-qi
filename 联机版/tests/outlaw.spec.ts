import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {DropBoard} from '../server/drops.ts'
import {settleKill,history,chooseLoss} from '../server/outlaw.ts'
import {gkey,add} from '../shared/model.ts'
import {amountAtRisk,risk} from '../shared/outlaw.ts'
import {rng} from '../shared/loot.ts'
const db=new Store(':memory:'),a=db.login(''),b=db.login('')
const winner=db.create(a.aid,'归来客',1).id,fallen=db.create(b.aid,'长安行',2).id
const event={id:'drop1',winner,fallen,room:'hunt',point:{x:760,y:925},land:'雪松径',defense:false,free:false}
const k=gkey(2,3,5,4),l=gkey(14,2,7,3)
try{
 const alt=db.create(a.aid,'同行者',0)
 assert.throws(()=>settleKill(db,{...event,fallen:alt.id},()=>0),/同账号/)
 const initial=db.mutate(fallen,'supply','测试',p=>{
  p.equipped[1]=k;p.locked=[k,l];add(p.bag,l,3);add(p.bank,k,2);add(p.mail,l,8)
 })
 assert.equal(amountAtRisk(initial),4)
 assert.equal(chooseLoss(initial,()=>0)?.k,k)
 assert.equal(chooseLoss(initial,()=>.99999)?.k,l)
 assert.equal(chooseLoss(db.profile(winner),()=>0),undefined)
 // An injected journal failure must roll back both heroes, the drop and the kill row.
 const log=db.log.bind(db)
 db.log=(...args)=>{if(args[0]===fallen)throw Error('interrupted');log(...args)}
 assert.throws(()=>settleKill(db,event,()=>0,1000),/interrupted/)
 db.log=log
 assert.equal(db.profile(winner).counts.crime,undefined)
 assert.equal(db.profile(fallen).equipped[1],k);assert.equal(db.all('SELECT * FROM pending').length,0)
 assert.equal(history(db,winner).length,0)
 const r=settleKill(db,event,()=>0,1000)!
 assert.equal(r.won.counts.crime,100);assert.equal(r.lost.equipped[1],null);assert.ok(r.lost.equipped[0])
 assert.equal(r.lost.bag[l],3);assert.equal(r.lost.bank[k],2);assert.equal(r.lost.mail[l],8)
 assert.equal(r.drops[0].sku,k);assert.equal(r.origin,'穿戴')
 assert.equal(settleKill(db,event,()=>0),undefined);assert.equal(history(db,fallen).length,1)
 const board=new DropBoard(db,event.room);board.attach(winner,r.drops)
 assert.equal(board.pick(fallen,event.point,'one',r.drops[0].uid).taken.length,0)
 assert.equal(board.pick(winner,event.point,'one',r.drops[0].uid).taken.length,1)
 assert.equal(board.pick(winner,event.point,'one',r.drops[0].uid).taken.length,0)
 assert.equal(db.profile(winner).bag[k],1)
 const guarded=settleKill(db,{...event,id:'guard',defense:true},()=>0,91000-1)!
 assert.equal(guarded.rate,0);assert.equal(guarded.gain,0);assert.equal(guarded.lost.bag[l],3)
 const bag=settleKill(db,{...event,id:'free',free:true},()=>0,91000)!
 assert.equal(bag.rate,30);assert.equal(bag.gain,0);assert.equal(bag.lost.bag[l],2)
 assert.equal(db.rescue(),1);assert.equal(db.rescue(),0);assert.equal(db.profile(winner).mail[l],1)
 const counter=settleKill(db,{...event,id:'red',winner:fallen,fallen:winner},()=>0,92000)!
 assert.equal(counter.reason,'讨伐红名');assert.equal(counter.gain,0);assert.equal(counter.rate,55)
 assert.equal(history(db,fallen)[0].opponent,'归来客')
 board.award(winner,'monster',event.point,[],{enemy:7})
 assert.equal(db.profile(winner).counts.crime,85)
 const next=rng(9812)
 for(const [crime,target] of [[0,15],[100,55],[300,90]]){
  assert.equal(risk(crime),target)
  let n=0
  for(let i=0;i<10000;i++)if(next()<risk(crime)/100)n++
  assert.ok(Math.abs(n-100*target)<170)
 }
 console.log('PASS PvP loss: 3 x 10000 samples, atomic rollback, wear/bag/locks, bound, bank, mail, anti-repeat, pickup, recovery, reprisal, outlaw and atonement')
}finally{db.close()}
