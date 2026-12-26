import {c,now,image,text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words,gem,oval,path,load,loaded,popup} from './art.ts'
import {s,send,person,open,stop,close,ask,tell,pref} from './state.ts'
import {clock,section,lineV,money,costLine,scroll,stamp} from './common.ts'
import {cities,scenes} from '../shared/world.ts'
import {tales,eligibleTale} from '../shared/fates.ts'
import {formatCost} from '../shared/economy.ts'
import {dist} from '../shared/ground.ts'
import {showMap} from './atlas.ts'
import {shine} from './runes.ts'
export function talePage(i=-1){
 open('fates')
 if(i<0)i=tales.findIndex(q=>q.town===s.location&&!s.fates[q.key]&&eligibleTale(s.p!,q))
 s.index=Math.max(0,i);s.off=Math.floor(s.index/4)
}
function here(i:number){
 const q=tales[i],p=s.town.find(v=>v.id===s.id)
 return !!p&&s.location===q.town&&dist(p,q)<129
}
function walk(i:number){
 if(here(i))return talePage(i)
 const q=tales[i];close()
 s.goTo=-1;s.walkEvent=i
 send('walk',{x:q.x+(q.x>930?-75:75),y:q.y+36})
}
export function hints(){
 const p=s.p!
 if(s.walkEvent>=0&&here(s.walkEvent)&&!s.busy){const i=s.walkEvent;s.walkEvent=-1;talePage(i)}
 for(const [i,t] of tales.entries()){
  if(t.town!==s.location||s.fates[t.key]||!eligibleTale(p,t))continue
  const x=t.x*2/3,y=t.y*.4
  const color=t.legacy?gold:'#c6ffeb'
  const loop=Math.sin(now*2+i)
  oval(x,y+6,32,color+'45',color,1.9,11)
  oval(x,y+6,41+4*loop,'#0000',color+'b0',1,14+loop)
  c.save();c.globalCompositeOperation='lighter'
  light(x,y-20,61,color+'73')
  if(p.prefs.fx)for(let k=0;k<6;k++){
   const h=(k*.61+now*.36)%1
   shine(x+Math.sin(k*37+now)*36,y-77*h,6+loop,color,h)
  }
  c.restore()
  icon(t.icon,x,y-37-loop*5,25,color)
  popup(x,y+35,167,(t.legacy?'唯一 · ':'')+t.name,color,18)
  hit(x-57,y-76,114,132,'触发·'+t.name,()=>walk(i))
 }
}
export function stories(){
 const i=s.index,q=tales[i],p=s.p!,record=s.fates[q.key],mine=record?.owner===p.id,ok=eligibleTale(p,q)
 overlay('奇 遇 录',close,'个人机缘每人一次，全服机缘仅一人能定下结局')
 lineV(513)
 const list=scroll(tales,4,125,604,333)
 list.forEach((v,j)=>{
  const y=154+j*108,k=tales.indexOf(v),on=k===i,ent=s.fates[v.key]
  const seen=ent?.owner===s.id
  box(88,y,383,95,on?'#14504a':'#0a1e2b',on?jade:'#496574')
  icon(v.icon,140,y+47,32)
  text(v.name,197,y+28,24,v.legacy?gold:cream,'left',true)
  text(cities[v.town]+' · '+(v.legacy?'全服唯一':'个人'),197,y+67,17,pale,'left')
  text(seen?'已遇':ent?'有主':eligibleTale(p,v)?'可寻':'未至',447,y+30,17,seen||ent?muted:eligibleTale(p,v)?jade:pale,'right')
  hit(88,y,383,95,'线索·'+v.name,()=>s.index=k)
 })
 c.save()
 box(553,155,633,126,'#081421','#aa9466');c.clip()
 image(scenes[q.town],553,51,633,356)
 fade(553,155,633,126,['#071827f8','#061723a0','#08192711'])
 text(q.name,579,200,31,gold,'left',true)
 text(cities[q.town]+' · '+(q.legacy?'全服唯一称号「'+q.legacy+'」':'个人机缘'),579,248,20,cream,'left')
 c.restore()
 words(q.story,561,321,617,21,cream,4)
 if(record){
  rule(553,432,633)
  text((mine?'你':record.name)+'  ·  '+q.replies[record.choice].label,566,478,23,jade,'left',true,580)
  words(q.replies[record.choice].result,566,522,599,20,pale,3)
  text((mine?'获得 '+formatCost(q.replies[record.choice].prize):'本服唯一归属  ·  '+record.name)+'    '+stamp(record.created),566,622,18,gold,'left',false,605)
  return
 }
 if(!ok||!here(i)){
  text('线索  ·  '+q.hint,562,468,22,ok?jade:gold,'left',true,605)
  text(ok?'机缘已至，请亲自前去探寻。':'完成线索后，当地会出现发光的信物。',562,523,20,pale,'left')
  const near=s.location===q.town
  btn(657,575,408,68,!ok?'查看任务':near?'走到奇遇处':'前往'+cities[q.town],()=>{
   if(!ok)open('quest')
   else if(near)walk(i)
   else showMap(q.town)
  },ok?'hot':'plain')
  return
 }
 q.replies.forEach((reply,choice)=>{
  const x=557+316*choice
  box(x,450,303,185,'#071c28','#576852')
  text('经验 +'+(q.legacy?260:85),x+152,482,18,pale)
  text(formatCost(reply.prize),x+152,522,20,jade,'center',false,273)
  btn(x+16,554,271,62,reply.label,()=>{
   ask(q.name,reply.label+'\n选择后无法更改，另一种结局将关闭。','作出选择',()=>send('fate',{i,choice}))
  },choice===0?'hot':'on',22)
 })
}
