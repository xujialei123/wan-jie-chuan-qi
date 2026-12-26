import {shelf,readChapter} from './chronicle.ts'
import {accessLeaf} from '../shared/chronicle.ts'
import {s,open,close,item,ask,tell,tab} from './state.ts'
import {text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words,gem} from './art.ts'
import {tabs,lineV,money,stepper,section,scroll,detail,available,costLine} from './common.ts'
import {career,level,realms,focuses,expAt,statBlock,describe} from '../shared/model.ts'
import {quests,status,focusQuest,formatCost,skillCost,breakReq} from '../shared/economy.ts'
import {jobs} from '../shared/data.ts'
import {talePage} from './stories.ts'
import {showMap} from './atlas.ts'
import {portrait,full} from './sprites.ts'
const kinds=['主线','支线','日常']
export function trackQuest(){
 const i=focusQuest(s.p!)
 open('quest',i<0?1:0)
 if(i>=0){s.off=Math.floor(i/5);s.index=i}
}
export function quest(){
 const p=s.p!,kind=kinds[s.tab],list=quests.map((q,i)=>i).filter(i=>quests[i].kind===kind)
 overlay('山 海 纪 事',close)
 if(s.tab===2)text('每日零点更新',358,83,20,pale,'left')
 btn(542,54,169,57,'九域长卷',()=>shelf(s.tab===0?s.index:undefined))
 btn(729,54,171,57,'故人委托',()=>open('notebook'))
 btn(918,54,173,57,'奇遇录',()=>talePage(),'on')
 lineV(535)
 tabs(kinds.map(k=>k+(quests.some((q,i)=>q.kind===k&&status(p,i).ready)?' ·':''))
 ,87,149,407)
 const rows=scroll(list,5,129,610,320)
 if(!rows.includes(s.index))s.index=rows[0]
 rows.forEach((v,j)=>{
  const y=219+j*76,on=s.index===v,r=status(p,v)
  box(87,y,407,65,on?'#135051':'#0a1e2b',on?jade:'#466672')
  gem(111,y+33,5,r.ready?jade:on?gold:muted)
  text(quests[v].name,133,y+32,23,r.open?cream:muted,'left',true,233)
  text(r.claimed?'已完成':!r.open?'未开启':r.ready?'可领取':Math.min(r.v,quests[v].need)+' / '+quests[v].need,470,y+32,19,r.ready?jade:r.claimed?muted:pale,'right')
  hit(86,y,407,65,'任务·'+quests[v].name,()=>s.index=v)
 })
 const i=s.index,q=quests[i],r=status(p,i)
 icon(64,622,199,38)
 text(q.name,699,198,33,gold,'left',true)
 words(q.story,582,277,585,22,pale,3)
 rule(575,356,600)
 text(q.goal,584,396,24,cream,'left',true)
 text(Math.min(r.v,q.need)+' / '+q.need,1172,396,22,jade,'right')
 text('经验 +'+q.prize.xp+'     灵石 +'+q.prize.gold,583,461,21,gold,'left')
 Object.entries(q.prize.items).forEach(([k,n],j)=>{
  tile(k,584+j*224,493,58,n)
  text(describe(k).name,657+j*224,522,20,pale,'left',false,145)
 })
 if(q.kind==='主线'&&accessLeaf(p,i))btn(580,582,180,68,i?'回看剧情':'听钟声',()=>readChapter(i),'on')
 if(r.ready||!r.open||r.claimed)btn(782,582,350,68,r.claimed?'奖励已领':r.ready?'领取奖励':'先完成上一章',()=>item('claim',{i}),r.ready?'hot':'dim',25)
 else{
  const path=q.field==='equip'?'bag':q.field==='forge'?'forge':q.field==='team'?'people':'trials'
  const move=q.field.startsWith('visit')||['world','fates'].includes(q.field)
  btn(782,582,350,68,move?'查看山海图':path==='bag'?'前往包裹':path==='forge'?'前往器坊':path==='people'?'邀请同伴':'前往秘境',()=>{
   if(move){showMap(q.field.startsWith('visit')?Number(q.field.slice(5)):s.location);return}
   open(path);if(q.field==='clear1')s.zone=1
  },'hot',25)
 }
}
function skills(){
 const p=s.p!,j=jobs[career(p)]
 j.skills.forEach((v,i)=>{
  const y=230+i*139,n=p.skills[i],cost=skillCost(n)
  box(511,y,679,126,'#0a202c','#496474')
  icon(j.icons[i],562,y+56,34)
  text(v,616,y+31,25,gold,'left',true)
  text('第 '+n+' 层  ·  '+j.cd[i]+' 秒',704,y+31,19,pale,'left')
  text(i?j.info[i-1]:'普通攻击，长按连续出招',615,y+65,19,cream,'left',false,381)
  text(n>=5?'已修至第五层':formatCost(cost),615,y+99,17,jade,'left')
  btn(1018,y+30,147,63,n>=5?'已满':'研习'+v,()=>item('skill',{i}),n>=5?'dim':'plain',22)
 })
}
function cultivation(){
 const p=s.p!,r=p.rank
 text('境界 · '+realms[r],538,265,30,gold,'left',true)
 if(r>=8){text('登临渡劫，尘缘未尽。',537,343,24,jade,'left');return}
 const a=breakReq(r)
 text('突破至 '+a.name+'，增加攻击、气血、防御和负重上限。',538,318,22,cream,'left',false,638)
 const goals:[string,number,number][]=[['击败妖兽',p.counts.kills||0,a.kills],['通过秘境',p.counts.wins||0,a.wins]]
 if(a.zone)goals.push(['悬潮宫',p.counts.clear1||0,1])
 goals.forEach(([label,v,n],j)=>{
  const x=541+209*j
  text(label+'   '+Math.min(v,n)+' / '+n,x,388,21,v>=n?jade:pale,'left')
  bar(x,413,168,7,n?v/n:1,'#589e89')
 })
 text(formatCost(a.cost),538,463,20,gold,'left')
 const ok=costLine(a.cost,538,510,659)&&goals.every(([,v,n])=>v>=n)
 btn(691,567,309,73,ok?'突破境界':'历练或物资不足',()=>ask('突破至'+a.name,formatCost(a.cost),'突破',()=>item('advance')),ok?'hot':'dim',25)
}
function roots(){
 const p=s.p!
 text('首选灵根免费，之后每次更换消耗 15 灵石。',528,278,22,pale,'left')
 focuses.slice(1).forEach((v,i)=>{
  const y=331+i*101
  icon([32,45,37][i],578,y+36,35)
  text(v,665,y+36,25,cream,'left',true)
  btn(983,y,180,69,p.focus===i+1?'已选':['金灵根','木灵根','水灵根'][i],()=>{
   const go=()=>item('root',{i:i+1})
   p.focus?ask('更换灵根','消耗 15 灵石，改为 '+v,'确认',go):go()
  },p.focus===i+1?'dim':'plain')
 })
}
export function training(){
 const p=s.p!,job=career(p),j=jobs[job],v=level(p.xp)
 overlay('问 道 修 行',close,'研习每层增效 4%')
 money(704);btn(884,54,208,58,'职业传承',()=>open('legacies'),'on');lineV(464)
 tabs(['研习招式','境界突破','选择灵根'],512,150,679)
 light(262,429,223,'#5166628c')
 full(job,263,540,383)
 text(p.name,263,567,28,cream,'center',true,321)
 text(realms[p.rank]+' · '+j.name+'   '+v+' 级',263,604,21,j.color)
 bar(109,633,303,9,v===60?1:(p.xp-expAt(v))/(expAt(v+1)-expAt(v)),'#69c5af')
 text(v===60?'已满级':p.xp+' / '+expAt(v)+' 经验',263,658,16,pale)
 if(s.tab===0)skills()
 if(s.tab===1)cultivation()
 if(s.tab===2)roots()
}
