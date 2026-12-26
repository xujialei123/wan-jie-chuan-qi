import {travel} from './stream.ts'
import {c,now,image,text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words,gem,oval,path,load,loaded} from './art.ts'
import {s,send,person,open,stop,close,ask,tell,pref} from './state.ts'
import {clock,section,lineV,money,costLine} from './common.ts'
import {cities,scenes,provinces,perTown,tileKey} from '../shared/world.ts'
import {formatCost,dayStamp} from '../shared/economy.ts'
import {dist} from '../shared/ground.ts'
import {names} from '../shared/loot.ts'
import {monster} from './sprites.ts'

export const serverTime=()=>Date.now()+s.offsetTime
export const canGather=(zone:number,i:number)=>(s.p?.counts[tileKey(zone,i)]||0)<serverTime()
export function gatherNearest(){
 const f=s.frame,p=s.hero
 if(!f||!p||!['field','hunt'].includes(f.mode))return
 const site=provinces[f.zone].mines.map((m,i)=>({i,d:dist(m,p)})).filter(a=>canGather(f.zone,a.i)).sort((a,b)=>a.d-b.d)[0]
 if(!site||site.d>=146)return tell('靠近采集点再动手')
 send('gather',{i:site.i})
}
export function showMap(i=s.location){open('map');s.index=i}
const nodes=[[.157,.75],[.50,.43],[.78,.74],[.26,.19],[.802,.20]]
function regionMap(){
 const x=82,y=164,w=694,h=401
 c.save();box(x,y,w,h,'#081921',gold,15);c.clip()
 image('atlas',x,y,w,h)
 fade(x,y,w,h,['#07162530','#07162500','#02141e37'],true)
 c.restore()
 nodes.forEach(([fx,fy],i)=>{
  const px=x+w*fx,py=y+h*fy
  const on=i===s.index,here=s.location===i,col=here?jade:gold
  if(on||here){
   const u=28+Math.sin(now*3)*6
   oval(px,py,u,'#fffdd229',col,1.9,u*.58)
   light(px,py,57,col+'9a',.6)
  }
  gem(px,py,8,on?cream:col)
  const pos=py+42
  box(px-63,pos-21,126,42,on?'#8f3c24f8':'#061927dc',on?gold:col)
  text(cities[i],px,pos,23,here?jade:cream,'center',true)
  if(here)gem(px-49,pos,4,jade)
  hit(px-71,py-41,142,107,'地图·'+cities[i],()=>s.index=i)
 })
 text('当前  ·  '+cities[s.location],98,619,22,jade,'left',true)
 text('出城默认和平',351,619,18,pale,'left',false,162)
 btn(543,587,222,62,'野外争夺',()=>{const zone=s.index||1;open('hunt');s.index=zone},'danger',22)
}
export function atlas(){
 const i=s.index,here=i===s.location,q=provinces[i]
 overlay('山 海 舆 图',close,'驿路免费通行     ·     城镇内不可战斗')
 btn(905,55,194,55,'首领图鉴',()=>{open('bestiary');s.index=i})
 regionMap();lineV(798)
 load(scenes[i]);if(here)load(q.scene)
 text(cities[i],838,182,32,gold,'left',true)
 text((s.population[i]??0)+' 人在此地',1181,182,19,jade,'right')
 text('风物  ·  '+q.service,838,225,20,pale,'left')
 const time=Math.max(0,((s.deadlines[i]||0)-serverTime())/1000)
 c.save();box(833,258,345,173,'#092433','#c5a367',11);c.clip()
 image(here?q.scene:scenes[i],833,258,345,173)
 fade(833,258,345,173,['#061420dc','#06142090','#07182413'])
 monster(q.boss,1082,426,151,-1,0)
 text(q.name,854,296,24,cream,'left',true)
 text(names[q.boss],854,352,20,gold,'left')
 text(time?'再临 '+clock(time):'首领出没',854,392,18,time?pale:jade,'left')
 c.restore()
 text('险度  '+('◆ '.repeat(q.danger)),838,469,18,q.danger>=4?red:gold,'left')
 words(here?q.hint:q.description,838,509,341,20,pale,2)
 btn(835,578,343,68,here?'出城 · '+q.name:'前往'+cities[i],()=>{
  if(here)travel('roam',{zone:i})
  else travel('travel',{zone:i})
 },'hot',25)
}
export function townOffer(){
 const i=s.location,q=provinces[i],p=s.p!,done=p.counts[perTown(i)]===dayStamp(serverTime()),free=!Object.keys(q.pay).length
 overlay(q.service,close,cities[i]+'    ·    每日限领一次，零点重置')
 money()
 c.save();box(92,161,500,451,'#071a2c','#a48b56');c.clip()
 image(scenes[i],-106,161,849,456)
 fade(92,161,500,451,['#05122300','#05122346','#051221f2'],true)
 words(q.description,123,498,435,23,cream,3)
 c.restore()
 section(646,204,522,'今日所赠')
 Object.entries(q.reward).forEach(([k,n],j)=>{
  tile(k,662+235*j,257,72,n)
  text(formatCost({[k]:n}),749+j*235,293,21,cream,'left',false,143)
 })
 rule(636,372,537)
 text(free?'村中备有药膳，初入山门请多保重。':'换取所需  '+formatCost(q.pay),659,422,21,gold,'left')
 const ok=free||costLine(q.pay,657,482,513)
 btn(661,545,258,70,done?'今日已领':!ok?'物资不足':free?'免费领取':'确认交换',()=>send('offering',{zone:i}),done||!ok?'dim':'hot')
 btn(939,545,210,70,'出城采集',()=>showMap(i))
}
