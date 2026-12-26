import {randomUUID} from 'node:crypto'
import {amount,check,describe,grant,int,safe,take,type Profile} from '../shared/model.ts'
import {blank,fee,type Deal,type Offer,type Listing} from '../shared/trade.ts'
import type {Store} from './store.ts'

export function newDeal(a:number,b:number):Deal{
 check(a!==b,'不能与自己交易')
 return {id:randomUUID(),users:[a,b],rev:0,offers:[blank(),blank()],locked:[false,false],ok:[false,false],until:Date.now()+180000}
}
export function side(deal:Deal,id:number,dealId:string,rev:number){
 check(deal.id===dealId&&deal.users.includes(id),'交易已结束')
 check(deal.until>Date.now(),'交易超时')
 check(rev===deal.rev,'报价已更新，请核对后重试')
 return deal.users[0]===id?0:1
}
function validate(p:Profile,offer:Offer){
 check(offer&&typeof offer==='object'&&offer.items&&typeof offer.items==='object'&&!Array.isArray(offer.items),'报价无效')
 check(Object.keys(offer.items).length<=4,'每次最多交换四种物品')
 int(offer.gold,0,999999)
 check(p.gold>=offer.gold,'灵石不足')
 for(const [k,n] of Object.entries(offer.items)){
  const item=describe(k)
  check(!item.bound&&!p.locked.includes(k),'绑定或上锁物品不可交易')
  check(int(n,1,999)<=amount(p.bag,k),item.name+'数量不足')
 }
}
export function propose(deal:Deal,p:Profile,id:string,rev:number,offer:Offer){
 const i=side(deal,p.id,id,rev)
 validate(p,offer)
 deal.offers[i]={items:{...offer.items},gold:offer.gold}
 deal.rev++;deal.locked=[false,false];deal.ok=[false,false];deal.until=Date.now()+180000
}
export function lockDeal(deal:Deal,owner:number,id:string,rev:number){
 const i=side(deal,owner,id,rev)
 check(deal.offers.some(x=>x.gold||Object.keys(x.items).length),'请先放入物品或灵石')
 if(deal.locked[i]){
  // An unlock invalidates any confirmations still in flight, even if the price is unchanged.
  deal.rev++;deal.locked=[false,false];deal.ok=[false,false]
 }else deal.locked[i]=true
}
function details(offer:Offer){return Object.entries(offer.items).map(([k,n])=>describe(k).name+'×'+n).join('、')+(offer.gold?' 灵石×'+offer.gold:'')}
export function confirm(s:Store,deal:Deal,owner:number,id:string,rev:number){
 const i=side(deal,owner,id,rev)
 check(deal.locked.every(Boolean),'请双方先锁定报价')
 check(!deal.ok[i],'已确认，等待对方')
 deal.ok[i]=true
 if(!deal.ok.every(Boolean))return false
 try{
  return s.tx(()=>{
   check(!s.get('SELECT 1 FROM swaps WHERE id=?',deal.id),'交易已经完成')
   const ps=deal.users.map(u=>s.profile(u)),offers=deal.offers
   for(let j=0;j<2;j++){
    const p=ps[j],o=offers[j]
    validate(p,o)
    p.gold-=o.gold
    for(const [k,n] of Object.entries(o.items))take(p,k,n)
   }
   for(let j=0;j<2;j++){
    const p=ps[j],o=offers[1-j]
    p.gold+=o.gold
    for(const [k,n] of Object.entries(o.items))grant(p,k,n,false)
    safe(p)
    s.save(p)
    s.log(p.id,'swap:'+deal.id,'面对面交易',o.gold-offers[j].gold,{对方:ps[1-j].name,交出:details(offers[j]),收到:details(o)})
   }
   s.run('INSERT INTO swaps VALUES(?,?,?,?,?)',deal.id,ps[0].id,ps[1].id,JSON.stringify(offers),Date.now())
   return true
  })
 }catch(e){deal.rev++;deal.locked=[false,false];deal.ok=[false,false];throw e}
}

export function sellOrder(s:Store,seller:number,op:string,sku:string,n:number,total:number){
 int(n,1,999);int(total,1,999999)
 return s.mutate(seller,op,'寄售上架',p=>{
  check(s.get("SELECT count(*) AS n FROM listings WHERE seller=? AND status='on'",seller)!.n<8,'最多同时寄售八单')
  take(p,sku,n)
  const now=Date.now()
  s.run("INSERT INTO listings(seller,sku,qty,total,created,expires,status) VALUES(?,?,?,?,?,?,'on')",seller,sku,n,total,now,now+86400000)
  return {物品:describe(sku).name,数量:n,售价:total}
 })
}
export function listMarket(s:Store,id:number){
 return s.all<Listing>("SELECT l.id,l.seller,h.name,l.sku,l.qty,l.total,l.expires FROM listings l JOIN heroes h ON h.id=l.seller WHERE status='on' AND expires>? ORDER BY (l.seller=?) DESC,l.id DESC LIMIT 200",Date.now(),id)
}
export function buyOrder(s:Store,buyer:number,id:number,op:string){
 int(id,1)
 return s.tx(()=>{
  if(s.seen(buyer,op))return 0
  const l=s.get<Listing>("SELECT * FROM listings WHERE id=? AND status='on'",id)
  check(l&&l.expires>Date.now(),'此寄售已经结束')
  check(l.seller!==buyer,'不能购买自己的寄售')
  const seller=s.profile(l.seller),b=s.profile(buyer)
  check(b.gold>=l.total,'灵石不足')
  const tax=fee(l.total)
  b.gold-=l.total;seller.gold+=l.total-tax
  grant(b,l.sku,l.qty,false)
  s.save(b);s.save(seller)
  const info={物品:describe(l.sku).name,数量:l.qty,订单:id}
  s.log(b.id,op,'寄售买入',-l.total,info)
  s.log(seller.id,'sold:'+id,'寄售售出',l.total-tax,{...info,手续费:tax})
  check(s.run("UPDATE listings SET status='sold',buyer=? WHERE id=? AND status='on'",buyer,id).changes===1,'此寄售已结束')
  return l.seller
 })
}
export function cancelOrder(s:Store,seller:number,id:number){
 int(id,1)
 return s.mutate(seller,'back:'+id,'寄售退回',p=>{
  const l=s.get<Listing>("SELECT * FROM listings WHERE id=? AND status='on' AND seller=?",id,seller)
  check(l,'找不到你的寄售单')
  check(s.run("UPDATE listings SET status='back' WHERE id=? AND status='on'",id).changes===1,'此寄售已结束')
  const pending=grant(p,l.sku,l.qty,true)
  return {物品:describe(l.sku).name,数量:l.qty,代收:pending}
 })
}
export function expire(s:Store){
 const expired=s.all<{id:number,seller:number}>("SELECT id,seller FROM listings WHERE expires<=? AND status='on' LIMIT 100",Date.now())
 for(const l of expired)cancelOrder(s,l.seller,l.id)
 return [...new Set(expired.map(l=>l.seller))]
}
