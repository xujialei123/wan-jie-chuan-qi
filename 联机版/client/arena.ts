import {s,send,open,close} from './state.ts'
import {now,pi,c,box,bar,gem,hit,fade,plate,reset,rule,btn,pager,text,icon,overlay,backdrop,popup,gold,cream,jade,red,pale} from './art.ts'
import {clock,stamp,scroll,lineV} from './common.ts'
import {sigil,shine} from './runes.ts'
import {banners,pointRadius,arenaTitle,decision} from '../shared/arena.ts'
import type {NodePoint,Entity,BattleFrame,Sheet} from '../shared/protocol.ts'
import {dist} from '../shared/ground.ts'
import {jobs} from '../shared/data.ts'

export function bannerPoint(n:NodePoint,p:Entity){
 const x=n.x,y=n.y*.6,near=dist(n,p)<=pointRadius
 const col=n.contested?'#ffcd76':n.held?banners[n.held-1]:'#fff0c2'
 const faction=n.progress>0?banners[0]:banners[1]
 sigil(n,pointRadius,col,now*.46,0)
 c.save();c.translate(x,y);c.scale(1,.6)
 c.beginPath();c.arc(0,0,pointRadius-6,-pi/2,-pi/2+2*pi*Math.abs(n.progress))
 c.lineWidth=7;c.strokeStyle=faction;c.stroke()
 c.restore()
 const title=n.contested?'争夺中':n.held?(n.held===p.camp?'我方':'敌方'):near?'占领中':'中立'
 popup(x,y+100,176,n.name+' · '+title,col,18)
 if(Math.abs(n.progress)<1&&(near||n.progress))bar(x-57,y+119,114,5,Math.abs(n.progress),faction)
 if(n.held)shine(x,y,13,col,now)
}
export function arenaStatus(f:BattleFrame,p:Entity){
 const war=f.mode==='war',sides=f.factions!
 const x=600
 if(war){
  fade(351,0,492,94,['#07182500','#041421da','#041421da','#07182500'])
  for(let i=0;i<2;i++){
   const a=x+(i?142:-142)
   text(sides[i],a,26,21,banners[i],'center',true,149)
   text(f.scores[i],a,63,31,cream,'center',true)
  }
  text(clock(Math.ceil(f.remaining)),x,29,25,gold,'center',true)
  f.points.forEach((v,i)=>{
   const a=x-42+i*42
   const color=v.contested?gold:v.held?banners[v.held-1]:pale
   gem(a,65,17,color)
   text(v.name.slice(0,1),a,65,17,'#112735','center',true)
  })
  popup(1136,183,243,(p.camp===1?'朱方':'苍方')+' · 先得 120 分',banners[p.camp-1],18)
 }else popup(1135,183,223,'剩余  '+clock(Math.ceil(f.remaining)),cream,20)
 if(f.countdown>0){
  popup(640,212,372,arenaTitle(f.mode)+'   '+Math.ceil(f.countdown),gold,32)
  popup(640,265,685,war?'单方站圈三秒占点，每秒计一分。击败敌手加四分。':'切磋不损失装备，先倒地的一方落败。',cream,21)
 }
}
function table(rows:Sheet[],x:number,y:number,w:number){
 const heads=['道友','职业','伤害','治疗','替挡','抵消','击倒','阵亡'],pos=[.134,.315,.448,.558,.664,.765,.858,.951]
 heads.forEach((v,i)=>text(v,x+w*pos[i],y,19,gold))
 const n=8
 const base=Math.min(Math.max(0,Math.floor((rows.length-1)/n)),s.opt)
 rows.slice(base*n,base*n+n).forEach((a,i)=>{
  const cy=y+42+i*39,color=banners[a.camp-1]
  box(x,cy-17,w,35,a.camp===1?'#522b2497':'#12455e97',a.id===s.id?jade:color+'26',4)
  gem(x+16,cy,6,color)
  ;[a.name,jobs[a.job].name,a.damage,a.healed,a.guarded??'—',a.absorbed,a.slain,a.downs].forEach((v,j)=>text(v,x+w*pos[j],cy,18,j===0?color:a.id===s.id?jade:cream,'center',!j,j===0?w*.216:w*.09))
 })
 if(rows.length>8)pager(s.frame?203:x+w/2-145,s.frame?602:y+343,268,base,Math.ceil(rows.length/8),v=>s.opt=v)
}
const measure=(war:boolean,a:number,b:number)=>war?a+'   ∶   '+b:a+'%    ∶    '+b+'%'
export function arenaResult(f:BattleFrame){
 const war=f.mode==='war',win=f.outcome==='win'
 reset();backdrop('#04101cb5');plate(130,38,1020,641)
 text(win?'得 胜':f.outcome==='draw'?'平 局':'惜 败',640,98,41,win?gold:pale,'center',true)
 icon(war?61:60,225,107,38)
 text(arc(f.mode)+'    ·    '+f.reason+'    ·    '+clock(f.elapsed),640,152,21,cream)
 text(f.factions![0],388,199,22,banners[0],'center',true,250)
 text(measure(war,f.scores[0],f.scores[1]),640,199,23,gold,'center',true)
 text(f.factions![1],892,199,22,banners[1],'center',true,250)
 rule(190,223,900)
 const y=f.totals.length>8?236:255
 table(f.totals,176,y,928)
 if(f.totals.length<=5)text('已收入竞技战报，可从组队或宗门查看。',640,531,20,pale)
 btn(492,599,296,56,'返回城镇',()=>send('home'),'hot')
}
const arc=(mode:string)=>mode==='duel'?'切磋':'宗门战'
export function reports(){
 overlay('竞 技 战 报',close,'保留最近二十场切磋与宗门战')
 btn(904,55,192,55,'风云榜',()=>open('ranks',3))
 if(!s.reports.length){
  icon(60,640,300,65)
  text('从同游列表向在线道友发起切磋，或在宗门中约战。',640,442,22,pale)
  return
 }
 lineV(466)
 const list=scroll(s.reports,5,122,603,295)
 list.forEach((a,i)=>{
  const y=157+i*88,idx=i+s.off*5,sel=idx===s.index
  const col=a.result==='win'?jade:a.result==='draw'?pale:red
  box(84,y,347,78,sel?'#164340':'#0a1d2b',sel?jade:'#385866')
  text(decision[a.result],122,y+39,29,col,'center',true)
  text(arc(a.mode)+' · '+(a.side===1?a.blue:a.red),160,y+24,21,cream,'left',true,250)
  text(stamp(a.created)+'     '+a.reason,160,y+54,17,pale,'left',false,250)
  hit(84,y,347,78,'战报·'+idx,()=>{s.index=idx;s.opt=0})
 })
 const a=s.reports[s.index]||s.reports[0],war=a.mode==='war'
 text(a.red,636,185,24,banners[0],'center',true,217)
 text(a.blue,1062,185,24,banners[1],'center',true,217)
 text(measure(war,a.red_score,a.blue_score),848,185,22,gold)
 text(a.reason+'   ·   '+clock(a.elapsed*.001)+(war?'   ·   据点积分':'   ·   剩余气血'),844,230,18,pale)
 table(a.details,492,268,702)
}
