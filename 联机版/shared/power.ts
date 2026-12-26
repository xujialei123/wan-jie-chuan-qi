import {add,amount,career,check,counted,describe,level,pack,pieces,safe,statBlock,take,type Profile,type Thing} from './model.ts'
import {labels,stats,slots,type Key,type Stats} from './loot.ts'
import {changes,grants,regalia} from './sets.ts'

export const powerRevision=1
export const keys=Object.keys(labels) as Key[]
export const numberText=(n:number)=>String(Math.round(n*10)/10)
export const signed=(n:number)=>n>0?'+'+numberText(n):n<0?'−'+numberText(Math.abs(n)):'0'
export const unitFor=(key:Key)=>['atk','def','max'].includes(key)?'':'%'
const base=Array.from({length:7},(_,i)=>stats(i,[]))
const affixPoints=[32,31,26,38,19,40,30,34,32]
const setPoints=[84,83,86,82]
// Stable PvE gearing guide. All classes start from 1000 without gear. Never used in combat or damage rolls.
export function breakdown(p:Profile){
 const j=career(p),b=base[j],s=statBlock(p),set=pieces(p.equipped),perks=new Set<number>()
 for(const k of p.equipped)if(k){const a=describe(k).gear!.affix;if(a>=0)perks.add(a)}
 const attack=Math.round(440+10*(s.atk-b.atk)+3*(s.crit-b.crit)+s.pierce*1.94+s.cut*46+s.speed*3+s.boss*1.76)
 const defense=Math.round(330+(s.max-b.max)*.69+(s.def-b.def)*4.1+s.steal*8.2+s.stride*2.9)
 // Healing bonuses also scale the medic's barriers. Don't value a healing-only roll for jobs with no healing power.
 const support=Math.round(130+s.cdr*(j===3?5:3.85)+(j===3?s.heal*4.25:0)+(p.counts.lore?36:0))
 const learned=100+p.skills.reduce((a,n,i)=>a+n*[15,16,19][i],0)
 const effects=[...perks].reduce((a,n)=>a+affixPoints[n],0)+set.reduce((a,n,i)=>a+(n>=5?setPoints[i]:0),0)
 return {attack,defense,support,learned,effects,total:attack+defense+support+learned+effects}
}
export const power=(p:Profile)=>breakdown(p).total
export function sources(p:Profile){
 const s=statBlock(p),b=base[career(p)],set=grants(pieces(p.equipped))
 const growth:Partial<Stats>={atk:level(p.xp)-1+p.rank*2,max:(level(p.xp)-1)*8+p.rank*16,def:p.rank*2}
 const root:Partial<Stats>=p.focus===1?{crit:6}:p.focus===2?{max:70}:p.focus===3?{cdr:6}:{}
 return keys.map(k=>{
  const gear=p.equipped.reduce((a,key)=>a+(key?describe(key).gear!.stat[k]||0:0),0)
  const data=[b[k],growth[k]||0,root[k]||0,gear,set[k]||0]
  const clipped=+(data.reduce((a,v)=>a+v,0)-s[k]).toFixed(1)
  return {k,data,total:s[k],clipped}
 })
}
type Worn=Profile['equipped']
export function comparison(p:Profile,worn:Worn){
 const next={...p,equipped:worn},a=statBlock(p),b=statBlock(next)
 const current=power(p),after=power(next)
 const diff=keys.map(k=>({k,old:a[k],value:b[k],d:+(b[k]-a[k]).toFixed(1)})).filter(r=>r.d!==0)
 const parts=worn.map((k,i)=>({i,was:p.equipped[i],key:k})).filter(v=>v.key!==v.was)
 return {current,after,delta:after-current,diff,parts,worn,...changes(pieces(p.equipped),pieces(worn))}
}
export function compareItem(p:Profile,t:Thing,strip=false){
 const next=p.equipped.slice()
 if(t.gear)next[t.gear.slot]=strip?null:t.key
 return comparison(p,next)
}
export type Comparison=ReturnType<typeof comparison>
export function describeDiff(delta:Comparison){
 return delta.diff.map(v=>labels[v.k]+' '+signed(v.d)+unitFor(v.k))
}
function limits(worn:Worn){return pieces(worn).map((count,i)=>regalia[i].tiers.reduce((n,t)=>count>=t.n?t.n:n,0))}
export function exchange(p:Profile,worn:unknown,revision:unknown){
 check(p.revision===revision,'物品或属性已变化，请重新预览')
 check(Array.isArray(worn)&&worn.length===slots.length,'换装方案无效')
 const copy:Profile={...p,bag:{...p.bag},equipped:p.equipped.slice()}
 for(let i=0;i<slots.length;i++){
  const want=worn[i],was=p.equipped[i]
  if(was===want)continue
  check(typeof want==='string'&&describe(want).gear?.slot===i,'装备部位不匹配')
  check(!p.locked.includes(want)&&(!was||!p.locked.includes(was)),'一键换装会保留已锁装备')
  check(amount(p.bag,want)>0,'包裹缺少指定装备')
  take(copy,want,1,true)
  if(was)add(copy.bag,was,1)
  copy.equipped[i]=want
 }
 safe(copy)
 const info=comparison(p,copy.equipped)
 check(!info.lost.length,'请保留当前套装效果')
 check(info.delta>0,'此方案没有提升战力')
 p.bag=copy.bag;p.equipped=copy.equipped
 counted(p,'equip',info.parts.length)
 return info
}
type Node={worn:Worn,value:number,count:number,space:number}
const order=(a:Node,b:Node)=>b.value-a.value||a.count-b.count||a.space-b.space
// Bounded deterministic beam. The server validates the chosen whole loadout rather than trusting this search.
export function recommend(p:Profile){
 const before=pack(p),locked=new Set(p.locked),target=limits(p.equipped)
 const options=p.equipped.map(k=>[k])
 for(const k of Object.keys(p.bag).sort()){
  const gear=describe(k).gear
  if(!gear||locked.has(k)||!p.bag[k])continue
  const was=p.equipped[gear.slot]
  if(was===k||was&&locked.has(was))continue
  options[gear.slot].push(k)
 }
 const release=options.map((q,i)=>Math.min(...q.map(k=>spaceDelta(i,k))))
 function spaceDelta(i:number,k:string|null){
  const was=p.equipped[i]
  if(!k||k===was)return 0
  return Number(!!was&&amount(p.bag,was)%describe(was).limit===0)-Number(p.bag[k]%describe(k).limit===1)
 }
 const initial={worn:p.equipped.slice(),value:power(p),count:0,space:before.used}
 let pool:Node[]=[initial]
 const bound=before.capacity
 for(let i=0;i<options.length;i++){
  if(options[i].length<=1)continue
  const next:Node[]=[],future=release.slice(i+1).reduce((a,n)=>a+n,0)
  const possible=regalia.map(set=>options.slice(i+1).filter(group=>group.some(k=>k&&describe(k).q>=2&&set.items.includes(describe(k).gear!.id))).length)
  for(const node of pool)for(const k of options[i]){
   const space=node.space+spaceDelta(i,k)
   if(space+future>bound)continue
   const worn=node.worn.slice();worn[i]=k
   const early=pieces(worn.slice(0,i+1))
   if(early.some((n,g)=>n+possible[g]<target[g]))continue
   next.push({worn,value:k===p.equipped[i]?node.value:power({...p,equipped:worn}),count:node.count+Number(k!==p.equipped[i]),space})
  }
  next.sort(order)
  pool=next.slice(0,128)
  if(!pool.includes(initial)&&!pool.some(n=>!n.count))pool.push(initial)
 }
 const best=pool.filter(n=>n.space<=bound&&!changes(pieces(p.equipped),pieces(n.worn)).lost.length).sort(order)[0]||initial
 return comparison(p,best.value>initial.value?best.worn:p.equipped)
}
export function discoveries(prev:Profile,p:Profile){
 if(p.id!==prev.id||p.prefs.notify==='off')return []
 return Object.keys(p.bag).filter(k=>{
  const item=describe(k)
  if(!item.gear||item.q<2||p.bag[k]<=amount(prev.bag,k))return false
  const owned=(a:Profile)=>amount(a.bag,k)+amount(a.bank,k)+Number(a.equipped.includes(k))
  return owned(p)>owned(prev)
 }).map(k=>({k,t:describe(k),preview:compareItem(p,describe(k))}))
  .filter(a=>p.prefs.notify!=='up'||a.preview.delta>0)
  .sort((a,b)=>b.preview.delta-a.preview.delta||b.t.q-a.t.q)
}
