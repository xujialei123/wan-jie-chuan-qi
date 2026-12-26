import {c,now,pi,oval,light,gem,path,text,fade,rect,box,cream,gold,red,jade} from './art.ts'
import {s} from './state.ts'
import {clamp,dist} from '../shared/ground.ts'
import type {Visual} from '../shared/protocol.ts'
import {monster,mobWidth} from './sprites.ts'
import {shine,cascade,ring,lineBetween,sigil} from './runes.ts'
import {flash} from './lightfx.ts'
import {flying} from './treasure.ts'
function stroke(color:string,size:number){
 c.lineWidth=size;c.strokeStyle=color;c.stroke()
}
function ribbon(x:number,y:number,alpha:number,r:number,k:number,col:string,angle:number,span:number,width:number){
 c.save();c.translate(x,y);c.scale(1,.58);c.rotate(angle)
 c.globalAlpha*=alpha
 const a=-span*.67+k*span,b=a+span*(1-k*.42)
 for(let i=0;i<3;i++){
  const radius=r-i*5
  c.beginPath();c.arc(0,0,radius,a,b);c.arc(0,0,radius-width*(1-i*.27),b,a,true)
  const g=c.createLinearGradient(r*Math.cos(a),r*Math.sin(a),r*Math.cos(b),r*Math.sin(b))
  g.addColorStop(0,col+'00');g.addColorStop(.8,i===2?'#ffffff':col)
  g.addColorStop(1,col+'00');c.fillStyle=g;c.fill()
 }
 c.beginPath();c.arc(0,0,r+2,a+span*.23,b);stroke(cream,2.4)
 shine(Math.cos(b)*r,Math.sin(b)*r,r*.16,col,k)
 c.restore()
}
function lotus(x:number,y:number,r:number,k:number,col:string){
 c.save();c.translate(x,y);c.globalAlpha*=.82
 for(let i=-3;i<=3;i++){
  c.save();c.rotate(i*(.12+k*.43));c.scale(r/114,r/114)
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(36,-31,10,-67,0,-94)
  c.bezierCurveTo(-10,-67,-36,-31,0,0)
  c.fillStyle=col+'43';c.fill();stroke(col,2.2);c.restore()
 }
 light(0,-29,r*.93,col+'41')
 c.restore()
}
function feedback(f:Visual,k:number,rich:boolean){
 const {type:r,color:col,label}=f,x=f.x,y=f.y*.6
 const v=f.r,dx=f.end.x-x,dy=f.end.y*.6-y,u=1-(1-k)**2
 if(r==='loot'||r==='collect'){flying(f,k,rich);return}
 const angle=Math.atan2(dy,dx)
 c.save()
 c.globalAlpha=Math.min(1,(1-k)*1.78)
 if(r==='text'){
  const crit=label.includes('暴')||label.includes('斩')
  const size=(crit?33:24)*(1+.3*Math.sin(pi*clamp(k/.33,0,1)))
  text(label,x+Math.sin(x+f.y+label.length*3)*20,y-(crit?115:90)-k*94,size,col,'center',true)
  c.restore();return
 }
 if(rich)flash(f,k)
 if(r==='death'&&v>=0){
  c.globalAlpha=1-k;monster(v,x,y+14*k,mobWidth(v)*(1-k*.12),-1,3)
 }
 c.globalCompositeOperation=['heal','ward','bloom','moon','whirl','wave','ring','frost'].includes(r)?'source-over':'lighter'
 if(r==='heal'||r==='ward'||r==='bloom'||r==='spark')c.globalAlpha*=.78
 if(r==='death'||r==='crash'||r==='spark'){
  const crash=r==='crash',big=r==='death'&&v>=7
  shine(x,y-48,Math.sin(pi*k)*(crash||big?90:36),col,k*.8)
  if(rich)cascade(x,y-42,big?37:crash?27:13,big?158:crash?119:58,col,u,big?90:42)
  if(crash)ring(f,44+v*u,col,col+'1a',4)
 }
 if(r==='arc'||r==='whirl'){
  ribbon(x,y-40,1,v*(.66+.38*u),k,col,angle-(r==='whirl'?1.87:.9),r==='whirl'?4.1:2.48,22)
  if(r==='whirl'){
   ribbon(x,y-27,.66,v*(.5+.47*u),k,col,angle+1.23,3.8,16)
   ring(f,v*u,col,col+'17')
   if(rich)cascade(x,y-35,24,v,col,u)
  }
 }
 if(['blade','lance','dodge','warp'].includes(r)){
  const l=Math.max(58,Math.hypot(dx,dy)),w=r==='blade'?42:r==='lance'?21:28
  c.save();c.translate(x,y-43);c.rotate(angle)
  c.globalAlpha*=r==='dodge'?.47:.77
  const length=l*Math.min(1,k*3.3+.33)
  for(let i=0;i<5;i++){
   const h=Math.sin(i*8)*w
   const start=-Math.cos(i)*20
   path([[start,h*.69],[length*.63,h],[length+14,h*.17],[length*.55,h*.33]],'',0,col+'7f')
  }
  path([[-9,0],[length*.62,-6],[length+47,0],[length*.62,6]],'',0,'#fff9e2')
  shine(length,0,22,col,k)
  c.restore()
  if(r==='warp'){sigil(f.end,112*u,col);sigil(f,99*(1-k),col)}
 }
 if(['ice','talisman','lotus','star'].includes(r)){
  c.save();c.translate(x+dx*k,y+dy*k-61-Math.sin(pi*k)*8);c.rotate(angle)
  light(0,0,45,col+'dd');fade(-64,-4,64,8,[col+'00',col])
  if(r==='talisman'){
   c.rotate(k*2*pi);box(-16,-9,32,18,'#ffb53b',gold,2);gem(0,0,5,'#fc5443')
  }else if(r==='lotus')lotus(0,0,24,.6,col)
  else if(r==='star')shine(0,0,24,col,2*k)
  else path([[-32,0],[-8,-11],[23,0],[-8,11]],cream,1.4,col)
  c.restore()
 }
 if(r==='heal'||r==='ward'||r==='bloom'||r==='moon'){
  const radius=Math.min(350,v)
  ring(f,radius*u,col,col+'1b',3)
  if(r!=='ward')sigil(f,radius*(.67+.33*k),col,now)
  if(rich){
   for(let i=0;i<17;i++){
    const a=pi*2*i/17+u,px=x+Math.sin(a)*radius*.83,py=y+Math.cos(a)*radius*.49
    shine(px,py-k*(44+i*4),4+i%9,col,a)
   }
  }
  if((r==='bloom'||r==='heal')&&!label)lotus(x,y,Math.min(153,v*.5)*u,k,col)
  if(r==='moon')ribbon(x,y-84,.75,v*.72,k,col,1,3.84,16)
 }
 if(r==='focus'){sigil(f,v*(1-k*.3),col);light(x,y,v,col+'47',.55)}
 if(['frost','meteor','wave','bolt','ring','glacier','foxfire','nova'].includes(r)){
  const meteor=r==='meteor',l=meteor?.36:0,m=clamp((k-l)/(1-l),0,1)
  if(meteor&&k<l){
   const q=1-k/l
   path([[x-329*q-54,y-572*q-92],[x-329*q,y-572*q]],'#ff8548b9',43)
   light(x-329*q,y-572*q,86,'#ff734be2')
   oval(x-329*q,y-572*q,28,'#fff6b8')
  }
  if(m>0){
   ring(f,v*(.29+m*.7),col,col+'31',4)
   if(r==='nova')ring(f,82,col,'#0000',3)
   if(r==='wave')ring(f,360+450*m,col,col+'17',21)
   if(rich&&(r==='frost'||r==='glacier'||meteor)){
    cascade(x,y,30,v,col,m,72)
    for(let i=0;i<12;i++){
     const a=pi*i/6,l=Math.sin(a)*v*.59,h=Math.cos(a)*v*.35
     const z=Math.sin(pi*m)*(52+i%4*19)
     path([[x+l-13,y+h],[x+l*1.29,y+h-z],[x+l+13,y+h]],col,1.8,col+'8b')
    }
   }
   if(r==='bolt'){
    const tip=dx||dy?[x+dx,y+dy-44]:[x-42,y-375]
    const pts=Array.from({length:10},(_,i)=>[x+(tip[0]-x)*i/9+(i===0?0:Math.sin(k*14+i*18)*22),y+(tip[1]-y)*i/9])
    path(pts,col+'ae',13);path(pts,cream,3.6)
    shine(x,y-14,60,col,k)
   }
   light(x,y,v,col+'58',.55)
  }
 }
 c.restore()
}
export function particles(){
 const rich=s.p!.prefs.fx
 s.fx=s.fx.filter(v=>now-v.born<v.time||(v.type==='loot'&&v.r>=3&&now-v.born<2.1))
 for(const f of s.fx){
  const k=clamp((now-f.born)/f.time,0,1)
  if(k>=1||!rich&&f.type==='spark')continue
  feedback(f,k,rich)
 }
}
