import {c,pi,picture,now,left,scale,top,oval,light,path} from './art.ts'
import type {Visual} from '../shared/protocol.ts'
import {clamp} from '../shared/ground.ts'

// Atlas painted on black. Each row has its own vertical crop and clear margin.
const rows=[0,303,603,909,1219]
export function rune(i:number,x:number,y:number,width:number,angle=0,alpha=.72,aspect=1){
 const atlas=picture('spells')
 if(!atlas||width<1||alpha<=0)return
 const j=i>>2,sw=atlas.width/4,sy=rows[j]*atlas.height/1254,sh=(rows[j+1]-rows[j])*atlas.height/1254
 c.save();c.translate(x,y);c.scale(1,aspect);c.rotate(angle)
 c.globalCompositeOperation='lighter'
 c.globalAlpha*=Math.min(1,alpha)
 c.drawImage(atlas,i%4*sw+3,sy+3,sw-6,sh-6,-width/2,-width/2,width,width)
 c.restore()
}
const projectiles:Record<string,number>={ice:1,talisman:2,lotus:3,star:6}
export function flash(f:Visual,k:number){
 const {x,type:r,r:v,label}=f,y=f.y*.6,dx=f.end.x-x,dy=f.end.y*.6-y
 const a=Math.atan2(dy,dx),u=1-(1-k)**3,t=Math.sin(pi*k)
 if(r in projectiles){
  const n=projectiles[r]
  rune(n,x+dx*k,y+dy*k-61-Math.sin(pi*k)*8,56+t*26,n===1?a-2.42:n===2?a+1.23:n===6?4*k:0,.74)
 }else if(r==='arc'||r==='whirl'){
  if(label==='guard')rune(12,x,y-80,218*u,0,.49)
  else if(r==='whirl')rune(0,x,y-36,v*(1.38+u*.88),a+k*5,.57,.53)
  else rune(0,x+Math.cos(a)*v*.65,y-40+Math.sin(a)*v*.38,v*1.6,a+pi+(k-.6)*1.58,.71,.67)
 }else if(r==='lance'||r==='blade'){
  const d=clamp(Math.hypot(dx,dy),82,414)
  rune(r==='lance'?4:0,x+dx*u*.66,y-46+dy*u*.66,d*.87,a+(r==='lance'?.61:pi),.68)
 }else if(r==='crash')rune(12,x,y-66,128+135*u,0,.62)
 else if(r==='death'&&(v===7||v>=11))rune(13,x,y-71-k*99,130+74*u,.57*k-.57,.66)
 else if(r==='warp'||r==='focus'){
  rune(6,x,y-7,v*1.8,k*1.88,.62,.6)
  if(r==='warp')rune(6,x+dx,y+dy-5,v*1.95,-k*1.75,.65,.6)
 }else if(r==='frost'||r==='glacier')rune(14,x,y-25,(.8+.95*u)*v,k*.53,.59,.78)
 else if(r==='meteor'&&k>.285)rune(8,x,y-87,315*Math.min(1,(k-.285)*8),0,.87)
 else if(r==='foxfire')rune(11,x,y-75,72+163*u,0,.87)
 else if(r==='bolt')rune(9,x,y-139,321,0,.72)
 else if(r==='wave')rune(10,x,y,Math.min(v*2.7,815),k*2,v>400?.35:.68,.59)
 else if(r==='nova')rune(label==='ice'?14:12,x,y-97,341*u,k*.05,.48)
 else if(r==='moon'){
  if(label==='clock')rune(6,x,y-36,v*(1+u),-2*u,.73,.68)
  else rune(7,x,y-56,v*1.4,-.23+k*.46,.74)
 }else if(r==='heal'||r==='bloom'||r==='ward'){
  if(label==='pet')rune(5,x,y-88,72+86*u,0,.84)
  else if(label==='spirit')rune(2,x,y-88,72+80*u,.45-k,.87)
  else{
   rune(15,x,y,Math.min(v*1.9,410)*(.55+.45*u),-.78*k,.6,.55)
   if(r!=='ward')rune(3,x,y-62-t*35,Math.min(218,v)*(.57+.43*u),0,.77)
  }
 }
}
const mod=(a:number,b:number)=>((a%b)+b)%b
// Front and distant passes use distinct wind speed and camera parallax.
// Analytical positions make particle density independent of frame rate.
export function weather(zone:number,ox=0,oy=0,t=now,close=false){
 const l=left/scale,b=top/scale,w=1330+l*2,h=780+2*b
 const snow=zone===3,petal=zone===0,ash=zone===4,sea=zone===2
 const n=(snow?74:petal?31:ash?42:25)*(close?.28:1),d=close?1.52:.81
 c.save()
 for(let i=0;i<n;i++){
  const phase=i*1.731+(close?.8:0),z=(.8+Math.cos(i*13.4)*.3)*d
  const drift=16*Math.sin(phase+t*z)
  const x=mod(i*193.1+t*z*(ash?-28:snow?-32:sea?48:30)+drift-ox*d,w)-l-22
  const y=mod(i*109.3+t*z*(ash?-63:snow?53:petal?31:-9)+drift*.48-oy*d,h)-b-28
  const pulse=.6+.32*Math.sin(i+t*(ash?3.9:1.75))
  c.globalAlpha=pulse*(close?.67:.84)
  if(petal){
   c.save();c.translate(x,y);c.rotate(phase+t*.98)
   c.scale(1,.65+.33*Math.sin(phase+t*2.8))
   c.beginPath();c.moveTo(-5*z,0);c.bezierCurveTo(-4*z,-5*z,5*z,-4*z,5*z,-1*z)
   c.bezierCurveTo(4*z,4*z,-2*z,4*z,-5*z,0)
   c.fillStyle=i%2?'#ffceda':'#ffa6b7';c.fill()
   path([[-4*z,0],[1*z,-.45*z]],'#fc7186',.81);c.restore()
  }else if(snow){
   oval(x,y,2.1*z,'#eeffff')
   if(close)light(x,y,6*z,'#c7ffff9c')
  }else if(ash){
   light(x,y,7*z,'#ff6d28bb')
   path([[x+2*z,y+5*z],[x,y]],'#ffd477',1.8*z)
  }else if(sea){
   if(mod(y,450)>169)continue
   path([[x-8*z,y],[x,y+1],[x+9*z,y]],'#c5fcff99',1.6*z)
   oval(x,y,1.8*z,'#efffff')
  }else{
   light(x,y,8*z,'#ffe3988f');oval(x,y,1.55*z,'#fff6b8')
  }
 }
 c.restore()
}
