import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {Hub} from '../server/hub.ts'
import {tales,titleOf} from '../shared/fates.ts'
import type {Data} from '../server/economy.ts'
const db=new Store(':memory:'),h=new Hub(db)
function next(name:string){
 const key=db.login('')
 const link=h.open(key.aid,key.key,()=>{})
 let seq=0
 const send=(t:string,v:Data={})=>h.dispatch(link,{t,seq:++seq,rid:'evt-case-'+seq,...v})
 send('create',{name,job:0})
 const u=link.member!
 function trigger(i:number,choice=0){
  const q=tales[i]
  if(u.location!==q.town)send('travel',{zone:q.town})
  u.x=q.x;u.y=q.y;send('fate',{i,choice})
 }
 return {send,u,trigger}
}
const a=next('裁云'),b=next('对影')
try{
 assert.throws(()=>a.send('fate',{i:0,choice:0}))
 assert.throws(()=>a.trigger(0))
 for(const v of [a,b]){
  v.send('item',{act:'claim',i:0})
  assert.throws(()=>v.trigger(0,2))
  v.trigger(0,v===a?0:1)
  assert.throws(()=>v.trigger(0))
  assert.equal(v.u.p.counts.fates,1)
  v.u.setProfile(db.mutate(v.u.id,'make:story','测试',p=>Object.assign(p.counts,{world:1,kills:4,gather:1,clear0:1,clear1:1,mob12:1,mob13:1})))
  v.trigger(1);v.trigger(2);v.trigger(3);v.trigger(4);v.trigger(5)
  assert.equal(v.u.p.counts.fates,6)
 }
 a.trigger(6,1)
 assert.throws(()=>b.trigger(6,0))
 assert.equal(titleOf(a.u.p),'执晷人');assert.equal(b.u.p.counts.fates,6)
 b.trigger(7)
 assert.throws(()=>a.trigger(7))
 assert.equal(titleOf(b.u.p),'守关人')
 assert.equal(db.all('SELECT * FROM fates WHERE scope=0').length,2)
 assert.equal(db.all('SELECT * FROM fates').length,14)
 assert.equal(db.get('PRAGMA integrity_check')?.integrity_check,'ok')
 console.log('PASS 8 tales, proximity, gates, mutually exclusive endings, once per hero and server-wide winners')
}finally{db.close()}
