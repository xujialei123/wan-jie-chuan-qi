import {rifts,riftKey,qualify,type Honor,type RiftInfo} from '../shared/rifts.ts'
import {mobs} from '../shared/data.ts'
import {check,int,level} from '../shared/model.ts'
import {justice} from '../shared/outlaw.ts'
import {dist} from '../shared/ground.ts'
import {names} from '../shared/loot.ts'
import type {BattleFrame} from '../shared/protocol.ts'
import type {Hub} from './hub.ts'
import type {Citizen} from './member.ts'
import type {Data} from './economy.ts'
import {Mob,Player,type Unit} from './actors.ts'
import {Contest} from './contest.ts'
import {chance,loot} from './drops.ts'
import {mythMind,makeRite} from './rites.ts'

export class Rift extends Contest{
 rite=makeRite()
 marks=new Map<number,{damage:number,help:number,at:number}>()
 report:Honor[]=[]
 constructor(h:Hub,zone:number,random=chance){super(h,zone,random,'rift')}
 get land(){return rifts[this.zone]}
 get boss(){return this.mobs.find(e=>e.i===this.land.boss&&e.hp>0)}
 get minimum(){return qualify(mobs[this.land.boss][0])}
 think(e:Mob){
  if(e.i===this.land.boss)mythMind(this,e)
  else super.think(e)
 }
 resetBoss(e:Mob,reason:string){
  Object.assign(e,e.home)
  e.aggro.clear();e.alerted=false;e.cast=undefined;e.contributed.clear()
  e.cycle=e.tauntTime=e.stun=e.breakTime=e.mark=e.idle=0
  e.hp=e.max;e.cd=.55
  this.clearRite()
  this.broadcast(reason)
 }
 clearRite(){
  this.marks.clear();this.rite=makeRite()
  for(const p of this.players.values())p.wounds=0
 }
 remove(id:number){
  super.remove(id)
  this.marks.delete(id);this.rite.guards.delete(id)
 }
 credit(p:Player,e:Mob,amount:number,support:boolean){
  if(e.i!==this.land.boss||!this.slots.has(e)||!amount||p.offline||this.players.get(p.id)!==p||dist(p,e)>1100)return
  const mark=this.marks.get(p.id)||{damage:0,help:0,at:0}
  mark.at=this.elapsed
  if(support)mark.help+=amount
  else mark.damage+=amount
  this.marks.set(p.id,mark)
 }
 honors():Honor[]{
  return [...this.marks].map(([id,m])=>{
   const {name,job}=this.players.get(id)!
   const damage=Math.round(m.damage),help=Math.round(m.help)
   return {id,name,job,damage,help,points:damage+help}
  }).sort((a,b)=>b.points-a.points||a.id-b.id)
 }
 qualified(p:Player,e:Mob){
  const m=this.marks.get(p.id)
  return !!m&&this.elapsed-m.at<=30&&dist(p,e)<=1180&&(!p.offline||this.elapsed-p.offlineAt<=10)&&Math.round(m.damage)+Math.round(m.help)>=this.minimum
 }
 down(e:Unit,source:Unit){
  if(!(e instanceof Mob)||e.i!==this.land.boss)return super.down(e,source)
  const slot=this.slots.get(e)
  if(slot===undefined)return
  const now=Date.now(),deadline=now+this.land.cooldown*1000
  const honor=this.honors().filter(row=>this.qualified(this.players.get(row.id)!,e))
  const id=this.id+':'+e.id
  // The cooldown, ranking, all owned drops and kill counters form one commit.
  const rollAll=()=>{
   this.store.run('INSERT INTO myth_kills VALUES(?,?,?,?,?)',id,this.zone,e.i,JSON.stringify(honor),now)
   this.store.run('INSERT INTO respawns VALUES(?,?,?) ON CONFLICT(zone,nest) DO UPDATE SET deadline=excluded.deadline',this.spawnKey,slot,deadline)
   return honor.map(m=>this.board.prepare(m.id,String(e.id),e,loot(e.i,0,this.random,true),{enemy:e.i,world:true}))
  }
  let results:ReturnType<typeof rollAll>
  try{results=this.store.tx(rollAll)}
  catch(err){
   e.hp=1;e.immune=.12
   throw err
  }
  this.report=honor
  this.remaining=this.land.cooldown
  this.slots.delete(e);this.timers.set(slot,deadline)
  this.fx('death',e,'#ffe091',e.i,.65)
  this.kills++;source instanceof Player&&source.totals.slain++
  for(const {p,created} of results){
   const hero=this.players.get(p.id)!
   this.sync(hero,p);this.board.attach(p.id,created);this.burst(hero,e,created)
   this.note(hero,'讨伐有功  ·  战利品已落地')
  }
  for(const v of this.players.values())if(!honor.some(m=>m.id===v.id))this.note(v,'参战贡献或临场条件不足，未获得战利品')
  this.clearRite()
  const msg=e.name+' 已降伏  ·  '+(honor.length?honor[0].name+' 居首功':'无人录名')+'  ·  '+this.land.cooldown/60+' 分钟后再临'
  this.broadcast(msg)
  if(this.zone===2)for(const u of this.hub.online.values())if(!u.room)u.note(msg)
 }
 advance(){
  const waiting=this.remaining>0
  super.advance()
  if(waiting&&this.remaining<=0){
   this.report=[]
   if(this.zone===2)for(const u of this.hub.online.values())if(!u.room)u.note('倒渡津灯火重燃，幽冥鬼王再临')
  }
 }
 snapshot(p:Player):BattleFrame{
  const result=super.snapshot(p)
  const boss=this.boss
  const ranking=boss?this.honors():this.report,rank=ranking.findIndex(m=>m.id===p.id)
  const {active,progress,lost,hint}=this.rite
  result.rite={active:[...active],progress:progress.map(v=>Math.round(v*100)/100),lost:[...lost],hint,
   top:ranking.slice(0,3),own:ranking[rank]?.points||0,rank:rank+1,finished:!boss,need:this.minimum,
   eligible:boss?this.qualified(p,boss):rank>=0}
  return result
 }
}

export function riftInfo(h:Hub,u:Citizen){
 const ts=Date.now()
 const lands=rifts.map((a,i):RiftInfo=>{
  const r=[...h.rooms].find(v=>v.mode==='rift'&&v.zone===i) as Rift|undefined
  const deadline=h.db.get('SELECT deadline FROM respawns WHERE zone=? AND nest=?',riftKey(i),a.nests.length-1)?.deadline||0
  const recent=h.db.get('SELECT honors,created FROM myth_kills WHERE zone=? ORDER BY created DESC LIMIT 1',i)
  const max=mobs[a.boss][0]
  return {population:r?.players.size||0,deadline,hp:r?.boss?.hp??(ts<deadline?0:max),max,top:recent?JSON.parse(recent.honors).slice(0,3):[],at:recent?.created||0}
 })
 u.send({t:'riftInfo',lands,ts})
}
export function riftAction(h:Hub,u:Citizen,d:Data){
 if(d.t==='riftInfo'){riftInfo(h,u);return true}
 if(d.t!=='rift')return false
 check(!u.room&&!u.deal,'请先回城并结束交易')
 check(d.accept===true,'进入前请确认自由交战和爆装风险')
 const zone=int(d.zone,0,rifts.length-1)
 check(level(u.p.xp)>=justice.level,'达到 2 级后才能进入夺宝秘境')
 let r=[...h.rooms].find(v=>v.mode==='rift'&&v.zone===zone) as Rift|undefined
 if(!r)r=new Rift(h,zone)
 r.enter(u.id);h.rooms.add(r)
 if(u.party)u.party.ready=[u.party.leader]
 h.assign(u,r);h.social()
 return true
}
