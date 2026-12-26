import {signed,comparison} from '../shared/power.ts'
import {s,open,close,item,ask,tell} from './state.ts'
import {c,now,image,text,btn,icon,hit,box,bar,tile,overlay,fade,gold,cream,pale,muted,red,jade,light,rule,words,gem,oval,drawIcon} from './art.ts'
import {lineV,money,costLine} from './common.ts'
import {describe,statBlock,gkey,pieces,amount,fit,stacks,type Thing,type Profile} from '../shared/model.ts'
import {regalia,group,crest,changes} from '../shared/sets.ts'
import {recipes,setRecipes,formatCost} from '../shared/economy.ts'
import {quality,colors,line,slots} from '../shared/loot.ts'

export function setPage(t?:Thing){
 const i=group(t?.gear),counts=pieces(s.p!.equipped)
 const index=i>=0?i:counts.indexOf(Math.max(...counts))
 open('sets',index)
 if(i>=0)s.index=regalia[i].items.indexOf(t!.gear!.id)
}
export function changeWear(p:Profile,slot:number,k?:string){
 const next=[...p.equipped]
 next[slot]=k||null
 const was=pieces(p.equipped),to=pieces(next)
 const {lost,gained}=changes(was,to)
 const action=()=>k?item('equip',{k}):item('unequip',{slot})
 if(lost.length){
  const body=['战力变化 '+signed(comparison(p,next).delta),'失去 '+lost.join('、'),gained.length?'获得 '+gained.join('、'):'换装会使当前套装效果失效。']
  ask(k?'更换套装':'卸下套装',body.join('\n'),'确认更换',action)
 }else action()
}
export function setLine(t:Thing,x:number,y:number,w:number){
 const i=group(t.gear)
 if(i<0)return
 const p=s.p!,set=regalia[i],n=pieces(p.equipped)[i]
 const next=[...p.equipped];next[t.gear!.slot]=t.key
 const after=pieces(next)[i]
 text(set.name+'  '+n+(after===n?'':' → '+after)+' / 5',x,y,19,set.color,'left',true,w-100)
 text('看套装  ›',x+w,y,18,gold,'right',true,90)
 hit(x,y-20,w,40,'查看套装',()=>setPage(t))
}
const hasPiece=(p:Profile,id:number)=>Object.keys(p.bag).filter(k=>{const t=describe(k);return t.q>=2&&t.gear?.id===id})
 .sort((a,b)=>describe(b).q-describe(a).q||describe(b).upgrade-describe(a).upgrade)
function findInBag(k:string){
 const index=stacks(s.p!.bag).findIndex(v=>v.k===k)
 if(index<0)return tell('物品已变化')
 open('bag');s.key=k;s.off=Math.floor(index/25);s.index=index%25
}
export function setHall(){
 const p=s.p!,set=regalia[s.tab],counts=pieces(p.equipped),i=s.tab,n=counts[i]
 const col=set.color
 overlay('四 象 灵 装',()=>open('bag'),'高级、极品与神话可混穿')
 money(769,83,p.gold,105)
 btn(928,55,178,55,'返回包裹',()=>open('bag'))
 regalia.forEach((v,j)=>{
  const x=86+279*j,active=i===j
  box(x,150,266,72,active?'#204040':'#0a1f2c',active?v.color:'#556566',9)
  icon(crest(j),x+38,187,27,v.color)
  text(v.name,x+82,185,23,active?cream:pale,'left',true)
  text(counts[j]+' / 5',x+239,186,20,counts[j]>=2?v.color:muted,'right',true)
  hit(x,150,266,72,'套装·'+v.name,()=>{s.tab=j;s.index=0})
 })
 lineV(657,233,419)
 const id=set.items[s.index],ri=setRecipes[id],recipe=recipes[ri]
 const worn=p.equipped[Math.floor(id/2)]
 const equipped=worn&&describe(worn).q>=2&&describe(worn).gear?.id===id?worn:''
 const bag=hasPiece(p,id)[0],k=equipped||bag||recipe.output,t=describe(k)
 set.items.forEach((gid,j)=>{
  const x=92+110*j,y=264,key=p.equipped[Math.floor(gid/2)],on=key&&describe(key).q>=2&&describe(key).gear?.id===gid
  const stored=hasPiece(p,gid)[0]
  tile(on?key!:stored||recipes[setRecipes[gid]].output,x,y,83,0,s.index===j)
  text(on?'已穿戴':stored?'在包裹':'未穿戴',x+42,y+107,18,on?jade:stored?gold:muted)
  hit(x-5,y-7,97,135,'套件·'+slots[Math.floor(gid/2)],()=>s.index=j)
 })
 rule(89,402,535)
 text(t.name,94,435,26,colors[t.q],'left',true,166)
 text(quality[t.q]+' · '+t.kind+'    '+line(t.gear!.stat),622,436,19,pale,'right',false,345)
 text('获取  ·  '+(t.q===4&&[4,14,16].includes(id)?['饕餮','相柳','幽冥鬼王'][[4,14,16].indexOf(id)]+'掉落，器坊可合成神话同款':'精英与首领随机掉落，也可定向锻造高级装备'),94,478,19,cream,'left',false,526)
 const enough=costLine(recipe.cost,94,529,534)&&fit(p,recipe.output)>0
 if(s.frame){
  text('战斗中可浏览套装，回城后再调整装备。',95,614,20,pale,'left')
 }else{
  btn(92,581,248,62,bag?'包裹中查看':equipped?'已穿戴':'查看器坊',()=>bag?findInBag(bag):open('forge'),bag?'on':equipped?'dim':'plain',22)
  btn(355,581,266,62,enough?'锻造高级套件':'材料或空间不足',()=>ask('锻造 · '+describe(recipe.output).name,formatCost(recipe.cost)+'\n获得高级品质套件，保留当前装备。','确认锻造',()=>item('craft',{i:ri})),enough?'hot':'dim',22)
 }
 light(774,327,119,col+'58')
 icon(crest(i),774,325,73,col)
 text(set.role,883,272,24,col,'left',true,302)
 words(set.lore,881,320,302,19,pale,3)
 rule(694,416,480)
 set.tiers.forEach(({title,detail,n:need},j)=>{
  const y=451+j*61,active=n>=need,color=active?col:muted
  gem(701,y,active?7:4,color)
  text(need+'件 · '+title,722,y,21,color,'left',true)
  if(j<2)text(detail,855,y,20,active?cream:pale,'left',false,321)
  else{
   text(active?'已激活':'还差 '+(need-n)+' 件',1170,y,18,color,'right')
   words(detail,722,y+38,459,19,active?cream:pale,2)
  }
 })
}
