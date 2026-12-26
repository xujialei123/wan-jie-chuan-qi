import {post,threads,allowedSpeech} from './post.ts'
import {records,fate} from './fates.ts'
import {Scribe,guide} from './guide.ts'
import {challenge,canChallenge,enlistWar,findWar,matches} from './arena.ts'
import {outdoors,atlas} from './outdoors.ts'
import {riftAction} from './rift.ts'
import {law} from './contest.ts'
import {randomInt} from "node:crypto"
import {Store} from "./store.ts"
import {Link,Citizen} from "./member.ts"
import {actions,change,type Data,type Action} from './economy.ts'
import {buyOrder,sellOrder,cancelOrder,expire,listMarket} from './trade.ts'
import {guild,guildList,clan,leaders,establish,enlist,leaveClan,contact} from './society.ts'
import {leaveParty,handleParty,invite,respond,handleTrade,cancelDeal} from './party.ts'
import {check,int,RuleError,type Profile} from '../shared/model.ts'
import {unit,clamp} from '../shared/ground.ts'
import {dayStamp,resetDay} from '../shared/economy.ts'
import {version,type Chat,type Society} from '../shared/protocol.ts'
import {Battle} from './battle.ts'
import {tick} from '../shared/data.ts'
export class Hub{
 scribe=new Scribe()
 online=new Map<number,Citizen>()
 rooms=new Set<Battle>()
 links=new Set<Link>()
 codes=new Map<string,{aid:number,end:number}>()
 sim=0;last=0;lastCleanup=0;lastMarket=0;lagged=0
 constructor(public db:Store){this.db.rescue();expire(db)}
 get occupied(){return !![...this.online.values()].find(c=>c.room||c.deal)}
 open(aid:number,key:string,emit:Link['emit']){
  const link=new Link(aid,key,emit)
  this.links.add(link);this.hello(link);return link
 }
 hello(l:Link){
  const cards=this.db.cards(l.aid)
  l.send({t:'hello',heroes:cards,version,canAsk:this.scribe.enabled,active:cards.find(c=>this.online.get(c.id)?.room&&!this.online.get(c.id)?.link)?.id})
 }
 refreshGuild(){
  for(const u of this.online.values()){
   u.guild=guild(this.db,u.id)
   if(u.fighter)u.fighter.guild=u.guild?.name||''
  }
 }
 enter(l:Link,id:number){
  check(!l.member&&this.db.owns(l.aid,id),'请先选择自己的角色')
  let u=this.online.get(id)
  if(u?.link&&u.link!==l){
   const old=u.link
   old.send({t:'reset'});old.member=undefined
   u.stop();cancelDeal(this,u,'已在别处登录，交易取消')
  }
  let p=this.db.profile(id)
  if(!p.counts.arrive||p.counts.day!==dayStamp()){
   p=this.db.mutate(id,'daily:'+dayStamp(),'新的一天',a=>{
    resetDay(a);a.counts.arrive=1;a.counts.visit0=1
   })
  }
  if(!u){u=new Citizen(this.db,p);this.online.set(id,u)}
  u.link=l;l.member=u;u.lastOff=0
  if(u.fighter){u.fighter.offline=false;if(u.room?.partySize===1)u.room.paused=false}
  u.setProfile(p);this.social();this.extras(u);threads(this,u)
  if(u.room&&u.fighter)u.send({t:'frame',f:u.room.snapshot(u.fighter)})
 }
 close(l:Link){
  l.closed=true;this.links.delete(l)
  const u=l.member
  if(!u||u.link!==l)return
  u.stop();u.link=undefined;l.member=undefined;u.lastOff=Date.now()
  cancelDeal(this,u,'对方断线，交易已取消')
  if(u.party)u.party.ready=[u.party.leader]
  const p=u.fighter
  if(u.room&&p){
   p.offline=true;p.offlineAt=u.room.elapsed
   if(u.room.mode==='trial'&&u.room.partySize===1)u.room.paused=true
  }
  this.social()
 }
 quit(u:Citizen){
  const link=u.link
  cancelDeal(this,u)
  this.returnHome(u)
  leaveParty(this,u)
  if(link){link.member=undefined;u.link=undefined;link.send({t:'reset'});this.hello(link)}
  this.online.delete(u.id)
  for(const m of this.online.values())m.inbox=m.inbox.filter(i=>i.from!==u.id)
  this.social()
 }
 returnHome(u:Citizen){
  const r=u.room
  if(!r)return
  r.remove(u.id)
  if(!r.players.size)this.rooms.delete(r)
  u.room=undefined;u.stop()
  if(u.party)u.party.ready=[u.party.leader]
  u.setProfile()
  this.extras(u)
 }
 assign(u:Citizen,r:Battle){
  u.stop();u.room=r
  const p=u.fighter!
  p.guild=u.guild?.name||''
  u.setProfile(p.profile)
  u.send({t:'frame',f:r.snapshot(p)})
 }
 start(u:Citizen,d:Data){
  check(!u.deal&&!u.room,'请先结束当前操作')
  const party=u.party
  if(party)check(party.leader===u.id,'请由队长开启挑战')
  const participants=(party?.ids||[u.id]).map(id=>{
   const player=this.online.get(id)
   check(player?.link&&!player.room&&!player.deal,'仍有队友未回城或正在交易')
   check(!party||party.ready.includes(id),'等待所有队员准备')
   return player
  })
  const zone=party?.zone??int(d.zone,0,1),hard=party?.hard??int(d.hard,0,2)
  const room=new Battle(this.db,'trial',zone,hard,participants.map(c=>c.id))
  this.rooms.add(room)
  for(const a of participants)this.assign(a,room)
  this.social()
 }
 social(only?:Citizen){
  const audience=(only?[only]:[...this.online.values()]).filter(u=>u.link)
  if(!audience.length)return
  const members=[...this.online.values()].map(u=>u.info())
  const guilds=guildList(this.db)
  const relations=this.db.all<{owner:number,type:string,other:number,name:string,job:number,xp:number,rank:number}>(
   'SELECT c.owner,c.type,c.other,h.name,'+this.db.job('h')+' job,h.xp,h.rank FROM contacts c JOIN heroes h ON h.id=c.other WHERE owner IN ('+audience.map(()=>'?').join(',')+')',...audience.map(u=>u.id))
  const rosters=new Map<number,ReturnType<typeof clan>>()
  for(const u of audience){
   const c=relations.filter(row=>row.owner===u.id)
   if(u.guild&&!rosters.has(u.guild.id))rosters.set(u.guild.id,clan(this.db,u.id))
   const visible=[...members]
   for(const rel of c)if(!visible.some(x=>x.id===rel.other))visible.push({id:rel.other,name:rel.name,job:rel.job,xp:rel.xp,rank:rel.rank,mode:'town',location:0,guild:'',gid:0,ready:false,party:0,online:false})
   const soc:Society={members:visible,party:u.party||null,deal:u.deal||null,inbox:u.inbox,friends:c.filter(x=>x.type==='friend').map(x=>x.other),blocked:c.filter(x=>x.type==='block').map(x=>x.other),guilds,clan:u.guild?rosters.get(u.guild.id)!:[]}
   const war=findWar(this,u.guild?.id)
   if(war)soc.war=war.info(u)
   u.send({t:'people',soc})
  }
 }
 market(){for(const u of this.online.values())if(u.link&&!u.room)u.send({t:'market',list:listMarket(this.db,u.id)})}
 refresh(id:number){this.online.get(id)?.setProfile()}
 chat(u:Citizen,d:Data){
  const now=Date.now(),l=u.link!
  check(now-l.lastMsg>=950,'发言过快')
  const channel=d.channel
  check(channel==='world'||channel==='party'&&u.party||channel==='guild'&&u.guild,'当前频道不可用')
  check(typeof d.text==='string','消息无效')
  const text=d.text.trim().replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'')
  check(text&&[...text].length<=60,'消息应为 1–60 个字')
  allowedSpeech(this.db,u.id,now)
  const msg:Chat={id:u.id,name:u.name,channel,text,at:now}
  l.lastMsg=now
  for(const v of this.online.values()){
   if(channel==='party'&&v.party!==u.party||channel==='guild'&&v.guild?.id!==u.guild?.id)continue
   if(!this.db.get("SELECT 1 FROM contacts WHERE owner=? AND other=? AND type='block'",v.id,u.id))v.send({t:'chat',msg})
  }
 }
 canChallenge(a:Citizen,b:Citizen,k:'duel'|'war'){canChallenge(this,a,b,k)}
 challenge(a:Citizen,b:Citizen,k:'duel'|'war'){challenge(this,a,b,k)}
 extras(u:Citizen){records(this,u)}
 custom(u:Citizen,d:Data,op:string):boolean{return riftAction(this,u,d)||law(this,u,d)||outdoors(this,u,d,op)||fate(this,u,d,op)||guide(this,u,d,op)}
 dispatch(l:Link,d:Data){
  if(!l.accept(d))return
  const t=d.t
  if(t==='ping'){l.send({t:'pong',at:Number(d.at)||0});return}
  if(!l.member){
   if(t==='create'){const p=this.db.create(l.aid,d.name,d.job);this.hello(l);this.enter(l,p.id)}
   else if(t==='enter')this.enter(l,int(d.id,1))
   else if(t==='pair'){
    const c=this.codes.get(d.value)
    check(c&&c.end>Date.now(),'接入码无效或已过期')
    this.db.pair(l.aid,c.aid,l.key);this.codes.delete(d.value)
    for(const v of this.links)if(v.key===l.key){v.aid=c.aid;this.hello(v)}
   }
   else if(t==='hello')this.hello(l)
   else throw new RuleError('请先选择角色')
   return
  }
  const u=l.member,r=u.room,p=u.fighter
  if(t==='input'){
   if(r&&p)r.input(p,d.x,d.y,d.held)
   else if(Number.isFinite(d.x)&&Number.isFinite(d.y)){
    u.direction=unit(clamp(d.x,-1,1),clamp(d.y,-1,1));u.walkTo=undefined;u.lastMove=Date.now()
   }
   return
  }
  if(t==='walk'&&!r&&Number.isFinite(d.x)&&Number.isFinite(d.y)){u.walkTo={x:clamp(d.x,315,1595),y:clamp(d.y,760,1410)};return}
  if(t==='stop'){u.stop();return}
  if(t==='press'&&p&&r){r.press(p,d.k,d.target);return}
  if(t==='pick'&&p&&r){r.pick(p,d.uid,false,d.all===true);return}
  if(t==='chat'){this.chat(u,d);return}
  if(t==='letter'||t==='threads'||t==='mailbox'||t==='report'){post(this,u,d);return}
  if(t==='home'&&r&&p){check(r.mayLeave(p),'交战中暂不能回城，请先脱战');this.returnHome(u);this.social();return}
  if(t==='pause'&&r&&r.mode==='trial'&&r.partySize===1){r.paused=!!d.on;u.stop();return}
  if(t==='view'){
   if(d.tab==='fates')records(this,u)
   if(d.tab==='atlas')atlas(this,u)
   if(d.tab==='ranks')u.send({t:'board',board:leaders(this.db)})
   if(d.tab==='reports')u.send({t:'reports',matches:matches(this.db,u.id)})
   if(d.tab==='history')u.send({t:'journal',logs:this.db.history(u.id) as any})
   if(d.tab==='market')u.send({t:'market',list:listMarket(this.db,u.id)})
   if(d.tab==='people')this.social(u)
   if(d.tab==='profile')u.setProfile()
   return
  }
  if(t==='trade'){handleTrade(this,u,d);return}
  if(t==='respond'){respond(this,u,d);return}
  if(t==='invite'){
   check(Date.now()-l.inviteAt>300,'操作太快');l.inviteAt=Date.now()
   invite(this,u,d);return
  }
  check(!u.deal,'请先结束交易')
  const rid=typeof d.rid==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(d.rid)?d.rid:''
  const op='user:'+rid
  if(rid&&this.db.seen(u.id,op)){u.setProfile();return}
  if(t==='prefs'){
   check(rid,'请求编号缺失')
   u.setProfile(change(this.db,u.id,op,'prefs',d));return
  }
  if(this.custom(u,d,op))return
  check(!r,'请先返回城镇')
  if(t==='logout'){this.quit(u);return}
  if(t==='code'){
   for(const [k,v] of this.codes)if(v.aid===l.aid)this.codes.delete(k)
   let value=''
   do value=String(randomInt(10000000,100000000));while(this.codes.has(value))
   this.codes.set(value,{aid:l.aid,end:Date.now()+120000})
   u.send({t:'inviteCode',value});return
  }
  if(t==='start'){this.start(u,d);return}
  if(t==='warJoin'){enlistWar(this,u,d.id);return}
  if(t==='party'){handleParty(this,u,d);return}
  if(t==='contact'){
   check(['remove','block'].includes(d.act),'无效关系')
   contact(this.db,u.id,int(d.id,1),d.act);this.social();return
  }
  if(t==='clan'){
   check(!findWar(this,u.guild?.id),'请在本场宗门战结束后再调整成员')
   if(d.act==='create')establish(this.db,u.id,d.name)
   else if(d.act==='join')enlist(this.db,u.id,d.id)
   else if(d.act==='leave')leaveClan(this.db,u.id)
   else if(d.act==='transfer'||d.act==='expel'){
    const id=int(d.id,1)
    check(!this.online.get(id)?.room,'成员正在战斗')
    leaveClan(this.db,u.id,id,d.act==='transfer')
   }else throw new RuleError('未知宗门指令')
   this.refreshGuild();this.social();u.note('宗门信息已更新');return
  }
  check(rid,'操作编号缺失')
  if(t==='item'){
   check(Object.hasOwn(actions,d.act)&&d.act!=='prefs','无此操作')
   const a=d.act as Action
   u.setProfile(change(this.db,u.id,op,a,d));u.note(actions[a]+'成功')
   if(['form','advance','claim'].includes(a))this.social()
   return
  }
  if(t==='stall'){
   if(d.act==='sell')sellOrder(this.db,u.id,op,d.k,d.n,d.total)
   else if(d.act==='buy'){
    const other=buyOrder(this.db,u.id,d.id,op)
    this.refresh(other);this.online.get(other)?.note('寄售成功，灵石已到账')
   }else if(d.act==='cancel')cancelOrder(this.db,u.id,d.id)
   else throw new RuleError('未知寄售指令')
   u.setProfile();u.note('寄售单已更新');this.market();return
  }
  throw new RuleError('当前状态下不能执行此操作')
 }
 cleanup(now:number){
  let dirty=false
  for(const [k,c] of this.codes)if(now>c.end)this.codes.delete(k)
  for(const u of [...this.online.values()]){
   if(!u.link&&u.room?.contested&&u.fighter&&now-u.lastOff>12000&&(u.room.mayLeave(u.fighter)||now-u.lastOff>30000)){
    this.returnHome(u);dirty=true
   }
   if(!u.link&&now-u.lastOff>90000){this.quit(u);continue}
   const n=u.inbox.length
   u.inbox=u.inbox.filter(i=>i.ends>=now)
   if(n!==u.inbox.length)dirty=true
   if(u.deal&&u.deal.until<now){cancelDeal(this,u,'交易超时');dirty=true}
   if(u.room?.ended&&now-u.room.endedAt>180000){this.returnHome(u);dirty=true}
  }
  if(dirty)this.social()
  if(now-this.lastMarket>60000){
   const ids=expire(this.db)
   ids.forEach(i=>this.refresh(i))
   if(ids.length)this.market()
   this.lastMarket=now
  }
 }
 pump(now=Date.now()){
  const elapsed=Math.max(0,now-(this.last||now))
  this.last=now
  if(elapsed>200)this.lagged++
  const seconds=Math.min(.18,elapsed/1000)
  this.sim+=seconds
  for(const u of this.online.values())u.move(seconds,now)
  while(this.sim>=tick){
   for(const r of this.rooms)r.step()
   this.sim-=tick
  }
  if(now-this.lastCleanup>1000){this.cleanup(now);this.lastCleanup=now}
 }
 frames(){
  for(const r of this.rooms){
   for(const m of r.messages)this.online.get(m.id)?.note(m.text)
   for(const id of r.dirty){
    const u=this.online.get(id),fighter=r.players.get(id)
    if(u?.room===r&&fighter)u.setProfile(fighter.profile)
    else this.refresh(id)
   }
   r.sendFrames(p=>{
    const u=this.online.get(p.id)
    if(u?.link)u.send({t:'frame',f:r.snapshot(p)})
   })
   r.clearEvents()
  }
 }
 town(){
  const groups=new Map<number,Citizen[]>()
  for(const v of this.online.values())if(v.link&&!v.room){
   if(!groups.has(v.location))groups.set(v.location,[])
   groups.get(v.location)!.push(v)
  }
  for(const [location,us] of groups){
   const players=us.map(v=>v.pose())
   for(const u of us)u.send({t:'town',location,players})
  }
 }
}
