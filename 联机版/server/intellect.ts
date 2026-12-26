import type {Battle} from './battle.ts'
import {Mob,pos} from './actors.ts'
import {mobs,tick as dt} from '../shared/data.ts'
import {clear,dir,move,plus,dist,seek,pillars,segment} from '../shared/ground.ts'
import {monsterHurt} from './impact.ts'
import type {Cast} from '../shared/protocol.ts'

export function mind(w:Battle,e:Mob){
 const {clear,move,seek,pillars}=w.ground
 e.tick(dt)
 if(e.stun>0||e.hp<=0)return
 const [, , speed, reach, wind, rest, power, , aggro]=mobs[e.i]
 const boss=e.boss,rage=boss&&e.hp/e.max<.22,half=e.hp/e.max<=.5
 const victims=w.opponents(e)
 if(!victims.length)return
 e.tauntTime-=dt
 if(w.frame%60===0)for(const [id,n] of e.aggro)e.aggro.set(id,n*.74)
 const a=e.choose(victims)!
 const d=dist(e,a)
 if(d<(w.mode==='field'?Math.min(aggro,535):aggro)||w.mode==='trial'&&(w.elapsed>32||w.phase===2))e.alerted=true
 if(w.mode==='field'&&(e.returning||dist(e,e.home)>(boss?870:650)||d>850&&e.alerted)){
  e.returning=true;e.alerted=false;e.aggro.clear();e.cast=undefined;e.charge=0
  e.contributed.clear();e.hp=e.max
  if(dist(e,e.home)<12)e.returning=false
  else {e.moving=true;move(e,seek(e,e.home),dt*276)}
  return
 }
 if(!e.alerted)return
 if(e.charge>0){
  const n=Math.min(e.charge,dt*(boss?835:615)),ok=move(e,e.direction,n,false)
  e.charge-=n;e.moving=true
  for(const t of victims)if(!e.hitSet.has(t.id)&&dist(e,t)<e.r+t.r+14){
   monsterHurt(w,e,t,power*(boss?1.65:1),true);e.hitSet.add(t.id)
  }
  if(!ok||e.charge<=0){
   if(!ok&&pillars.some(p=>dist(p,e)<p.r+e.r+8)){
    e.stun=e.breakTime=boss?2.35:1.35
    w.fx('crash',e,'#ffe599',144,.6)
    w.text(e,'破绽！','#ffdc78')
    if(boss){w.crashes++;w.broadcast(w.mode==='field'?'撞击掩体  ·  伤害提升 60%':'撞柱眩晕  ·  伤害提升 60%')}
   }
   e.charge=0;e.cd=.78
  }
  return
 }
 const c=e.cast
 if(c){
  if((c.t-=dt)>0)return
  e.cast=undefined;e.pose=.29;e.cd=rest*(rage?.55:1)
  if(c.kind==='rush'){e.charge=dist(e,c.to);e.direction=dir(e,c.to);e.hitSet.clear();return}
  const line=c.kind==='line',spell=c.kind==='sky'||c.kind==='frost'
  const tide=c.kind==='tide',nova=c.kind==='nova'
  const zones=c.extra||[c.to]
  const kind=line?'blade':tide?'wave':nova?'nova':c.kind==='frost'?(e.i===12?'foxfire':'glacier'):spell?'bolt':'ring'
  const color=kind==='foxfire'?'#ff88cb':kind==='glacier'||tide||nova&&e.i===14?'#85eeff':'#ff845f'
  for(const z of zones)w.fx(kind,line?c.from:z,color,c.r,spell||tide||nova?.64:.48,z,e.i===14?'ice':'')
  for(const t of victims){
   const hit=tide?dist(c.to,t)>c.r:nova?dist(c.from,t)>82&&dist(c.from,t)<=c.r:line?segment(c.from,c.to,t)<=c.r+t.r*.4:zones.some(z=>dist(z,t)<=c.r+t.r*.4)
   if(hit&&(spell||tide||nova||clear(c.from,t)))monsterHurt(w,e,t,power*(spell&&boss?1.3:tide?1.55:1),e.i===5||e.i===3||boss)
  }
  if(tide){e.breakTime=e.stun=1.6;w.broadcast('逆鳞暴露  ·  乘潮追击')}
  return
 }
 let kind:Cast['kind']='claw',time=wind,range=reach*.81
 if(e.i===1||e.i===7&&e.cycle%(half?3:2)===0||e.i===13&&e.cycle%3===0){kind='rush';range=e.r+22;if(boss)time=1.05}
 else if(e.i===2||e.i===8||e.i===11&&e.cycle%3===1){kind='line';range=boss?74:36;if(boss)time=.95}
 else if(e.i===11&&e.cycle%3===2){kind='tide';time=half?1.64:1.95;range=half?136:160}
 else if(e.i===14&&e.cycle%2===1||e.i===13&&e.cycle%3===2){kind='nova';time=1.1;range=360}
 else if(e.i===4||e.i===6||e.i===9||e.i===7&&half&&e.cycle%3===2||e.i===11||e.i===12||e.i===14){
  kind=e.i>=9?'frost':'sky';range=boss?127:95;if(boss)time=1.06
 }
 const ready=!!(boss&&kind!=='claw'||d<=reach&&(kind==='sky'||kind==='frost'||clear(e,a)))
 if(!ready||e.cd>0&&d>reach*.74){
  move(e,seek(e,a),speed*dt*(rage?1.28:1));e.moving=true
  for(const m of w.mobs)if(e!==m&&m.hp&&dist(e,m)<e.r+m.r+5&&!m.charge)move(e,dir(m,e),1.85)
 }
 e.face=a.x>e.x?1:-1
 if(e.cd>0||!ready)return
 const from=pos(e),u=dir(e,a)
 let to=kind==='rush'||kind==='line'?plus(e,u,boss?700:reach+70):kind==='claw'?plus(e,u,reach*.47):pos(a)
 if(kind==='tide'){
  const shifted={x:a.x,y:a.y,r:a.r}
  move(shifted,dir(a,{x:960,y:910}),half?258:210)
  to=pos(shifted)
  w.broadcast('潮汐将至  ·  进入青色潮眼')
 }else if(kind==='nova'){
  to=from;w.broadcast('环形震荡  ·  贴身或远离')
 }else if(boss&&kind==='sky')w.broadcast('天雷越柱  ·  离开红圈')
 const warning:Cast={kind,from,to,r:range,t:time,total:time}
 if(kind==='frost'&&boss&&(half||e.i===12))warning.extra=[to,{x:to.x-225,y:to.y+40},{x:to.x+225,y:to.y-40}]
 e.cast=warning;e.cycle++
}
