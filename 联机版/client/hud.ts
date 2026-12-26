import {runtime} from './platform.ts'
import {c,now,pi,oval,light,gem,path,text,fade,rect,box,cream,gold,red,jade,pale,hit,bar,image,left,top,scale,popup,motes,orb,btn,icon,backdrop,plate,reset,rule,tile} from './art.ts'
import {riteHud} from './rift.ts'
import {rifts} from '../shared/rifts.ts'
import {dangerHud} from './contest.ts'
import {s,send,press,open,stop,close} from './state.ts'
import {dist,clamp,chest,pillars} from '../shared/ground.ts'
import {provinces,floorArt,layout} from '../shared/world.ts'
import {gatherNearest,canGather} from './atlas.ts'
import {names} from '../shared/loot.ts'
import {areaLabel,shortTime} from './labels.ts'
import {jobs} from '../shared/data.ts'
import {career,level,areas,difficulty,describe,pack,weight} from '../shared/model.ts'
import type {Entity,BattleFrame} from '../shared/protocol.ts'
import {quality,colors} from '../shared/loot.ts'
import {joystick,batch,exit} from './input.ts'
import {userPanel} from './town.ts'
import {boss} from './field.ts'
import {portrait,bust} from './sprites.ts'
import {backHome} from './preferences.ts'
import {clock,scroll} from './common.ts'
import {banners,isArena} from '../shared/arena.ts'
import {arenaStatus,arenaResult} from './arena.ts'

const controls=[[1153,602,68],[994,630,52],[1040,484,50],[1184,437,45],[853,631,40],[910,499,37],[755,549,40]]
function button(p:Entity,i:number){
 const f=s.frame!,j=jobs[p.job],q=s.p!,k=f.cd[i]||0,[x,y,r]=controls[i]
 const n=[...j.skills,'闪避','药 ×'+(q.bag.pot||0),'切换','救援'][i]
 const pic=[...j.icons,35,47,39,62][i]
 const key=['J','K','L','空格','Q','Tab','V'][i],held=i===0&&(s.held>=0||s.keys.has('KeyJ'))
 const color=i===0?gold:i===6?jade:j.color
 if(held||!k&&i<3&&i!==0&&q.prefs.fx)light(x,y,r+22,color+(held?'a0':'57'))
 oval(x,y,r+6,'#03141eca',held?jade:'#917455',1.8)
 icon(pic,x,y,r,color)
 if(k>0&&i!==0){
  const max=i<=2?j.cd[i]:i===3?2.15:8
  c.beginPath();c.moveTo(x,y);c.arc(x,y,r,-pi/2,2*pi*k/max-pi/2);c.closePath();c.fillStyle='#061220c0';c.fill()
  text(k>1?Math.ceil(k):k.toFixed(1),x,y-6,29,cream,'center',true)
 }
 fade(x-r-10,y+r*.49,r*2+20,32,['#06142000','#04141ff1','#04141ff1','#06142000'])
 text(n,x,y+r*.49+15,20,cream,'center',true,r*2+7)
 if(runtime.keyHints()){
  const sx=x+r*.75,sy=y-r*.71
  box(sx-20,sy-13,40,26,'#061923e8','#ab905e',5)
  text(key,sx,sy,15,gold)
 }
 hit(x-r-9,y-r-10,2*r+18,2*r+30,n,id=>{
  if(i===0)s.held=id
  press(i)
 })
}
function map(f:BattleFrame,p:Entity){
 const x=1089,y=24,w=157,h=91
 box(x-6,y-5,w+12,h+10,'#061b27c7','#dbba7a')
 c.save();c.clip();c.globalAlpha=.38
 image(floorArt(f.mode,f.zone),x,y,w,h)
 c.restore()
 const here=(a:{x:number,y:number})=>[x+a.x*w/1920,y+a.y*h/1800] as const
 for(const a of layout(f.mode,f.zone).pillars){const [u,v]=here(a);oval(u,v,4,'#050d12',gold)}
 if(['field','hunt'].includes(f.mode))provinces[f.zone].mines.forEach((a,i)=>{if(canGather(f.zone,i)){const [u,v]=here(a);gem(u,v,3.8,'#ffff94')}})
 if(f.rite)for(const i of f.rite.active){const [u,v]=here(rifts[f.zone].points[i]);gem(u,v,8,jade)}
 if(f.chest){const [u,v]=here(chest);gem(u,v,5,gold)}
 for(const a of f.points){
  const [u,v]=here(a)
  oval(u,v,9,'#04121ab0',a.contested?gold:a.held?banners[a.held-1]:pale,2,6)
 }
 for(const d of f.drops)if(describe(d.sku).gear){
  const [u,v]=here(d);gem(u,v,2,colors[describe(d.sku).q])
 }
 for(const a of f.actors){
  const [u,v]=here(a),self=p.id===a.id
  if(a.hp)oval(u,v,boss(a.i)?6:self?5:3.3,a.camp===p.camp?self?jade:'#8cc8ff':'#fa6150',self?cream:'#301c14',1)
 }
 popup(x+w/2,140,237,areaLabel(f),gold,18)
}
function topRow(f:BattleFrame,p:Entity){
 userPanel(true)
 const friends=f.actors.filter(a=>a.i===-1&&a.camp===p.camp&&a.id!==p.id&&(f.mode!=='field'||s.party?.ids.includes(a.id))).slice(0,3)
 friends.forEach((v,i)=>{
  const y=151+i*59
  fade(0,y-33,256,61,['#071625a5','#071625c9','#07162500'])
  portrait(v.job,45,y,21)
  text(v.name+(v.offline?' · 断线':v.hp?'':' · 倒地'),81,y-10,17,v.hp?cream:red,'left',false,160)
  bar(81,y+8,124,8,v.hp/v.max,'#60b99f')
 })
 const a=(f.danger&&f.actors.find(x=>x.i===-1&&x.id===f.target))||f.actors.find(x=>boss(x.i)&&x.hp&&dist(x,p)<1080)||f.actors.find(x=>x.id===f.target)
 if(a&&f.mode!=='war'){
  const big=boss(a.i),x=big?635:595
  fade(345,0,500,104,['#07182500','#041421d9','#041421d9','#07182500'])
  text((big?'首领 · ':'')+a.name+(a.breakTime?'    破绽':'')+(big&&a.hp/a.max<.22?'    狂怒':''),x,31,big?27:23,a.breakTime?jade:gold,'center',true,436)
  if(big)bust(a.i,408,48,35)
  const w=big?357:298
  bar(x-w/2,54,w,16,a.hp/a.max,big?'#ad362f':'#ba4a35')

  if(big){
   for(let j=1;j<5;j++)rect(x-w/2+w*j/5,53,2,16,'#60352b')
  }
  text(a.hp+' / '+a.max,x,63,16,cream,'center',true)
 }
 orb(865,50,27,65,'包裹',()=>open('bag'))
 orb(945,50,27,31,'设置',()=>open('settings'))
 if(f.mode==='trial'&&f.totals.length===1){
  oval(1025,50,30,'#061522ba',gold,2)
  rect(1015,38,7,24,cream);rect(1028,38,7,24,cream)
  hit(986,9,76,88,'暂停',()=>send('pause',{on:true}))
 }else orb(1025,50,27,28,'回城',backHome)
 map(f,p)
 if(f.danger)dangerHud(f)
 if(f.rite)riteHud(f,p)
 if(isArena(f.mode))arenaStatus(f,p)
 if(f.mode==='trial'){
  popup(1136,183,248,'第 '+(f.phase+1)+' / 3 波   '+clock(f.elapsed),cream,18)
  if(f.countdown>0)popup(640,222,357,'战斗准备   '+Math.ceil(f.countdown),gold,33)
  else if(f.next>0)popup(640,222,331,'下一波   '+Math.ceil(f.next),gold,26)
  else if(!f.elapsed&&!s.paused)popup(629,213,604,'移动或出招开战   ·   左手走位，右手长按普攻',cream,22)
 }
 if(['field','hunt'].includes(f.mode)){
  const z=provinces[f.zone]
  popup(1136,183,281,names[z.boss]+(f.remaining>0?' · '+clock(f.remaining):' · 出没中'),f.remaining?pale:gold,18)
  if(z.mines.some((a,i)=>canGather(f.zone,i)&&dist(p,a)<146))orb(1042,339,36,19,'采集',gatherNearest)
 }
 if(p.slow||f.tonic>0)popup(152,333,269,p.slow?'负重过高 · 移速降低':'清心露 · '+Math.ceil(f.tonic)+' 秒',p.slow?red:jade,18)
}
function harvest(f:BattleFrame,p:Entity){
 const manual=s.p!.prefs.pickup==='manual'
 const nearby=f.drops.filter(d=>dist(p,d)<=(manual?185:270)),cnt=nearby.length
 const boxNear=f.chest&&dist(p,chest)<130
 const label=boxNear?'开匣':manual?'拾取':'一键拾取'
 orb(1185,304,37,43,label,boxNear?()=>send('pick',{uid:'chest'}):batch,cnt?jade:gold)
 if(cnt){
  oval(1219,278,15,'#903521',gold,1.3);text(cnt,1219,278,18,cream)
 }
 if(!manual&&s.p!.prefs.pickup==='auto')popup(1184,234,130,'自动拾取',jade,17)
}
function paused(){
 reset();backdrop('#04101cac');plate(353,111,574,504)
 text('暂  歇',640,183,38,gold,'center',true)
 rule(394,225,484)
 btn(450,269,380,72,'继续战斗',()=>send('pause',{on:false}),'hot',25)
 btn(450,366,380,72,'设置与指南',()=>open('settings'))
 btn(450,463,380,72,s.practice?'重选职业':'返回城镇',backHome)
}
function result(f:BattleFrame){
 if(now-s.endAt<1.3)return
 if(isArena(f.mode))return arenaResult(f)
 reset();backdrop('#04101cab');plate(130,53,1020,614)
 const win=f.outcome==='win'
 text(win?'凯 旋':f.outcome==='draw'?'平 局':'惜 败',640,111,40,win?gold:pale,'center',true)
 text(areaLabel(f)+'    ·    '+clock(f.elapsed)+(f.mode==='trial'?'    击败 '+f.kills+'  撞柱 '+f.crashes:''),640,161,20,cream)
 rule(180,192,920)
 const x=[258,439,547,652,764,871,965,1055]
 ;['道友','伤害','总治疗','治疗队友','替人挡伤','自身抵消','救起','击败'].forEach((v,j)=>text(v,x[j],225,20,gold))
 const rows=f.totals.slice(0,4)
 rows.forEach((a,i)=>{
  const y=269+i*43
  if(a.id===s.id)fade(156,y-20,968,40,['#4a978100','#4a978153','#4a978100'])
  ;[a.name,a.damage,a.healed,a.aided??'—',a.guarded??'—',a.absorbed,a.rescues,a.slain].forEach((v,j)=>text(v,x[j],y,21,a.id===s.id?jade:cream,'center',j===0,j?89:211))
 })
 if(s.practice){
  text('演武结束，临时物品不会带进联机服',640,449,23,jade)
  text(areas[f.zone].tip,640,498,20,pale)
  btn(475,563,330,68,'重选职业',backHome,'hot')
  return
 }
 const n=f.drops.length
 if(n){
  text('地上还剩 '+n+' 份战利品，回城后可在驿站补领。',635,463,20,pale)
  const list=f.drops.slice(0,10)
  list.forEach((d,i)=>tile(d.sku,640+(i-list.length/2)*58,494,51,d.qty))
 }else text(f.mode==='trial'&&win?'通关奖励已存入包裹':'战报已记录',640,500,23,jade)
 if(n)btn(300,566,308,63,'收取战利品',()=>send('pick',{all:true}),'on')
 btn(n?669:486,566,308,63,'返回城镇',backHome,'hot')
}
export function hud(){
 const f=s.frame!,p=s.hero
 if(!p)return
 topRow(f,p)
 if(s.practice)text('离线演武',124,125,18,jade)
 if(f.outcome){result(f);return}
 if(f.paused){paused();return}
 if(p.hp){
  joystick()
  for(let i=0;i<6;i++)if(i!==4||!['duel','war'].includes(f.mode))button(p,i)
  if(f.mayRevive&&!f.rescue)button(p,6)
  if(f.rescue>0){
   popup(640,514,354,'正在救援，请勿移动',jade)
   bar(484,546,312,15,1-f.rescue/(s.p!.counts.lore?1:1.5),'#61c1a8')
  }
  if(!['duel','war'].includes(f.mode))harvest(f,p)
 }else{
  popup(640,262,561,p.revive?'等待复活  '+Math.ceil(p.revive)+' 秒':'已倒地，等待队友靠近救援',gold,25)
  btn(499,566,282,63,'返回城镇',backHome)
 }
}
