import {wornSets,gearIcon} from './sets.ts'
import { item,stats,slots,traits,quality,type Gear } from "./loot.ts"

export type Counts=Record<string,number>
export type Area="bag"|"bank"|"mail"
export type Prefs={notify:'all'|'up'|'off',pickup:"manual"|"batch"|"auto",quality:number,materials:boolean,fx:boolean,volume:number,labels:boolean,hd:boolean,music:boolean,musicVolume:number,ambience:boolean,aura:boolean}
export const defaults:Prefs={notify:'all',pickup:"batch",quality:0,materials:true,fx:true,volume:60,labels:true,hd:true,music:true,musicVolume:48,ambience:true,aura:true}
export type HeroCard={id:number,name:string,job:number,xp:number,rank:number}
export type Profile=HeroCard&{
 gold:number,stretch:number,bag:Counts,bank:Counts,mail:Counts,equipped:(string|null)[],prefs:Prefs,counts:Counts,revision:number,
 skills:number[],focus:number,locked:string[]
}
export class RuleError extends Error{}
export function check(value:unknown,reason:string):asserts value{if(!value)throw new RuleError(reason)}
export function int(n:unknown,min=0,max=1e8){
 check(typeof n==="number"&&Number.isSafeInteger(n)&&n>=min&&n<=max,"数量不在范围内")
 return n
}
export function normalizeName(n:unknown){
 check(typeof n==="string","请输入名字")
 const v=n.trim().normalize('NFKC')
 check(/^[\p{Script=Han}a-zA-Z0-9]{2,10}$/u.test(v)&&!/^[0-9]+$/.test(v),"请用 2–10 个汉字、字母或数字，不能全是数字")
 check(!/(管理员|官方|系统|客服|admin|system)/i.test(v),"请换一个名字")
 return v
}
export const realms=['炼气','筑基','金丹','元婴','化神','炼虚','合体','大乘','渡劫']
export function level(xp:number){return Math.min(60,1+Math.floor((Math.sqrt(1+xp/10)-1)/2))}
export function expAt(l:number){return 40*(l-1)*l}
export function weight(n:number){return (n/10).toFixed(1)}
export const stackCount=(c:Counts)=>Object.entries(c).reduce((a,[k,n])=>a+Math.ceil(n/describe(k).limit),0)
export type Thing={key:string,name:string,icon:number,q:number,weight:number,limit:number,gear?:Gear,upgrade:number,bound:boolean,kind:string,detail:string,sell:number}
const basic:Record<string,[string,number,number,number,number,number,string,string]>={
 pot:["回春丹",10,0,2,99,2,"丹药","战中恢复 35% 气血，冷却 8 秒"],
 tonic:["清心露",20,1,2,99,5,"丹药","下次入阵首 60 秒攻击提升 12%"],
 ore:["玄铁",17,0,3,99,2,"材料","锻造、淬炼与包裹扩容所需"],
 feather:["赤翎",18,2,1,99,22,"材料","穷奇遗羽，可炼高阶装备与突破境界"],
 herb:["月白草",19,0,1,99,1,"材料","药铺采买或野外拾取，可炼丹"],
 scale:["逆鳞",21,2,2,99,25,"材料","蛟龙逆鳞，可用于高阶锻造与突破"],
 seal:["天书残页",22,1,1,99,8,"材料","修习招式或提升境界"],
 jade:["灵石",16,1,0,99999999,0,"通货","自动计入钱包，不占格子和负重"],
 tooth:["炉齿",80,3,2,99,36,"材料","饕餮吞下的第一块青铜。用于炼制归戈铠。"],
 venom:["蛇髓",81,3,2,99,36,"材料","相柳留下的凝露。用于炼制泽鳞履。"],
 wick:["幽灯芯",82,3,2,99,45,"材料","倒渡津长明不灭的灯芯。用于炼制渡夜符。"],
 lore:["渡魂古卷",83,4,1,20,115,"传承","参悟后学会渡魂诀，扶起队友用时从 1.5 秒缩短至 1 秒。重复获得可交易。"],
 wisp:["流萤珠",84,4,1,20,85,"外观","启用后获得永久流萤环绕外观，在画面设置中可开关。没有战斗加成。"],
}
const cache=new Map<string,Thing>()
export const gkey=(id:number,q=0,affix=-1,upgrade=0,bound=false)=>[bound?'b':'g',id,q,affix,upgrade].join('.')
export function describe(k:string):Thing{
 check(typeof k==="string"&&k.length<32,"物品编号异常")
 const known=cache.get(k);if(known)return known
 if(Object.hasOwn(basic,k)){
  const [name,icon,q,weight,limit,sell,kind,detail]=basic[k]
  const t={key:k,name,icon,q,weight,limit,sell,kind,detail,bound:false,upgrade:0};cache.set(k,t);return t
 }
 const a=k.split('.'),[id,q,affix,up]=a.slice(1).map(Number),bound=a[0]==='b'
 check(a.length===5&&k===gkey(int(id,0,19),int(q,0,4),int(affix,-1,8),int(up,0,5),bound),"没有这种物品")
 const g=item(q,id,affix)
 for(const key of Object.keys(g.stat) as (keyof Gear['stat'])[]){
  const value=g.stat[key]!*(1+up*.12)
  g.stat[key]=Math.round(value*(key==='max'?1:10))/(key==='max'?1:10)
 }
 const t={key:k,name:g.name+(up?' +'+up:''),icon:q>=2?gearIcon(g.id):g.slot,q,weight:[45,20,62,8,13,5,11,19,3,18][g.slot],limit:10,
 gear:g,upgrade:up,bound,kind:slots[g.slot],detail:affix<0?quality[q]:traits[affix],sell:bound?0:[6,19,57,168,315][q]+up*4}
 cache.set(k,t);return t
}
export function amount(c:Counts,k:string){return Object.hasOwn(c,k)?c[k]:0}
export function add(c:Counts,k:string,n:number){
 check(k!=='jade',"灵石请放入钱袋")
 describe(k); int(n,-999999,999999)
 const value=amount(c,k)+n
 check(value>=0,"持有数量不足")
 if(!value)delete c[k];else c[k]=int(value,1,999999)
}
export function pack(p:Profile,bag=p.bag){
 const used=stackCount(bag),capacity=24+p.stretch*6
 let load=0
 for(const [k,n] of Object.entries(bag))load+=describe(k).weight*n
 for(const k of p.equipped)if(k)load+=describe(k).weight
 const max=420+p.stretch*80+p.rank*20
 return {used,capacity,load,max,slow:load*100>=max*85,bank:stackCount(p.bank),bankMax:60}
}
export function capacityIssue(p:Profile){
 const s=pack(p)
 return s.load>s.max?'超过负重上限':s.used>s.capacity?'包裹格数不足':s.bank>s.bankMax?'仓库格数不足':''
}
export function safe(p:Profile){const issue=capacityIssue(p);check(!issue,issue)}
export function fit(p:Profile,k:string){
 const t=describe(k),s=pack(p)
 const n=amount(p.bag,k),left=Math.ceil(n/t.limit)*t.limit-n+(s.capacity-s.used)*t.limit
 return Math.max(0,Math.min(left,Math.floor((s.max-s.load)/t.weight)))
}
export function grant(p:Profile,k:string,n:number,overflow:boolean){
 int(n,1)
 if(k==='jade'){p.gold+=n;return 0}
 const into=Math.min(n,fit(p,k))
 check(overflow||into===n,"包裹空间或负重不足")
 if(into)add(p.bag,k,into)
 if(n>into)add(p.mail,k,n-into)
 return n-into
}
export function take(p:Profile,k:string,n:number,allowLocked=false){
 const t=describe(k);int(n,1)
 if(!allowLocked)check(!p.locked.includes(k),"该物品已上锁")
 check(!t.bound||allowLocked,"此物已绑定")
 add(p.bag,k,-n)
}
export const career=(p:Profile)=>p.counts?.form||p.job
export const pieces=(equipped:Profile['equipped'])=>wornSets(equipped.map(k=>k?describe(k).gear!:null))
export function statBlock(p:Profile){
 const s=stats(career(p),p.equipped.map(k=>k?describe(k).gear!:null))
 const lv=level(p.xp)-1
 s.atk+=lv+p.rank*2
 s.max+=lv*8+p.rank*16
 s.def+=p.rank*2
 if(p.focus===1)s.crit=Math.min(60,s.crit+6)
 if(p.focus===2)s.max+=70
 if(p.focus===3)s.cdr=Math.min(30,s.cdr+6)
 for(const k of Object.keys(s) as (keyof typeof s)[])s[k]=Math.round(s[k]*10)/10
 return s
}
export const focuses=['未择','金灵根 · 暴击 +6%','木灵根 · 气血 +70','水灵根 · 减冷 +6%']
export const counted=(p:Profile,k:string,n=1)=>{p.counts[k]=(p.counts[k]||0)+n}
export const sortable=(c:Counts)=>Object.keys(c).sort((a,b)=>{
 const x=describe(a),y=describe(b)
 return y.q-x.q||y.upgrade-x.upgrade||x.icon-y.icon||a.localeCompare(b)
})
export function stacks(c:Counts){
 return sortable(c).flatMap(k=>{
 const t=describe(k),n=c[k]
 return Array.from({length:Math.ceil(n/t.limit)},(_,i)=>({k,n:Math.min(t.limit,n-t.limit*i)}))
 })
}
export const areas=[
 {name:'归羽台',boss:'穷奇',story:'山门日晷失声，守兽循着旧日的回响而来。',tip:'引冲锋撞灯柱，半血后离开雷圈。',essence:'feather',icon:18},
 {name:'悬潮宫',boss:'远古蛟龙',story:'逆潮席卷海底龙宫，守阙神将陷入狂乱。',tip:'潮汐来时靠近潮眼，避开蛟龙吐息。',essence:'scale',icon:21},
]
export const difficulty=['初探','险境','绝境']
