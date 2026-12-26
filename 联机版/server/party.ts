import {randomUUID} from 'node:crypto'
import {check,int} from '../shared/model.ts'
import type {Invitation,Party} from '../shared/protocol.ts'
import type {Citizen} from './member.ts'
import type {Hub} from './hub.ts'
import {newDeal,propose,lockDeal,confirm} from './trade.ts'
import {blocked,contact,enlist} from './society.ts'
import type {Data} from './economy.ts'

export function cancelDeal(h:Hub,a:Citizen,why='交易已取消'){
 const d=a.deal
 if(d)for(const id of d.users){
  const u=h.online.get(id)
  if(u&&u.deal===d){u.deal=undefined;u.note(why);u.setProfile()}
 }
}
export function handleTrade(h:Hub,a:Citizen,d:Data){
 const trade=a.deal;check(trade&&!a.room,'当前没有交易')
 check(trade.id===d.id,'交易已结束')
 try{
  if(d.act==='cancel')cancelDeal(h,a)
  else if(d.act==='propose')propose(trade,h.db.profile(a.id),d.id,d.rev,d.offer)
  else if(d.act==='lock')lockDeal(trade,a.id,d.id,d.rev)
  else if(d.act==='confirm'){
   const [u,v]=trade.users.map(i=>h.online.get(i))
   check(u?.link&&v?.link&&u.deal===trade&&v.deal===trade&&!u.room&&!v.room,'对方已离开')
   if(confirm(h.db,trade,a.id,d.id,d.rev))cancelDeal(h,a,'交易完成，已存入包裹')
  }
 }finally{h.social()}
}
export function createParty(a:Citizen,zone=0,hard=0){
 check(!a.party&&!a.room&&!a.deal,'请先离开当前队伍、战斗或交易')
 const party:Party={leader:a.id,ids:[a.id],ready:[a.id],zone:int(zone,0,1),hard:int(hard,0,2)}
 a.party=party;return party
}
export function leaveParty(h:Hub,u:Citizen,expelled=false){
 const party=u.party
 if(!party)return
 u.party=undefined
 party.ids=party.ids.filter(i=>i!==u.id)
 if(party.ids.length){
  if(party.leader===u.id)party.leader=party.ids.find(i=>h.online.get(i)?.link)||party.ids[0]
  party.ready=[party.leader]
  for(const uid of party.ids)h.online.get(uid)?.note(u.name+' 已离队')
 }
 if(expelled)u.note('已离开队伍')
}
export function handleParty(h:Hub,u:Citizen,d:Data){
 if(d.act==='create')createParty(u)
 else{
  const p=u.party
  check(p,'请先创建队伍')
  check(!p.ids.some(i=>h.online.get(i)?.room),'队伍仍在战斗，请等全员回城')
  if(d.act==='leave')leaveParty(h,u)
  else if(d.act==='ready'){
   check(!u.deal&&u.id!==p.leader,'队长默认准备')
   if(p.ready.includes(u.id))p.ready=p.ready.filter(i=>i!==u.id)
   else p.ready.push(u.id)
  }else{
   check(p.leader===u.id,'仅队长可以操作')
   if(d.act==='select'){
    const zone=int(d.zone,0,1),hard=int(d.hard,0,2)
    if(zone!==p.zone||hard!==p.hard){p.zone=zone;p.hard=hard;p.ready=[u.id]}
   }else if(d.act==='expel'||d.act==='delegate'){
    const v=h.online.get(d.id);check(v&&v.party===p&&v!==u,'不在同一队伍')
    if(d.act==='expel')leaveParty(h,v,true)
    else{p.leader=v.id;p.ready=[v.id]}
   }
  }
 }
 h.social()
}
function canInvite(h:Hub,from:Citizen,to:Citizen,k:Invitation['kind']){
 check(from.link&&to.link&&from!==to,'玩家已离线或不可用')
 check(!blocked(h.db,from.id,to.id),'当前不能互动')
 if(k==='friend'){check(!h.db.get("SELECT 1 FROM contacts WHERE owner=? AND other=? AND type='friend'",from.id,to.id),'已是好友');return}
 check(!from.room&&!to.room&&!from.deal&&!to.deal,'双方须在城镇且未交易')
 if(k==='party'){
  check(!to.party,'对方已有队伍')
  check(!from.party||from.party.leader===from.id&&from.party.ids.length<4,'仅队长能邀请，最多四人')
  check(!from.party?.ids.some(i=>h.online.get(i)?.room),'队伍仍在战斗')
 }else if(k==='guild'){
  check(from.guild&&!to.guild&&from.guild.chief===from.id,'仅宗主可招募未入门的角色')
 }else if(k==='war'||k==='duel')h.canChallenge(from,to,k)
 else check(k==='trade','邀请类型无效')
}
export function invite(h:Hub,from:Citizen,d:Data){
 const to=h.online.get(int(d.id,1)),kind=d.kind as Invitation['kind']
 check(to,'玩家已离线')
 canInvite(h,from,to,kind)
 check(!to.inbox.some(i=>i.from===from.id&&i.kind===kind),'已发送邀请')
 check(to.inbox.length<10,'对方收到的邀请过多')
 if(kind==='party'&&!from.party)createParty(from)
 const msg:Invitation={kind,id:randomUUID(),from:from.id,name:from.name,ends:Date.now()+45000,detail:from.guild?.name||''}
 to.inbox.push(msg);h.social();from.note('邀请已发出')
}
export function respond(h:Hub,u:Citizen,d:Data){
 const msg=u.inbox.find(i=>i.id===d.id)
 check(msg&&msg.ends>Date.now(),'邀请已失效')
 u.inbox=u.inbox.filter(i=>i!==msg)
 try{
  const a=h.online.get(msg.from)
  if(!d.yes){a?.note(u.name+' 暂时不便');return}
  check(a,'对方已下线');canInvite(h,a,u,msg.kind)
  if(msg.kind==='party'){
   const p=a.party;check(p,'队伍已解散')
   u.party=p;p.ids.push(u.id);p.ready=[p.leader];a.note(u.name+' 加入队伍')
  }else if(msg.kind==='trade'){
   a.deal=u.deal=newDeal(a.id,u.id)
   for(const v of [u,a])if(v.party)v.party.ready=[v.party.leader]
  }else if(msg.kind==='friend'){contact(h.db,u.id,a.id,'friend');a.note('已结为好友');u.note('已结为好友')}
  else if(msg.kind==='guild'){
   check(a.guild&&a.guild.name===msg.detail,'宗门已变更')
   enlist(h.db,u.id,a.guild.id);h.refreshGuild()
  }else{
   if(msg.kind==='war')check(a.guild?.name===msg.detail,'发起方宗门已变更')
   h.challenge(a,u,msg.kind)
  }
 }finally{h.social()}
}
