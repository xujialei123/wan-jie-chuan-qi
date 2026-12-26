import {Wild} from './outdoors.ts'
import {Mob,Pet,Player,pos,type Unit} from './actors.ts'
import {debt,justice,nameState} from '../shared/outlaw.ts'
import {level,check,describe,int} from '../shared/model.ts'
import {spawnSite,provinces} from '../shared/world.ts'
import {history,settleKill} from './outlaw.ts'
import type {Hub} from './hub.ts'
import type {Citizen} from './member.ts'
import type {Data} from './economy.ts'
import type {BattleFrame} from '../shared/protocol.ts'
import {chance} from './drops.ts'

type Stance={aid:number,open:boolean,guard:number,lock:number,rights:Map<number,number>,last?:{id:number,at:number}}
export class Contest extends Wild{
 readonly parties=new Map<number,Stance>()
 private nextTeam=0
 constructor(h:Hub,zone:number,readonly random=chance,mode:'hunt'|'rift'='hunt'){
  super(h,zone,mode)
 }
 get free():boolean{return this.mode==='rift'}
 enter(id:number){
  const u=this.hub.online.get(id)
  check(u?.link&&!u.deal&&!u.room,'请先结束战斗与交易')
  const aid=u.link.aid
  check(![...this.parties.values()].some(e=>e.aid===aid),'同账号只能派一位角色进入同一争夺区')
  check(this.players.size<16,'此处暂时客满，请稍后进入')
  const ally=u.party?.ids.map(i=>this.players.get(i)).find(v=>v)
  const p=this.add(id,ally?.camp??++this.nextTeam,spawnSite(id))
  this.parties.set(id,{aid,open:this.free,guard:this.elapsed+justice.grace,lock:0,rights:new Map()})
  p.immune=3
  return p
 }
 protected clearRights(id:number){
  this.parties.get(id)?.rights.clear()
  for(const a of this.parties.values()){
   a.rights.delete(id)
   if(a.last?.id===id)a.last=undefined
  }
 }
 remove(id:number){
  super.remove(id);this.clearRights(id);this.parties.delete(id)
 }
 setAttack(p:Player,open:boolean){
  check(!this.free,'本区域始终允许自由交战')
  const stance=this.parties.get(p.id)!
  check(p.hp&&typeof open==='boolean','不能切换战斗方式')
  check(open||this.mayLeave(p),'交战中不能切换，请先脱战')
  p.lock=0;p.cancel();p.swing=undefined;stance.open=open
  this.note(p,open?'已开战  ·  范围招式也会伤及他人':'已收剑  ·  受袭仍可还击')
 }
 mayLeave(p:Player){return !p.hp||this.parties.get(p.id)!.lock<=this.elapsed}
 protected canAnswer(id:number,other:number){
  return (this.parties.get(id)?.rights.get(other)||0)>this.elapsed
 }
 mayStrike(p:Player,t:Unit,pet?:Pet){
  if(t instanceof Mob)return super.mayStrike(p,t,pet)
  const q=t instanceof Player?t:this.players.get(t.owner)
  if(!q||!q.hp||q.camp===p.camp||q!==this.players.get(q.id)||p!==this.players.get(p.id))return false
  if(t!==q&&t!==q.companion)return false
  const a=this.parties.get(p.id)!,b=this.parties.get(q.id)!
  if(a.guard>this.elapsed||b.guard>this.elapsed)return false
  // A pet can assist contact its owner already made. A nearby passerby alone cannot start a PK.
  const defending=this.canAnswer(p.id,q.id)
  if(pet&&!defending&&!this.canAnswer(q.id,p.id))return false
  return a.open||defending
 }
 opponents(p:Unit):Unit[]{
  const enemies=super.opponents(p)
  if(!(p instanceof Player))return enemies
  return enemies.concat(this.units().filter(t=>this.mayStrike(p,t)))
 }
 contact(p:Player,t:Unit){
  if(t instanceof Mob)return
  const other=t instanceof Player?t.id:t.owner
  const a=this.parties.get(p.id)!,b=this.parties.get(other)!
  a.lock=b.lock=this.elapsed+justice.fight
  if(!this.canAnswer(p.id,other)){
   if(!this.free&&!this.canAnswer(other,p.id)){
    const q=this.players.get(other)!
    this.note(q,'受到 '+p.name+' 攻击  ·  可正当还击')
    if(!b.open&&!q.lock)q.lock=p.id
   }
   b.rights.set(p.id,this.elapsed+justice.answer)
  }else a.rights.set(other,this.elapsed+justice.answer)
  if(t instanceof Player)b.last={id:p.id,at:this.elapsed}
 }
 onPlayerDown(a:Player,source:Unit){
  const st=this.parties.get(a.id)!
  const prior=st.last,credited=source instanceof Player?source:
   prior&&this.elapsed-prior.at<=6?this.players.get(prior.id):undefined
  a.revive=9;this.fields=this.fields.filter(f=>f.owner!==a)
  if(credited&&credited!==a&&a.camp!==credited.camp){
   const result=settleKill(this.store,{
    id:this.id+'_'+this.frame+'_'+a.id,room:this.id,winner:credited.id,fallen:a.id,land:this.region.name,
    defense:this.canAnswer(credited.id,a.id),free:this.free,point:pos(a)
   },this.random)
   if(result){
    const {won,lost,gain,drops,reason}=result
    this.sync(a,lost);this.sync(credited,won);credited.totals.slain++
    if(drops.length){
     this.board.attach(credited.id,drops);this.burst(credited,a,drops)
     this.note(a,'遗失 '+describe(drops[0].sku).name+'  ·  90 秒内不再爆装')
    }else this.note(a,'败给 '+credited.name+'  ·  未掉装备')
    this.note(credited,reason+' · '+a.name+(gain?'  恶值 +'+gain:''))
    if(gain)for(const other of this.players.values())if(other!==a&&other!==credited){
     this.note(other,credited.name+' 已成'+nameState(debt(won))+'  ·  恶值 '+debt(won))
    }
   }
  }else this.note(a,'遭妖兽击倒  ·  九秒后重整')
  st.last=undefined;st.lock=0;st.open=this.free
  this.clearRights(a.id)
 }
 revive(p:Player){
  super.revive(p)
  this.parties.get(p.id)!.guard=this.elapsed+justice.grace
  p.lock=0;p.mark=p.shield=p.air=p.ward=0
  if(p.job===5)p.companion=new Pet(this.nextId(),p,-4)
  else if(p.job===3)p.companion=new Pet(this.nextId(),p,-2)
 }
 snapshot(p:Player):BattleFrame{
  const result=super.snapshot(p)
  const remain=(at:number)=>Math.max(0,Math.ceil(at-this.elapsed))
  const own=this.parties.get(p.id)!
  result.danger={open:own.open,free:this.free,guard:remain(own.guard),lock:remain(own.lock),
   grace:Math.max(0,Math.ceil(((p.profile.counts.safeLootUntil||0)-Date.now())/1000)),
   revenges:[...own.rights].filter(([,at])=>at>this.elapsed).map(([id])=>id)}
  for(const a of result.actors)if(a.i===-1){
   const state=this.parties.get(a.id)!
   a.crime=debt(this.players.get(a.id)!.profile);a.open=state.open;a.safe=remain(state.guard)
  }
  return result
 }
}
export function law(h:Hub,u:Citizen,d:Data){
 if(d.t==='pkHistory'){u.send({t:'pkHistory',records:history(h.db,u.id)});return true}
 if(d.t==='stance'){
  check(u.room instanceof Contest&&u.fighter,'请先进入争夺区')
  check(d.room===u.room.id,'所在区域已变化')
  check(d.open===false||d.accept===true,'开战前请确认风险')
  u.room.setAttack(u.fighter,d.open);return true
 }
 if(d.t!=='hunt')return false
 check(!u.room&&!u.deal,'请先回城并结束交易')
 check(d.accept===true,'进入前请确认爆装风险')
 const zone=int(d.zone,1,provinces.length-1)
 check(u.location===zone,'请先前往当地城镇')
 check(level(u.p.xp)>=justice.level,'达到 2 级后才能进入争夺区')
 let arena=[...h.rooms].find(v=>v.mode==='hunt'&&v.zone===zone) as Contest|undefined
 if(!arena)arena=new Contest(h,zone)
 arena.enter(u.id);h.rooms.add(arena)
 if(u.party)u.party.ready=[u.party.leader]
 h.assign(u,arena);h.social()
 return true
}
