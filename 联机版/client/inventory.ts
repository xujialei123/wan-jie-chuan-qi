import {s,open,close,item,ask,tell,tab} from './state.ts'
import {text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words} from './art.ts'
import {equipmentMark,preview,showPlan} from './character.ts'
import {power,signed} from '../shared/power.ts'
import {portrait} from './sprites.ts'
import {changeWear,setPage,setLine} from './regalia.ts'
import {group} from '../shared/sets.ts'
import {pieces} from '../shared/model.ts'
import {tabs,lineV,money,stepper,section,scroll,detail,available} from './common.ts'
import {career,level,realms,weight,pack,stacks,statBlock,describe,type Thing} from '../shared/model.ts'
import {formatCost,packCost,upgradeCost} from '../shared/economy.ts'
import {jobs} from '../shared/data.ts'
import {quality,colors,labels,slots,line,type Key} from '../shared/loot.ts'

export function compare(t:Thing|undefined,x=86){
 const p=s.p!,j=career(p)
 const a=statBlock(p),set=[...p.equipped]
 if(t?.gear&&s.slot<0)set[t.gear.slot]=t.key
 if(t?.gear&&s.slot>=0)set[t.gear.slot]=null
 const b=statBlock({...p,equipped:set})
 portrait(j,x+38,188,34)
 const idx=group(t?.gear)
 text(p.name,x+94,169,26,cream,'left',true,idx>=0?148:248)
 if(idx>=0){
  const n=pieces(p.equipped)[idx],m=pieces(set)[idx]
  text(n===m?n+' 件':n+' → '+m+' 件',x+336,170,18,n===m?gold:m>n?jade:red,'right',true,103)
 }
 const v=t?.gear?preview(t,s.slot>=0):undefined
 text('战力 '+power(p),x+94,205,20,jade,'left')
 if(v)text((s.slot>=0?'卸下 ':'换上 ')+signed(v.delta),x+338,205,19,v.delta>0?jade:v.delta<0?red:pale,'right',false,125)
 hit(x,149,341,76,'角色属性',()=>open('character'))
 ;(Object.keys(labels) as Key[]).forEach((key,i)=>{
  const col=i%2,row=Math.floor(i/2),u=x+col*181,y=414+row*34,d=+(b[key]-a[key]).toFixed(1),off=i<3?'':'%'
  text(labels[key],u,y,17,pale,'left',false,57)
  text(a[key]+off,u+66,y,18,cream,'left',false,d?55:96)
  if(d)text((d>0?'+':'')+d,u+168,y,17,d>0?jade:red,'right',true,56)
 })
}
function equip(){
 const p=s.p!
 p.equipped.forEach((v,i)=>{
  const x=86+i%5*70,y=244+Math.floor(i/5)*70
  if(v)tile(v,x,y,60,1,i===s.slot,p.locked.includes(v))
  else{
   box(x,y,60,60,'#0a1c29','#46616a',8)
   text(slots[i],x+30,y+31,18,muted)
  }
  hit(x-2,y-2,65,66,'身上·'+slots[i],()=>{
   if(!v)return tell('尚未装备'+slots[i])
   if(s.tab)tab(0)
   s.slot=i;s.key=v;s.qty=1
  })
 })
}
function empty(kind:string){
 icon(s.tab===2?23:s.tab?75:65,1024,292,52)
 section(856,397,337,'暂无'+kind)
 words(s.tab===2?'离开地图时，没来得及捡走的物品将送至驿站。':s.tab?'从包裹选择物品存进仓库，减轻随身负重。':'在秘境和野外击败妖兽，可获得独立掉落。',871,455,304,20,pale)
}
function itemPanel(t:Thing,n:number){
 const p=s.p!,k=t.key,lock=p.locked.includes(k),worn=s.slot>=0,x=855,w=336
 detail(t,x,161,w)
 if(group(t.gear)>=0){
  text(weight(t.weight)+' 斤',x+334,273,16,pale,'right')
  setLine(t,x,380,w)
 }else text('单件 '+weight(t.weight)+' 斤  ·  每格 '+t.limit+' 件',x,382,18,pale,'left')
 if(s.frame){
  if(t.gear){
   const old=p.equipped[t.gear.slot]
   text(old?'已装备  '+describe(old).name:'该部位尚未穿戴',x,458,22,gold,'left')
  }
  words(s.practice?'离线演武中的物品只供练习，离开后清空。':'战斗中可查看物品，回城后再更换装备或整理仓库。',x,568,w,21,pale)
  return
 }
 const act=(a:string)=>item(a,{k,n:s.qty})
 if(s.tab){
  stepper(x,435,w,Math.min(n,999))
  btn(x,516,w,58,s.tab===1?'取回包裹':'收取驿件',()=>act(s.tab===1?'withdraw':'receive'),'hot')
  if(s.tab===2)btn(x,591,w,57,'一键收取',()=>item('receiveAll'))
  else btn(x,591,w,57,'继续存入',()=>tab(0))
  return
 }
 const showLock=()=>btn(x+178,518,158,56,lock?'解锁':'上锁',()=>item('lock',{k}),lock?'on':'plain')
 if(worn){
  text('已穿戴  ·  重量计入负重',x,453,20,jade,'left')
  btn(x,518,164,56,'卸下',()=>changeWear(p,s.slot),'hot');showLock()
  text('淬炼前请先卸下装备',x,620,19,pale,'left')
  return
 }
 if(t.gear){
  const cur=p.equipped[t.gear.slot]
  text(cur?'对比  ·  '+describe(cur).name:'此部位为空',x,422,19,cur?colors[describe(cur).q]:jade,'left',false,w)
  btn(x,450,164,56,'穿戴',()=>changeWear(p,t.gear!.slot,k),cur===k?'dim':'hot')
  btn(x+178,450,158,56,t.upgrade>=5?'淬炼已满':'淬炼',()=>{
   ask('淬炼 · '+t.name,formatCost(upgradeCost(k))+'\n只淬炼一件，基础属性提升 12%。','确认淬炼',()=>item('upgrade',{k}))
  },!available(k)||t.upgrade>=5?'dim':'plain')
  btn(x,518,164,56,'存入仓库',()=>act('store'));showLock()
  btn(x,587,164,56,'分解',()=>ask('分解装备',t.name+' ×1\n可得玄铁 ×'+([1,2,4,8,15][t.q]+t.upgrade),'确认分解',()=>act('salvage')),available(k)?'danger':'dim')
 }else{
  stepper(x,445,w,Math.min(n,999))
  btn(x,518,164,56,'存入仓库',()=>act('store'));showLock()
  if(k==='tonic')btn(x,587,164,56,p.counts.tonic?'已服用':'服用一瓶',()=>item('tonic',{k}),p.counts.tonic||lock?'dim':'hot')
  else if(k==='lore'||k==='wisp')btn(x,587,164,56,p.counts[k]?'已解锁':k==='lore'?'参悟渡魂诀':'启用流萤',()=>item(k==='lore'?'learn':'glow',{k}),p.counts[k]||lock?'dim':'hot',20)
  else if(k==='pot')text('战斗时按 Q 服用',x+82,615,18,pale)
  else btn(x,587,164,56,'前往器坊',()=>open('forge'))
 }
 btn(x+178,587,158,56,'卖出 '+t.sell*s.qty,()=>{
  const qty=s.qty
  ask('商店回收',t.name+' ×'+qty+'\n可得灵石 '+t.sell*qty+'，卖出后无法撤回。','确认卖出',()=>item('sell',{k,n:qty}))
 },available(k)&&t.sell?'plain':'dim')
}
export function inventory(){
 const p=s.p!,ctx=pack(p),bag=s.tab===0?p.bag:s.tab===1?p.bank:p.mail,kinds=['包裹','仓库','驿站']
 overlay('随 身 行 囊',close)
 money(337,83,p.gold,91)
 text('格数  '+ctx.used+' / '+ctx.capacity,533,82,20,cream)
 text('负重  '+weight(ctx.load)+' / '+weight(ctx.max)+' 斤',740,81,20,ctx.slow?red:cream)
 bar(629,104,219,6,ctx.load/ctx.max,ctx.slow?'#da6846':'#51bdad')
 btn(877,55,113,54,'套装',()=>setPage(),'on',21)
 if(!s.frame)btn(1001,55,105,54,'明细',()=>open('history'),'plain',21)
 lineV(451);lineV(830)
 if(!s.frame)tabs(kinds,473,151,336)
 else section(473,180,336,'战中查看')
 const all=stacks(bag)
 const list=scroll(all,25,475,588,334)
 if(s.slot>=0&&p.equipped[s.slot]!==s.key){s.slot=-1;s.key=''}
 if(s.slot<0&&(!s.key||!list.some(a=>a.k===s.key))){s.key=list[0]?.k||'';s.qty=1;s.index=0}
 const t=s.key?describe(s.key):undefined
 for(let i=0;i<25;i++){
  const x=473+i%5*69,y=224+Math.floor(i/5)*69,obj=list[i]
  if(obj){
   const sel=s.slot<0&&s.key===obj.k&&(s.index===i||list[s.index]?.k!==s.key&&i===list.findIndex(a=>a.k===s.key))
   tile(obj.k,x,y,60,obj.n,sel,p.locked.includes(obj.k))
   equipmentMark(describe(obj.k),x,y)
   hit(x-2,y-2,65,65,'物品·'+describe(obj.k).name,()=>{s.key=obj.k;s.slot=-1;s.index=i;s.qty=1})
  }else if(s.tab===2||s.off*25+i<(s.tab?60:ctx.capacity))box(x,y,60,60,'#091c269e','#355460',7)
 }
 if(all.length<=25)text(s.tab===2?'未领取  '+all.length+' 格':s.tab?'仓库  '+ctx.bank+' / 60 格':'↑↓ 数值为换上后的战力变化',640,612,18,pale)
 compare(t);equip()
 if(!s.frame){
  btn(84,600,162,52,p.stretch===5?'已扩至上限':'扩容',()=>ask('扩充行囊',formatCost(packCost(p.stretch))+'\n增加 6 个格子和 8 斤负重上限。','确认扩容',()=>item('expand')),p.stretch===5?'dim':'plain',21)
  btn(261,600,157,52,'一键换装',showPlan,'on',20)
 }
 if(t)itemPanel(t,bag[t.key]||1)
 else empty(s.tab===2?'驿件':'物品')
}
