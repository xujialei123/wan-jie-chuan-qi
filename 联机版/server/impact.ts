import type {Battle} from './battle.ts'
import {Mob,Player,Unit,Pet} from './actors.ts'
import {dist,dir,move} from '../shared/ground.ts'
import {damage,extra} from '../shared/loot.ts'
import {mobs} from '../shared/data.ts'
import {pvpScale} from '../shared/balance.ts'

export function restore(w:Battle,healer:Player,u:Unit,v:number){
 if(!u.hp)return
 const n=Math.max(0,Math.min(u.max-u.hp,Math.round(v)))
 if(!n)return
 u.hp+=n;healer.totals.healed+=n
 if(u instanceof Player&&u!==healer&&u.camp===healer.camp)healer.totals.aided+=n
 if(u.wounds>0){
  const boss=w.mobs.find(e=>e.id===u.woundedBy&&e.hp&&e.alerted)
  const credit=Math.min(n,u.wounds)
  u.wounds-=credit
  if(boss&&u!==healer&&u.camp===healer.camp)w.credit(healer,boss,credit*1.25,true)
 }
 w.text(u,'+'+n,'#83ffbd')
 if(healer.sets[2]>=5&&u.lotusAt<=w.elapsed){
  u.lotusAt=w.elapsed+6;giveShield(w,healer,u,45,4)
  w.fx('bloom',u,'#9ce9fb',79,.53);w.text(u,'护莲','#9ce9fb')
 }
 for(const e of w.mobs)if(e.alerted&&dist(e,healer)<580){
  e.threat(healer,n*.4);e.contributed.add(healer.id)
 }
}
export function giveShield(w:Battle,healer:Player,u:Unit,hp:number,duration=5){
 if(!u.hp)return
 if(hp>u.shield){u.shield=Math.round(hp);u.shielder=healer.id}
 u.ward=Math.max(u.ward,duration)
 w.fx('ward',u,'#9bffdc',55,.46)
 for(const e of w.mobs)if(e.alerted&&dist(u,e)<500)e.contributed.add(healer.id)
}
function evade(w:Battle,t:Unit){
 if(t.immune<=0)return false
 if(t instanceof Player&&t.dash>0){
  t.totals.dodges++;if(t.aff.has(6))t.reflect++
  w.text(t,t.reflect>=2?'照影 · 必暴':'闪避','#9cffff')
 }
 return true
}
function lose(w:Battle,t:Unit,base:number,source:Unit,knock=false,style='',color='#ffac94'){
 let n=Math.max(1,Math.round(base)),taken=Math.min(t.shield,n)
 t.shield-=taken;n-=taken
 const actual=Math.min(t.hp,n)
 if(w.mode==='rift'){
  if(source instanceof Mob&&source.boss){
   if(t.woundedBy!==source.id){t.wounds=0;t.woundedBy=source.id}
   t.wounds+=actual
   if(t instanceof Player&&actual&&t.commandUntil>w.elapsed)w.credit(t,source,actual*.32,true)
   const guard=w.players.get(t.shielder)
   if(taken&&guard&&guard.camp===t.camp)w.credit(guard,source,taken,true)
  }else if(source instanceof Player&&t instanceof Mob&&actual)w.credit(source,t,actual,false)
 }
 if(t instanceof Player){
  t.totals.absorbed+=taken
  const provider=taken?w.players.get(t.shielder):undefined
  if(provider&&provider!==t&&provider.camp===t.camp)provider.totals.guarded+=taken
 }
 if(actual<=0){w.text(t,'格挡','#acfffc');return 0}
 t.hp-=actual;t.flash=.115
 w.text(t,style+actual,color)
 w.fx("spark",t,color,50,.22)
 if(t instanceof Player){
  t.reflect=0
  if(t.hp>0&&t.hp<t.max*.45&&t.sets[0]>=5&&t.rockAt<=w.elapsed){
   t.rockAt=w.elapsed+24
   giveShield(w,t,t,t.max*.13);w.text(t,'不动','#8fefc5')
  }
  if(t.hp>0&&t.hp<t.max*.3&&t.heart<=0&&t.aff.has(5)){
   giveShield(w,t,t,t.max*.15);t.heart=30;w.text(t,'护心','#a9fbff')
  }
  if(t.grace<=0){
   t.grace=.75;t.stun=Math.max(t.stun,knock?.22:.06)
   if(knock){w.ground.move(t,dir(source,t),78);t.swing=undefined}
  }
 }
 if(!t.hp)w.down(t,source)
 return actual
}
export function monsterHurt(w:Battle,e:Mob,t:Unit,power:number,knock=false){
 if(!t.hp||evade(w,t))return
 const defense=t instanceof Player?t.stats.def:12
 const v=power*w.harmScale*100/(100+defense)
 lose(w,t,v,e,knock,'−')
}
export function strike(w:Battle,p:Player,t:Unit,m:number,pet?:Pet,secondary=false,slot=p.skill){
 if(!t.hp||!p.hp||!w.mayStrike(p,t,pet)||evade(w,t))return
 w.contact(p,t)
 const s=p.stats,mob=t instanceof Mob?t:null
 const critical=!pet&&!secondary&&(w.combatRandom()*100<s.crit||p.reflect>=2)
 if(critical)p.reflect=0
 if(p.tonic>0)m*=1.12
 if(t.breakTime>0)m*=1.6
 if(t.mark>0)m*=1.15
 if(!w.versus&&!secondary){
  const mastery=pet?.i===-3?2:pet?.i===-4?(pet.buff>0?1:2):slot
  if(!pet||pet.i!==-2)m*=1+.04*p.profile.skills[mastery]
 }
 if(!secondary){
  if(t.hp===t.max&&p.aff.has(0))m*=1.25
  if(t.stun>0&&p.aff.has(1))m*=1.2
  if([0,1,2,6,7,10,12,14].includes(t.i)&&p.aff.has(8))m*=1.12
 }
 const raw=damage(s,mob?mobs[t.i][1]:t instanceof Player?t.stats.def:12,m,critical,!!mob?.boss)
 const cut=mob&&!pet&&!secondary&&p.cut<=0?extra(s,t.max,mob.boss?.85:mob.kind==='elite'?.5:t.i===3?.3:0):0
 if(cut>0)p.cut=.8
 if(mob){
  mob.contributed.add(p.id);mob.lastHit=w.elapsed;mob.threat(pet||p,raw)
 }
 const scale=!mob&&(w.versus||w.contested)?pvpScale(p.job,w.versus):1
 const done=lose(w,t,(raw+cut)*scale,p,false,(critical?'暴 ':'')+(cut?'斩 ':''),critical?'#ffd558':pet?'#abf7ea':'#fff8df')
 p.totals.damage+=done
 if(!pet&&!secondary&&s.steal&&p.hp){
  const n=Math.floor(Math.min(p.max*.04-p.drain,Math.min(raw,done)*s.steal/100))
  if(n>0){restore(w,p,p,n);p.drain+=n}
 }
 if(!t.hp){
  if(p.aff.has(2))restore(w,p,p,p.max*.03)
  if(p.aff.has(4))p.speed=2
 }
 if(!pet&&!secondary&&done){
  if(mob?.boss&&p.sets[3]>=5&&p.echoAt<=w.elapsed&&(p.cold[1]>0||p.cold[2]>0)){
   p.echoAt=w.elapsed+8
   for(const k of [1,2])p.cold[k]=Math.max(0,p.cold[k]-1.5)
   w.fx('bolt',mob,'#c7b2fc',73,.45);w.text(p,'回雷','#c7b2fc')
  }
  if(t.hp&&p.sets[1]>=5&&p.birdAt<=w.elapsed){
   p.birdAt=w.elapsed+7
   w.fx('blade',p,'#ffad72',87,.45,t);w.text(p,'赤羽','#ffad72')
   strike(w,p,t,.7,undefined,true)
  }
  if(p.aff.has(3)&&p.spirit<=0&&t.hp&&w.combatRandom()<.12){
   p.spirit=2;w.fx('blade',p,'#adfff2',68,.35,t);strike(w,p,t,.5,undefined,true)
  }
  if(p.aff.has(7)&&p.lightning<=0&&w.combatRandom()<.10){
   const next=w.opponents(p).find(e=>e!==t&&dist(e,t)<280)
   if(next){p.lightning=3;w.fx('bolt',t,'#a8baff',50,.32,next);strike(w,p,next,.6,undefined,true)}
  }
 }
}
