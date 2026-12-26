import {travel} from './stream.ts'
import {s,send,ask,open,close,press,tell} from './state.ts'
import {c,now,image,box,bar,gem,fade,text,hit,overlay,btn,icon,rule,words,light,popup,tile,cream,pale,gold,red,jade} from './art.ts'
import {debt,exposed,amountAtRisk,risk,nameState,justice,nameColor} from '../shared/outlaw.ts'
import {level,describe} from '../shared/model.ts'
import {cities,provinces} from '../shared/world.ts'
import {names,colors} from '../shared/loot.ts'
import type {BattleFrame,Entity} from '../shared/protocol.ts'
import {lineV,scroll,stamp,clock} from './common.ts'

const clockNow=()=>Date.now()+s.offsetTime
const leftSafe=()=>Math.max(0,Math.ceil(((s.p!.counts.safeLootUntil||0)-clockNow())/1000))
function leaveHistory(){
 if(s.slot>=10){const place=s.slot-10;open('rift');s.index=place}
 else if(s.slot>0){const place=s.slot;open('hunt');s.index=place}
 else close()
}
export function riskMessage(free:boolean){
 const count=amountAtRisk(s.p!),n=risk(debt(s.p!),free)
 return '可掉落装备 '+count+' 件，阵亡时最多损失一件。\n'+(free?'全程自由交战，不增加恶值。':'默认仅还击，其他人可主动攻击你。')+'\n'+(count?(leftSafe()?'护装结束后':'当前')+'爆装率 '+n+'%，锁定不能防止掉落。':'绑定装备、仓库和驿站物品不会掉落。')
}
export function hunt(){
 const p=s.p!,crime=debt(p),i=s.index||1,land=provinces[i],local=i===s.location
 const count=amountAtRisk(p),ready=level(p.xp)>=justice.level,safe=leftSafe()
 overlay('野 外 争 夺',()=>{open('map');s.index=i},'与普通野外分开    ·    仅限 2 级以上')
 btn(895,54,211,57,'恩怨录',()=>{open('pkHistory');s.slot=i})
 lineV(669)
 const x=89,y=156,w=547,h=276
 c.save();box(x,y,w,h,'#101620','#ac8854');c.clip()
 image('rivals',x,y-16,w,308)
 fade(x,y,w,h,['#01131e08','#02162400','#04101d00','#091723e7'],true)
 text(land.name+' · 争夺',112,390,28,cream,'left',true)
 text(names[land.boss]+' 出没',610,390,20,gold,'right')
 c.restore()
 for(let j=1;j<provinces.length;j++){
  const n=provinces[j]
  btn(89+(j-1)*139,455,130,56,n.name,()=>s.index=j,j===i?'on':'plain',20)
 }
 text(cities[i]+'    ·    '+(s.hunters[i]||0)+' 人在场',92,553,22,local?jade:gold,'left',true)
 const wait=Math.max(0,((s.huntTimes[i]||0)-clockNow())/1000)
 text(wait?'首领再临 '+clock(wait):'首领现身',627,553,18,wait?pale:jade,'right')
 if(!local)btn(90,585,545,65,'前往'+cities[i],()=>send('travel',{zone:i}),'on',25)
 else btn(90,585,545,65,ready?'进入争夺区':'2 级后开放',()=>{
  ask('确认进入 '+land.name,riskMessage(false),'接受风险',()=>travel('hunt',{zone:i,accept:true}))
 },ready?'danger':'dim',25)
 text('当前名色',709,184,22,gold,'left',true)
 text(nameState(crime)+'  ·  恶值 '+crime,1175,184,25,nameColor(crime),'right',true)
 bar(712,212,466,8,Math.min(1,crime/justice.cap),crime>=300?'#ee2f42':'#ce6844')
 const rules=[
  '默认只还击。先手击杀白名增加 100 恶值。',
  '受袭后 20 秒内还击、讨伐红名不加恶值。',
  '白名爆装 15%，红名 55%，恶值达 300 为 90%。',
  '只掉一件非绑定装备，归击败者。锁定也会掉。',
  '掉装后保护 90 秒。交战后 10 秒内不能回城。',
  '击败小怪、精英、首领可消减 1、4、15 恶值。'
 ]
 rules.forEach((v,j)=>{
  const y=257+j*43
  gem(716,y,3.8,j===2||j===3?red:gold)
  text(v,735,y,19,j===2||j===3?red:pale,'left',false,458)
 })
 rule(703,501,486)
 text(safe?'余 '+safe+' 秒护装':'爆装率  '+(count?risk(crime):0)+'%',707,549,23,safe||!count?jade:red,'left',true)
 text('携带风险装备  '+count+' 件',1174,549,20,count?gold:jade,'right')
 btn(709,586,213,64,'检查装备',()=>{open('exposure');s.slot=i})
 btn(942,586,235,64,'返回山海图',()=>{open('map');s.index=i})
}
export function exposure(){
 const rows=exposed(s.p!)
 overlay('风 险 装 备',leaveHistory,'仅列出可能掉落的穿戴和随身装备，逐件等概率')
 const chunk=scroll(rows,8,483,597,313)
 if(!rows.length){
  icon(62,640,280,60,jade)
  text('暂无可掉落装备',640,397,28,jade,'center',true)
  text('仓库、驿站、绑定装备、灵石和材料都安全。',640,463,20,pale)
 }
 chunk.forEach((e,j)=>{
  const t=describe(e.k),x=87+j%2*559,y=157+Math.floor(j/2)*102
  box(x,y,536,87,'#0b202e','#4e6665')
  tile(e.k,x+14,y+11,65,e.n)
  text(t.name,x+105,y+30,22,colors[t.q],'left',true,318)
  text((e.slot<0?'包裹':'穿戴')+'    '+t.detail,x+106,y+62,18,pale,'left',false,366)
  if(s.p!.locked.includes(e.k))text('已锁',x+510,y+32,17,gold,'right')
 })
 btn(89,589,212,58,'返回争夺页',leaveHistory)
 btn(954,589,235,58,'前往仓库',()=>open('bag',1),'on')
}
export function pkHistory(){
 const p=s.p!,crime=debt(p)
 overlay('恩 怨 录',leaveHistory,'最近四十次争夺胜负    ·    '+nameState(crime)+'    恶值 '+crime)
 btn(900,54,201,56,'野外争夺',()=>{open('hunt');s.index=s.location||1})
 text('胜出 '+(p.counts.pkWins||0)+' 场    ·    落败 '+(p.counts.pkLosses||0)+' 场    ·    讨伐红名 '+(p.counts.outlaws||0)+' 次',640,171,22,cream,'center',true)
 const rows=scroll(s.pk,5,472,601,336)
 if(!rows.length){
  icon(60,640,311,62)
  text('尚未与他人结下恩怨',640,428,27,gold,'center',true)
  text('切磋与宗门战单独记在竞技战报中。',640,490,20,pale)
 }
 rows.forEach((r,j)=>{
  const y=215+j*74,col=r.won?jade:red
  box(87,y,1102,65,r.won?'#11423c':'#40242a',r.won?'#297971':'#78403b')
  text(r.won?'胜':'负',131,y+33,28,col,'center',true)
  text(r.opponent,185,y+22,21,cream,'left',true,199)
  text(stamp(r.created),185,y+47,16,pale,'left')
  text(r.where,413,y+33,21,gold,'left',true,135)
  text(r.why+(r.crime?'  恶值 +'+r.crime:''),571,y+33,20,r.crime?red:pale,'left',false,225)
  if(r.sku){
   const t=describe(r.sku)
   tile(r.sku,821,y+8,48,1);text((r.won?'获得归属':'遗失')+' · '+t.name,885,y+33,20,colors[t.q],'left',true,283)
  }else text(!r.rate?'护装期':'未掉落',920,y+32,20,pale)
 })
}
function switchAttack(f:BattleFrame){
 const d=f.danger!
 if(d.free)return tell('自由争夺  ·  只有队友不会互伤')
 if(d.open){
  if(d.lock)return tell('仍在交战，'+d.lock+' 秒后可切换')
  send('stance',{room:f.room,open:false});return
 }
 ask('主动开战','范围招式会命中队伍外的其他玩家。\n主动击杀白名增加 100 恶值。\n战斗结束 10 秒后可以收剑。','确认开战',()=>send('stance',{room:f.room,open:true,accept:true}))
}
export function dangerHud(f:BattleFrame){
 const state=f.danger!,bad=debt(s.p!)
 const a=state.free?'自由交战':state.open?'主动开战':'仅还击'
 btn(356,91,157,48,a,()=>switchAttack(f),state.open?'danger':'on',20)
 const word=state.guard?'入场保护 '+state.guard+' 秒':state.lock?'交战 '+state.lock+' 秒':state.revenges.length?'可正当还击':nameState(bad)+' · 恶值 '+bad
 popup(640,115,223,word,state.guard?jade:state.lock||bad?red:gold,18)
 if(state.grace)popup(840,115,154,'护装 '+state.grace+' 秒',jade,17)
 else if(!state.free)text(state.open?'点此收剑':'点此开战',434,160,17,state.open?red:cream)
}
export function chooseTarget(a:Entity){
 const f=s.frame!,d=f.danger
 if(d&&a.i<0){
  if(d.guard||a.safe)return tell('入场保护期间无法交战')
  if(!d.open&&!d.revenges.includes(a.owner||a.id)){switchAttack(f);return}
 }
 press(5,a.id)
}
