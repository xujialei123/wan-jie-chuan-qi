import {s,open,close,item,tell,ask,onPacket} from './state.ts'
import {c,now,image,text,btn,icon,hit,box,bar,tile,overlay,fade,cream,pale,muted,red,jade,gold,light,rule,words,oval} from './art.ts'
import {tabs,scroll} from './common.ts'
import {jobs} from '../shared/data.ts'
import {regalia,crest} from '../shared/sets.ts'
import {describe,career,level,realms,statBlock,stacks,expAt,pieces,focuses,type Profile,type Thing} from '../shared/model.ts'
import {slots,labels,quality,colors,line,traits} from '../shared/loot.ts'
import {power,breakdown,compareItem,keys,signed,numberText,unitFor,recommend,sources,discoveries,describeDiff,type Comparison} from '../shared/power.ts'
import {full} from './sprites.ts'

const hint=(n:number)=>n>0?jade:n<0?red:pale
let last:Profile|undefined
let deltas=new Map<string,Comparison>()
export function preview(t:Thing,strip=false){
 if(last!==s.p){deltas.clear();last=s.p}
 const id=(strip?'-':'+')+t.key
 if(!deltas.has(id))deltas.set(id,compareItem(s.p!,t,strip))
 return deltas.get(id)!
}
export function equipmentMark(t:Thing,x:number,y:number){
 if(!t.gear)return
 const d=preview(t).delta
 const str=d===0?'＝':(d>0?'↑':'↓')+Math.abs(d)
 const w=12+str.length*8.6
 box(x+3,y+38,w,20,'#081622f5','#112338',4)
 text(str,x+3+w/2,y+48,15,hint(d),'center',false,w-5)
}
export function showSlot(i:number){
 const k=s.p!.equipped[i]
 if(!k)return tell('此部位未穿戴装备')
 open('bag');s.slot=i;s.key=k
}
function dressing(p:Profile){
 const j=career(p),lv=level(p.xp),col=jobs[j].color,x=277
 c.save()
 box(86,149,382,492,'#0e2036','#507282',16);c.clip()
 image('bg',-255,149,870,492)
 fade(85,148,384,494,['#0d213868','#10213a37','#0f203077','#081625f4'],true)
 light(x,374,284,col+'4c')
 full(j,x,594+Math.sin(now*1.6)*2,442)
 fade(86,434,382,208,['#07142600','#081a2cdc','#07172af9'],true)
 text(p.name,x,528,31,cream,'center',true,319)
 text(realms[p.rank]+'  ·  '+jobs[j].name+'    '+lv+' 级',x,569,21,col)
 bar(122,601,311,6,lv===60?1:(p.xp-expAt(lv))/(expAt(lv+1)-expAt(lv)),col)
 c.restore()
}
function sheet(p:Profile){
 const values=statBlock(p),summary=breakdown(p)
 text('常驻属性',510,245,24,cream,'left',true)
 text(focuses[p.focus],1178,245,20,jade,'right')
 keys.forEach((k,i)=>{
  const x=513+i%2*350,y=294+Math.floor(i/2)*41
  if(i%4<2)fade(x-10,y-18,328,36,['#ffffff09','#ffffff05'])
  text(labels[k],x+5,y,20,pale,'left')
  text(values[k]+unitFor(k),x+294,y,21,cream,'right')
 })
 const parts=[summary.attack,summary.defense,summary.support,summary.learned,summary.effects]
 const names=['进攻','生存','辅助','招式','特效']
 rule(516,530,652)
 parts.forEach((n,i)=>{
  const x=572+134*i
  text(names[i],x,563,18,pale)
  text(n,x,595,24,i===2?jade:cream)
 })
 text('战力供配装参考。竞技场采用统一属性，临时增益不计入。',837,637,18,pale)
}
function origin(p:Profile){
 const cols=[517,665,754,842,932,1025,1153]
 ;['属性','职业','成长','灵根','装备','套装','生效值'].forEach((label,i)=>text(label,cols[i],237,19,jade,i?'right':'left'))
 sources(p).forEach(({k,data,total,clipped},i)=>{
  const y=269+i*30
  if(i%2===0)fade(507,y-14,678,28,['#fff1','#fff0'])
  text(labels[k],517,y,18,pale,'left')
  data.forEach((n,j)=>text(n?numberText(n):'–',cols[j+1],y,18,n?cream:muted,'right'))
  text(total+unitFor(k)+(clipped?'*':''),1153,y,19,clipped?gold:jade,'right')
 })
 text('* 已达到上限，超出数值不计入战力。',831,635,18,pale)
}
function outfits(p:Profile){
 const n=pieces(p.equipped)
 p.equipped.forEach((k,i)=>{
  const x=515+i%5*135,y=244+Math.floor(i/5)*139
  if(k)tile(k,x+13,y,79,0,false,p.locked.includes(k))
  else box(x+13,y,79,79,'#0b1c2b','#3e606d')
  if(!k)text('＋',x+53,y+39,32,muted)
  text(k?describe(k).name:slots[i],x+53,y+105,18,k?colors[describe(k).q]:pale,'center',false,118)
  hit(x,y-6,117,127,'装备·'+slots[i],()=>showSlot(i))
 })
 rule(527,515,648)
 regalia.forEach((set,i)=>{
  const x=581+169*i,col=n[i]>=2?set.color:muted
  icon(crest(i),x,562,26,col)
  text(set.name+' '+n[i]+'/5',x,619,18,col)
  hit(x-80,528,160,119,'查看·'+set.name,()=>open('sets',i))
 })
}
function mastery(p:Profile){
 const j=career(p),set=pieces(p.equipped),perks=new Set<number>()
 for(const k of p.equipped)if(k){const gear=describe(k).gear!;if(gear.affix>=0)perks.add(gear.affix)}
 text('招式修习',514,245,24,cream,'left',true)
 jobs[j].skills.forEach((name,i)=>{
  const x=551+218*i
  icon(jobs[j].icons[i],x,311,27)
  text(name,x+41,296,22,jade,'left')
  text('研习 '+p.skills[i]+' / 5',x+41,330,18,pale,'left')
 })
 rule(510,374,660)
 text('生效词条',514,416,24,cream,'left',true)
 words([...perks].map(i=>traits[i]).join('　')||'尚未获得，穿戴带词条的高级装备可激活。',515,461,657,20,jade,2)
 text('套装效果',514,533,24,cream,'left',true)
 const list=regalia.flatMap((v,i)=>v.tiers.filter(t=>set[i]>=t.n).map(t=>t.title))
 words(list.join('　')||'凑齐同一套的两件、四件、五件，逐步激活。',515,575,655,20,pale,2)
 text('同名词条只生效一次。'+(p.counts.lore?'已掌握渡魂诀，扶起队友用时缩短。':''),515,631,18,pale,'left')
}
export function character(){
 const p=s.p!
 overlay('人 物 属 性',close)
 icon(89,371,81,28,jade)
 text('战力 '+power(p),420,82,30,jade,'left')
 if(!s.frame)btn(697,53,190,58,'一键换装',showPlan,'on',22)
 btn(903,53,188,58,'打开包裹',()=>open('bag'))
 dressing(p)
 tabs(['人物概览','属性来源','穿戴装备','招式与特效'],502,148,682)
 ;[sheet,origin,outfits,mastery][s.tab](p)
}
let plan:Comparison|undefined,revision=0
export function showPlan(){
 if(!s.p||s.frame)return
 plan=recommend(s.p)
 revision=s.p.revision
 open('dress')
}
export function dress(){
 const view=plan
 if(!view||!s.p||s.frame){close();return}
 const {worn,current,after,delta,parts,diff,gained}=view
 const stale=s.p.revision!==revision
 overlay('换 装 预 览',()=>open('bag'),'保留已锁物品与已激活的套装效果')
 text('战力',96,183,25,pale,'left')
 text(current+'  →  '+after,187,183,30,cream,'left')
 text(signed(delta),558,183,28,hint(delta),'right')
 const rows=scroll(parts,5,157,603,334)
 if(!parts.length){
  icon(91,319,346,45,jade)
  text('暂无可提升的方案',320,435,25,jade)
  text('可先整理包裹，或核对锁定装备。',320,485,19,pale)
 }
 rows.forEach((v,j)=>{
  const x=95,y=222+j*73,t=describe(v.key!)
  tile(v.key!,x,y,60)
  text(slots[v.i],x+79,y+31,20,pale,'left')
  const former=v.was?describe(v.was):null
  text(former?.name||'空位',x+151,y+(former?19:31),19,former?colors[former.q]:muted,'left',false,125)
  if(former)text(quality[former.q]+(former.gear!.affix===-1?'':' · '+traits[former.gear!.affix]),x+151,y+46,16,pale,'left',false,128)
  text('→',x+298,y+31,22,jade)
  text(t.name,x+329,y+19,20,colors[t.q],'left',false,156)
  text(quality[t.q]+(t.gear!.affix===-1?'':' · '+traits[t.gear!.affix]),x+329,y+46,16,pale,'left',false,156)
 })
 text('属性变化',642,182,24,cream,'left',true)
 text('更换 '+parts.length+' 个部位',1177,183,19,pale,'right')
 diff.forEach((d,i)=>{
  const x=644+i%2*269,y=238+Math.floor(i/2)*40
  text(labels[d.k],x,y,18,pale,'left');text(d.value+unitFor(d.k),x+157,y,19,cream,'right')
  text(signed(d.d),x+235,y,18,hint(d.d),'right')
 })
 if(!diff.length)text('常驻数值不变',641,253,20,pale,'left')
 rule(637,460,539)
 words(stale?'物品或属性已变化，请重新预览。':gained.length?'新激活  '+gained.join('、'):'当前套装效果均保留。',643,495,530,19,stale?red:jade,3)
 btn(638,585,192,60,'返回包裹',()=>open('bag'))
 if(stale)btn(853,585,322,60,'重新预览',showPlan,'hot')
 else btn(853,585,322,60,'确认换装',()=>{
  ask('一键换装','替换 '+parts.length+' 个部位，战力 '+signed(delta)+'。\n旧装备会回到包裹，不会被分解。','确认穿戴',()=>{
   item('autoWear',{revision,worn});open('bag')
  })
 },delta>0?'hot':'dim')
}
let previous:Profile|undefined
let fresh:string[]=[],announced=-10
onPacket(message=>{
 if(message.t==='reset'||message.t==='hello'){previous=undefined;fresh=[]}
 if(message.t!=='profile')return
 const p=message.p
 if(!previous||previous.id!==p.id||s.practice){previous=p;fresh=[];return}
 const news=discoveries(previous,p)
 previous=p
 fresh=p.prefs.notify==='off'?[]:[...new Set([...news.map(v=>v.k),...fresh])].filter(k=>p.bag[k]&&(p.prefs.notify!=='up'||compareItem(p,describe(k)).delta>0)).slice(0,32)
 if(news.length)announced=now
})
function findItem(k:string){
 const i=stacks(s.p!.bag).findIndex(a=>a.k===k)
 if(i<0)return tell('这件物品已不在包裹')
 fresh=fresh.filter(q=>q!==k)
 open('bag');s.key=k;s.off=Math.floor(i/25);s.index=i%25
}
export function newGear(){
 if(!s.p||!fresh.length||s.page||s.alert||s.soc.inbox.length)return
 const k=fresh[0],t=describe(k),d=preview(t)
 if(s.frame){
  if(now-announced<3.7){
   fade(361,128,547,41,['#06142000','#071526ef','#071526ef','#06142000'])
   text(t.name+'   ·   战力 '+signed(d.delta)+'   ·   回城对比',635,148,20,hint(d.delta))
  }
  return
 }
 if(now-announced>7.5){
  const x=737,y=565
  box(x-68,y-20,136,39,'#0b2430f5','#86decc',12)
  text('新装备 '+fresh.length,x,y,18,jade)
  hit(x-72,y-24,144,48,'新装备提醒',()=>open('discoveries'))
  return
 }
 const x=435,y=94
 box(x,y,410,73,'#08192ff6','#7fa59e',13)
 tile(k,x+10,y+9,55)
 text(t.name,x+82,y+21,21,colors[t.q],'left',true,145)
 text('战力 '+signed(d.delta),x+246,y+21,20,hint(d.delta),'left',false,104)
 text('新装备 ×'+fresh.length+'  ·  查看对比  ›',x+82,y+52,18,jade,'left')
 hit(x,y,410,73,'新装备提醒',()=>open('discoveries'))
 text('×',x+382,y+35,28,pale);hit(x+355,y,55,73,'忽略提醒',()=>fresh=[])
}
export function finds(){
 const p=s.p!
 overlay('新 装 备',close,'高级及以上装备，点选查看或穿戴')
 btn(932,54,170,57,'全部已读',()=>{fresh=[];close()})
 const rows=scroll(fresh,4,451,604,354)
 rows.forEach((k,i)=>{
  const y=151+i*110,t=describe(k),v=preview(t)
  box(87,y,1102,100,'#0b1c2d','#294960',10)
  tile(k,107,y+14,70)
  text(t.name,203,y+31,23,colors[t.q],'left',true,219)
  text(quality[t.q]+' · '+t.kind,203,y+68,18,pale,'left')
  text('战力 '+signed(v.delta),435,y+49,22,hint(v.delta),'left')
  const set=v.lost.length?'失去 '+v.lost.join('、'):v.gained.length?'激活 '+v.gained.join('、'):'套装状态不变'
  text(describeDiff(v).join('   ')||'常驻数值不变',601,y+31,18,cream,'left',false,393)
  text(set,601,y+69,18,v.lost.length?red:pale,'left',false,393)
  btn(1016,y+20,153,60,'查看对比',()=>findItem(k),'on',20)
 })
}
