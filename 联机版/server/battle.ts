import {layout} from '../shared/world.ts'
import {randomUUID} from 'node:crypto'
import {tick as dt,waves} from '../shared/data.ts'
import {dir,dist,unit,chest,move,type Pt} from '../shared/ground.ts'
import {career,check,counted,describe,gkey,int,type Profile} from '../shared/model.ts'
import {resetDay} from '../shared/economy.ts'
import {colors} from '../shared/loot.ts'
import type {BattleFrame,Mode,Visual,NodePoint,Sheet} from '../shared/protocol.ts'
import {DropBoard,loot,chance} from './drops.ts'
import {Player,Mob,Pet,pos,Unit} from './actors.ts'
import {play} from './skills.ts'
import {mind} from './intellect.ts'
import {strike} from './impact.ts'
import type {Store} from './store.ts'

const tide=[[[8,573,935],[9,968,571],[8,1097,1270],[10,1423,857]],[[10,925,915],[9,1380,670],[9,1285,1275]],[[11,1030,717]]]
type Field=Pt&{r:number,camp:number,color:string,time:number,next:number,owner:Player}
type Outcome=BattleFrame['outcome']
export class Battle{
 // Combat rolls are isolated from economic drops. The training suite can replay a bout.
 combatRandom=chance
 readonly id=randomUUID()
 readonly board:DropBoard
 readonly ground:ReturnType<typeof layout>
 readonly players=new Map<number,Player>()
 mobs:Mob[]=[];fields:Field[]=[]
 events:Visual[]=[];privateFx=new Map<number,Visual[]>()
 messages:{id:number,text:string}[]=[]
 dirty=new Set<number>()
 private serial=0
 started=false;paused=false;countdown=0;elapsed=0;frame=0;crashes=0;kills=0;phase=0;next=0;remaining=0;opened=new Set<number>()
 ended=false;endedAt=0;outcomes=new Map<number,Outcome>();sheets:Sheet[]=[]
 scores:number[]=[0,0];points:NodePoint[]=[]
 harmScale=1
 readonly partySize:number
 constructor(readonly store:Store,public mode:Mode,public zone:number,public hard:number,ids:number[]){
  this.partySize=ids.length
  this.ground=layout(mode,zone)
  this.board=new DropBoard(store,this.id,this.ground)
  this.harmScale=[.88,1.14,1.39][hard]
  for(const id of ids)this.add(id)
  if(mode==='trial'){this.spawn();this.countdown=ids.length>1?2.5:0;this.started=ids.length>1}
 }
 get versus(){return this.mode==='duel'||this.mode==='war'}
 get wild(){return this.mode==='field'||this.contested}
 get contested(){return this.mode==='hunt'||this.mode==='rift'}
 think(e:Mob){mind(this,e)}
 credit(_p:Player,_e:Mob,_n:number,_support:boolean){}
 mayLeave(_p:Player){return true}
 mayStrike(p:Player,t:Unit,_pet?:Pet){
  if(p.camp===t.camp||this.players.get(p.id)!==p)return false
  if(t instanceof Mob)return !t.returning&&this.mobs.includes(t)
  return this.versus&&(t instanceof Player?this.players.get(t.id)===t:this.players.get(t.owner)?.companion===t)
 }
 contact(_p:Player,_t:Unit){}
 nextId(){return --this.serial}
 add(id:number,camp=1,where?:Pt){
  check(!this.players.has(id),'已在同一地图')
  const x=this.players.size
  const p=new Player(this.store.profile(id),where||{x:335+(x%2)*87,y:908+Math.ceil(x/2)*(x%2?174:-174)},camp,this.versus)
  this.players.set(id,p);p.arrived=this.elapsed
  this.privateFx.set(id,[])
  if(p.job===3&&(this.partySize===1||this.wild||this.mode==='duel')){
   const b={x:p.x,y:p.y,r:18};this.ground.move(b,unit(-.7,1),154)
   p.companion=new Pet(this.nextId(),p,-2,b)
  }
  if(p.job===5)p.companion=new Pet(this.nextId(),p,-4)
  if(!this.versus&&p.profile.counts.tonic){
   this.sync(p,this.store.mutate(id,'tonic:'+this.id,'清心露生效',a=>{a.counts.tonic=0}))
   p.tonic=60
  }
  return p
 }
 remove(id:number){
  const p=this.players.get(id)
  if(!p)return
  this.board.retire(id)
  this.players.delete(id);this.privateFx.delete(id)
  this.fields=this.fields.filter(f=>f.owner!==p)
  for(const e of this.mobs){e.aggro.delete(id);e.contributed.delete(id)}
  if(this.players.size===0)this.ended=true
 }
 sync(p:Player,profile:Profile){
  p.update(profile);this.dirty.add(p.id)
 }
 spawn(){
  const scale=([1,1,1.66,2.28,2.9][this.partySize]||3)*[1,1.4,1.93][this.hard]
  this.mobs=(this.zone===1?tide:waves)[this.phase].map(([i,x,y])=>new Mob(this.nextId(),i,x,y,scale))
  if(this.phase>0)this.broadcast(this.phase===1?'守关精英现身':this.zone?'蛟龙出海  ·  留心潮眼':'穷奇降临  ·  诱它撞上石柱')
 }
 units(){
  const list:Unit[]=[]
  for(const p of this.players.values()){
   if(p.hp){list.push(p);if(p.companion?.hp)list.push(p.companion)}
  }
  return list
 }
 friends(p:Unit){return this.units().filter(u=>u.camp===p.camp)}
 opponents(p:Unit):Unit[]{
  if(p instanceof Mob||this.versus)return this.units().filter(u=>u.camp!==p.camp)
  return this.mobs.filter(e=>e.hp>0&&!e.returning)
 }
 target(p:Player){
  const choices=this.opponents(p)
  return choices.find(u=>u.id===p.lock)||choices.sort((a,b)=>dist(p,a)-dist(p,b))[0] as Unit|undefined
 }
 fx(type:string,x:Pt,color:string,r=0,d=.36,end:Pt=x,label='',id?:number){
  const pool=id?this.privateFx.get(id):this.events
  if(pool&&pool.length<96)pool.push({type,...pos(x),end:pos(end),color,r,time:d,label})
 }
 text(a:Unit,label:string,color:string){this.fx('text',a,color,0,.75,a,label)}
 broadcast(text:string){for(const p of this.players.values())this.note(p,text)}
 note(p:Player,text:string){if(this.messages.length<48)this.messages.push({id:p.id,text})}
 hint(p:Player,text:string){if(p.nextMsg<=this.elapsed){this.note(p,text);p.nextMsg=this.elapsed+1.4}}
 input(p:Player,x:number,y:number,held:boolean){
  if(!p.hp||this.ended||p.offline||this.paused)return
  check(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=1.01&&Math.abs(y)<=1.01,'方向无效')
  p.move=unit(x,y);p.held=held===true;p.inputAt=this.elapsed
  if(p.held)p.commandUntil=this.elapsed+12
  if(x||y||held)this.started=true
 }
 press(p:Player,k:number,target?:number){
  int(k,0,6)
  if(!p.hp||this.ended||p.offline||this.paused||this.countdown>0)return
  if(k!==3&&k!==4)p.commandUntil=this.elapsed+12
  if(k===5){
   const choices=this.opponents(p)
   const u=target===0?undefined:target!=null?choices.find(t=>t.id===target):choices[(choices.indexOf(this.target(p)!)+1)%choices.length]
   p.lock=u?.id||0;return
  }
  if(k===6){
   const t=this.friendsDown(p)
   check(t&&!this.versus,'请靠近倒地的同伴')
   if(!p.saveTime){
    p.cancel();p.swing=undefined;p.saveTarget=t.id;p.saveTime=p.profile.counts.lore?1:1.5
    this.fx('heal',t,'#a9ffe6',94,p.saveTime)
   }
   return
  }
  this.started=true;p.pending=k;p.until=this.elapsed+.26
 }
 friendsDown(p:Player){return [...this.players.values()].find(a=>a.camp===p.camp&&!a.hp&&dist(a,p)<140)}
 down(a:Unit,source:Unit){
  this.fx('death',a,'#ffe091',a.i,.53)
  if(a instanceof Player){
   a.cancel();a.swing=undefined;a.companion=undefined;a.totals.downs++;this.onPlayerDown(a,source)
   return
  }
  if(!(a instanceof Mob)||!(source instanceof Player))return
  this.kills++;source.totals.slain++
  for(const p of this.players.values()){
   if(!this.eligible(p,a,source))continue
   const result=this.board.award(p.id,String(a.id),a,loot(a.i,this.hard,undefined,this.mode==='rift'),{enemy:a.i,hard:this.hard,world:this.wild})
   this.sync(p,result.p)
   this.burst(p,a,result.created)
  }
  this.onMobDown(a)
 }
 eligible(p:Player,a:Mob,source:Player){return !p.offline||this.elapsed-p.offlineAt<=15}
 onMobDown(_a:Mob){}
 onPlayerDown(a:Player,_source:Unit){
  this.note(a,'已倒地，队友可在身边救援')
 }
 revive(p:Player){
  p.wounds=0
  p.hp=Math.round(p.max*.55);p.immune=2.3;p.stun=0;p.flash=0;p.revive=0;p.dash=0;p.grace=0;p.past=[]
  this.fx('heal',p,'#adf7ff',155,.75)
 }
 burst(p:Player,a:Pt,created:{sku:string,x:number,y:number}[]){
  for(const d of created){
   const t=describe(d.sku)
   this.fx('loot',a,t.gear?colors[t.q]:t.key==='jade'?'#86ffe9':'#e9c47d',t.gear?t.q+1:0,.65,d,t.key,p.id)
  }
  p.pickAfter=this.elapsed+.65
 }
 pick(p:Player,uid?:string,auto=false,all=false){
  if(this.versus||p.offline||!p.hp&&!this.ended)return
  if(this.mode==='trial'&&!this.opened.has(p.id)&&dist(chest,p)<130&&(!uid||uid==='chest')&&p.hp&&!this.ended){
   const result=this.board.award(p.id,'chest',chest,[{sku:gkey(p.job===3?3:p.job===4?4:p.job===1?17:10,1),qty:1},{sku:'jade',qty:15}],{chest:true})
   this.opened.add(p.id);this.sync(p,result.p);this.burst(p,chest,result.created);this.note(p,'开启遗匣  ·  中级装备现世')
   if(auto||uid==='chest')return
  }
  const one=!!uid||p.profile.prefs.pickup==='manual'&&!all
  const settled=this.ended&&this.mode==='trial'&&all&&!auto
  const result=this.board.pick(p.id,p,settled?'settled':auto?'auto':one?'one':'batch',uid)
  if(result.taken.length){
   this.sync(p,result.p)
   for(const d of result.taken){
    const t=describe(d.sku)
    this.fx('collect',d,colors[t.q],t.icon,.45,p,t.name,p.id)
   }
   const first=describe(result.taken[0].sku)
   this.note(p,'拾取 '+first.name+(result.taken.length>1?' 等 '+result.taken.length+' 件':' ×'+result.taken[0].qty))
  }
  if(result.blocked)this.hint(p,'负重或格数不足，回城后可从驿站补领')
  else if(!result.taken.length&&!auto)this.hint(p,uid?'离物品太远':'附近没有可拾取的物品')
 }
 step(){
  if(this.ended||!this.started||this.paused)return
  if(this.countdown>0){this.countdown=Math.max(0,this.countdown-dt);return}
  this.frame++;this.elapsed=this.frame*dt
  for(const p of this.players.values())play(this,p)
  for(const f of this.fields){
   if((f.next-=dt)<=0&&f.owner.hp){
    f.next=.5;this.fx('ring',f,f.color,f.r,.36)
    for(const e of this.opponents(f.owner))if(dist(f,e)<=f.r+e.r)strike(this,f.owner,e,.54,undefined,false,1)
   }
   f.time-=dt
  }
  this.fields=this.fields.filter(f=>f.time>0)
  this.mobs=this.mobs.filter(e=>e.hp>0)
  for(const e of this.mobs)this.think(e)
  if(!this.versus&&this.frame%12===0)for(const p of this.players.values()){
   if(!p.hp||p.pickAfter>this.elapsed||p.profile.prefs.pickup!=='auto')continue
   if(this.board.for(p.id).some(d=>dist(d,p)<=118)||this.mode==='trial'&&!this.opened.has(p.id)&&dist(p,chest)<130){
    p.pickAfter=this.elapsed+.7;this.pick(p,undefined,true)
   }
  }
  this.advance()
 }
 advance(){
  if(!this.units().length||this.elapsed>900){this.finish(false);return}
  if(!this.mobs.length){
   if(this.phase===2)this.finish(true)
   else if(!this.next)this.next=2.6
   else if((this.next-=dt)<=0){this.next=0;this.phase++;this.spawn()}
  }
 }
 totals():Sheet[]{return [...this.players.values()].map(p=>({...p.totals,id:p.id,name:p.name,job:p.job,camp:p.camp}))}
 finish(win:boolean){
  if(this.ended)return
  this.sheets=this.totals()
  for(const p of this.players.values()){
   this.outcomes.set(p.id,win?'win':'lose')
   const saved=this.store.mutate(p.id,'report:'+this.id,win?'秘境通关':'秘境失利',a=>{
    resetDay(a)
    if(win){
     counted(a,'wins');counted(a,'clear'+this.zone);counted(a,'dailyWin')
     if(this.hard)counted(a,'hard')
     if(this.partySize>1)counted(a,'team')
     a.gold+=30*(1+this.hard);a.xp+=80*(1+this.hard)
    }
    const ms=Math.round(this.elapsed*1000)
    this.store.run('INSERT INTO records VALUES (?,?,?,?,?,?,?,?,?)',this.id,p.id,this.zone,this.hard,this.partySize,ms,win?1:0,JSON.stringify(this.sheets),Date.now())
    return {用时:Math.floor(this.elapsed)+'秒',击败:this.kills}
   })
   this.sync(p,saved)
  }
  this.ended=true;this.endedAt=Date.now()
 }
 private shared?:Pick<BattleFrame,'actors'|'fields'|'totals'>
 protected common(){
  const actors=[...this.mobs as Unit[]]
  for(const u of this.players.values()){
   actors.push(u);if(u.companion?.hp)actors.push(u.companion)
  }
  return {actors:actors.map(x=>x.snap()),totals:this.ended?this.sheets:this.totals(),fields:this.fields.map(f=>({...pos(f),r:f.r,color:f.color,time:f.time,camp:f.camp}))}
 }
 sendFrames(emit:(p:Player)=>void){
  this.shared=this.common()
  try{for(const p of this.players.values())emit(p)}
  finally{this.shared=undefined}
 }
 snapshot(p:Player):BattleFrame{
  return {room:this.id,mode:this.mode,zone:this.zone,hard:this.hard,elapsed:this.elapsed,paused:this.paused,countdown:this.countdown,outcome:this.outcomes.get(p.id)||'',
   ...this.shared||this.common(),cd:[...p.cold],target:this.target(p)?.id||0,fx:[...this.events,...this.privateFx.get(p.id)||[]],
   drops:this.board.for(p.id).slice(),
   phase:this.phase,kills:this.kills,crashes:this.crashes,next:this.next,chest:this.mode==='trial'&&!this.opened.has(p.id),
   rescue:p.saveTime,remaining:this.remaining,points:this.points,scores:this.scores,reviveCost:0,mayRevive:!!this.friendsDown(p)&&!this.versus,tonic:p.tonic}
 }
 clearEvents(){this.events=[];this.privateFx.forEach(a=>a.length=0);this.dirty.clear();this.messages=[]}
}
