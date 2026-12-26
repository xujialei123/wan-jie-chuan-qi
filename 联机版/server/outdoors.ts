import {Battle} from './battle.ts'
import {Mob,Player,type Unit} from './actors.ts'
import type {Store} from './store.ts'
import type {Citizen} from './member.ts'
import type {Hub} from './hub.ts'
import {check,counted,int,grant,describe} from '../shared/model.ts'
import {pay,reward,type Data} from './economy.ts'
import {dayStamp,resetDay} from '../shared/economy.ts'
import {provinces,cities,spawnSite,tileKey,perTown} from '../shared/world.ts'
import {dist} from '../shared/ground.ts'
import {names} from '../shared/loot.ts'
import {grade} from './drops.ts'
import {rifts,riftKey} from '../shared/rifts.ts'

export class Wild extends Battle{
 slots=new Map<Mob,number>()
 timers=new Map<number,number>()
 constructor(readonly hub:Hub,zone:number,mode:'field'|'hunt'|'rift'='field'){
  super(hub.db,mode,zone,0,[])
  const entries=this.store.all<{nest:number,deadline:number}>('SELECT nest,deadline FROM respawns WHERE zone=?',this.spawnKey)
  for(const a of entries)this.timers.set(a.nest,a.deadline)
  this.started=true;this.harmScale=this.region.damage
  this.region.nests.forEach((v,i)=>{if(!this.timers.has(i))this.appear(i)})
  this.refresh(Date.now())
 }
 get region(){return this.mode==='rift'?rifts[this.zone]:provinces[this.zone]}
 get spawnKey(){return this.mode==='rift'?riftKey(this.zone):this.zone+(this.mode==='hunt'?100:0)}
 appear(slot:number){
  const n=this.region.nests[slot]
  const e=new Mob(this.nextId(),n.i,n.x,n.y,this.region.hp)
  this.slots.set(e,slot)
  this.mobs.push(e)
 }
 enter(id:number){
  check(this.players.size<16,'此处暂时客满，请稍后进入')
  const p=this.add(id,1,spawnSite(id))
  p.immune=3
  return p
 }
 eligible(p:Player,m:Mob,source:Player){
  if(p.offline&&this.elapsed-p.offlineAt>12||dist(p,m)>940)return false
  if(p===source||m.contributed.has(p.id))return true
  const party=this.hub.online.get(p.id)?.party
  return !!party&&party.ids.some(id=>m.contributed.has(id))&&dist(p,m)<620
 }
 onMobDown(m:Mob){
  const index=this.slots.get(m)
  if(index===undefined)return
  this.slots.delete(m)
  const seconds=m.boss?150:m.kind==='elite'?55:26
  const deadline=Date.now()+seconds*1000
  this.timers.set(index,deadline)
  this.store.run('INSERT INTO respawns VALUES(?,?,?) ON CONFLICT(zone,nest) DO UPDATE SET deadline=excluded.deadline',this.spawnKey,index,deadline)
  if(m.boss)this.broadcast(m.name+' 已降伏，约两分半后再次现身')
 }
 onPlayerDown(a:Player,_source:Unit){
  a.revive=9
  this.note(a,'同伴可以救援，九秒后在路口重整')
 }
 refresh(now:number){
  for(const [slot,t] of this.timers)if(t<=now){
   this.store.run('DELETE FROM respawns WHERE zone=? AND nest=?',this.spawnKey,slot)
   this.timers.delete(slot);this.appear(slot)
   if(this.region.nests[slot].i===this.region.boss)this.broadcast(names[this.region.boss]+' 再临')
  }
  this.remaining=Math.max(0,((this.timers.get(this.region.nests.length-1)||0)-now)/1000)
 }
 advance(){
  if(this.frame%30===0)this.refresh(Date.now())
  for(const p of this.players.values()){
   if(!p.hp&&(p.revive-=1/60)<=0){
    Object.assign(p,spawnSite(p.id))
    this.revive(p);p.immune=4
   }
  }
 }
 gather(p:Player,i:number,op:string){
  const site=this.region.mines[int(i,0,this.region.mines.length-1)]
  check(p.hp&&dist(site,p)<146,'靠近采集点再动手')
  const key=tileKey(this.zone,i),now=Date.now()
  const profile=this.store.mutate(p.id,op,'野外采集',v=>{
   check(now>=(v.counts[key]||0),'该处资源还在恢复')
   v.counts[key]=now+(site.k==='seal'?300000:85000)
   grant(v,site.k,site.n,false);counted(v,'gather')
   return {地区:this.region.name,物品:describe(site.k).name,数量:site.n}
  })
  this.sync(p,profile)
  this.fx('collect',site,'#ffd895',describe(site.k).icon,.52,p,site.k,p.id)
  this.note(p,'采得 '+describe(site.k).name+' ×'+site.n)
 }
}
export function atlas(h:Hub,u:Citizen){
 const ts=Date.now(),population=provinces.map(()=>0),deadlines=provinces.map(()=>0)
 const hunters=provinces.map(()=>0),huntTimes=provinces.map(()=>0)
 for(const v of h.online.values()){
  if(v.link&&(v.room?.mode==='field'||!v.room))population[v.location]++
  if(v.link&&v.room?.mode==='hunt')hunters[v.location]++
 }
 for(const row of h.db.all<{zone:number,nest:number,deadline:number}>('SELECT * FROM respawns WHERE deadline>?',ts)){
  if(provinces[row.zone]&&row.nest===provinces[row.zone].nests.length-1)deadlines[row.zone]=row.deadline
  const land=row.zone-100
  if(provinces[land]&&row.nest===provinces[land].nests.length-1)huntTimes[land]=row.deadline
 }
 u.send({t:'atlas',population,deadlines,hunters,huntTimes,ts})
}
export function outdoors(h:Hub,u:Citizen,d:Data,op:string){
 if(!['travel','gather','roam','offering'].includes(d.t))return false
 check(op.length>5,'请求编号缺失')
 if(d.t==='gather'){
  check(u.room instanceof Wild&&u.fighter,'请先前往野外')
  u.room.gather(u.fighter,d.i,op);return true
 }
 check(!u.room,'请先返回城镇')
 if(d.t==='roam'){
  const zone=int(d.zone,0,provinces.length-1)
  check(u.location===zone,'请先到达当地城镇')
  let field=[...h.rooms].find(v=>v.mode==='field'&&v.zone===zone) as Wild|undefined
  if(!field){field=new Wild(h,zone);h.rooms.add(field)}
  field.enter(u.id)
  if(u.party)u.party.ready=[u.party.leader]
  h.assign(u,field);h.social()
 }else if(d.t==='travel'){
  const k=int(d.zone,0,cities.length-1)
  check(k!==u.location,'已经身在此地')
  u.stop()
  u.setProfile(h.db.mutate(u.id,op,'驿路传送',p=>{
   p.counts.place=k;p.counts['visit'+k]=1
   resetDay(p)
   return {城镇:cities[k]}
  }))
  u.x=870+u.id*71%190;u.y=1135+u.id*95%188
  h.extras(u);h.social();h.town()
  u.note('抵达 '+cities[k])
 }else{
  const k=u.location,place=provinces[k],key=perTown(k),day=dayStamp()
  check(d.zone===k,'目的地已变化')
  let mail=0
  u.setProfile(h.db.mutate(u.id,op,place.service,p=>{
   resetDay(p);check(p.counts[key]!==day,'今日此处已领取')
   pay(p,place.pay);mail=reward(p,place.reward)
   p.counts[key]=day
   return {地点:cities[k],获得:place.reward,代收:mail}
  }))
  u.note(place.service+' 领取成功'+(mail?'，部分由驿站代收':''))
 }
 return true
}
