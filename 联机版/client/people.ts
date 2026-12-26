import {mailbox,objection,badge} from './messages.ts'
import {s,send,person,open,stop,close,ask,tell,edit,tab,typing} from './state.ts'
import {text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words,gem,reset,backdrop,plate} from './art.ts'
import {tabs,lineV,money,stepper,section,scroll,detail,available,costLine,clock,statusLabel} from './common.ts'
import {jobs} from '../shared/data.ts'
import {portrait,full} from './sprites.ts'
import {level,realms,career,areas,difficulty} from '../shared/model.ts'
import type {Member,Invitation,Channel} from '../shared/protocol.ts'
import {cities} from './town.ts'
import {nameColor} from '../shared/outlaw.ts'
import {fairness,agreement} from '../shared/arena.ts'

const party=(act:string,id?:number)=>send('party',{act,id})
export const invite=(kind:Invitation['kind'],id:number)=>send('invite',{kind,id})
const invitations={friend:'想添加你为好友',party:'邀你加入队伍',guild:'邀你加入宗门',trade:'邀请你交易',duel:'向你发起切磋',war:'向宗门发起战书'}
export function pending(){
 const u=s.soc.inbox[0]
 if(!u||s.frame||s.alert||s.soc.deal||typing())return
 if(u.kind==='duel'||u.kind==='war'){
  const war=u.kind==='war'
  reset();backdrop('#040f18b9');plate(302,126,676,469)
  icon(war?61:60,640,199,38)
  text(war?'宗 门 战 书':'论 剑 邀 请',640,276,33,gold,'center',true)
  text((war?'「'+u.detail+'」宗主 ':'')+u.name+invitations[u.kind],640,328,23,cream,'center',false,605)
  words(agreement(war),365,384,546,21,pale,2)
  text(fairness,640,454,20,jade)
  for(let i=0;i<2;i++)btn(407+252*i,493,209,64,i?'接受':'婉拒',()=>send('respond',{id:u.id,yes:!!i}),i?'hot':'plain')
  return
 }
 reset();backdrop('#040f18a8');plate(335,213,610,294)
 const who=person(u.from)
 if(who)portrait(who.job,432,300,42)
 text(u.name,514,276,28,gold,'left',true,369)
 text(invitations[u.kind]+(u.kind==='guild'?'「'+u.detail+'」':''),514,325,22,cream,'left',false,389)
 const answer=(yes:boolean)=>send('respond',{id:u.id,yes})
 btn(417,394,195,70,'婉拒',()=>answer(false))
 btn(669,394,195,70,'接受',()=>answer(true),'hot')
}
export function resident(m:Member,x:number,y:number,w:number,on:boolean,go:()=>void){
 box(x,y,w,73,on?'#164340':'#0a1d2b',on?jade:'#385866')
 portrait(m.job,x+48,y+37,26)
 text(m.name,x+96,y+24,22,m.online?nameColor(m.crime):muted,'left',true,w-248)
 text(jobs[m.job].name+'  ·  '+level(m.xp)+'级  '+(m.guild?'「'+m.guild+'」':''),x+95,y+54,17,pale,'left',false,w-208)
 text(!m.online?'离线':m.mode==='town'?cities[m.location]:statusLabel(m.mode),x+w-21,y+24,18,m.online?jade:muted,'right',false,96)
 if(m.party)text(m.party===m.id?'队长':m.ready?'已准备':'队员',x+w-21,y+54,17,m.ready?gold:pale,'right')
 hit(x,y,w,73,'玩家·'+m.name,go)
}
export function people(){
 const soc=s.soc,p=s.party,leader=p?.leader===s.id,may=!p||leader
 overlay('四 海 同 游',close,'当前在线  '+soc.members.filter(v=>v.online).length+' 人')
 btn(564,55,167,54,'好友私信',()=>mailbox());badge(720,58)
 btn(749,55,167,54,'竞技战报',()=>open('reports'))
 btn(932,55,167,54,'世界聊天',()=>open('chat'))
 lineV(657)
 tabs(['在线','好友','队友','屏蔽'],83,149,531,54,i=>{tab(i);s.targetId=0})
 const people=soc.members.filter(m=>m.id!==s.id&&[m.online&&!soc.blocked.includes(m.id),soc.friends.includes(m.id),p?.ids.includes(m.id),soc.blocked.includes(m.id)][s.tab])
 const idx=people.findIndex(m=>m.id===s.targetId)
 if(idx>=0&&s.detail!=='filtered'){s.off=Math.floor(idx/5);s.detail='filtered'}
 const list=scroll(people,5,170,611,328)
 const m=list.find(v=>v.id===s.targetId)||list[0]
 list.forEach((v,i)=>resident(v,83,217+79*i,531,m===v,()=>s.targetId=v.id))
 if(!m){
  icon(66,345,340,59)
  text(['还没有其他玩家在线','暂未添加好友','暂无其他队员','没有屏蔽任何玩家'][s.tab],345,447,24,gold)
  if(s.tab===0)words('让朋友进入同一个测试服，在各自电脑建角后即可相邀。',153,505,403,20,pale,3)
 }
 const pts=p?.ids.map(i=>person(i)).filter(v=>v!==undefined)||[]
 section(686,171,493,p?'当前队伍  ·  '+pts.length+' / 4':'组队挑战  ·  最多四人')
 if(pts.length){
  pts.forEach((v,i)=>{
   const x=709+i*124
   portrait(v.job,x+33,231,28,v.id===p?.leader)
   text(v.name,x+33,286,17,cream,'center',false,109)
   text(!v.online?'断线':v.id===p?.leader?'队长':v.ready?'已准备':'待准备',x+33,312,17,v.ready?jade:gold)
  })
 }else{
  words('选择在线道友，直接邀请组队。灵医可以为队友治疗和施盾。所有职业都能救起倒地的同伴。',705,231,461,21,pale)
 }
 if(p){
  btn(701,349,222,59,'队伍秘境',()=>open('trials'),'hot')
  btn(945,349,223,59,'离队',()=>ask('离开队伍','离队后需要重新接受邀请。','确认离队',()=>party('leave')))
 }else{
  btn(701,349,222,59,'创建队伍',()=>party('create'),'hot')
  btn(945,349,223,59,'宗门',()=>open('clan'))
 }
 rule(669,433,520)
 if(m)memberActions(m)
 else{
  text('点选同地图的玩家也可发起交易',929,505,21,pale)
  btn(757,563,338,65,'刷新列表',()=>send('view',{tab:'people'}))
 }
}
function memberActions(m:Member){
 const p=s.party,id=m.id,inTeam=!!p?.ids.includes(id),leader=!!p&&p.leader===s.id
 const isFriend=s.soc.friends.includes(id),blocked=s.soc.blocked.includes(id)
 const ready=m.mode==='town'&&m.online&&!blocked
 const friend=()=>isFriend?ask('解除好友','确定与 '+m.name+' 解除好友关系？','解除',()=>send('contact',{id,act:'remove'})):invite('friend',id)
 text(m.name+'  ·  '+jobs[m.job].name,699,464,22,gold,'left',true,233)
 if(isFriend)btn(943,442,109,45,'写私信',()=>mailbox(m.id),'on',18)
 btn(1062,442,109,45,'举报',()=>objection(m.id),'soft',18)
 if(blocked){
  btn(702,522,461,65,'解除屏蔽',()=>send('contact',{id,act:'remove'}));return
 }
 const x=696,w=153,d=162
 if(inTeam)btn(x,497,w,61,leader?'转让队长':'已同队',()=>party('delegate',id),leader&&ready?'plain':'dim')
 else btn(x,497,w,61,'邀请组队',()=>invite('party',id),ready&&!m.party&&(!p||leader&&p.ids.length<4)?'hot':'dim')
 btn(x+d,497,w,61,'当面交易',()=>invite('trade',id),ready?'on':'dim')
 btn(x+d*2,497,w,61,isFriend?'解除好友':'添加好友',friend,m.online||isFriend?'plain':'dim')
 if(inTeam&&leader)btn(x,574,w,61,'移出队伍',()=>ask('移出队伍',m.name+' 将离开当前队伍。','移出',()=>party('expel',id)),'danger')
 else if(s.selfGuild?.chief===s.id&&!m.gid)btn(x,574,w,61,'邀请入宗',()=>invite('guild',id),ready?'plain':'dim')
 else btn(x,574,w,61,'宗门名录',()=>open('clan'))
 btn(x+d,574,w,61,'屏蔽玩家',()=>ask('屏蔽玩家','屏蔽 '+m.name+' 的消息与邀请，并解除好友关系。','确认屏蔽',()=>send('contact',{id,act:'block'})),'danger')
 btn(x+d*2,574,w,61,'发起切磋',()=>ask('与 '+m.name+' 切磋','先倒地的一方落败。九十秒后比剩余血量比例。\n'+fairness+'\n提前离场记负，断线有十五秒重连。','递上战书',()=>invite('duel',id)),ready?'hot':'dim')
}
const channels:Channel[]=['world','party','guild']
export function chat(){
 const i=channels.indexOf(s.channel)
 if(s.tab!==i)tab(i)
 overlay('云 笺 传 书',close,'频道消息仅在本次在线期间保留')
 btn(907,54,191,56,'好友私信',()=>mailbox());badge(1085,57)
 tabs(['世界','队伍','宗门'],84,152,503,56,j=>{
  if(j===1&&!s.party)return tell('请先加入队伍')
  if(j===2&&!s.selfGuild)return tell('请先加入宗门')
  s.channel=channels[j];tab(j)
 })
 const messages=s.chats.filter(v=>v.channel===s.channel&&!s.soc.blocked.includes(v.id)).reverse()
 const list=scroll(messages,5,810,156,344)
 if(!messages.length)text('还没有人说话',640,364,27,pale,'center',true)
 list.reverse().forEach((m,j)=>{
  const y=243+j*68
  text(m.name,99,y,21,m.id===s.id?jade:gold,'left',true,192)
  words(m.text,317,y,836,20,cream,2)
  if(m.id!==s.id)hit(92,y-25,207,56,'玩家·'+m.name,()=>{open('people');s.targetId=m.id})
 })
 btn(90,585,713,65,'点此输入消息',()=>edit('发送到'+['世界','队伍','宗门'][i]+'频道','',60,text=>{if(text)send('chat',{channel:s.channel,text})}),'hot')
 btn(825,585,189,65,'一起打秘境？',()=>send('chat',{channel:s.channel,text:'想一起去打秘境吗？'}))
 btn(1032,585,158,65,'收到',()=>send('chat',{channel:s.channel,text:'收到！'}))
}
