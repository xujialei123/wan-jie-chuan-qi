import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {Hub} from '../server/hub.ts'
import {Contest} from '../server/contest.ts'
import {strike,monsterHurt} from '../server/impact.ts'
import {Pet} from '../server/actors.ts'
import {createParty} from '../server/party.ts'
import {gkey} from '../shared/model.ts'
import type {Data} from '../server/economy.ts'
import type {Packet} from '../shared/protocol.ts'
import {history} from '../server/outlaw.ts'
const db=new Store(':memory:'),h=new Hub(db)
function player(name:string,j=0){
 const account=db.login(''),packets:Packet[]=[]
 let l=h.open(account.aid,account.key,p=>packets.push(p)),seq=0
 const dispatch=(t:string,d:Data={})=>h.dispatch(l,{t,seq:++seq,rid:'contest-case-'+seq,...d})
 dispatch('create',{name,job:j})
 const u=l.member!
 const disconnect=()=>h.close(l)
 const resume=()=>{l=h.open(account.aid,account.key,p=>packets.push(p));dispatch('enter',{id:u.id})}
 return {account,u,dispatch,packets,disconnect,resume}
}
const a=player('赤枫'),b=player('夜色',2),c=player('柏松',3),e=player('新手')
try{
 const enter={zone:1,accept:true}
 assert.throws(()=>a.dispatch('hunt',{zone:0,accept:true}))
 assert.throws(()=>b.dispatch('hunt',enter),/当地/)
 e.dispatch('travel',{zone:1});assert.throws(()=>e.dispatch('hunt',enter),/2 级/)
 assert.throws(()=>e.dispatch('hunt',{zone:1}),/爆装/)
 const team=createParty(a.u);team.ids.push(c.u.id);c.u.party=team
 const item=gkey(2,2,1,1)
 for(const x of [a,b,c]){
  x.u.setProfile(db.mutate(x.u.id,'level-up','测试',p=>{p.xp=100;p.equipped[1]=item}))
  x.dispatch('travel',{zone:1})
 }
 const r=new Contest(h,1,()=>0);h.rooms.add(r)
 for(const x of [a,b,c])x.dispatch('hunt',enter)
 e.dispatch('roam',{zone:1});assert.notEqual(e.u.room,r)
 const p=a.u.fighter!,q=b.u.fighter!,med=c.u.fighter!
 assert.equal(med.camp,p.camp);assert.notEqual(q.camp,p.camp)
 assert.equal(r.friends(p).includes(q),false)
 assert.ok(r.friends(p).includes(med))
 const ready={room:r.id,open:true,accept:true}
 assert.throws(()=>a.dispatch('stance',{...ready,accept:false}),/确认/)
 assert.throws(()=>a.dispatch('stance',{...ready,room:'stale'}),/变化/)
 a.dispatch('stance',ready)
 const q0=q.max
 strike(r,p,q,5);assert.equal(q.hp,q0)
 assert.ok(r.snapshot(q).danger!.guard)
 const pack=r.mobs;r.mobs=[]
 const step=(seconds:number)=>{for(let i=0;i<60*seconds;i++)r.step()}
 step(6.1)
 assert.equal(r.snapshot(q).danger!.guard,0)
 strike(r,p,med,2);assert.equal(med.hp,med.max)
 strike(r,q,p,10);assert.equal(p.hp,p.max)
 const pet=new Pet(r.nextId(),p,-4)
 strike(r,p,q,10,pet);assert.equal(q.hp,q0)
 a.dispatch('press',{k:5,target:q.id});assert.equal(p.lock,q.id)
 a.dispatch('press',{k:0});step(.17)
 assert.ok(q.hp<q0)
 assert.ok(r.snapshot(q).danger!.revenges.includes(p.id))
 assert.throws(()=>a.dispatch('home'),/脱战/)
 assert.throws(()=>a.dispatch('stance',{room:r.id,open:false}),/脱战/)
 a.disconnect();assert.ok(p.offline)
 a.resume();assert.equal(a.u.fighter,p);assert.ok(!p.offline);assert.equal(p.lock,q.id)
 strike(r,q,p,1000)
 assert.equal(p.hp,0);assert.equal(history(db,q.id)[0].why,'正当还击')
 assert.equal(q.profile.counts.crime,undefined);assert.equal(p.profile.equipped[1],null)
 assert.ok(r.snapshot(p).danger!.grace)
 const drop=r.board.for(q.id)[0]
 assert.equal(drop.sku,item);assert.equal(r.board.for(med.id).length,0)
 c.dispatch('pick',{uid:drop.uid});assert.equal(r.board.for(q.id).length,1)
 b.dispatch('pick',{uid:drop.uid});assert.equal(db.profile(q.id).bag[item],1)
 step(9.2)
 assert.ok(p.hp);assert.ok(r.snapshot(p).danger!.guard)
 assert.equal(r.snapshot(p).danger!.open,false)
 step(6.2)
 assert.equal(r.opponents(q).includes(p),false)
 a.dispatch('stance',ready)
 strike(r,p,q,900)
 assert.equal(p.profile.counts.crime,100);assert.equal(q.profile.equipped[1],null)
 assert.equal(r.snapshot(p).actors.find(v=>v.id===p.id)?.crime,100)
 b.dispatch('home');assert.equal(b.u.room,undefined)
 assert.equal(r.board.for(p.id).length,1)
 a.dispatch('pkHistory');assert.equal(a.packets.at(-1)?.t,'pkHistory')
 step(11);a.dispatch('home')
 assert.equal(a.u.p.mail[item],1)
 assert.equal(a.u.pose().crime,100)
 const boss=pack.find(v=>v.boss)!
 r.mobs=[boss];Object.assign(med,{x:boss.x-50,y:boss.y,immune:0})
 monsterHurt(r,boss,med,1e5)
 assert.equal(med.hp,0);assert.equal(history(db,med.id).length,0)
 assert.equal(db.profile(med.id).equipped[1],item)
 c.dispatch('home');e.dispatch('home')
 a.dispatch('hunt',enter)
 const alt=db.create(a.account.aid,'赤山',2)
 db.mutate(alt.id,'level','测试',v=>{v.xp=90;v.counts.place=1})
 const second=h.open(a.account.aid,a.account.key,()=>{})
 h.enter(second,alt.id)
 assert.throws(()=>h.dispatch(second,{seq:1,t:'hunt',...enter}),/同账号/)
 a.disconnect()
 h.cleanup(Date.now()+13000);assert.equal(a.u.room,undefined)
 a.resume();assert.equal(a.u.p.counts.crime,100)
 console.log('PASS wilderness PK: consent, level, same account, allies, pet, manual attack, reprisal, 10s lock, disconnect, 9s respawn, PvE, name, history, loss and loot rights')
}finally{db.close()}
