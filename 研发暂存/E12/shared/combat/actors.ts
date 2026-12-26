import {jobs,mobs} from '../data.ts'
import {dist,type Pt} from '../ground.ts'
import {names,stats,type Stats} from '../loot.ts'
import {career,describe,pack,statBlock,pieces,type Profile} from '../model.ts'
import {type Cast,type Entity,type FighterInfo} from '../protocol.ts'
import {grade} from './grades.ts'

export const pos=(a:Pt):Pt=>({x:a.x,y:a.y})
export type Swing={slot:number,target?:Unit,aim:Pt,point:Pt,t:number}
export class Unit{
 job=-1;moving=false;face=1;shield=0;hp:number;ward=0;immune=0;flash=0;stun=0;pose=0;air=0;dash=0;breakTime=0;skill=0;mark=0
 shielder=0;wounds=0;woundedBy=0;lotusAt=0
 cast?:Cast;charge=0;cd=.42;revive=0;slow=false
 owner=0;offline=false;guild=""
 constructor(public id:number,public name:string,public i:number,public x:number,public y:number,public r:number,public max:number,public camp:number){
  this.hp=max
 }
 tick(dt:number){
  this.moving=false
  this.cd-=dt;this.immune-=dt;this.flash-=dt;this.stun-=dt;this.pose-=dt;this.air-=dt;this.breakTime-=dt;this.mark-=dt
  if((this.ward-=dt)<=0)this.shield=0
 }
 snap():Entity{
  const a:Entity={id:this.id,name:this.name,i:this.i,job:this.job,camp:this.camp,x:Math.round(this.x),y:Math.round(this.y),face:this.face,moving:this.moving,hp:this.hp,max:this.max,r:this.r,shield:this.shield}
  for(const k of ['pose','stun','mark','flash','air','dash','charge','breakTime','immune','revive','ward'] as const)if(this[k]>0)a[k]=Math.ceil(this[k]*100)/100
  if(this.cast)a.cast={...this.cast,t:Math.round(this.cast.t*100)/100}
  if(this.owner)a.owner=this.owner
  if(this.offline)a.offline=true
  if(this.slow)a.slow=true
  if(this.guild)a.guild=this.guild
  return a
 }
}
export class Player extends Unit{
 controlGuard=0
 sets=[0,0,0,0];rockAt=0;birdAt=0;echoAt=0
 stats:Stats;profile:Profile;aff=new Set<number>();timer=0;grace=0;recover=0;cold=[0,0,0,0,0];move={x:0,y:0};force={x:0,y:0};held=false;
 lock=0;pending=-1;until=0;swing?:Swing;companion?:Pet;inputAt=0;cut=0;drain=0;stealTime=0;speed=0;rage=0;reflect=0;lightning=0;spirit=0;heart=0;
 saveTarget=0;saveTime=0;resurrected=false;offlineAt=0;tonic=0;past:(Pt&{hp:number})[]=[]
 nextMsg=0;pickAfter=0;idleSince=0;arrived=0;commandUntil=0
 totals:FighterInfo={damage:0,healed:0,absorbed:0,aided:0,guarded:0,dodges:0,rescues:0,slain:0,downs:0}
 constructor(p:Profile,where:Pt,camp:number,readonly normalized=false){
  super(p.id,p.name,-1,where.x,where.y,21,1,camp)
  this.profile=p;this.stats=statBlock(p);this.update(p)
 }
 update(p:Profile){
  this.profile=p;this.job=career(p)
  this.stats=this.normalized?stats(this.job,[]):statBlock(p)
  this.sets=this.normalized?[0,0,0,0]:pieces(p.equipped)
  this.slow=!this.normalized&&pack(p).slow
  this.aff=new Set(this.normalized?[]:p.equipped.map(k=>k?describe(k).gear!.affix:-1))
  const max=this.stats.max+(this.normalized?220:0)
  if(this.max!==max)this.hp=this.hp?Math.max(1,Math.floor(this.hp*max/this.max)):0
  this.max=max
 }
 cancel(){this.move={x:0,y:0};this.held=false;this.pending=-1;this.until=0;this.saveTime=0;this.saveTarget=0}
 get dashSpeed(){return 268*(this.slow?.9:1)*(1+this.stats.stride/100)*(this.speed>0?1.18:1)}
 get reach(){return jobs[this.job].reach}
 tick(dt:number){
  super.tick(dt)
  this.controlGuard-=dt
  this.grace-=dt;this.recover-=dt;this.cut-=dt;this.speed-=dt;this.heart-=dt;this.spirit-=dt;this.lightning-=dt;this.tonic-=dt
  if((this.stealTime-=dt)<=0){this.stealTime=1;this.drain=0}
  for(let i=0;i<5;i++)this.cold[i]=Math.max(0,this.cold[i]-dt)
 }
 snap(){
  const a=super.snap()
  if(this.profile.counts.wisp&&this.profile.prefs.aura)a.aura=true
  if(this.swing)a.wind=this.swing.t
  a.skill=this.skill
  return a
 }
}
export class Pet extends Unit{
 life=0;buff=0
 constructor(id:number,p:Player,i:number,point:Pt=p){
  super(id,i===-2?'护卫':i===-3?'莲灵':'霜尾',i,point.x,point.y,17,i===-2?475:i===-3?240:330,p.camp)
  this.owner=p.id;this.life=i===-3?7:Infinity
 }
}
export class Mob extends Unit{
 lucky=false
 fortuneKey?:{scope:string,nest:number}
 snap(){
  const a=super.snap()
  if(this.lucky)a.lucky=true
  return a
 }
 home:Pt;alerted=false;cycle=0;direction={x:0,y:0};hitSet=new Set<number>();ignore=0
 aggro=new Map<number,number>();activeTarget=0;taunt=0;tauntTime=0;idle=0;returning=false
 contributed=new Set<number>();kind;lastHit=0
 constructor(id:number,i:number,x:number,y:number,scale:number){
  super(id,names[i],i,x,y,mobs[i][7],Math.round(mobs[i][0]*scale),0)
  this.home={x,y};this.kind=grade(i);this.face=-1
 }
 get boss(){return this.kind==='boss'}
 threat(a:Unit,score:number){
  this.aggro.set(a.id,(this.aggro.get(a.id)||0)+score)
  this.alerted=true
 }
 choose(units:Unit[]){
  let choice:Unit|undefined,best=-Infinity
  for(const u of units){
   const d=dist(u,this)
   if(this.tauntTime>0&&this.taunt===u.id)return u
   const score=300-d*.76+(this.aggro.get(u.id)||0)+(u.id===this.activeTarget?35:0)
   if(score>best){best=score;choice=u}
  }
  if(choice)this.activeTarget=choice.id
  return choice
 }
}
