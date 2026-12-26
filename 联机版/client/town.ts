import {badge} from './messages.ts'
import {power} from '../shared/power.ts'
import {c,now,image,fade,box,bar,hit,icon,motes,oval,light,path,text,gem,btn,gold,jade,cream,pale,red,sand,left,top,scale,orb,popup,drawIcon} from './art.ts'
import {s,send,open,type Page} from './state.ts'
import {portrait,adventurer} from './sprites.ts'
import {career,level,realms,expAt,pack,weight} from '../shared/model.ts'
import {jobs} from '../shared/data.ts'
import {clamp} from '../shared/ground.ts'
import {quests,status,focusQuest} from '../shared/economy.ts'
import {trackQuest} from './growth.ts'
import {joystick} from './input.ts'
import {cities,scenes,provinces} from '../shared/world.ts'
export {cities,scenes}
import {hints} from './stories.ts'
import {showMap} from './atlas.ts'
import {weather} from './lightfx.ts'
import {nameColor} from '../shared/outlaw.ts'
import {locals} from './residents.ts'
export function userPanel(inBattle=false){
 const p=s.p!,j=career(p),v=level(p.xp),q=s.hero
 const u=v===60?1:(p.xp-expAt(v))/(expAt(v+1)-expAt(v))
 fade(-left/scale,-top/scale,391+left/scale,123+top/scale,['#031421d9','#031421dd','#0314219a','#03142100'])
 portrait(j,67,61,44,true)
 text(p.name,126,37,25,nameColor(p.counts.crime),'left',true,165)
 text(v+' 级',330,37,19,gold,'right',true,58)
 if(inBattle&&q){
  bar(128,58,200,21,q.hp/q.max,'#c74333')
  text(Math.ceil(q.hp)+' / '+q.max,227,68,17,cream,'center',true)
  if(q.shield)bar(128,82,200,5,q.shield/q.max,'#5adae3')
  else bar(128,82,200,5,u,'#77c5b0')
 }else{
  text(realms[p.rank]+' · '+jobs[j].name,128,67,19,jobs[j].color,'left')
  bar(128,87,198,6,u,'#50c0ac')
 }
 if(!inBattle)text('战力 '+power(p),329,66,18,jade,'right',false,109)
 hit(16,12,317,96,'属性',()=>open('character'))
}
export function track(){
 const p=s.p!,i=focusQuest(p)
 if(i<0)return
 const q=quests[i],v=status(p,i)
 fade(-left/scale,127,339+left/scale,79,['#081d26f2','#0c1e28d6','#081822a0','#04152600'])
 path([[14,134],[14,198]],v.ready?jade:gold,3)
 text('主线 · '+q.name,27,149,20,gold,'left',true,176)
 if(v.ready)text('可领取',281,149,18,jade,'right')
 text(q.goal,31,180,18,cream,'left',false,270)
 hit(10,125,287,85,'任务追踪',trackQuest)
}
export function tag(x:number,y:number,title:string,i:number,go:()=>void){
 const w=title.length*22+57
 box(x-w/2,y-22,w,44,'#071c24e0','#deb573',7)
 icon(i,x-w/2+20,y,20)
 text(title,x+19,y,21,cream,'center',true)
 path([[x-6,y+27],[x,y+34],[x+6,y+27]],gold,2.4)
 hit(x-w/2-9,y-36,w+18,81,title,go)
}
export function talkLine(){
 const msg=s.chats.filter(v=>!s.soc.blocked.includes(v.id)).at(-1),q=msg?'「'+msg.name+'」'+msg.text:'点此聊天，招募同行的道友'
 fade(-left/scale,634,420+left/scale,65,['#03121eda','#081d2aca','#0615218c','#06152100'])
 icon(67,50,665,24);badge(73,641)
 text(q,91,664,18,msg?cream:pale,'left',false,293)
 hit(12,629,386,75,'聊天',()=>open('chat'))
}
function heroTown(){
 const k=clamp((now-s.townStamp)/.085,0,1)
 const list=[...s.town].sort((a,b)=>a.y-b.y)
 for(const h of list){
  const before=s.was.find(a=>a.id===h.id)||h
  const x=(before.x+(h.x-before.x)*k)*2/3,y=(before.y+(h.y-before.y)*k)*.4
  const self=h.id===s.id,sz=.78+y*.00049
  oval(x,y,36*sz,'#28151777','',0,13*sz)
  if(self){
   oval(x,y,37,'#a4ffe245','#b2ffdded',2,14)
   light(x,y-8,58,'#6df5d860',.55)
  }
  adventurer(h,x,y,sz)
  const ty=y-134*sz
  if(h.guild||h.title)popup(x,ty-26,168,h.title||'「'+h.guild+'」',h.title?gold:jade,16)
  popup(x,ty,Math.min(230,h.name.length*21+57),h.name,h.crime?nameColor(h.crime):self?gold:cream,19)
  if(!self)hit(x-44,y-130*sz,88,149*sz,'交谈·'+h.name,()=>{open('people');s.targetId=h.id})
 }
}
function dot(x:number,y:number){
 oval(x,y,8,'#da4328','#ffe59a',1.8);oval(x-1,y-2,3,'#ffb875')
}
export function town(){
 const p=s.p!,place=s.location,key=scenes[place]
 const a=left/scale,b=top/scale
 image(key,-a,-b,1280+a*2,720+b*2)
 fade(-a,-b,1280+2*a,164+b,['#03162595','#04111800'],true)
 fade(-a,544,1280+2*a,176+b,['#02111b00','#041623da'],true)
 if(p.prefs.fx)weather(place)
 hit(0,0,1280,720,'地面',(_,x,y)=>{s.goTo=-1;s.walkEvent=-1;s.tap={x,y,at:now};send('walk',{x:x*1.5,y:y*2.5})})
 if(s.tap&&now-s.tap.at<.5){
  const k=(now-s.tap.at)*2
  c.save();c.globalAlpha=1-k;oval(s.tap.x,s.tap.y,10+28*k,'#afffe140',jade,2,5+14*k);c.restore()
 }
 joystick(false)
 locals()
 heroTown()
 if(p.prefs.fx)weather(place,0,0,now,true)
 hints()
 tag(158,267,'百草堂',74,()=>open('shop'))
 tag(372,228,'器坊',24,()=>open('forge'))
 tag(641,199,provinces[place].service,place===0?74:place===3?76:69,()=>open('townOffer'))
 tag(928,220,'仓库',75,()=>open('bag',1))
 tag(1123,280,'集市',69,()=>open('market'))
 userPanel()
 track()
 fade(435,0,410,85,['#06162500','#071925a8','#031822c7','#071925a8','#06162500'])
 text(cities[place],640,31,32,cream,'center',true)
 hit(496,0,290,90,'地图',()=>showMap(place))
 text('安全区   ·   '+s.town.length+' 人',640,65,17,jade)
 const ribbon:[number,string,Page,number?][]=[[27,'风云榜','ranks'],[73,'宗门','clan'],[23,'驿站','bag',2],[31,'设置','settings']]
 ribbon.forEach(([i,name,page,t],j)=>orb(926+j*94,49,29,i,name,()=>open(page,t)))
 if(Object.keys(p.mail).length)dot(1135,25)
 const us=pack(p)
 if(us.slow)popup(641,550,223,'负重过高 · 移速降低',red)
 orb(464,638,37,71,'山海图',()=>showMap(place))
 const dock:[number,string,Page][]=[[64,'任务','quest'],[68,'修炼','training'],[65,'包裹','bag'],[66,s.party?'队伍':'组队','people']]
 dock.forEach(([i,name,page],j)=>orb(576+106*j,638,37,i,name,page==='quest'?trackQuest:()=>open(page)))
 if(quests.some((_,i)=>status(p,i).ready))dot(601,614)
 if(s.party)popup(886,568,158,'队伍 '+s.party.ids.length+' / 4',jade,18)
 talkLine();badge(926,614)
 light(1127,636,145,'#ffad4e4c',.48)
 btn(1001,600,236,85,s.party?'组队秘境':'秘境试炼',()=>open('trials'),'hot',30)
}
