import {exchange} from '../shared/power.ts'
import {writeChoice} from '../shared/chronicle.ts'
import {canInherit} from '../shared/legacy.ts'
import {jobs} from '../shared/data.ts'
import {stock,quests,recipes,upgradeCost,packCost,skillCost,breakReq,resetDay,status} from '../shared/economy.ts'
import {add,amount,check,counted,defaults,describe,gkey,grant,int,pack,safe,take, type Prefs,type Counts,type Profile} from '../shared/model.ts'
import type {Store} from './store.ts'

export function pay(p:Profile,cost:Counts){
 for(const [k,n] of Object.entries(cost)){
  int(n,1)
  if(k==='jade'){check(p.gold>=n,'灵石不足');p.gold-=n}
  else{check(amount(p.bag,k)>=n,describe(k).name+'不足');take(p,k,n)}
 }
}
export function reward(p:Profile,items:Counts){
 let mail=0
 for(const [k,n] of Object.entries(items))mail+=grant(p,k,n,true)
 return mail
}
export function preferences(p:Profile,v:Partial<Prefs>){
 check(v&&typeof v==='object'&&!Array.isArray(v),'设置无效')
 for(const [k,n] of Object.entries(v)){
  check(Object.hasOwn(defaults,k),'选项不存在')
  if(k==='notify')check(n==='all'||n==='up'||n==='off','提醒设置有误')
  else if(k==='pickup')check(['manual','batch','auto'].includes(String(n))&&typeof n==='string','无效的拾取方式')
  else if(k==='quality')int(n,0,4)
  else if(k==='volume'||k==='musicVolume')int(n,0,100)
  else check(typeof n==='boolean','该选项需要开关')
 }
 p.prefs={...p.prefs,...v}
}
export const actions={
 chime:'铭记往事',autoWear:'一键换装',equip:'穿戴',unequip:'卸下',lock:'物品锁',store:'存入仓库',withdraw:'取回物品',receive:'领取驿件',receiveAll:'批量取件',
 buy:'商店购买',sell:'出售',salvage:'分解',craft:'合成',upgrade:'淬炼',expand:'扩容',claim:'完成任务',skill:'研习',advance:'突破',root:'选择灵根',form:'切换传承',prefs:'拾取设置',tonic:'使用清心露',learn:'参悟传承',glow:'解锁流萤'
}
export type Action=keyof typeof actions
export type Data=Record<string,any>
export function change(s:Store,id:number,op:string,a:Action,d:Data){
 check(Object.hasOwn(actions,a),'没有这项操作')
 return s.mutate(id,op,actions[a],p=>{
  resetDay(p)
  const n=int(d.n??1,1,999),k=d.k??'pot'
  const t=describe(k)
  const info:Data={物品:t.name,数量:n}
  switch(a){
   case 'prefs':preferences(p,d.prefs);return {}
   case 'autoWear':{
    const v=exchange(p,d.worn,d.revision)
    return {部位:v.parts.length,战力变化:v.delta,当前战力:v.after}
   }
   case 'equip':{
    check(t.gear,'这不是装备')
    const slot=t.gear.slot,old=p.equipped[slot]
    check(old!==k,'该部位已穿戴相同装备')
    take(p,k,1,true)
    if(old)add(p.bag,old,1)
    p.equipped[slot]=k;counted(p,'equip')
    break
   }
   case 'unequip':{
    const slot=int(d.slot,0,9),old=p.equipped[slot]
    check(old,'该部位为空')
    p.equipped[slot]=null;add(p.bag,old,1)
    return {物品:describe(old).name}
   }
   case 'lock':{
    if(p.locked.includes(k))p.locked=p.locked.filter(i=>i!==k)
    else{check(amount(p.bag,k)||p.equipped.includes(k),'未持有该物品');p.locked.push(k)}
    break
   }
   case 'store':case 'withdraw':case 'receive':{
    const src=a==='withdraw'?'bank':a==='store'?'bag':'mail'
    const dst=a==='store'?'bank':'bag'
    add(p[src],k,-n);add(p[dst],k,n);break
   }
   case 'receiveAll':{
    let moved=0
    for(const [key,num] of Object.entries({...p.mail})){
     delete p.mail[key];moved+=num-grant(p,key,num,true)
    }
    check(moved,'没有可取物品或包裹已满');return {数量:moved}
   }
   case 'buy':{
    check(Object.hasOwn(stock,k),'店里没有该物品')
    pay(p,{jade:stock[k]*n});grant(p,k,n,false);break
   }
   case 'sell':{
    check(t.sell>0,'此物不能出售')
    take(p,k,n);p.gold+=t.sell*n;break
   }
   case 'salvage':{
    check(t.gear,'只能分解装备')
    take(p,k,n);reward(p,{ore:n*([1,2,4,8,15][t.q]+t.upgrade)})
    break
   }
   case 'craft':{
    const cfg=recipes[int(d.i,0,recipes.length-1)]
    pay(p,cfg.cost);grant(p,cfg.output,cfg.n,false);counted(p,'forge')
    return {物品:describe(cfg.output).name,数量:cfg.n}
   }
   case 'upgrade':{
    check(t.gear&&!t.bound&&t.upgrade<5,'无法淬炼此装备')
    take(p,k,1);pay(p,upgradeCost(k))
    const result=gkey(t.gear.id,t.q,t.gear.affix,t.upgrade+1)
    grant(p,result,1,false);counted(p,'forge');return {物品:describe(result).name}
   }
   case 'expand':{
    check(p.stretch<5,'包裹已经升满');pay(p,packCost(p.stretch));p.stretch++
    return {格数:pack(p).capacity}
   }
   case 'chime':return writeChoice(p,d.i,d.choice)
   case 'claim':{
    const i=int(d.i,0,quests.length-1),q=quests[i]
    check(status(p,i).ready,'当前任务未完成或已领取')
    p.counts['q'+i]=1;p.xp+=q.prize.xp;p.gold+=q.prize.gold
    const mail=reward(p,q.prize.items)
    return {任务:q.name,代收:mail}
   }
   case 'skill':{
    const i=int(d.i,0,2),v=p.skills[i]
    check(v<5,'招式已经升满')
    pay(p,skillCost(v));p.skills[i]++
    return {招式:i+1,层数:p.skills[i]}
   }
   case 'root':{
    const f=int(d.i,1,3)
    check(f!==p.focus,'当前已选');if(p.focus)pay(p,{jade:15})
    p.focus=f;return {灵根:f}
   }
   case 'advance':{
    check(p.rank<8,'境界已满')
    const r=breakReq(p.rank)
    check((p.counts.kills||0)>=r.kills&&(p.counts.wins||0)>=r.wins&&(!r.zone||p.counts.clear1),'尚未完成突破历练')
    pay(p,r.cost);p.rank++;return {境界:r.name}
   }
   case 'form':{
    const i=int(d.i,0,6)
    check(i===p.job||(i>=4&&(p.counts['class'+i]||canInherit(p,i))),'尚未获得此传承')
    if(i>=4)p.counts['class'+i]=1
    p.counts.form=i===p.job?0:i
    return {职业:jobs[i].name}
   }
   case 'learn':case 'glow':{
    const code=a==='learn'?'lore':'wisp'
    check(k===code&&!p.counts[code],'已解锁或道具不符')
    take(p,code,1);p.counts[code]=1
    if(code==='wisp')p.prefs.aura=true
    return {物品:t.name}
   }
   case 'tonic':{
    check(!p.counts.tonic,'已服用清心露，出战时生效')
    take(p,'tonic',1);p.counts.tonic=1;return {物品:'清心露'}
   }
  }
  safe(p);return info
 })
}
