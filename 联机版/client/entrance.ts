import {runtime} from './platform.ts'
import {c,now,load,background,image,light,loaded,rect,text,rule,fade,icon,hit,btn,cream,jade,gold,motes,bar,gem,box,left,top,scale,pale,ready,failed,loginArt,reset,backdrop,plate} from './art.ts'
import {level,realms,areas} from '../shared/model.ts'
import {jobs} from '../shared/data.ts'
import {s,edit,send,playCard,newCharacter,connect,chooseLesson,quitPractice,startLesson} from './state.ts'
import {portrait,full} from './sprites.ts'

const pick=(a:string[])=>a[Math.floor(Math.random()*a.length)]
export function randomName(){
 s.name=pick('陆 林 苏 秦 沈 柳 叶 杜 顾 谢 裴 裴 南宫 慕容 司空 季 纪 姜 何 凌 宁'.split(' '))+pick('闻舟 相宜 秋水 夜澜 渡 月白 怀雪 凌霄 休 剑心 凝烟 紫陌 天阔 知遥 望舒 清和 微雨 照野 霁川 长风 尘 归鸿 千山 霜华 少游 无忌 倚楼 飞星 云溪 飞白 醉春'.split(' '))
}
export function proceed(){if(s.creating)newCharacter();else if(s.heroes[s.selected])playCard(s.heroes[s.selected].id)}
function choose(){
 const x=989,j=s.job,job=jobs[j]
 text('择  一  道    ·    入  万  界',x,48,25,gold,'center',true)
 rule(754,78,470)
 jobs.slice(0,4).forEach((a,i)=>{
  const u=805+i*122
  portrait(i,u,143,44,i===j)
  text(a.name,u,214,24,i===j?gold:pale,'center',true)
  hit(u-57,83,114,155,a.name,()=>{s.job=i;s.changed=now;load(i?'team':'main')})
 })
 text(job.title,x,273,46,cream,'center',true)
 text(job.role,x,319,22,job.color)
 job.info.forEach((v,i)=>{
  const y=380+65*i
  icon(job.icons[i+1],774,y,25)
  text(job.skills[i+1],816,y,22,gold,'left',true)
  text(v,883,y,19,cream,'left',false,345)
 })
 box(755,494,335,59,'#071a26b2','#ae9466')
 text(s.name||'点此输入角色名',923,524,24,s.name?cream:pale,'center',true,313)
 hit(755,494,335,59,'角色名',()=>edit('起名  ·  2 至 10 个字',s.name,10,v=>{s.name=v}))
 btn(1102,494,117,59,'随机',randomName)
 btn(791,578,395,71,s.waiting?'山 门 开 启 中':'创 建 角 色',proceed,s.waiting?'dim':'hot',30)
 const back=!!s.heroes.length
 text(back?'返回已有角色':'已有角色  ·  使用接入码',x,682,19,back?gold:pale)
 hit(782,656,415,57,back?'返回角色':'接入码',()=>{
  if(back){s.creating=false;return}
  edit('输入原设备设置里的 8 位接入码','',8,value=>send('pair',{value}),true)
 })
}
function revisit(){
 const a=s.heroes[s.selected];if(!a)return
 text('重  返  山  海',982,80,33,gold,'center',true)
 rule(731,115,490)
 s.heroes.forEach((h,i)=>{
  const y=140+i*100,sel=s.selected===i
  box(742,y,457,86,sel?'#224446d9':'#071b25a2',sel?gold:'#728381')
  portrait(h.job,802,y+42,31,sel)
  text(h.name,866,y+28,25,cream,'left',true,252)
  text(jobs[h.job].name+'    '+realms[h.rank]+' · '+level(h.xp)+' 级',866,y+61,19,sel?jade:pale,'left')
  if(sel)gem(1167,y+44,9,jade)
  hit(742,y,457,86,h.name,()=>{s.changed=now;s.selected=i})
 })
 if(s.heroes.length<4)btn(742,140+s.heroes.length*100,457,75,'＋  创建新角色',()=>{s.creating=true;s.name='';s.job=0},'soft')
 btn(796,578,349,75,s.waiting?'正在进入':'进 入 万 界',proceed,s.waiting?'dim':'hot',30)
 text(runtime.accountLabel+'  ·  角色与物品已保存在服务器',972,685,18,pale)
}
export function entrance(){
 const i=s.creating?s.job:s.heroes[s.selected]?.job||0
 background('bg')
 const a=left/scale,b=top/scale
 fade(-a,-b,1280+a*2,720+b*2,['#04141e77','#061e2933','#09243115','#061c2ad8','#071a28fd','#061926ee'])
 fade(-a,450,1280+a*2,270+b,['#04182500','#041825df'],true)
 c.save();const k=Math.max(0,1-(now-s.changed)*6);c.translate(-k*13,0);c.globalAlpha=1-.33*k
 full(i,462,702+Math.sin(now*1.67)*2,683)
 c.restore()
 motes(36,21)
 ;[...'万界传奇'].forEach((ch,n)=>text(ch,109,117+n*79,82,n===2?'#ffda88':cream,'center',true))
 box(82,439,52,124,'#862a21cb','#f2d394',4)
 ;[...'桃溪村'].forEach((ch,j)=>text(ch,108,464+j*38,26,cream,'center',true))
 text('第一卷   ·   遗失的时辰',56,665,23,gold,'left',true)
 if(s.creating)choose();else revisit()
}
export function loading(){
 reset()
 if(runtime.mobile&&!s.p){
  const a=left/scale,b=top/scale
  background('bg')
  fade(-a,-b,1280+a*2,720+b*2,['#091d3424','#13264104','#091e38cf','#071528f5','#091c31e8'])
  full(0,346,755+Math.sin(now*1.6)*2,709)
  fade(-a,512,1280+a*2,208+b,['#040a2100','#071527cf'],true)
  light(882,228,310,'#34717a47',.55);motes(30,23)
  image('title',598,111,605,202)
  if(!loaded('title'))text('万 界 传 奇',900,223,69,cream,'center',true)
  text('山  海  卷    ·    遗  失  的  时  辰',901,351,25,'#c4f4ed')
  const tt=s.connectionError||(s.mismatch?'山海有新章，请重新载入':failed()?'画卷未能载入，请检查网络':s.retry?'与服务器断开，正在重新连接…':'正在展开山海长卷…')
  text(tt,901,425,24,'#d7e5f4','center',false,605)
  if(s.connectionError||s.retry>2||failed()||s.mismatch){
   const label=s.connectionError?s.connectionError.includes('邀请码')?'输入邀请码':'重新连接':'重新载入'
   box(727,476,348,74,'#81ebce','#c1ffed',18)
   text(label,901,513,31,'#073e42')
   hit(727,476,348,74,label,s.connectionError?connect:runtime.reload)
  }else bar(732,502,338,7,(s.hello?1:.7)*ready()/loginArt.length,'#65cdb7')
  if(s.connectionError){
   text('离线演武    ›',901,600,26,'#bcf7e9')
   hit(732,568,338,65,'离线演武',chooseLesson)
  }
  text(runtime.accountLabel+'   ·   封闭测试',900,672,20,'#adc7cf')
  return
 }
 background('bg');backdrop('#061521cb')
 const error=failed(),v=ready()/loginArt.length
 text('万 界 传 奇',640,276,66,cream,'center',true)
 rule(402,337,476)
 if(!s.mismatch&&!s.connectionError&&!error)bar(470,382,340,6,s.hello?v:.7*v,'#65cdb7')
 text(s.connectionError||(s.mismatch?'山海有新章，请刷新游戏':error?'画卷未能载入，请检查网络':s.retry?'与服务器断开，正在重新连接…':s.hello?'正在载入人物与村落  '+Math.floor(v*100)+'%':'正在连接服务器…'),640,436,24,gold,'center',false,1090)
 if(s.connectionError)btn(533,490,214,58,s.connectionError.includes('邀请码')?'输入邀请码':'重新连接',connect,'hot')
 else if(s.retry>2||error||s.mismatch)btn(533,490,214,58,'重新载入',runtime.reload,'hot')
}
export function school(){
 const a=left/scale,b=top/scale,j=jobs[s.sample]
 background(s.lessonZone?'tide':'bg')
 fade(-a,-b,1280+a*2,720+b*2,['#091d3424','#13264104','#091e38cf','#071528fd','#091c31f6'])
 full(s.sample,306,756+Math.sin(now*1.6)*2,704)
 fade(-a,512,1280+a*2,208+b,['#040a2100','#071527cf'],true)
 motes(24,18)
 text('离 线 演 武',55,64,40,cream,'left',true)
 text('练习所得不计入联机角色',53,672,23,'#d7e5ef','left')
 text(j.title,576,77,43,cream,'left',true)
 text(j.role,821,81,24,j.color,'left')
 text('×  退出',1180,71,22,pale)
 hit(1100,30,158,80,'退出演武',quitPractice)
 jobs.forEach((v,i)=>{
  const x=615+i*97
  portrait(i,x,182,34,s.sample===i)
  text(v.name,x,241,20,s.sample===i?jade:pale)
  hit(x-46,130,92,139,'试招·'+v.name,()=>s.sample=i)
 })
 for(let i=1;i<=2;i++){
  const y=275+i*55
  icon(j.icons[i],605,y,22)
  text(j.skills[i],650,y,22,j.color,'left')
  text(j.info[i-1],736,y,20,cream,'left',false,490)
 }
 areas.forEach((v,i)=>btn(580+i*328,448,307,61,v.name+'  ·  '+v.boss,()=>s.lessonZone=i,s.lessonZone===i?'on':'plain'))
 text(areas[s.lessonZone].tip,898,551,21,pale)
 btn(727,593,346,75,'开始练习',startLesson,'hot',29)
}
export function confirmation(){
 if(!s.alert)return
 const q=s.alert
 reset();backdrop('#020b15b0');plate(335,210,610,300)
 text(q.title,640,267,32,gold,'center',true)
 const lines=q.body.split('\n').slice(0,3)
 lines.forEach((v,i)=>text(v,640,348+(i-(lines.length-1)/2)*33,23,cream,'center',false,522))
 btn(416,412,191,60,'取消',()=>{s.alert=undefined})
 btn(669,412,191,60,q.yes,()=>{s.alert=undefined;q.accept()},'hot')
}
