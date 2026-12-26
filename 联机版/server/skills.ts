import {Player,Mob,Pet,pos,type Unit,type Swing} from './actors.ts'
import {strike,giveShield,restore} from './impact.ts'
import type {Battle} from './battle.ts'
import {jobs,tick as dt} from '../shared/data.ts'
import {dir,move,dist,unit,plus,segment,clear,seek} from '../shared/ground.ts'
import {take} from '../shared/model.ts'

function stun(t:Unit,d:number){
 if(t instanceof Mob&&!t.boss){
   t.stun=t.kind==='elite'?d*.52:d;t.cast=undefined;t.charge=0
 }else if(t instanceof Player&&t.immune<=0&&t.controlGuard<=0&&t.hp){
   t.stun=Math.max(t.stun,Math.min(.42,d));t.controlGuard=t.grace=1.6;t.swing=undefined
 }
}
function begin(w:Battle,p:Player,k:number){
 const {clear}=w.ground
 if(!p.hp||p.cold[k]>0||p.stun>0||p.saveTime>0)return false
 const j=jobs[p.job],t=w.target(p)
 if(k===4){
  if(w.versus){w.note(p,'竞技场内禁用丹药');return true}
  if(!p.profile.bag.pot||p.hp>=p.max){w.note(p,p.hp>=p.max?'气血已满':'回春丹已用尽');return true}
  const a=w.store.mutate(p.id,'potion:'+w.id+':'+w.frame,'使用丹药',s=>take(s,'pot',1,true))
  w.sync(p,a);p.cold[4]=8;restore(w,p,p,p.max*.35);w.fx('heal',p,'#99ffc9',64,.6)
  return true
 }
 if(k===3){
  p.force=p.move.x||p.move.y?unit(p.move.x,p.move.y):{x:p.face,y:0}
  p.dash=.215;p.immune=.29;p.cold[k]=2.15;p.recover=.23;p.swing=undefined;p.pose=0
  w.fx('dodge',p,j.color,85,.28,plus(p,p.force,150));return true
 }
 if(p.recover>0||p.swing)return false
 const self=k===2&&![1,5].includes(p.job)||k===1&&[3,5].includes(p.job)
 if(!self&&(!t||dist(p,t)>(k===0?p.reach+t.r:p.job===0?365:p.job===4?345:540))){
  w.hint(p,'靠近目标再出招');return true
 }
 if(!self&&t&&!clear(p,t)&&!(k>0&&[1,2,6].includes(p.job))){w.hint(p,'前方有阻挡');return true}
 const aim=t?dir(p,t):{x:p.face,y:0}
 if(aim.x)p.face=Math.sign(aim.x)
 const wind=k===0?.125:k===2&&p.job===1?.44:.205
 p.swing={slot:k,aim,point:pos(self?p:t!),target:t,t:wind}
 p.skill=k
 p.cold[k]=j.cd[k]*(k===0?1/(1+p.stats.speed/100):1-p.stats.cdr/100)
 p.recover=wind+(k?.235:.17)
 if(k&&p.job===1)w.fx('focus',p.swing.point,j.color,k===2?218:146,wind)
 return true
}
function resolve(w:Battle,p:Player,f:Swing){
 const {clear,move}=w.ground
 const j=p.job,k=f.slot,t=f.target,c=jobs[j].color,x=f.point
 p.pose=.24
 const targets=w.opponents(p)
 const radial=(r:number,center=x)=>targets.filter(t=>dist(t,center)<r+t.r)
 if(k===0){
  if(j===0||j===4){
   w.fx(j===4?'lance':'arc',p,c,p.reach,.3,plus(p,f.aim,p.reach))
   for(const e of radial(p.reach,p)){
    const u=dir(p,e)
    if(clear(p,e)&&u.x*f.aim.x+u.y*f.aim.y>(j===4?.4:-.13))strike(w,p,e,j===4?1.09:1)
   }
  }else if(t?.hp&&dist(p,t)<=p.reach+t.r&&clear(p,t)){
   w.fx(['','ice','talisman','lotus','','star','star'][j],p,c,0,.24,t)
   strike(w,p,t,j===3?.9:1)
  }
  return
 }
 if(j===0){
  const a=pos(p)
  if(k===1)move(p,f.aim,Math.max(0,Math.min(295,dist(p,x)-34)),false)
  w.fx(k===1?'blade':'whirl',a,c,k===2?205:140,.35,k===1?p:plus(p,f.aim,205))
  for(const e of targets){
   if(!clear(p,e))continue
   if(k===1&&segment(a,p,e)<92+e.r)strike(w,p,e,1.9)
   if(k===2&&dist(p,e)<205+e.r){
    strike(w,p,e,e.hp/e.max<.32?4.5:2.9)
    if(e.hp&&!(e instanceof Mob&&e.boss)&&e.immune<=0){move(e,dir(p,e),65);e.air=.38;stun(e,.58)}
   }
  }
 }else if(j===1){
  const r=k===1?150:225
  w.fx(k===1?'frost':'meteor',x,k===1?c:'#ff9951',r,.62)
  const struck=radial(r)
  for(const e of struck){strike(w,p,e,k===1?1.72:4.15);if(k===1&&e.immune<=0)stun(e,1.45)}
  if(k===1&&struck.some(e=>e instanceof Mob&&!e.returning&&e.immune<=0)){
   giveShield(w,p,p,29,3.2);w.text(p,'寒衣','#a6ecff')
  }
 }else if(j===2){
  if(k===1){
   w.fields.push({...x,r:180,owner:p,camp:p.camp,color:'#ffd277',time:4,next:0})
   if(dist(x,p)<180){giveShield(w,p,p,40,4);w.text(p,'符护','#ffd277')}
  }
  else{p.companion=new Pet(w.nextId(),p,-3);w.fx('bloom',p,c,130,.72,p,'spirit')}
 }else if(j===3){
  w.fx(k===1?'heal':'bloom',p,c,350,.71)
  for(const a of w.friends(p))if(dist(a,p)<=350){
   const more=(1+p.stats.heal/100)*(w.versus?.72:1)*(1+.04*(w.versus?0:p.profile.skills[k]))
   if(k===1)restore(w,p,a,(p===a?78:120)*more)
   else giveShield(w,p,a,(p===a?70:100)*more)
  }
  if(k===2)for(const e of radial(350,p))strike(w,p,e,2.7)
 }else if(j===4){
  if(k===1){
   const end=plus(p,f.aim,350)
   w.fx('lance',p,c,335,.3,end)
   for(const e of targets)if(segment(p,end,e)<60+e.r&&clear(p,e)){
    strike(w,p,e,2.25)
    if(e instanceof Mob){e.taunt=p.id;e.tauntTime=3.5}
    else if(e.immune<=0)stun(e,.22)
   }
  }else{
   w.fx('whirl',p,'#ffb964',236,.47,p,'guard')
   for(const a of w.friends(p))if(dist(a,p)<=300)giveShield(w,p,a,w.versus?54:92,4)
   for(const e of radial(236,p))if(clear(p,e)){
    strike(w,p,e,2.2);if(!(e instanceof Mob&&e.boss)&&e.immune<=0)move(e,dir(p,e),85)
   }
  }
 }else if(j===5){
  if(k===1){
   if(!p.companion?.hp)p.companion=new Pet(w.nextId(),p,-4)
   else restore(w,p,p.companion,165)
   p.companion.buff=4;w.fx('bloom',p.companion,c,100,.55,p.companion,'pet')
  }else{
   w.fx('moon',x,c,170,.55)
   for(const e of radial(170))if(e.immune<=0){e.mark=4;strike(w,p,e,1.88)}
   if(p.companion?.hp&&t?.hp){
    const pet=p.companion
    move(pet,dir(pet,t),Math.min(425,Math.max(0,dist(pet,t)-55)),false)
    if(dist(pet,t)<130&&clear(pet,t))strike(w,p,t,1.45,pet)
   }
  }
 }else if(j===6){
  if(k===1){
   w.fx('moon',x,c,202,.73,x,'clock')
   for(const e of radial(202)){strike(w,p,e,e instanceof Mob&&e.boss?3.5:2.45);if(e.immune<=0)stun(e,1.75)}
  }else{
   const a=p.past[0]
   if(a){
    w.fx('warp',p,c,118,.57,a);p.x=a.x;p.y=a.y
    restore(w,p,p,Math.max(0,a.hp-p.hp)*.68)
   }
   p.immune=.6;w.fx('ring',p,c,186,.43)
   for(const e of radial(186,p))strike(w,p,e,1.65)
  }
 }
}
function companion(w:Battle,a:Pet,p:Player){
 const {clear,move,seek}=w.ground
 a.tick(dt)
 if((a.life-=dt)<=0||!a.hp){p.companion=undefined;return}
 a.buff-=dt
 const target=w.target(p),d=dist(a,p)
 const directed=!w.wild||p.commandUntil>w.elapsed
 const t=directed&&target&&w.mayStrike(p,target,a)&&d<430&&(target instanceof Mob?target.alerted:true)?target:p
 const range=t===p?106:a.i===-3?285:104
 if(dist(a,t)>range||!clear(a,t)){
  const u=seek(a,t)
  move(a,u,dt*(d>440?385:245));a.moving=true;if(u.x)a.face=Math.sign(u.x)
 }else if(t!==p&&a.cd<=0){
  a.face=t.x>a.x?1:-1;a.cd=.86;a.pose=.25;w.fx(a.i===-3?'lotus':'arc',a,'#9affdc',97,.26,t)
  strike(w,p,t,a.i===-3?.95:a.i===-2?.84:a.buff>0?1.28:.72,a)
 }else if(t===p&&d<80)move(a,dir(p,a),dt*115)
}
export function play(w:Battle,p:Player){
 const {move}=w.ground
 p.tick(dt)
 if(!p.hp)return
 if(w.elapsed-p.inputAt>.62){p.held=false;p.move={x:0,y:0}}
 if(p.saveTime>0){
  const t=w.players.get(p.saveTarget)
  if(!t||t.hp||dist(p,t)>145||p.stun>0||p.move.x||p.move.y||p.offline){p.cancel();return}
  if((p.saveTime-=dt)<=0){w.revive(t);p.totals.rescues++;p.cancel()}
  return
 }
 if(w.frame%6===0&&p.job===6){p.past.push({...pos(p),hp:p.hp});if(p.past.length>31)p.past.shift()}
 if(p.until>w.elapsed){
  if(begin(w,p,p.pending))p.until=0
 }else if(p.held)begin(w,p,0)
 if(p.dash>0){
  move(p,p.force,730*dt,false);p.dash-=dt
 }else if(p.stun<=0&&(p.move.x||p.move.y)){
  move(p,p.move,p.dashSpeed*dt*(p.swing?.46:1))
  p.moving=true
  if(!p.swing&&p.pose<=0&&p.move.x)p.face=Math.sign(p.move.x)
 }
 if(p.swing&&(p.swing.t-=dt)<=0){resolve(w,p,p.swing);p.swing=undefined}
 if(p.companion&&!p.offline)companion(w,p.companion,p)
}
