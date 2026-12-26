import {s,open,close,item,ask,tell} from './state.ts'
import {text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words} from './art.ts'
import {tabs,lineV,money,stepper,section,scroll,detail,available,costLine} from './common.ts'
import {describe,weight,pack,fit,amount,career,level,realms,sortable,gkey} from '../shared/model.ts'
import {recipes,stock,formatCost,upgradeCost} from '../shared/economy.ts'
import {colors,quality,line} from '../shared/loot.ts'
function pick(k:string){
 if(s.key!==k){s.key=k;s.qty=1}
}
export function shop(){
 const p=s.p!,goods=Object.keys(stock),u=pack(p)
 overlay('百 草 堂',close,'补充药品和基础物资')
 money();lineV(710)
 goods.forEach((v,i)=>{
  const t=describe(v),x=87+i%2*308,y=157+Math.floor(i/2)*113
  const on=v===(s.key||goods[0])
  box(x,y,289,95,on?'#164442':'#0a1e2b',on?jade:'#466672')
  tile(v,x+13,y+13,68)
  text(t.name,x+99,y+29,23,colors[t.q],'left',true,176)
  text(stock[v]+' 灵石',x+99,y+64,20,gold,'left')
  hit(x,y,289,99,'购买·'+t.name,()=>pick(v))
 })
 btn(90,606,165,52,'回收物品',()=>open('bag'))
 text('去包裹选择物品出售或分解',282,632,20,pale,'left')
 const k=s.key||goods[0],t=describe(k),can=fit(p,k),max=Math.min(999,Math.floor(p.gold/stock[k]),can)
 detail(t,751,168,424)
 text('背包持有  '+amount(p.bag,k)+' 件',751,395,21,pale,'left')
 text('剩余承重  '+weight(u.max-u.load)+' 斤',751,432,21,pale,'left')
 stepper(755,473,410,Math.max(max,1))
 btn(755,565,410,75,!max?can?'灵石不足':'包裹或负重已满':'买入  ·  '+stock[k]*s.qty+' 灵石',()=>item('buy',{k,n:s.qty}),max?'hot':'dim',26)
}
export function forge(){
 const p=s.p!,craft=s.tab===0,things=sortable(p.bag).filter(k=>describe(k).gear&&available(k)&&describe(k).upgrade<5)
 const list=craft?recipes.map(v=>v.output):things
 overlay('云 火 器 坊',close,'炼丹、锻造与淬炼均为必成')
 money();lineV(648)
 tabs(['丹药与装备','装备淬炼'],88,147,518)
 const items=scroll(list,5,183,608,328)
 const k=items.includes(s.key)?s.key:items[0]
 items.forEach((u,i)=>{
  const t=describe(u),y=222+i*75,on=u===k
  box(88,y,518,65,on?'#14433f':'#0b202e',on?jade:'#496574')
  tile(u,98,y+6,53)
  text(craft?recipes[list.indexOf(u)].name:t.name,171,y+32,23,colors[t.q],'left',true,262)
  text(craft?'× '+recipes[list.indexOf(u)].n:'淬炼至 +'+(t.upgrade+1),578,y+32,20,on?jade:pale,'right')
  hit(88,y,518,66,'选择·'+t.name,()=>pick(u))
 })
 if(!k){
  icon(24,342,360,61)
  text('包裹中没有可淬炼的装备',342,470,23,gold)
  words('淬炼只消耗一件未绑定、未上锁的装备。穿在身上的装备需要先卸下。',705,277,420,23,pale)
  btn(751,510,355,69,'整理装备',()=>open('bag'),'hot')
  return
 }
 const i=list.indexOf(k),t=describe(k),gear=t.gear
 const cost=craft?recipes[i].cost:upgradeCost(k)
 const out=craft?k:gkey(gear!.id,t.q,gear!.affix,t.upgrade+1)
 detail(describe(out),696,171,484)
 if(!craft)text('当前  '+line(gear!.stat),696,379,20,pale,'left',false,490)
 rule(682,412,500)
 text('所需材料',692,447,21,gold,'left',true)
 text(formatCost(cost),813,447,19,pale,'left',false,363)
 const enough=costLine(cost,696,506,499)
 btn(711,565,449,72,enough?(craft?'确认合成':'淬炼一件'):'材料不足或已锁定',()=>{
  if(craft)item('craft',{i})
  else ask('淬炼装备',t.name+' → '+describe(out).name+'\n'+formatCost(cost),'淬炼一件',()=>item('upgrade',{k}))
 },enough?'hot':'dim',26)
}
