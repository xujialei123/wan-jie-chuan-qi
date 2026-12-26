import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {Hub} from '../server/hub.ts'
import {matches,challenge,canChallenge,enlistWar,findWar,Arena} from '../server/arena.ts'
import {invite,respond} from '../server/party.ts'
import {establish,enlist,guild,clan} from '../server/society.ts'
import {strike} from '../server/impact.ts'
import {stats} from '../shared/loot.ts'
import type {Citizen} from '../server/member.ts'
const db=new Store(':memory:'),h=new Hub(db)
function newcomer(name:string,job=0,session=db.login('')){
 const v=db.create(session.aid,name,job)
 const l=h.open(session.aid,session.key,()=>{})
 h.enter(l,v.id);return l.member!
}
function run(r:Arena,n:number){
 for(let i=0;i<Math.round(60*n);i++){r.step();if(i%4===0)r.clearEvents()}
}
function back(...us:Citizen[]){for(const x of us)h.returnHome(x)}
try{
 const identity=db.login('')
 const a=newcomer('山岚',0,identity),b=newcomer('川岫',3),e=newcomer('同门',2,identity)
 assert.throws(()=>challenge(h,a,e,'duel'),/同账号/)
 assert.throws(()=>challenge(h,a,b,'war'),/宗门/)
 const q=()=>{
  invite(h,a,{id:b.id,kind:'duel'});return b.inbox[0].id
 }
 const id=q()
 respond(h,b,{id,yes:false})
 assert.equal(!!a.room||!!b.room,false)
 assert.throws(()=>respond(h,b,{id,yes:true}))
 const x=q()
 a.setProfile(db.mutate(a.id,'change','练功',p=>{p.skills[0]=4;p.rank=2;p.xp=500;p.counts.tonic=1}))
 respond(h,b,{id:x,yes:true})
 const r=a.room! as Arena
 assert.equal(r,b.room);assert(h.rooms.has(r))
 assert.throws(()=>respond(h,b,{id:x,yes:true}))
 const red=a.fighter!,blue=b.fighter!
 assert.deepEqual(red.stats,stats(0,[]))
 assert(!red.aff.size&&red.tonic===0)
 assert.equal(r.ground.pillars.length,0)
 r.press(red,2);run(r,3.2)
 assert.equal(red.cold[2],0)
 red.hp-=100;r.press(red,4);run(r,.1)
 assert.equal(red.hp,red.max-100)
 assert.equal(red.profile.bag.pot,5)
 blue.x=red.x+75
 for(let i=0;i<45&&!r.ended;i++){r.input(red,0,0,true);run(r,.4)}
 assert(r.ended&&r.outcomes.get(a.id)==='win'&&blue.hp===0)
 assert.equal(a.p.counts.duels,1)
 assert.equal(a.p.counts.tonic,1)
 assert.equal(b.p.counts.duels,undefined)
 assert.equal(db.profile(b.id).bag.pot,5)
 assert.equal(matches(db,a.id)[0].reason,'击倒')
 assert.equal(matches(db,b.id)[0].details.length,2)
 r.settle(2,'错误');run(r,5);back(a,b)
 assert.equal(matches(db,a.id).length,1)
 challenge(h,a,b,'duel')
 const tie=a.room! as Arena
 run(tie,94);assert.equal(tie.outcomes.get(a.id),'draw')
 back(a,b)
 challenge(h,b,a,'duel')
 const dl=a.room! as Arena
 a.fighter!.hp--
 run(dl,94);assert.equal(dl.outcomes.get(b.id),'win')
 back(a,b)
 challenge(h,a,b,'duel')
 const off=b.room! as Arena
 const before=a.link!
 h.close(before);run(off,9)
 assert(!off.ended)
 const next=h.open(before.aid,before.key,()=>{})
 h.enter(next,a.id)
 assert(a.fighter&&!a.fighter.offline);assert.equal(a.room,off)
 h.close(next);run(off,16)
 assert(off.ended&&off.outcomes.get(b.id)==='win');assert.equal(!!a.room,false)
 h.enter(h.open(before.aid,before.key,()=>{}),a.id)
 assert.equal(b.p.counts.duels,undefined)
 back(b)
 challenge(h,b,a,'duel');back(b);assert.equal((a.room! as Arena).outcomes.get(b.id),'lose')
 assert.deepEqual(a.p.bag,{pot:5,ore:3,herb:6})
 back(a)
 console.log('PASS duel: consent, stale approval, base stats, potion ban, KO, draws, clock, reconnect, forfeit and persistent report')
 establish(db,a.id,'青云');establish(db,b.id,'星宿')
 const u=newcomer('天风',3),v=newcomer('白露',1),g1=guild(db,a.id)!,g2=guild(db,b.id)!
 for(const m of [u,e])enlist(db,m.id,g1.id)
 enlist(db,v.id,g2.id)
 const other=[newcomer('执戟'),newcomer('罗刹'),newcomer('夕阳')]
 for(const m of other)enlist(db,m.id,g1.id)
 h.refreshGuild()
 assert.throws(()=>canChallenge(h,a,v,'war'),/宗主/)
 assert.throws(()=>canChallenge(h,a,u,'war'),/不同/)
 invite(h,a,{kind:'war',id:b.id})
 assert(!findWar(h,g1.id))
 respond(h,b,{id:b.inbox[0].id,yes:true})
 const w=findWar(h,g1.id)!
 assert(w&&w===findWar(h,g2.id))
 assert.throws(()=>enlistWar(h,u,'old-id'))
 assert.throws(()=>enlistWar(h,e,w.id),/账号/)
 assert.throws(()=>h.dispatch(u.link!,{seq:1,t:'clan',act:'leave'}),/结束后/)
 const late=newcomer('后来')
 enlist(db,late.id,g2.id);h.refreshGuild()
 assert.throws(()=>enlistWar(h,late,w.id),/开战时/)
 for(const m of [u,v,other[0],other[1]])enlistWar(h,m,w.id)
 assert.throws(()=>enlistWar(h,other[2],w.id),/已满/)
 back(other[1])
 assert.throws(()=>enlistWar(h,other[1],w.id),/账号/)
 enlistWar(h,other[2],w.id)
 w.countdown=0
 const p=a.fighter!,f=b.fighter!
 const point=w.points[1]
 Object.assign(p,{x:point.x,y:point.y});run(w,3)
 assert.equal(point.held,1);assert.equal(w.scores[0],1)
 Object.assign(f,{x:point.x+15,y:point.y});run(w,2)
 assert(point.contested&&w.scores[0]===1&&w.scores[1]===0)
 p.y-=210;run(w,6.1)
 assert.equal(point.held,2)
 const ally=u.fighter!,full=ally.hp
 strike(w,p,ally,100);assert.equal(ally.hp,full)
 const previous=w.scores[0]
 strike(w,p,f,100)
 assert(!f.hp&&f.revive===6);assert.equal(w.scores[0],previous+4)
 run(w,6);assert.equal(f.hp,f.max);assert(f.immune>0&&f.x>1500)
 w.scores[1]=119
 run(w,1.1)
 assert(w.ended&&!findWar(h,g2.id))
 assert.equal(w.outcomes.get(b.id),'win')
 assert.equal(guild(db,b.id)!.score,10)
 assert.equal(clan(db,b.id).find(x=>x.id===v.id)!.merit,3)
 assert.equal(clan(db,a.id).find(x=>x.id===other[1].id)!.merit,0)
 assert.equal(matches(db,v.id)[0].details.length,7)
 assert.equal(matches(db,other[1].id)[0].reason,'提前离场')
 back(...h.online.values())
 assert(!h.occupied&&h.rooms.size===0)
 challenge(h,a,b,'war')
 const last=findWar(h,g2.id)!
 run(last,124)
 assert.equal(last.outcomes.get(a.id),'draw')
 back(a,b)
 assert(!db.get('SELECT * FROM pending'));assert(!db.get('PRAGMA foreign_key_check'))
 console.log('PASS war: two leaders, roster, seats, resistance to reentry, 3s capture, contest, flip, KO, 6s respawn, merit, score, clock')
}finally{db.close()}
