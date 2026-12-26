import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {Hub} from '../server/hub.ts'
import {Rift} from '../server/rift.ts'
import {dist} from '../shared/ground.ts'
import {mythMind} from '../server/rites.ts'

for(let i=0;i<3;i++){
 const db=new Store(':memory:'),h=new Hub(db),r=new Rift(h,i)
 try{
  const heroes=['江行','问舟'].map((name,k)=>{
   const a=db.login(''),l=h.open(a.aid,a.key,()=>{}),p=db.create(a.aid,name,k)
   h.enter(l,p.id)
   return r.enter(p.id)
  })
  const [p,q]=heroes
  const e=r.boss!
  const step=(seconds:number)=>{
   for(let j=0;j<Math.ceil(seconds*60);j++){
    r.frame++;r.elapsed=r.frame/60
    mythMind(r,e)
   }
  }
  const cue=(which:number)=>{
   e.cd=0;e.stun=0;e.breakTime=0;e.alerted=true;e.cycle=which;e.cast=undefined
   step(1/60)
   assert.ok(e.cast)
   return r.boss!.cast!
  }
  Object.assign(p,{x:900,y:945,immune:0});Object.assign(q,{x:548,y:912,immune:0})
  const line=cue(0)
  assert.equal(line.kind,i===2?'souls':'rays')
  const hp=p.hp
  step(line.total-.1)
  assert.equal(p.hp,hp)
  step(.13)
  assert.ok(p.hp<hp)
  const next=cue(1)
  assert.equal(next.kind,i===1?'souls':'rays')
  p.immune=q.immune=60
  const ritual=cue(2)
  assert.equal(ritual.kind,'ritual')
  Object.assign(p,r.land.points[r.rite.active[0]])
  step(.33);assert.ok(r.rite.progress[r.rite.active[0]]>0)
  Object.assign(p,{x:501,y:1170})
  step(.04);assert.equal(r.rite.progress[r.rite.active[0]],0)
  Object.assign(p,ritual.to)
  if(i===1)Object.assign(q,r.land.points[1])
  step(.7)
  const mark=r.marks.get(p.id)!.help
  assert.ok(mark>=r.minimum)
  step(ritual.t+.05)
  assert.ok(e.breakTime>2)
  assert.ok(!r.rite.active.length)
  assert.equal(r.marks.get(p.id)!.help,mark)
  r.resetBoss(e,'')
  assert.equal(r.marks.size,0)
  e.hp=Math.floor(e.max*.5)
  Object.assign(p,{x:492,y:960});Object.assign(q,{x:530,y:951})
  if(i===0){
   for(let j=0;j<3;j++){
    const c=cue(2)
    const hp=e.hp
    step(c.t+.05)
    if(j<2){
     assert.equal(r.rite.lost.length,j+1)
     assert.equal(e.hp,hp+Math.round(.04*e.max))
    }
   }
   assert.equal(e.hp,e.max)
   assert.equal(r.rite.lost.length,0);assert.equal(e.alerted,false)
  }else{
   const failed=cue(2)
   p.immune=q.immune=0;p.hp=p.max;q.hp=q.max
   if(i===1)Object.assign(p,failed.to)
   step(failed.t+.05)
   if(i===1)assert.equal(p.hp,p.max)
   else assert.ok(p.hp<p.max)
   assert.ok(q.hp<q.max)
   assert.ok(e.breakTime<=0)
  }
  r.resetBoss(e,'')
  const cry=cue(2)
  assert.ok(cry.t)
  for(const u of heroes)u.offline=true
  step(12.1)
  assert.ok(!e.alerted&&!e.cast)
  assert.equal(dist(e,e.home),0)
 }finally{db.close()}
}
console.log('PASS 3 boss move sequences: cast timing, interrupted rituals, flags lost/reset, single and double gates, lanterns and disengage')
