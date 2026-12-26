import type {Gear,Key,Stats} from './loot.ts'

type Tier={n:number,stats:Partial<Stats>,title:string,detail:string}
type Regalia={name:string,role:string,color:string,lore:string,items:number[],tiers:Tier[]}
export const regalia:Regalia[]=[
 {name:'玄武镇岳',role:'前排 · 承伤护身',color:'#8fefc5',items:[0,4,12,14,16],
  lore:'赤霄关崩塌那天，守将将最后一片甲递给了城下的孩子。',
  tiers:[
   {n:2,stats:{def:8},title:'玄甲',detail:'防御 +8'},
   {n:4,stats:{max:90},title:'山骨',detail:'生命 +90'},
   {n:5,stats:{},title:'不动',detail:'受击后生命低于 45%，获得生命上限 13% 的护盾，持续 5 秒。间隔 24 秒。'}
  ]},
 {name:'朱雀逐日',role:'强攻 · 追击破敌',color:'#ffad72',items:[1,2,6,8,10],
  lore:'一支朱羽从天上落下时，云津的铸剑师听见了第一声破晓。',
  tiers:[
   {n:2,stats:{crit:5},title:'星火',detail:'暴击 +5%'},
   {n:4,stats:{atk:6},title:'燎原',detail:'攻击 +6'},
   {n:5,stats:{},title:'赤羽',detail:'亲自攻击命中时追加一段 70% 攻击的追击。间隔 7 秒。'}
  ]},
 {name:'月鹤清莲',role:'援护 · 治疗续航',color:'#9ce9fb',items:[3,5,7,15,18],
  lore:'白鹤夜夜从玉霄衔药而来。伤兵醒来时，只见水上一朵莲灯。',
  tiers:[
   {n:2,stats:{heal:16},title:'清露',detail:'治疗增效 +16%'},
   {n:4,stats:{cdr:6},title:'月白',detail:'冷却缩减 +6%，总上限 30%'},
   {n:5,stats:{},title:'护莲',detail:'有效治疗时为受疗者附加 45 点护盾，持续 4 秒。每名目标间隔 6 秒。'}
  ]},
 {name:'星龙御雷',role:'术法 · 对首领增伤',color:'#c7b2fc',items:[9,11,13,17,19],
  lore:'沧澜港的老舵手不看罗盘。他只认雷雨过后海上那串星光。',
  tiers:[
   {n:2,stats:{boss:9},title:'观星',detail:'首领增伤 +9%'},
   {n:4,stats:{pierce:10},title:'引电',detail:'穿甲 +10%'},
   {n:5,stats:{},title:'回雷',detail:'亲自击中首领时，第一式、第二式剩余冷却各缩短 1.5 秒。间隔 8 秒。'}
  ]}
]
export const setIndex=Array.from({length:20},(_,id)=>regalia.findIndex(v=>v.items.includes(id)))
export const crest=(i:number)=>96+i*6+5
export const gearIcon=(id:number)=>96+setIndex[id]*6+regalia[setIndex[id]].items.indexOf(id)
export function group(g:Gear|null|undefined){
 return g&&g.q>=2?setIndex[g.id]:-1
}
export function wornSets(gear:(Gear|null)[]){
 const slots=new Set<number>(),counts=[0,0,0,0]
 for(const g of gear){
  if(!g||slots.has(g.slot))continue
  const i=group(g)
  if(i>=0){counts[i]++;slots.add(g.slot)}
 }
 return counts
}
export function grants(counts:number[]){
 const result:Partial<Stats>={}
 regalia.forEach((g,i)=>{
  for(const tier of g.tiers){
   if(counts[i]<tier.n)continue
   for(const k of Object.keys(tier.stats) as Key[])result[k]=(result[k]||0)+tier.stats[k]!
  }
 })
 return result
}
export function changes(was:number[],next:number[]){
 const gained:string[]=[],lost:string[]=[]
 regalia.forEach((set,i)=>set.tiers.forEach(({title,n})=>{
  const label=set.name+' · '+title
  if(was[i]>=n&&next[i]<n)lost.push(label)
  if(was[i]<n&&next[i]>=n)gained.push(label)
 }))
 return {gained,lost}
}
