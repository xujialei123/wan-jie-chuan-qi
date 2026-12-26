import {c,now,image,text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,rule,words,gem,oval,popup,picture} from './art.ts'
import {s,send,person,open,stop,close,ask,tell,edit,tab} from './state.ts'
import {tabs,lineV,scroll} from './common.ts'
import {cities,scenes} from '../shared/world.ts'
import {residents,localLine,errand} from '../shared/residents.ts'
import {formatCost} from '../shared/economy.ts'
import {clamp,dist} from '../shared/ground.ts'
import {sprite} from './sprites.ts'
import {talePage} from './stories.ts'
import {trackQuest} from './growth.ts'
import {showMap} from './atlas.ts'

function near(i:number){
 const a=residents[i],p=s.town.find(v=>v.id===s.id)
 return !!p&&s.location===a.place&&dist(a,p)<154
}
function start(i:number){
 open('talk');s.index=i
}
function approach(i:number){
 if(near(i))return start(i)
 close();s.walkEvent=-1;s.goTo=i
 const a=residents[i]
 send('walk',{x:a.x+(i%2?-126:126),y:a.y+44})
}
export function locals(){
 if(s.goTo>=0&&!s.busy&&near(s.goTo))start(s.goTo)
 for(const i of [s.location*2,s.location*2+1]){
  const n=residents[i],task=errand(s.p!,i),x=n.x*2/3,y=n.y*.4
  const side=i%2?-1:1,walk=s.goTo===i
  const col=task.ready?jade:task.step===0?gold:n.color
  oval(x,y,36,'#0e111952','',0,12)
  if(walk||task.ready)oval(x,y,42+Math.sin(now*4)*4,'#a1ffd620',col,1.4,15)
  sprite(i?'citizens':'ready',i?i-1:7,x,y+5+Math.sin(now*2+i)*1.3,124,side)
  const ty=y-148
  popup(x,ty,195,n.work+' · '+n.name,cream,18)
  if(task.step<2){
   const px=x+side*47,py=y-100+Math.sin(now*2.7)*3
   light(px,py,28,col+'89');oval(px,py,15,'#14202afa',col,1.7)
   text(task.ready?'✓':task.step?'…':'！',px,py,19,col,'center',true)
  }
  hit(x-57,ty-20,114,179,'拜访·'+n.name,()=>approach(i))
 }
}
function painting(i:number,x:number,y:number,w:number){
 const im=picture(i?'citizenFaces':'faces')
 if(!im)return
 const k=i===0?7:i-1,cols=i?3:4,rows=i?3:2,cw=im.width/cols,ch=im.height/rows
 c.drawImage(im,k%cols*cw+6,Math.floor(k/cols)*ch+6,cw-12,ch-12,x,y,w,w)
}
function taskTitle(i:number){
 const e=errand(s.p!,i),a=residents[i].job
 return e.step===2?'已完成':e.step===0?'可承接':e.ready?'可交付':e.progress+' / '+a.n
}
export function notebook(){
 overlay('故 人 委 托',trackQuest,'每人一事，须当面接下并交付')
 const p=s.p!,all=residents.map((v,i)=>i)
 const list=scroll(all,5,157,602,338),i=list.includes(s.index)?s.index:list[0],npc=residents[i],task=errand(p,i)
 lineV(575)
 list.forEach((v,j)=>{
  const y=153+j*88,a=residents[v],sel=v===i
  box(87,y,453,78,sel?'#164340':'#0a1d2b',sel?jade:'#385866')
  c.save();oval(135,y+39,29,'#142432',gold,1.5);c.clip();painting(v,106,y+10,58);c.restore()
  text(a.job.title,184,y+25,23,gold,'left',true)
  text(cities[a.place]+'  ·  '+a.name,184,y+55,18,pale,'left')
  text(taskTitle(v),513,y+39,20,errand(p,v).ready?jade:pale,'right')
  hit(87,y,453,78,'委托·'+a.name,()=>s.index=v)
 })
 const x=615
 text(npc.job.title,x,190,32,gold,'left',true)
 text(npc.work+'  ·  '+npc.name,1170,190,20,pale,'right')
 words(task.step===2?npc.job.done:npc.job.why,x,259,550,23,cream,4)
 rule(x,372,550)
 text(npc.job.goal,x,416,22,jade,'left')
 text('经验 +'+npc.job.xp+'   '+formatCost(npc.job.reward),x,473,21,gold,'left',false,545)
 text('已结委托  '+(p.counts.errands||0)+' / '+residents.length,x,593,20,pale,'left')
 const same=npc.place===s.location
 btn(891,555,273,73,same?'拜访'+npc.name:'前往'+cities[npc.place],()=>same?approach(i):showMap(npc.place),'hot')
}
function prompt(i:number,live:boolean){
 edit(live?'AI 闲谈 · 不要填写个人资料':'向'+residents[i].name+'提问 · 任务、奇遇、首领或职业','',80,v=>{
  if(!v||s.page!=='talk'||i!==s.index)return
  s.reply='';s.pendingAt=now;s.asked=v;s.live=false
  send('askNpc',{i,text:v,turn:++s.turn,live})
 })
}
function clearReply(){
 s.turn++;s.reply=s.asked='';s.live=false;s.pendingAt=0
}
function service(i:number){
 const action=residents[i].action
 if(action==='quest')return trackQuest()
 if(action==='fates')return talePage(residents[i].fate)
 if(action==='map')return showMap()
 open(action)
}
export function talk(){
 const i=s.index,n=residents[i],p=s.p!,e=errand(p,i),a=n.job
 const town=cities[n.place]
 overlay(n.name,close,town+'  ·  '+n.work)
 btn(883,54,213,56,'故人委托',()=>{open('notebook');s.index=i;s.off=Math.floor(i/5)})
 const x=86,y=161,w=453
 c.save();box(x,y,w,w,'#082231',n.color);c.clip()
 painting(i,x,y,w)
 fade(x,y,w,w,['#0d162400','#0d122100','#030d171a','#071524d9'],true)
 text(n.work,x+34,y+w-92,21,n.color,'left',true)
 text(n.name,x+33,y+w-50,36,cream,'left',true)
 c.restore()
 const topics=['hello','story','tale','boss','work']
 tabs(['问候','往事','奇遇','首领','委托'],576,162,606,52,t=>{s.tab=t;clearReply()})
 const topic=topics[s.tab]
 if(s.pendingAt&&now-s.pendingAt>=10){
  s.reply=localLine(p,i,'hello',s.asked);s.pendingAt=0;s.turn++
 }
 const qs=!!s.asked
 if(qs)text('你问  ·  '+s.asked,583,260,20,pale,'left',false,588)
 const reply=qs?(s.pendingAt?'容我想一想……':s.reply):localLine(p,i,topic)
 words(reply,583,qs?308:265,588,23,cream,qs?5:4)
 if(qs){
  text(s.pendingAt?'等候回应':s.live?'AI 即兴对白，仅供参考':'当地见闻',582,491,18,s.live?gold:jade,'left')
  btn(974,462,193,51,'继续交谈',clearReply)
 }else if(topic==='work'){
  rule(580,352,598)
  text(a.title+'  ·  '+taskTitle(i),583,388,23,gold,'left',true)
  text(a.goal,583,432,21,cream,'left',false,588)
  text('谢礼  ·  '+formatCost(a.reward)+'    经验 +'+a.xp,583,476,19,pale,'left',false,588)
 }else{
  rule(580,412,598)
  text('委托  ·  '+a.title,583,457,22,gold,'left',true)
  text(taskTitle(i),1165,457,20,e.ready?jade:pale,'right')
  hit(577,423,598,76,'查看委托',()=>s.tab=4)
 }
 const serving=topic==='work'&&!qs
 if(serving){
  const accept=()=>send('errand',{i,act:e.step===0?'accept':'deliver'})
  btn(579,544,277,72,e.step===0?'接下委托':e.step===2?'已完成':e.ready?'交付委托':'尚未完成',()=>{
   if(e.step&&!a.key)ask('交付「'+a.title+'」','消耗 '+formatCost(a.pay)+'。\n'+formatCost(a.reward)+' 和经验将记入存档。','确认交付',accept)
   else accept()
  },e.step===0||e.ready?'hot':'dim',23)
  btn(876,544,301,72,n.service,()=>service(i),'on')
 }else{
  const w=s.canAsk?174:279
  btn(578,544,w,72,'自由提问',()=>prompt(i,false),s.pendingAt?'dim':'plain')
  if(s.canAsk)btn(767,544,166,72,'AI 闲谈',()=>ask('开启本次 AI 闲谈','这次提问与剧情提示会发给 OpenAI。\n请勿填写个人信息、接入码或密钥。\n回复不影响任务、物品和交易。','继续输入',()=>prompt(i,true)),s.pendingAt?'dim':'plain')
  btn(s.canAsk?950:877,544,s.canAsk?226:300,72,n.service,()=>service(i),'hot',24)
 }
}
