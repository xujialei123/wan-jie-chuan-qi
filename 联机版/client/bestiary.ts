import {c,now,text,btn,hit,box,tile,overlay,fade,gold,cream,pale,jade,light,rule,words,gem} from './art.ts'
import {s,open,send} from './state.ts'
import {bust,deity} from './sprites.ts'
import {showMap} from './atlas.ts'
import {mythOrder,entry} from '../shared/bestiary.ts'
import {provinces,cities} from '../shared/world.ts'
import {describe} from '../shared/model.ts'

export function bestiary(){
 const e=entry(mythOrder[s.index]),q=provinces[e.zone]
 const trial=s.detail==='trial',here=s.location===e.zone
 const back=()=>trial?open('trials'):showMap(e.zone)
 overlay('首 领 图 鉴',back,'山海异闻     ·     记录各地现世的妖兽与魔将')
 btn(932,56,169,53,trial?'返回秘境':'山海图',back)
 const x=86,y=159,w=472
 c.save();box(x,y,w,w,'#0e2429',e.color);c.clip();deity(e.i,x,y,w)
 fade(x,y,w,w,['#030f1a22','#07132000','#07132000','#07132088','#010c16f7'],true)
 text(e.epithet,x+31,y+w-154,20,e.color,'left',true)
 text(e.name,x+29,y+w-103,43,cream,'left',true)
 text('亲历讨伐   '+(s.p!.counts['mob'+e.i]||0)+' 次',x+30,y+w-43,21,gold,'left')
 text('野外气血   '+e.stats.hp,x+w-24,y+w-43,19,pale,'right')
 c.restore()
 const start=649
 mythOrder.forEach((v,i)=>{
  const u=start+i*119,sel=v===e.i
  if(sel){light(u,200,58,e.color+'77');gem(u,249,6,e.color)}
  bust(v,u,199,sel?41:32)
  hit(u-53,146,106,108,'图鉴·'+entry(v).name,()=>s.index=i)
 })
 text(cities[e.zone]+'  ·  '+q.name,605,286,23,gold,'left',true)
 text('重现约 150 秒',1184,286,18,pale,'right')
 words(e.bio,605,327,562,20,cream,2)
 rule(602,387,585)
 text(e.style,605,418,23,e.color,'left',true)
 words(e.wind+' '+e.reply,605,459,575,20,pale,3)
 tile(e.mat,607,566,63,1)
 tile('seal',681,566,63,2)
 text(describe(e.mat).name+'与天书残页',764,581,19,cream,'left')
 text('极品独立判定  '+e.q+'%',764,614,18,gold,'left')
 if(trial)btn(960,568,221,61,'选择秘境',back,'hot')
 else btn(958,568,224,61,here?'出城 · '+q.name:'查看路线',()=>here?send('roam',{zone:e.zone}):showMap(e.zone),'hot')
}
