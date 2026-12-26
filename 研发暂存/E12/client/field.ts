import {c,now,pi,oval,light,gem,path,text,fade,rect,box,cream,gold,red,jade,pale,hit,bar,image,left,top,scale,popup,motes} from './art.ts'
import {s,send,press,tell} from './state.ts'
import {clamp,dist,pillars,chest,type Pt} from '../shared/ground.ts'
import type {Entity,BattleFrame} from '../shared/protocol.ts'
import {monster,mobWidth,adventurer,sprite} from './sprites.ts'
import {shine,cascade,ring,lineBetween,sigil,telegraph} from './runes.ts'
import {groundDrops,rareNotice} from './treasure.ts'
import {provinces,floorArt,layout,type Feature} from '../shared/world.ts'
import {describe} from '../shared/model.ts'
import {canGather} from './atlas.ts'
import {icon} from './art.ts'
import {weather,rune} from './lightfx.ts'
import {particles} from './effects.ts'
import {bannerPoint} from './arena.ts'
import {banners} from '../shared/arena.ts'
import {chooseTarget} from './contest.ts'
import {nameColor} from '../shared/outlaw.ts'
import {riteGround} from './rift.ts'
import {tales} from '../shared/bestiary.ts'

export const boss=(i:number)=>i===7||i>=11
let zoom=1.14,ox=0,oy=0,camTime=0,lastRoom='',leadX=0,leadY=0
function cam(p:Pt,f:BattleFrame,actors:Entity[]){
 const a=left/scale,b=top/scale
 // Keep the focus between the player and a nearby mythic opponent. Ease in
 // without delaying movement input and keep the subject clear of the skill wheel.
 const threat=actors.find(a=>boss(a.i)&&a.hp&&dist(a,p)<800)
 const dx=threat?clamp((threat.x-p.x)*.5,-200,251):0
 const dy=threat?clamp((threat.y-p.y)*.27,-146,128):0
 const k=f.room===lastRoom?1-Math.exp(-7*Math.max(0,now-camTime)):1
 camTime=now;lastRoom=f.room
 leadX+=(dx-leadX)*k;leadY+=(dy-leadY)*k
 zoom=1.1
 ox=clamp(p.x+leadX-640/zoom,Math.min(a/zoom,p.x-253),1920-(1280+a)/zoom+Math.max(0,p.x-1582))
 oy=clamp(p.y*.6+leadY-399/zoom,Math.min(b/zoom,p.y*.6-211),1080-(720+b)/zoom+Math.max(0,p.y*.6-853))
}
function hot(x:number,y:number,w:number,h:number,name:string,fn:()=>void){
 hit((x-ox)*zoom,(y-oy)*zoom,w*zoom,h*zoom,name,fn)
}
function interpolate(f:BattleFrame){
 const k=clamp((now-s.stamp)/.05,0,1)
 return f.actors.map(a=>{
  const b=s.previous?.actors.find(v=>v.id===a.id)
  if(!b||dist(a,b)>143)return a
  return {...a,x:b.x+(a.x-b.x)*k,y:b.y+(a.y-b.y)*k}
 })
}
function marker(a:Entity){
 const v=now*2
 ring(a,a.r+13,'#ffb070','#ff461c21',2)
 c.save();c.translate(a.x,a.y*.6);c.scale(1,.6);c.rotate(v)
 for(let i=0;i<4;i++){
  path([[a.r+24,-6],[a.r+16,0],[a.r+24,6]],cream,1,gold)
  c.rotate(pi/2)
 }
 c.restore()
}
function shadow(a:Entity,p:Entity){
 const x=a.x,y=a.y*.6,r=a.r+12
 oval(x,y,r,'#02151a70','',0,r*.39)
 if(a.lucky&&a.hp){
  ring(a,r+14,'#ffe790','#f9bc4418',2.2)
  if(s.p!.prefs.fx){
   light(x,y-31,r+49,'#ffa12664')
   for(let k=0;k<5;k++){
    const u=(now*.48+k*.2)%1
    shine(x+Math.cos(now*1.7+k*3.7)*(r+19),y-u*98,4+Math.sin(u*Math.PI)*6,'#ffeb97',u)
   }
  }
 }
 if(boss(a.i)&&s.p!.prefs.fx){
  const col=a.hp<a.max*.22?'#ff5257':tales[a.i]?.color||gold
  oval(x,y,r*1.32,'#09141a32','',0,r*.52)
  light(x,y-38,r*1.7,col+(a.cast?'6e':'39'),.81)
  if(a.hp<a.max*.22)rune(12,x,y-60,r*2.9,0,.24+.11*Math.sin(5.5*now))
 }
 if(a===p){
  ring(a,35,jade,'#62f2dc22',2)
  if(a.immune)light(x,y-38,77,'#91ffff88')
 }
 if(a.id===s.frame!.target)marker(a)
 if(s.frame!.mode==='war'&&a.i===-1)ring(a,a.r+9,banners[a.camp-1],banners[a.camp-1]+'25',2.4)
}
function creature(a:Entity,p:Entity,t:number){
 const x=a.x,y=a.y*.6,i=a.i,isHero=i===-1,self=a.id===s.id,friend=a.camp===p.camp
 const big=boss(i),w=isHero?117:i<0?89:mobWidth(i)
 const lift=(a.air?Math.sin(a.air/.38*pi)*53:0)+(a.moving?Math.abs(Math.sin(t*16))*6:Math.sin(t*2.7+a.id)*1.8)
 const b=y-lift+7
 c.save()
 if(!a.hp)c.globalAlpha=.6
 else if(a.flash)c.globalAlpha=.68
 if(isHero){
  if(a.dash&&s.p!.prefs.fx){
   c.save();c.globalAlpha=.27
   const prev=s.previous?.actors.find(v=>v.id===a.id)
   if(prev)adventurer(a,prev.x,prev.y*.6,1,t)
   c.restore()
  }
  adventurer(a,x,y,1.08,t)
 }else monster(i,x,b,w,a.face,a.stun?3:a.charge?2:a.pose||a.cast||i===-4&&a.moving?1:0)
 c.restore()
 if(a.shield){
  oval(x,y-55,53,'#79efff1f','#92ffe4cf',2,66)
  oval(x,y-55,48,'#0000','#acfff885',1.2,62)
  shine(x+36,y-100,11,'#99ffee',t)
 }
 const above=Math.max(42/zoom+oy,y-w*(isHero?1.12:.9)-18)
 if(a.stun&&a.stun>.2)for(let q=0;q<3;q++){
  const g=now*5+q*2*pi/3
  shine(x+23*Math.cos(g),above+23+10*Math.sin(g),9,gold,g)
 }
 const color=a.lucky?'#ffe888':a.crime?nameColor(a.crime):friend?self?gold:jade:big?'#ffd478':'#ffb199'
 if(big&&a.hp&&dist(a,p)<1080){
  if(a.breakTime)popup(x,Math.max(above,oy+128),138,'破 绽',jade,19)
 }else if(!self||!a.hp||a.offline||a.crime){
  if(isHero||a.hp>0){
   const label=(a.lucky?'幸运 · ':'')+(a.open&&!a.safe?'战 · ':'')+a.name+(a.offline?' · 断线':!a.hp?' · 倒地':a.safe?' · 护':a.breakTime?' · 破绽':a.mark?' · 月痕':'')
   popup(x,above-15,Math.min(218,Math.max(95,label.length*19+34)),label,color,isHero||big?18:16)
  }
  if(a.hp>0)bar(x-w*.35,above+1,w*.7,6,a.hp/a.max,friend?'#55bea1':'#c74734')
 }else{
  bar(x-34,above+1,68,6,a.hp/a.max,'#56bea3')
  gem(x,above-11,6,jade)
 }
 if(!friend&&a.hp>0)hot(x-w*.46,y-w*.88,w*.92,w*.93,'目标·'+a.name,()=>chooseTarget(a))
}
function deposits(f:BattleFrame,p:Entity){
 if(!['field','hunt'].includes(f.mode))return
 provinces[f.zone].mines.forEach((v,i)=>{
  if(!canGather(f.zone,i))return
  const d=dist(v,p),near=d<146,col=near?jade:gold,t=describe(v.k)
  const x=v.x,y=v.y*.6
  oval(x,y,31,'#03151a8a',col,1.2,12)
  light(x,y-17,41,col+'98')
  icon(t.icon,x,y-19,23,col)
  shine(x+16,y-36,9+Math.sin(now*3)*3,col,now)
  popup(x,y+20,144,near?'采集 · '+t.name:t.name,col,17)
  hot(x-60,y-52,120,87,'采集·'+t.name,()=>send('gather',{i}))
 })
}
function stone(a:Pt,p:Entity,actors:Entity[]){
 const x=a.x,y=a.y*.6
 c.save()
 if(Math.abs(x-p.x)<86&&a.y>p.y&&a.y-p.y<342)c.globalAlpha=.36
 else if(actors.some(v=>boss(v.i)&&v.hp&&Math.abs(v.x-x)<155&&a.y>v.y&&a.y-v.y<340))c.globalAlpha=.29
 if('art' in a){
  const q=a as Feature,w=[215,140,183,142,163,161,205,149,130][q.art]*q.r/54
  oval(x,y,q.r*1.12,'#00131b61','',0,q.r*.56)
  sprite('wildprops',q.art,x,y+w*.16,w)
 }else{
  oval(x,y,61,'#00131b66','',0,28)
  sprite('props',3,x,y+28,222)
 }
 c.restore()
}
export function landscape(){
 const f=s.frame!,actors=interpolate(f)
 const p=actors.find(a=>a.id===s.id)
 if(!p)return
 const a=left/scale,b=top/scale,t=f.paused?f.elapsed:now
 cam(p,f,actors)
 if(f.mode==='duel'){
  const q=actors.find(a=>a.i===-1&&a.camp!==p.camp)
  if(q){
   zoom=clamp(Math.min(850/(Math.abs(p.x-q.x)||1),356/(.6*Math.abs(p.y-q.y)||1)),.67,1.23)
   ox=clamp((p.x+q.x)/2-640/zoom,0,1920-1280/zoom)
   oy=clamp((p.y+q.y)*.3-399/zoom,0,1080-720/zoom)
  }
 }
 const climate=f.rite?[4,2,3][f.zone]:['field','hunt'].includes(f.mode)?f.zone:f.mode==='war'?4:f.mode==='trial'&&f.zone===1?2:1
 const rich=s.p!.prefs.fx
 if(rich&&!f.paused){
  const impact=s.fx.find(v=>v.type==='crash'&&now-v.born<.23&&dist(v,p)<620)
  if(impact){const k=(now-impact.born)/.23;ox+=Math.sin(18*k)*5*(1-k);oy+=Math.cos(22*k)*4*(1-k)}
 }
 const key=floorArt(f.mode,f.zone)
 image(key,-a,-b,1280+a*2,720+b*2)
 fade(-a,-b,1280+2*a,720+2*b,['#031421aa','#081a24ce','#031421aa'])
 c.save();c.scale(zoom,zoom);c.translate(-ox,-oy)
 image(key,0,0,1920,1080)
 if(ox<0)fade(0,0,95,1080,['#061422ee','#06142200'])
 if(oy<0)fade(0,0,1920,89,['#061422ee','#06142200'],true)
 if(rich){c.save();c.translate(ox,oy);c.scale(1/zoom,1/zoom);weather(climate,ox,oy,t);c.restore()}
 for(const node of f.points)bannerPoint(node,p)
 for(const f of s.frame!.fields)sigil(f,f.r,f.color,t,1)
 for(const a of actors)if(a.cast)telegraph(a.cast)
 if(f.rite)riteGround(f,p)
 for(const a of actors)shadow(a,p)
 if(f.chest){
  const x=chest.x,y=chest.y*.6
  light(x,y-18,62,'#ffcd6582')
  sprite('props',4,x,y,110)
  popup(x,y-96,124,'遗  匣',gold)
  hot(x-61,y-107,122,127,'遗匣',()=>send('pick',{uid:'chest'}))
 }
 deposits(f,p)
 const units=[...actors,...layout(f.mode,f.zone).pillars].sort((a,b)=>a.y-b.y)
 for(const a of units){
  if(a.x<ox-180-aMargin()||a.x>ox+1280/zoom+180+aMargin())continue
  if('camp' in a)creature(a as Entity,p,t)
  else stone(a,p,actors)
 }
 groundDrops(zoom,ox,oy)
 particles()
 c.restore()
 if(rich)weather(climate,ox,oy,t,true)
 fade(-a,-b,1280+2*a,132+b,['#02111b93','#04162300'],true)
 fade(-a,560,1280+2*a,160+b,['#02111b00','#0416238c'],true)
 if(p.hp>0&&p.hp<p.max*.25){
  const q='#9f1213'+(Math.round(98+24*Math.sin(now*6))).toString(16).padStart(2,'0')
  fade(-a,-b,1280+2*a,720+2*b,[q,'#6b041100','#6b041100','#6b041100',q])
 }
 rareNotice()
}
function aMargin(){return left/(scale*zoom)}
