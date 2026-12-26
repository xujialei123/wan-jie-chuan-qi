import {s,open,tab,close,ask,tell,numberBox} from './state.ts'
import {btn,text,pale,gold,jade,cream,red,fade,pager,box,hit,icon,rule,tile,overlay,words,muted} from './art.ts'
import {clamp} from '../shared/ground.ts'
import {colors,quality,traits,desc,line} from '../shared/loot.ts'
import {describe,weight,type Counts,type Thing} from '../shared/model.ts'

export function tabs(labels:string[],x:number,y:number,w:number,h=54,go=tab){
 const d=(w+9)/labels.length
 labels.forEach((v,i)=>btn(x+d*i,y,d-9,h,v,()=>go(i),s.tab===i?'on':'plain',22))
}
export function lineV(x:number,y=143,h=510){
 fade(x,y,1.3,h,['#c6a36700','#c6a367bf','#c6a36700'],true)
}
export function money(x=914,y=83,v=s.p!.gold,max=154){
 icon(16,x,y,23)
 text(v,x+37,y,25,jade,'left',true,max)
}
export function section(x:number,y:number,w:number,title:string,col=gold){
 fade(x,y-20,w,40,['#06192300','#0a1a25b9','#06192300'])
 text(title,x+w/2,y,23,col,'center',true,w-22)
}
export function stepper(x:number,y:number,w:number,max:number,min=1){
 s.qty=clamp(s.qty,min,max)
 const edit=()=>numberBox('输入数量',s.qty,min,max,n=>s.qty=n)
 btn(x,y,53,51,'－',()=>s.qty=Math.max(min,s.qty-1),s.qty===min?'dim':'plain',25)
 btn(x+w-53,y,53,51,'＋',()=>s.qty=Math.min(max,s.qty+1),s.qty===max?'dim':'plain',25)
 box(x+62,y+2,w-124,47,'#0619239a','#7f7351')
 text(s.qty+' / '+max,x+w/2,y+26,21,cream,'center',true,w-137)
 hit(x+61,y,w-122,51,'输入数量',edit)
}
export function costLine(cost:Counts,x:number,y:number,w:number){
 const p=s.p!,list=Object.entries(cost)
 let ok=true
 list.forEach(([k,n],i)=>{
  const have=k==='jade'?p.gold:p.bag[k]||0,span=w/list.length
  if(have<n||p.locked.includes(k))ok=false
  const cx=x+i*span
  icon(describe(k).icon,cx+22,y,18)
  text(p.locked.includes(k)?'已锁':have+' / '+n,cx+52,y,19,have<n||p.locked.includes(k)?red:cream,'left',false,span-60)
 })
 return ok
}
export function scroll<T>(list:T[],n:number,x:number,y:number,w:number){
 const pages=Math.max(1,Math.ceil(list.length/n))
 s.off=clamp(s.off,0,pages-1)
 pager(x,y,w,s.off,pages,i=>{s.off=i;s.key='';s.index=i*n;s.qty=1;s.slot=-1})
 return list.slice(s.off*n,s.off*n+n)
}
export function detail(t:Thing,x:number,y:number,w:number){
 tile(t.key,x,y,75)
 text(t.name,x+94,y+19,27,colors[t.q],'left',true,w-98)
 text(quality[t.q]+'  ·  '+t.kind+(t.bound?'  ·  绑定':''),x+94,y+56,19,pale,'left',false,w-96)
 if(t.gear){
  text(line(t.gear.stat),x,y+113,20,jade,'left',false,w===336&&t.q>=2?w-78:w)
  const i=t.gear.affix
  if(i>=0)words('「'+traits[i]+'」'+desc[i],x,y+153,w,19,colors[t.q],2)
  else text('基础装备  ·  无额外词条',x,y+156,18,pale,'left')
 }else words(t.detail,x,y+114,w,21,pale,3)
}
export function available(k:string){return !s.p!.locked.includes(k)&&!describe(k).bound}
export const clock=(secs:number)=>Math.floor(Math.max(0,secs)/60)+':'+String(Math.floor(Math.max(0,secs))%60).padStart(2,'0')
export function stamp(ms:number){
 const d=new Date(ms)
 return [d.getMonth()+1,d.getDate()].join('/')+' '+[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')
}
export const statusLabel=(mode:string)=>({town:'城镇',trial:'秘境',field:'野外',hunt:'争夺区',rift:'夺宝',duel:'切磋',war:'公会战'}[mode]||mode)
