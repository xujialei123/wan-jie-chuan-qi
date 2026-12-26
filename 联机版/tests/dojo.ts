// These input traces are bundled only by tests/run.cjs. No in-game autoplay.
import {Store} from '../server/store.ts'
import {Hub} from '../server/hub.ts'
import {Battle} from '../server/battle.ts'
import {Contest} from '../server/contest.ts'
import {Arena} from '../server/arena.ts'
import {Mob,Player,type Unit} from '../server/actors.ts'
import {monsterHurt} from '../server/impact.ts'
import {jobs} from '../shared/data.ts'
import {rng} from '../shared/loot.ts'
import {dir,dist,plus} from '../shared/ground.ts'
import {gkey,type Profile} from '../shared/model.ts'
import {regalia} from '../shared/sets.ts'

export const names=jobs.map(j=>j.name)
export const db=new Store(':memory:'),hub=new Hub(db)
export const heroes=jobs.map(({name},j)=>{
 const s=db.login(''),a=db.create(s.aid,'试'+name,j%4)
 const l=hub.open(s.aid,s.key,()=>{})
 hub.enter(l,a.id)
 if(j>3)l.member!.setProfile(db.mutate(a.id,'change','演武',p=>{p.counts.form=j}))
 return l.member!
})
export const ids=heroes.map(a=>a.id)
export function dressed(p:Profile,set=-1){
 const equipped=Array(10).fill(null)
 for(const i of regalia[set]?.items??[])equipped[Math.floor(i/2)]=gkey(i,2)
 return {...p,equipped}
}
class Spar extends Arena{
 settle(){this.ended=true}
}
class Chase extends Contest{
 // Resolve a single knockout. There is deliberately no transfer of property in the laboratory.
 onPlayerDown(){this.ended=true}
 advance(){}
}
export class Lesson extends Battle{
 // Real attack/armor/AI. Keep isolated from mission progress, items and ledger writes.
 eligible(){return false}
 finish(win:boolean){
  for(const p of this.players.values())this.outcomes.set(p.id,win?'win':'lose')
  this.ended=true
 }
}
export class Dummy extends Lesson{
 think(e:Mob){e.tick(1/60)}
 advance(){}
}
export type Trace=ReturnType<typeof trace>
export function trace(seed:number,style:number){
 const r=rng(seed>>>0)
 return {r,style,at:Math.floor(r()*11),interval:5+Math.floor(r()*7),side:r()>.5?1:-1,react:.15+r()*.54,keep:.5+.34*r(),delay:0}
}
export function command(b:Battle,p:Player,t:Unit,tr:Trace){
 if(!p.hp||!t.hp||b.frame<tr.at)return
 const d=dist(p,t),u=dir(p,t),j=p.job,r=tr.r
 const melee=j===0||j===4,pvp=t instanceof Player
 const range=melee?(.58*p.reach):Math.min(j===3?305:397,p.reach*tr.keep)
 const steer=tr.side
 tr.at=b.frame+tr.interval+Math.floor(r()*4)
 let m=d>range+21||!b.ground.clear(p,t)?b.ground.seek(p,t):{x:0,y:0}
 if(pvp&&!melee&&tr.style>0&&d<range-28){
  // Circle while retreating. Choose another tangent before clipping into walls.
  const side=tr.style===2?.32:.83
  const next={x:-u.x*(1-side)-u.y*side*steer,y:-u.y*(1-side)+u.x*side*steer}
  if(b.ground.valid(plus(p,next,114),p.r))m=next
  else {tr.side*=-1;m={x:u.y*steer,y:-u.x*steer}}
 }
 if(pvp&&p.lock!==t.id)b.press(p,5,t.id)
 const danger=pvp?!!t.swing&&t.swing.slot>0&&d<500:b.mobs.some(e=>e.cast&&e.cast.t<.24&&dist(p,e)<460)
 if(!p.cold[3]&&!p.swing&&danger&&r()<tr.react){
  m=melee?u:{x:-u.y*steer,y:u.x*steer}
  b.press(p,3)
 }else if(!p.cold[3]&&pvp&&melee&&d>210&&d<485&&(!p.cold[1]&&j===4||p.cold[1]||d>368)){
  b.press(p,3)
 }else if(!p.swing&&p.recover<.11&&b.frame>=tr.delay){
  const one=[d<362,d<532,d<530,p.hp<=p.max-63||b.friends(p).some(a=>a.hp<a.max-100),d<340,d<506,d<510][j]
  const two=[d<199,d<509,d<508,d<344,d<225,d<514,(p.past[0]?.hp??p.hp)>p.hp+37||d<177][j]
  if(j===0&&d<195&&t.hp<t.max*.32&&!p.cold[2])b.press(p,2)
  else if(one&&!p.cold[1]&&(j!==0||d>141||p.cold[2]>.5||r()<.64))b.press(p,1)
  else if(two&&!p.cold[2])b.press(p,2)
  tr.delay=b.frame+6
 }
 b.input(p,m.x,m.y,true)
}
function spawn(b:Battle,j:number,camp:number,set:number){
 const seat={x:camp===1?630:1290,y:905}
 const p=b instanceof Chase?b.enter(ids[j]):b.add(ids[j],camp,seat)
 if(b instanceof Chase){
  Object.assign(p,seat);p.immune=0
  b.parties.get(p.id)!.guard=0
  b.setAttack(p,true)
  if(p.companion)Object.assign(p.companion,seat)
  p.update(dressed(p.profile,set))
 }
 p.face=camp===1?1:-1
 return p
}
export function bout(ja:number,jb:number,seed:number,field=false){
 const b=field?new Chase(hub,1):new Spar(hub,'duel',heroes[ja],heroes[jb])
 b.mobs=[];b.countdown=0
 b.combatRandom=rng(113649+seed*31047)
 const set=seed%4
 const a=spawn(b,ja,1,set),c=spawn(b,jb,2,set)
 const x=trace(2791+seed*3179,seed%3),y=trace(555491+seed*1107,(seed+Math.floor(seed/4))%3)
 while(!b.ended&&b.frame<5400){
  command(b,a,c,x);command(b,c,a,y);b.step()
  if(b.frame%12===0)b.clearEvents()
 }
 return {score:.5+.5*Math.sign(a.hp*c.max-c.hp*a.max),time:b.elapsed,timeout:a.hp*c.hp>0,remain:(a.hp/a.max-c.hp/c.max)}
}
export function rotation(j:number,set:number,seed:number){
 const b=new Dummy(db,'trial',0,0,[ids[j]])
 const p=b.players.get(ids[j])!,e=new Mob(-91,7,457,905,120)
 p.update(dressed(p.profile,set))
 if(p.companion)Object.assign(p.companion,{x:361,y:921})
 b.mobs=[e];b.started=true;b.combatRandom=rng(seed*241+5151)
 const tr=trace(822+seed*311,0)
 while(b.frame<60*45){
  command(b,p,e,tr);b.step();if(b.frame%12===0)b.clearEvents()
 }
 return p.totals.damage/45
}
export function solo(j:number,seed:number){
 db.mutate(ids[j],'supply:'+seed,'准备试炼',p=>{p.bag.pot=5})
 const b=new Lesson(db,'trial',0,0,[ids[j]])
 b.started=true;b.combatRandom=rng(seed*241+3049)
 const p=b.players.get(ids[j])!,tr=trace(1409+seed*311,0)
 while(!b.ended&&b.frame<60*140){
  const e=b.target(p)
  if(p.hp<p.max*.53&&!p.cold[4]&&p.profile.bag.pot&&p.hp)b.press(p,4)
  else if(e)command(b,p,e,tr)
  b.step();if(b.frame%12===0)b.clearEvents()
 }
 return {win:b.outcomes.get(p.id)==='win',time:b.elapsed,kills:b.kills,guard:p.totals.absorbed,heal:p.totals.healed,doses:5-(p.profile.bag.pot||0)}
}
export function aid(j:number,set:number,seed:number){
 const b=new Dummy(db,'trial',0,0,[ids[0],ids[1],ids[j]])
 const [a,c,p]=Array.from(b.players.values()),e=new Mob(-96,7,472,910,60)
 p.update(dressed(p.profile,set))
 Object.assign(a,{x:333,y:955});Object.assign(c,{x:360,y:856});Object.assign(p,{x:331,y:915})
 b.started=true;b.mobs=[e];b.countdown=0;b.combatRandom=rng(1427+seed*939)
 const tr=trace(87439+seed*439,0)
 // Equal party damage every three seconds. No self-healing consumables.
 let forced=0
 while(b.frame<60*30){
  if(!(b.frame%180))for(const ally of [a,c])monsterHurt(b,e,ally,93)
  command(b,p,e,tr)
  b.step()
  e.tauntTime-=1/60
  if(e.tauntTime>0&&e.taunt===p.id)forced++
  if(b.frame%12===0)b.clearEvents()
 }
 return {name:p.name,heals:p.totals.aided,guards:p.totals.guarded,seconds:forced/60,left:a.hp+c.hp}
}
