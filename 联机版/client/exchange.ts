import {s,send,person,open,stop,close,ask,tell,edit,tab,numberBox} from './state.ts'
import {text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words,gem} from './art.ts'
import {tabs,lineV,money,stepper,section,scroll,detail,available,costLine,clock,stamp} from './common.ts'
import {sortable,describe,pack,weight,amount,type Counts} from '../shared/model.ts'
import {colors,quality,line,traits} from '../shared/loot.ts'
import {fee,type Offer} from '../shared/trade.ts'
import {exit} from './input.ts'

function noteValue(v:unknown){
 if(!v||typeof v!=='object')return String(v)
 if(Array.isArray(v))return v.map(row=>row?.sku?describe(row.sku).name+'×'+row.qty:String(row)).join('  ')
 return Object.entries(v).map(([k,n])=>{try{return describe(k).name+'×'+n}catch{return k+' '+n}}).join('  ')
}
function keyList(){return sortable(s.p!.bag).filter(available)}
function label(k:string){
 const t=describe(k)
 return quality[t.q]+' '+t.name+(t.gear&&t.gear.affix>=0?' · '+traits[t.gear.affix]:'')
}
function offerSummary(o:Offer){
 return Object.entries(o.items).map(([k,n])=>label(k)+' ×'+n).concat(o.gold?['灵石 ×'+o.gold]:[]).join('，')||'无'
}
export function trade(){
 const p=s.p!,d=s.soc.deal
 if(!d)return
 const i=d.users[0]===p.id?0:1,me=d.offers[i],other=d.offers[1-i]
 const tx=(act:string,offer?:Offer)=>send('trade',{id:d.id,act,rev:d.rev,offer})
 const locked=d.locked[i],both=d.locked.every(Boolean),canLock=d.offers.some(v=>v.gold||Object.keys(v.items).length)
 overlay('当 面 交 易',exit,'修改报价将解除双方锁定     ·     余 '+clock((d.until-Date.now())/1000))
 money()
 const propose=(k:string)=>{
  if(locked)return tell('请先解除锁定')
  if(!me.items[k]&&Object.keys(me.items).length>=4)return tell('每次最多交换四种物品')
  numberBox(describe(k).name+' 数量，填 0 移除',me.items[k]||1,0,Math.min(p.bag[k],999),n=>{
   const items={...me.items}
   if(n)items[k]=n;else delete items[k]
   tx('propose',{items,gold:me.gold})
  })
 }
 lineV(434);lineV(824,148,379)
 section(80,175,330,'可交易物品')
 text('点选放入  ·  每次至多四种',246,220,18,pale)
 const list=scroll(keyList(),20,106,586,275)
 for(let j=0;j<20;j++){
  const k=list[j],x=88+j%4*81,y=253+Math.floor(j/4)*63
  if(k){
   tile(k,x,y,56,p.bag[k],!!me.items[k])
   hit(x-5,y-2,70,61,'放入·'+describe(k).name,()=>propose(k))
  }else box(x,y,56,56,'#091c269e','#355460',7)
 }
 if(keyList().length<=20)text('绑定与上锁物品不可交易',248,608,18,pale)
 ;[me,other].forEach((o,j)=>{
  const x=461+j*383,who=j?1-i:i,ok=d.ok[who],lock=d.locked[who]
  text(j?person(d.users[who])?.name||'对方':'我方交出',x+5,173,25,j?gold:cream,'left',true,197)
  text(ok?'已确认':lock?'已锁定':'准备中',x+332,173,20,ok||lock?jade:pale,'right')
  icon(16,x+24,233,20)
  text(o.gold,x+60,233,23,jade,'left',true,119)
  if(!j)btn(x+183,207,150,51,'放入灵石',()=>numberBox('灵石',me.gold,0,Math.min(999999,p.gold),v=>tx('propose',{gold:v,items:me.items})),locked?'dim':'plain',20)
  const entries=Object.entries(o.items)
  for(let n=0;n<4;n++){
   const y=275+n*66,row=entries[n]
   box(x,y,341,59,'#0b202b','#345364')
   if(row){
    const [k,v]=row,t=describe(k)
    tile(k,x+6,y+5,49,v)
    text(t.name+' ×'+v,x+74,y+18,20,colors[t.q],'left',true,252)
    text(t.gear?line(t.gear.stat)+'  '+t.detail:t.kind,x+74,y+43,16,pale,'left',false,256)
    if(!j)hit(x,y,342,59,'改量·'+t.name,()=>propose(k))
   }
  }
 })
 text('双方核对物品与灵石，先锁定，再确认。成交后无法撤回。',813,566,19,gold)
 btn(462,596,201,60,'取消交易',exit,'danger')
 btn(688,596,213,60,locked?'解除锁定':'锁定报价',()=>tx('lock'),!canLock?'dim':locked?'plain':'on')
 btn(928,596,247,60,d.ok[i]?'等待对方确认':'确认成交',()=>ask('确认本次交换','交出  '+offerSummary(me)+'\n收到  '+offerSummary(other),'确认成交',()=>tx('confirm')),both&&!d.ok[i]?'hot':'dim')
}
export function market(){
 const p=s.p!,sell=s.tab===1
 overlay('云 津 集 市',close,'寄售期 24 小时，成交收取 5% 手续费，向下取整')
 money();lineV(694)
 tabs(['全部寄售','我要寄售','我的挂单'],91,147,566)
 const listings=s.list.filter(v=>s.tab!==2||v.seller===p.id)
 const keys=sell?keyList():listings.map(v=>v.sku)
 const list=scroll(keys,5,220,609,297)
 if(!list.length){
  icon(69,383,365,62)
  text(sell?'没有可寄售的物品':s.tab===2?'没有出售中的物品':'集市静候第一位摊主',383,470,24,gold)
  words('选择“我要寄售”，从包裹选择物品。\n输入整单价格后等待其他玩家买下。未售出物品到期退回，超重部分由驿站代收。',764,247,402,22,pale,7)
  btn(781,548,344,66,'刷新集市',()=>send('view',{tab:'market'}))
  return
 }
 const uid=(u:number)=>sell?keys[u]:String(listings[u].id)
 const selected=list.findIndex((v,i)=>uid(s.off*5+i)===s.key),idx=s.off*5+Math.max(0,selected)
 list.forEach((v,i)=>{
  const j=s.off*5+i,u=uid(j),m=listings[j],t=describe(v),y=221+i*75,on=j===idx
  box(91,y,566,66,on?'#164340':'#0a1e2b',on?jade:'#496574')
  tile(v,103,y+6,53,sell?p.bag[v]:m.qty)
  text(t.name+' ×'+(sell?p.bag[v]:m.qty),179,y+32,23,colors[t.q],'left',true,239)
  text(sell?t.kind:m.total+' 灵石',636,y+32,20,gold,'right',false,169)
  hit(91,y,566,66,'摊位·'+t.name,()=>{s.key=u;s.qty=1;s.price=0})
 })
 const k=keys[idx],t=describe(k)
 detail(t,739,163,436)
 if(sell){
  stepper(744,391,417,Math.min(999,p.bag[k]))
  btn(744,459,417,57,s.price?'整单价格  '+s.price+' 灵石':'填写整单价格',()=>numberBox('整单灵石价',s.price||Math.max(1,t.sell*s.qty*2),1,999999,v=>s.price=v))
  text('到手  '+(s.price-fee(s.price))+' 灵石',949,548,20,jade)
  btn(744,581,417,67,'确认上架',()=>{
   const price=s.price,n=s.qty
   ask('寄售上架',label(k)+' ×'+n+'\n总价 '+price+' 灵石   手续费 '+fee(price),'上架',()=>{send('stall',{act:'sell',k,n,total:price});tab(2)})
  },s.price?'hot':'dim')
 }else{
  const a=listings[idx],mine=a.seller===s.id
  text('摊主  ·  '+a.name,741,395,22,pale,'left')
  text('剩余  '+Math.max(1,Math.ceil((a.expires-Date.now())/60000))+' 分钟',741,438,20,pale,'left')
  text('共 '+a.qty+' 件     合计 '+a.total+' 灵石',741,493,23,gold,'left')
  btn(742,562,211,66,'刷新',()=>send('view',{tab:'market'}))
  btn(974,562,192,66,mine?'下架':'购买整单',()=>{
   ask(mine?'取消寄售':'买下物品',label(k)+' ×'+a.qty+'\n'+(mine?'物品退回包裹或驿站。':'支付 '+a.total+' 灵石。'),mine?'下架':'买下',()=>send('stall',{act:mine?'cancel':'buy',id:a.id}))
  },mine?'plain':'hot')
 }
}
export function history(){
 overlay('灵 石 账 簿',close,'近 40 条主要收支与物品操作')
 money()
 const rows=scroll(s.logs,6,460,606,360)
 rows.forEach((r,i)=>{
  const y=149+i*74
  box(86,y,1098,65,'#091e2c','#305061')
  text(stamp(r.created),105,y+32,18,pale,'left')
  text(r.label,246,y+32,22,gold,'left',true,187)
  const desc=Object.entries(r.info).map(([k,v])=>k+' '+noteValue(v)).join('  ')
  words(desc,445,y+(desc.length>28?18:32),573,18,cream,2)
  text(!r.delta?'—':(r.delta>0?'+':'')+r.delta,1158,y+32,22,r.delta>0?jade:r.delta?red:pale,'right',true)
 })
}
