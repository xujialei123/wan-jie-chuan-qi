import {s,open,close,item,ask,tell,tab} from './state.ts'
import {c,now,image,text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words,gem} from './art.ts'
import {tabs,lineV,section} from './common.ts'
import {career} from '../shared/model.ts'
import {canInherit,legacies} from '../shared/legacy.ts'
import {jobs} from '../shared/data.ts'
import {portrait,full} from './sprites.ts'
export function inheritance(){
 const p=s.p!,base=p.job,cur=career(p)
 const i=s.tab+4,j=jobs[i],q=legacies[s.tab]
 const owns=!!p.counts['class'+i],ready=canInherit(p,i)
 overlay('职 业 传 承',()=>open('training'),'保留原职、装备与研习进度，在城中可以自由切换')
 lineV(497)
 c.save()
 box(86,150,382,499,'#0b202e','#ba9e6d',12);c.clip()
 image(['fort','spring','summit'][s.tab],-175,144,936,528)
 fade(85,148,384,507,['#08192766','#08192729','#081927cc'],true)
 light(278,431,263,j.color+'76')
 full(i,275,614,456)
 fade(85,533,383,124,['#0d222800','#061621fd'],true)
 text(j.name+'  ·  '+q.tag,277,612,26,cream,'center',true)
 c.restore()
 tabs(jobs.slice(4).map(v=>v.name),538,154,651)
 text(j.title,553,250,27,j.color,'left',true)
 text(j.role,1154,251,20,pale,'right')
 words(q.story,553,297,614,20,pale,3)
 j.skills.forEach((v,a)=>{
  const x=584+a*205
  icon(j.icons[a],x,404,26)
  text(v,x+48,404,22,cream,'left',true)
 })
 rule(527,454,646)
 q.conditions.forEach(([k,n,desc],a)=>{
  const done=(p.counts[k]||0)>=n
  gem(552,481+32*a,4,done?jade:gold)
  text(desc,573,481+32*a,19,done?cream:pale,'left',false,393)
  text(done?'已达成':(p.counts[k]||0)+' / '+n,1156,481+32*a,19,done?jade:gold,'right')
 })
 const form=(v:number)=>ask('切换至'+jobs[v].name,'保留装备和技能研习层数，可随时回城换回。','切换职业',()=>item('form',{i:v}))
 if(cur!==base)btn(550,582,253,66,'回归'+jobs[base].name,()=>form(base))
 else text('原职  ·  '+jobs[base].name,659,615,22,jade)
 btn(835,582,340,66,cur===i?'当前职业':owns?'切换至'+j.name:ready?'接受传承':'条件未达成',()=>form(i),cur===i||!ready&&!owns?'dim':'hot')
}
