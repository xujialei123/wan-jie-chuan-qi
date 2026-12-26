import {tick as dt,mobs} from '../shared/data.ts'
import {dist,segment,plus,dir,type Pt} from '../shared/ground.ts'
import type {Cast} from '../shared/protocol.ts'
import {Mob,Player,pos,type Unit} from './actors.ts'
import type {Rift} from './rift.ts'
import {monsterHurt} from './impact.ts'

export const makeRite=()=>({
 active:[] as number[],progress:[] as number[],lost:[] as number[],hint:'',
 guards:new Map<number,{at:number,time:number}>(),
 echoes:[] as Pt[][],round:0
})

function begin(w:Rift,e:Mob){
 const state=w.rite,land=w.land,all=land.points.map((_,i)=>i),flags=all.filter(i=>!state.lost.includes(i))
 const pick=flags[state.round++%flags.length]
 state.active=w.zone===1?all:[pick]
 state.progress=all.map(()=>0)
 state.guards.clear()
 state.hint=['吞旌 · 进青圈护旗','泽涌 · 踩亮闸门，在圈内避洪','引魂渡 · 进青灯避魂潮'][w.zone]
 const extra=state.active.map(i=>land.points[i])
 const time=w.zone===1?4:w.zone===2?3.5:3.75
 e.cast={kind:'ritual',from:pos(e),to:extra[0],r:w.zone===0?122:155,t:time,total:time,extra}
}
function defend(w:Rift,e:Mob,c:Cast){
 const state=w.rite
 for(const p of w.players.values()){
  const at=p.hp&&!p.offline?state.active.find(i=>dist(w.land.points[i],p)<=c.r):undefined
  if(at===undefined){state.guards.delete(p.id);continue}
  const prev=state.guards.get(p.id)
  const time=(prev?.at===at?prev.time:0)+dt
  state.guards.set(p.id,{at,time})
 }
 state.active.forEach(at=>{
  if(state.progress[at]>=1)return
  const defenders=[...state.guards].filter(([,v])=>v.at===at)
  state.progress[at]=Math.min(1,Math.max(0,...defenders.map(([,v])=>v.time))/.65)
  if(state.progress[at]===1){
   for(const [id,d] of defenders)if(d.time>=.43)w.credit(w.players.get(id)!,e,e.max*.021,true)
   w.fx('ward',w.land.points[at],'#a0ffcf',c.r,.62)
  }
 })
}
function resolve(w:Rift,e:Mob,c:Cast,power:number){
 const state=w.rite
 const safe=state.active.filter(i=>state.progress[i]===1).map(i=>w.land.points[i])
 const win=safe.length===state.active.length
 const flags=w.zone===0
 if(flags&&!win){
  state.lost.push(state.active[0])
  e.hp=Math.min(e.max,e.hp+Math.round(.04*e.max))
  w.fx('nova',c.to,'#ff815e',315,.8)
  for(const u of w.opponents(e))if(dist(c.to,u)<=315)monsterHurt(w,e,u,power*1.65,true)
  if(state.lost.length>=3){
   w.resetBoss(e,'三旗尽失，饕餮吞火重生')
   return
  }
  w.broadcast('失守一旗  ·  饕餮回复 4% 气血')
 }else if(!flags){
  w.fx('wave',e,w.zone===1?'#83ffe1':'#c3a1ff',530,.86)
  for(const u of w.opponents(e))if(!safe.some(z=>dist(z,u)<=c.r))monsterHurt(w,e,u,power*1.86,true)
  if(!win&&w.zone===1)w.broadcast(safe.length?'水闸独撑，洪流未尽':'双闸失守')
 }
 if(win){
  e.stun=e.breakTime=2.3
  w.text(e,'破绽！','#ffdc78')
  w.fx('crash',e,'#ffe599',144,.6)
  w.broadcast(['军旗尚在','双闸齐开','渡魂灯亮'][w.zone]+'  ·  伤害提升 60%')
 }
 state.active=[];state.progress=[];state.guards.clear();state.hint=''
}
function cast(w:Rift,e:Mob,a:Unit){
 const from=pos(e),half=e.hp<=e.max*.5
 const which=e.cycle++%3
 if(which===2){begin(w,e);return}
 const angle=Math.atan2(a.y-e.y,a.x-e.x)
 const ray=(r:number,length:number)=>plus(e,{x:Math.cos(angle+r),y:Math.sin(angle+r)},length)
 let kind:Cast['kind']='rays',r=54,t=1.18
 let extra:Pt[]
 if(w.zone===0){
  if(which===0){
   extra=[ray(-.51,342),ray(0,356),ray(.51,342)]
   r=88
  }else{
   const n=half?8:6
   extra=Array.from({length:n},(_,i)=>ray(i*2*Math.PI/n,820))
   r=44;t=1.36
  }
 }else if(w.zone===1){
  if(which===0){
   const n=half?2:1
   extra=Array.from({length:n*2+1},(_,i)=>ray((i-n)*.45,860))
   r=47
  }else{
   kind='souls';r=126;t=1.26
   extra=w.opponents(e).filter(x=>x instanceof Player).map(pos)
   extra.push({x:a.x-230,y:a.y+44},{x:a.x+230,y:a.y-44})
  }
 }else{
  if(which===0){
   kind='souls';r=half?159:132;t=1.12
   extra=[...w.rite.echoes[0]||[],...w.opponents(e).filter(u=>u instanceof Player).map(pos)]
   extra=extra.filter((z,i,list)=>i===list.findIndex(x=>dist(z,x)<42))
  }else{
   r=62
   extra=Array.from({length:half?7:5},(_,i)=>ray(i*Math.PI*2/(half?7:5),940))
  }
 }
 if(!extra.length)extra=[pos(a)]
 e.cast={kind,from,to:extra[0],r,t,total:t,extra}
}
export function mythMind(w:Rift,e:Mob){
 e.tick(dt)
 if(e.hp<=0)return
 const [, , speed, reach, , rest, power, , aggro]=mobs[e.i]
 const units=w.opponents(e)
 const nearby=units.filter(a=>dist(a,e)<1040&&!a.offline)
 if(!nearby.length){
  if(e.alerted&&(e.idle+=dt)>12)w.resetBoss(e,'首领脱离交战，战局已重置')
  return
 }
 e.idle=0
 if(e.stun>0)return
 e.tauntTime-=dt
 if(w.frame%60===0)for(const [id,n] of e.aggro)e.aggro.set(id,n*.72)
 const a=e.choose(nearby)!
 if(dist(a,e)<=Math.min(aggro,565))e.alerted=true
 if(!e.alerted)return
 if(w.zone===2&&w.frame%15===0){
  w.rite.echoes.push(nearby.filter(x=>x instanceof Player).map(pos))
  if(w.rite.echoes.length>9)w.rite.echoes.shift()
 }
 const c=e.cast
 if(c){
  if(c.kind==='ritual')defend(w,e,c)
  if((c.t-=dt)>0)return
  e.cast=undefined;e.pose=.36;e.cd=rest*(e.hp<e.max*.24?.72:1)
  if(c.kind==='ritual'){resolve(w,e,c,power);return}
  const rays=c.kind==='rays',zones=c.extra||[c.to],col=['#ff9260','#a0f666','#cd9bfa'][w.zone]
  for(const z of zones)w.fx(rays?'blade':w.zone===2?'foxfire':'glacier',rays?c.from:z,col,c.r,.54,z)
  for(const u of units)if(zones.some(z=>(rays?segment(c.from,z,u):dist(z,u))<=c.r)){
   monsterHurt(w,e,u,power*(rays?1.05:1.28),true)
  }
  return
 }
 e.face=a.x>=e.x?1:-1
 if(e.cd>0){
  if(dist(e,a)>reach*.68&&dist(e,e.home)<455){
   w.ground.move(e,dir(e,a),speed*dt)
   e.moving=true
  }else if(dist(e,e.home)>=455)w.ground.move(e,dir(e,e.home),speed*dt)
  return
 }
 cast(w,e,a)
}
