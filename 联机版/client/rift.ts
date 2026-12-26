import {travel} from './stream.ts'
import {c,now,image,text,btn,icon,hit,box,bar,tile,overlay,fade,gold,cream,pale,red,jade,light,rule,words,gem,oval,popup,path,pi} from './art.ts'
import {s,send,ask,open} from './state.ts'
import {bust,deity} from './sprites.ts'
import {riskMessage} from './contest.ts'
import {clock,lineV,stamp} from './common.ts'
import {rifts,qualify} from '../shared/rifts.ts'
import {justice,risk,debt,amountAtRisk} from '../shared/outlaw.ts'
import {level,describe,gkey} from '../shared/model.ts'
import {richPools,ancients,names} from '../shared/loot.ts'
import {tales,mythOrder} from '../shared/bestiary.ts'
import type {BattleFrame,Entity} from '../shared/protocol.ts'
import {ring,sigil,shine} from './runes.ts'
import {dist} from '../shared/ground.ts'

export function riftMenu(){
 const i=s.index,n=rifts[i],land=s.lands[i],id=n.boss,b=names[id],t=tales[id],p=s.p!
 const spec=ancients[id],myth=gkey(spec.id,4,0)
 const nowMs=Date.now()+s.offsetTime
 if(now-s.landRefresh>4&&!s.alert){s.landRefresh=now;send('riftInfo')}
 const wait=Math.max(0,((land?.deadline||0)-nowMs)/1000)
 const ready=level(p.xp)>=justice.level
 const full=!!land&&land.population>=16
 overlay('自 由 夺 宝',()=>open('trials'),'2 级起 · 全服共场 · 队友免伤')
 btn(744,55,167,54,'首领图鉴',()=>{open('bestiary');s.index=mythOrder.indexOf(id)})
 btn(929,55,176,54,'检查装备',()=>{open('exposure');s.slot=10+i})
 const x=88,w=542,y=231,h=342
 rifts.forEach((v,j)=>{
  btn(x+j*183,153,174,58,j===2?'世界首领':v.name,()=>{s.index=j;s.tab=0},j===i?'on':'plain',23)
 })
 c.save();box(x,y,w,h,'#101620','#ac8854');c.clip()
 image(n.scene,x,y,w,h)
 deity(id,x+137,y-4,408,378)
 fade(x,y,w,h,['#031421ef','#071522c4','#0715228d','#06192700','#08172400'])
 fade(x,y,w,h,['#030f1a05','#07132000','#07132000','#07132088','#010c16fc'],true)
 text(n.role+'   ·   '+n.name,x+26,y+43,20,t.color,'left',true)
 text(b,x+23,y+101,40,cream,'left',true)
 text(t.epithet,x+26,y+149,21,gold,'left',true)
 text(land?land.population+' / 16 人':'正在寻访',x+27,y+h-65,20,cream,'left')
 text(!land?'':wait?'再临  '+clock(wait):'出没中   '+land.hp+' / '+land.max,x+w-24,y+h-65,19,wait?pale:jade,'right')
 bar(x+25,y+h-37,w-50,11,land&&!wait?land.hp/land.max:0,'#bf513d')
 c.restore()
 const loss=amountAtRisk(p)
 icon(88,x+26,622,25,red)
 text('自由交战不加恶值',x+72,604,21,cream,'left',true)
 text('有风险的装备共 '+loss+' 件，阵亡最多损失一件',x+72,639,18,pale,'left',false,430)
 text(loss?'爆装 '+risk(debt(p),true)+'%':'无风险装备',x+w-7,605,21,loss?red:jade,'right',true)
 lineV(657)
 const left=690
 btn(left,153,235,58,'争夺规则',()=>s.tab=0,s.tab===0?'on':'plain',22)
 btn(937,153,244,58,'上次战功',()=>s.tab=1,s.tab===1?'on':'plain',22)
 if(!s.tab){
  text(t.style,left,257,25,t.color,'left',true)
  words(n.hint,left,298,485,20,cream,2)
  rule(left,349,492)
  text('极品 '+richPools[id][5]+'%    ·    神话 '+spec.myth+'%',left,380,23,gold,'left',true)
  text('重现 '+n.cooldown/60+' 分钟',1179,380,18,pale,'right')
  tile(myth,left,405,63,1)
  tile(spec.resource,left+77,405,63,1)
  text(describe(myth).name+'  ·  '+describe(spec.resource).name+'必掉',left+162,420,21,cream,'left',true)
  text(i===2?'另判古卷 9%  ·  流萤珠 6%':'积攒 10 份材料可在工坊合成神话装备',left+162,454,18,pale,'left',false,336)
  text('中、高级爆率 ×1.5，极品 ×2，最高 100%。',left,502,19,pale,'left',false,485)
  text('战功满 '+(land?qualify(land.max):'1.5%')+' 且近 30 秒有贡献，留在附近独立掉落。',left,541,19,pale,'left',false,485)
 }else{
  text('上轮讨伐   ·   '+b,left,255,24,gold,'left',true)
  text(land?.at?stamp(land.at):'',1175,255,18,pale,'right')
  if(!land?.top.length){
   icon(25,930,353,42,gold)
   text('尚无人留名',930,438,24,cream,'center',true)
  }else{
   ;['道友','伤害','辅助','战功'].forEach((a,j)=>text(a,[772,915,1019,1138][j],309,18,pale))
   land.top.forEach((u,j)=>{
    const y=361+54*j
    gem(left+7,y,5,gold)
    text(u.name,left+25,y,20,j===0?gold:cream,'left',true,145)
    ;[u.damage,u.help,u.points].forEach((v,q)=>text(v,[915,1019,1138][q],y,21,q===2?jade:cream))
   })
  }
  words('伤害、承伤、替队友疗伤、护盾实际吸收和破解机关都算战功。光抢最后一击无法保证获奖。',left,515,483,19,pale,3)
 }
 btn(left,589,491,64,!ready?'2 级后开放':full?'战场已满':'进入'+n.name,()=>{
  ask('进入 '+n.name,riskMessage(true),'接受风险',()=>travel('rift',{zone:i,accept:true}))
 },ready&&!full?'danger':'dim',25)
}

export function riteGround(f:BattleFrame,p:Entity){
 const state=f.rite!,land=rifts[f.zone]
 if(state.finished)return
 const boss=f.actors.find(x=>x.i===land.boss)
 const cst=boss?.cast,r=cst?.kind==='ritual'?cst.r:0
 if(r&&f.zone!==0){
  c.save();c.beginPath();c.rect(0,0,1920,1080)
  for(const i of state.active){
   const z=land.points[i]
   c.moveTo(z.x+r,z.y*.6);c.ellipse(z.x,z.y*.6,r,r*.6,0,0,pi*2)
  }
  c.fillStyle='#87162551';c.fill('evenodd');c.restore()
 }
 for(const [i,z] of land.points.entries()){
  const x=z.x,y=z.y*.6,active=state.active.includes(i),v=state.progress[i]||0
  if(state.lost.includes(i)){ring(z,41,'#49302e','#0f0b118c');continue}
  if(!active){
   ring(z,49,'#ead6a590','#27222369')
   c.save();c.globalAlpha=.77
   icon(85+f.zone,x,y-6,21);c.restore()
   continue
  }
  if(f.zone===0&&v<1)ring(z,315,'#ffb281','#ff543534')
  const col=v===1?'#abffb2':'#80faff'
  sigil(z,r,col,now,1)
  ring(z,r,'#e4fffd',v===1?'#4bffa149':'#41ffea37',4)
  light(x,y-15,80,col+'78')
  const w=y-r*.6-23
  icon(85+f.zone,x,w-22,26,col)
  bar(x-57,w+11,114,10,v,col)
  if(dist(z,p)>r)shine(x,y,20,col,now)
  popup(x,y+r*.6+19,154,v===1?f.zone===0?'已守住':'留在圈内':land.seal+' · 站定',col,18)
 }
}
export function riteHud(f:BattleFrame,p:Entity){
 const state=f.rite!,land=rifts[f.zone]
 const e=f.actors.find(x=>x.i===land.boss)
 const line=state.finished?'再临 '+clock(f.remaining):'战功 '+state.own+' / '+state.need
 popup(1136,183,273,line+(state.rank?'   第 '+state.rank+' 位':''),state.eligible?jade:gold,18)
 if(state.hint&&e?.cast){
  popup(632,164,535,state.hint+'    '+Math.max(.1,e.cast.t).toFixed(1)+' 秒',jade,22)
  const target=state.active.map(i=>land.points[i]).sort((a,b)=>dist(p,a)-dist(p,b))[0]
  if(target&&dist(target,p)>e.cast.r){
   c.save();c.translate(629,213)
   c.rotate(Math.atan2((target.y-p.y)*.6,target.x-p.x))
   path([[-15,-9],[21,0],[-15,9],[-8,0]],'#052528',1.8,jade)
   c.restore()
  }
 }else if(!state.finished&&state.own>=state.need&&!state.eligible)popup(631,160,368,'靠近首领并继续参与',red,19)
}
