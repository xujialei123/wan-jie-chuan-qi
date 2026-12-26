import {s,send,person,open,stop,close,ask,tell,edit} from './state.ts'
import {text,btn,icon,hit,box,overlay,fade,gold,cream,pale,muted,red,jade,light,rule,words,oval} from './art.ts'
import {lineV,scroll,stamp} from './common.ts'
import {portrait} from './sprites.ts'
import {reasons} from '../shared/protocol.ts'
import {jobs} from '../shared/data.ts'
export const unread=()=>s.threads.reduce((a,t)=>a+t.unread,0)
export function badge(x:number,y:number,n=unread()){
 if(!n)return
 oval(x,y,15,'#cb463b','#ffe3bc',1.4)
 text(n>99?'99+':n,x,y,17,cream,'center',false,25)
}
function fetchPage(){
 s.letters=[];s.older=false
 send('mailbox',{other:s.thread,before:s.cursors.at(-1)||0})
}
function select(id:number){
 s.thread=id;s.cursors=[]
 if(id)fetchPage()
}
export function mailbox(id?:number){
 open('mailbox')
 send('threads')
 const next=id||s.threads.find(a=>a.unread)?.other||s.threads[0]?.other||s.soc.friends[0]||0
 select(next)
}
export function objection(id:number,letter=0){
 open('report');s.targetId=id;s.message=letter
}
export function filing(){
 const m=person(s.targetId)
 overlay('举 报',close,'请如实说明情况，提交后由管理人员处理')
 if(!m){text('目标已离开，请从好友或屏蔽列表中选择',640,332,24,pale);return}
 portrait(m.job,163,219,47)
 text(m.name,245,206,29,cream,'left',true)
 text(jobs[m.job].name+'   ·   '+(m.online?'在线':'离线'),247,243,20,pale,'left')
 text(s.message?'将附上所选的一条来信':'不自动附加私聊内容',1161,217,20,jade,'right')
 reasons.forEach((v,i)=>btn(108+i*270,303,249,61,v,()=>s.tab=i,s.tab===i?'on':'plain'))
 box(108,392,1059,96,'#081725','#426175',12)
 if(s.detail)words(s.detail,132,421,1010,21,cream,2)
 else text('补充说明（选填，最多 60 字，请勿填写账号密码或联系方式）',135,437,21,pale,'left')
 hit(107,389,1060,101,'补充说明',()=>edit('说明发生的情况',s.detail,60,v=>s.detail=v))
 text('举报不会直接处罚对方。你也可以在社交页屏蔽该玩家。',112,563,19,pale,'left',false,607)
 btn(802,537,364,71,'提交举报',()=>ask('确认举报','提交对 '+m.name+' 的举报。\n类别为「'+reasons[s.tab]+'」。','确认提交',()=>send('report',{other:m.id,reason:s.tab,message:s.message,text:s.detail})),'hot')
}
export function correspondence(){
 const soc=s.soc
 const counts=(id:number)=>s.threads.find(a=>a.other===id)
 const peers=soc.members.filter(m=>soc.friends.includes(m.id))
  .sort((a,b)=>(counts(b.id)?.recent||0)-(counts(a.id)?.recent||0)||+b.online-+a.online||a.id-b.id)
 overlay('好 友 私 信',close,'仅好友可发送，离线后仍能查收')
 btn(914,54,184,55,'好友列表',()=>open('people',1))
 lineV(445)
 if(!peers.length){
  icon(67,638,300,67,jade)
  text('还没有好友',640,421,28,cream)
  text('先在四海同游中邀请一位道友，双方同意后即可私信。',640,474,20,pale)
  btn(470,536,340,65,'结识道友',()=>open('people'),'on');return
 }
 const list=scroll(peers,5,92,597,320)
 list.forEach((m,j)=>{
  const y=154+j*85,on=m.id===s.thread
  box(87,y,332,77,on?'#164340':'#0a1d2b',on?jade:'#385866')
  portrait(m.job,136,y+38,26)
  text(m.name,185,y+24,21,cream,'left',true,174)
  text(m.online?'在线  ·  '+jobs[m.job].name:'离线  ·  可留言',186,y+55,17,m.online?jade:pale,'left')
  badge(385,y+38,counts(m.id)?.unread||0)
  hit(87,y,332,77,'私信·'+m.name,()=>select(m.id))
 })
 const m=peers.find(v=>v.id===s.thread)
 if(!m){text('选择一位好友',815,364,24,pale);return}
 text(m.name,471,177,24,cream,'left',true,224)
 text(m.online?'在线':'离线',702,176,18,m.online?jade:muted,'left')
 btn(782,150,118,51,'更早',()=>{s.cursors.push(s.letters[0].id);fetchPage()},s.older?'plain':'dim',19)
 btn(910,150,118,51,'较新',()=>{s.cursors.pop();fetchPage()},s.cursors.length?'plain':'dim',19)
 btn(1038,150,135,51,'刷新',()=>select(m.id),'plain',19)
 if(!s.letters.length)text('从一句问候开始',814,357,25,pale)
 s.letters.forEach((msg,i)=>{
  const own=msg.sender===s.id,base=214+i*73
  if(i%2===0)fade(468,base,715,71,['#ffffff09','#ffffff05'])
  text(own?'我':m.name,483,base+20,17,own?jade:gold,'left',false,114)
  text(stamp(msg.created),483,base+48,15,muted,'left')
  words(msg.body,606,base+20,487,18,cream,2)
  if(own)text(msg.opened?'已读':'已发',1147,base+35,16,msg.opened?jade:pale)
  else{
   text('举报',1147,base+35,16,pale)
   hit(1110,base+3,72,65,'举报来信',()=>objection(m.id,msg.id))
  }
 })
 const write=(text:string)=>{
  if(!text)return
  if(s.cursors.length)select(m.id)
  send('letter',{other:m.id,text})
 }
 const n=counts(m.id)?.unread||0
 btn(470,591,475,60,m.online?'发送私信':'给好友留言',()=>edit('写给 '+m.name+'  ·  请勿发送账号密码','',60,write),'on',21)
 if(n&&s.cursors.length)btn(961,591,218,60,'新消息 '+n,()=>select(m.id),'hot')
 else btn(961,591,218,60,'邀你同行',()=>write('有空一起闯秘境吗？'),'plain',21)
}
