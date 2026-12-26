import assert from 'node:assert/strict'
import {Battle} from '../server/battle.ts'
import {giveShield,restore,monsterHurt,strike} from '../server/impact.ts'
import {db,ids,bout,Dummy} from './dojo.ts'
import {Mob} from '../server/actors.ts'
import {Writer,Reader} from '../shared/wire.ts'
import {pvpScale} from '../shared/balance.ts'
function step(b:Battle,n=15){b.started=true;b.countdown=0;for(let i=0;i<n;i++)b.step()}
try{
 const r=new Dummy(db,'duel',0,0,[])
 const mage=r.add(ids[1],1,{x:761,y:895}),foe=r.add(ids[0],2,{x:989,y:895})
 r.combatRandom=()=>.95
 r.press(mage,1);step(r)
 assert.ok(foe.hp<foe.max&&foe.stun>.3&&foe.controlGuard>1)
 assert.equal(mage.shield,0)
 const remaining=foe.controlGuard;mage.cold[1]=0;mage.recover=0
 r.press(mage,1);step(r,27)
 assert.ok(foe.stun<=0&&foe.controlGuard<remaining)
 foe.immune=2;mage.cold[1]=0;mage.recover=0
 const hp=foe.hp;r.press(mage,1);step(r)
 assert.equal(foe.hp,hp)
 const doc=r.add(ids[3],2,{x:1033,y:895})
 assert.equal(doc.companion?.i,-2)
 assert.equal(doc.companion?.owner,doc.id)
 const w=new Dummy(db,'trial',0,0,[ids[0],ids[3],ids[4]])
 const [sword,medic,tank]=Array.from(w.players.values())
 assert.equal(medic.companion,undefined)
 const e=new Mob(-52,7,440,900,20)
 w.mobs=[e];w.countdown=0
 const writer=new Writer(),reader=new Reader()
 const frame=()=>reader.decode(writer.encode({t:'frame',f:w.snapshot(medic)}))
 frame()
 sword.hp-=80;restore(w,medic,sword,130);restore(w,medic,sword,100)
 medic.hp-=52;restore(w,medic,medic,300)
 assert.equal(medic.totals.healed,132)
 assert.equal(medic.totals.aided,80)
 giveShield(w,tank,sword,86);giveShield(w,medic,sword,45)
 monsterHurt(w,e,sword,160)
 assert.equal(tank.totals.guarded,86);assert.equal(sword.totals.absorbed,86);assert.equal(medic.totals.guarded,0)
 giveShield(w,tank,tank,85);monsterHurt(w,e,tank,148)
 assert.equal(tank.totals.guarded,86)
 const f=frame()
 assert.ok(f.t==='frame');assert.equal(f.f.totals[1].aided,80);assert.equal(f.f.totals[2].guarded,86)
 const a=new Dummy(db,'trial',0,0,[ids[2]])
 const p=a.players.get(ids[2])!,target=new Mob(-52,7,p.x+106,p.y,5)
 a.combatRandom=()=>.99;a.mobs=[target]
 a.press(p,1);step(a,15);assert.equal(p.shield,40)
 const last=target.hp;p.profile.skills=[0,5,0];p.skill=2
 strike(a,p,target,1,undefined,false,1)
 const higher=last-target.hp
 const next=target.hp;strike(a,p,target,1)
 assert.ok(higher>next-target.hp)
 const v=new Dummy(db,'trial',0,0,[ids[1]])
 const m=v.players.get(ids[1])!;v.mobs=[new Mob(-31,0,m.x+165,m.y,12)]
 v.press(m,1);step(v)
 assert.equal(m.shield,29)
 for(let job=0;job<7;job++)for(const normalized of [true,false]){
  assert.ok(pvpScale(job,normalized)>.4&&pvpScale(job,normalized)<1)
  const play=()=>bout(job,(job+1)%7,33,!normalized)
  assert.deepEqual(play(),play())
 }
 console.log('PASS class rules: mirrored input replay, freeze/guard timing, PvE barrier, summoned escort, party support accounting, delta state, delayed field mastery')
}finally{db.close()}
