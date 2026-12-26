import {titleOf} from '../shared/fates.ts'
import type {Player} from './actors.ts'
import type {Battle} from './battle.ts'
import type {Deal} from '../shared/trade.ts'
import type {Party,Packet,Invitation,Guild,Member,Pose} from '../shared/protocol.ts'
import {career,check,type Profile} from '../shared/model.ts'
import {clamp,dist,dir,type Pt} from '../shared/ground.ts'
import {guild} from './society.ts'
import type {Store} from './store.ts'
import type {Data} from './economy.ts'
export class Link{
 member?:Citizen
 seen=new Set<string>()
 closed=false;credit=80;at=Date.now();lastMsg=0;inviteAt=0;askAt=0
 constructor(public aid:number,public key:string,public emit:(p:Packet)=>void){}
 send(p:Packet){if(!this.closed)this.emit(p)}
 toast(text:string,bad=false){this.send({t:'toast',text,bad})}
 // All messages use one connection-local monotonic sequence. Item operations also have
 // request IDs in the persistent journal so a redelivered packet cannot spend twice.
 serial=0
 accept(d:Data){
  check(!this.closed&&d&&typeof d==='object'&&typeof d.t==='string','无效指令')
  const now=Date.now()
  this.credit=Math.min(80,this.credit+(now-this.at)*.049);this.at=now
  check(this.credit>=1,'操作过于频繁')
  this.credit--
  if(!Number.isSafeInteger(d.seq)||d.seq<=this.serial)return false
  this.serial=d.seq
  return true
 }
}
export class Citizen{
 room?:Battle
 party?:Party
 deal?:Deal
 inbox:Invitation[]=[]
 link?:Link
 guild?:Guild
 lastOff=0
 x=950;y=1070;face=1;walking=false;direction={x:0,y:0};walkTo?:Pt
 lastMove=0
 constructor(public s:Store,public p:Profile){
  this.guild=guild(s,p.id)
  this.x=850+this.id*113%296;this.y=920+this.id*117%380
 }
 get id(){return this.p.id}
 get location(){return this.p.counts.place||0}
 get name(){return this.p.name}
 get fighter(){return this.room?.players.get(this.id)}
 send(p:Packet){this.link?.send(p)}
 note(text:string,bad=false){this.link?.toast(text,bad)}
 setProfile(p=this.s.profile(this.id)){
  this.p=p;this.fighter?.update(p);this.send({t:'profile',p})
 }
 stop(){
  this.direction={x:0,y:0};this.walkTo=undefined;this.walking=false;this.fighter?.cancel()
 }
 move(dt:number,now:number){
  if(this.room||!this.link)return
  if(now-this.lastMove>500)this.direction={x:0,y:0}
  if(this.walkTo&&dist(this,this.walkTo)<7)this.walkTo=undefined
  const v=this.walkTo?dir(this,this.walkTo):this.direction
  this.walking=!!(v.x||v.y)
  if(v.x)this.face=Math.sign(v.x)
  this.x=clamp(this.x+v.x*dt*334,315,1595);this.y=clamp(this.y+v.y*dt*334,760,1410)
 }
 info():Member{
  return {id:this.id,name:this.name,job:career(this.p),rank:this.p.rank,xp:this.p.xp,mode:this.room?.mode||'town',crime:this.p.counts.crime,location:this.location,
   guild:this.guild?.name||'',gid:this.guild?.id||0,online:!!this.link,ready:!!this.party?.ready.includes(this.id),party:this.party?.leader||0}
 }
 pose():Pose{
  return {id:this.id,job:career(this.p),name:this.name,x:Math.round(this.x),y:Math.round(this.y),face:this.face,moving:this.walking,
   guild:this.guild?.name||'',title:titleOf(this.p),crime:this.p.counts.crime,aura:this.p.counts.wisp&&this.p.prefs.aura||undefined}
 }
}
