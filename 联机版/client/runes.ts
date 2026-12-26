import {c,now,pi,oval,light,gem,path,text,fade,rect,box,cream,gold,red,jade} from './art.ts'
import type {Cast} from '../shared/protocol.ts'
import type {Pt} from '../shared/ground.ts'
import {clamp} from '../shared/ground.ts'

export function lineBetween(a:Pt,b:Pt,color:string,width:number){
 c.save();c.scale(1,.6);c.lineCap='round'
 path([[a.x,a.y],[b.x,b.y]],color,width);c.restore()
}
export function ring(a:Pt,r:number,col:string,fill='#0000',width=2){
 oval(a.x,a.y*.6,r,fill,col,width,r*.6)
}
export function sigil(a:Pt,r:number,col:string,t=now,phase=0){
 c.save();c.translate(a.x,a.y*.6);c.scale(1,.6);c.rotate(t*.61)
 oval(0,0,r,col+'1a',col,2)
 oval(0,0,r*.86,'#0000',col+'bd',1.8)
 for(let j=0;j<12;j++){
  c.rotate(pi/6)
  if(j%3===0)gem(r*.94,0,Math.min(7,r*.1),cream)
  else path([[r*.9,-5],[r*.97,0],[r*.9,5]],col,1.8)
 }
 c.rotate(-t*1.1)
 for(let i=0;i<2+phase;i++){
  const pts=Array.from({length:4},(_,j)=>[Math.cos(j*pi*.5)*r*.83,Math.sin(j*pi*.5)*r*.83])
  path(pts,col+'98',1.3,'#0000')
  c.rotate(pi/(4+phase))
 }
 c.restore()
}
export function telegraph(w:Cast){
 const k=clamp(1-w.t/w.total,0,1),p=w.to,q=w.from,r=w.r,bright=.35+.44*k
 c.save()
 if(w.kind==='ritual'){
  c.restore();return
 }
 if(w.kind==='rays'){
  for(const a of w.extra||[p]){
   lineBetween(q,a,'#ffd991dc',2*r+4)
   lineBetween(q,a,'#8e251abb',2*r)
   lineBetween(q,a,'#ff5537a6',2*r*(1-k)+1)
   lineBetween(q,a,'#ffc980a0',2.4)
  }
 }else if(w.kind==='line'||w.kind==='rush'){
  lineBetween(q,p,'#fadb98e8',r*2+5)
  lineBetween(q,p,'#9b251feb',r*2)
  lineBetween(q,p,'#f64a28ab',r*2-4)
  lineBetween(q,p,'#ffb4659b',(1-k)*r*1.85+1)
  lineBetween(q,p,'#ffdfb6bf',2.2)
  c.translate(q.x,q.y*.6);c.scale(1,.6);c.rotate(Math.atan2(p.y-q.y,p.x-q.x))
  const length=Math.hypot(p.y-q.y,p.x-q.x)
  for(let n=(k*202)%83;n<length;n+=83)path([[n-11,-15],[n+8,0],[n-11,15]],'#fff9b7c8',3)
 }else if(w.kind==='tide'){
  c.beginPath();c.rect(0,0,1920,1080);c.ellipse(p.x,p.y*.6,r,r*.6,0,0,2*pi)
  c.fillStyle='rgba(193,36,28,'+(.18+.21*k)+')';c.fill('evenodd')
  sigil(p,r,'#67ffea',now,1)
  ring(p,r,'#faffed','#4affcf46',4)
  ring(p,r*(1.55-k*.55),'#aeffeb','#0000',2)
  text('潮 眼',p.x,p.y*.6,27,'#edffff','center',true)
 }else if(w.kind==='nova'){
  c.translate(p.x,p.y*.6);c.scale(1,.6)
  c.beginPath();c.arc(0,0,r,0,2*pi);c.arc(0,0,82,0,2*pi,true)
  c.fillStyle='#be281bae';c.fill('evenodd')
  oval(0,0,82,'#45af893a',jade,3)
  oval(0,0,r,'#0000','#ff9b6b',3)
  oval(0,0,82+(r-82)*k,'#0000','#ffdac2',3)
 }else{
  for(const a of w.extra||[p]){
   ring(a,r,'#ffad6d','#951213ab',3)
   ring(a,r*k,'#ffe9ac','#ff6b4244',3)
   ring(a,r*.93,'#ff8b67')
   c.save();c.translate(a.x,a.y*.6);c.scale(1,.6)
   c.globalAlpha=bright
   for(let j=0;j<8;j++){
    c.rotate(pi/4);path([[r-1,-8],[r-13,0],[r-1,8]],'#ffc986',1.9)
   }
   c.restore()
  }
 }
 c.restore()
}
export function shine(x:number,y:number,r:number,col:string,angle:number){
 c.save();c.translate(x,y);c.rotate(angle)
 light(0,0,r,col+'93')
 for(let j=0;j<2;j++){
  c.rotate(pi/2)
  path([[-r,0],[0,r*.106],[r,0],[0,-r*.106]],'',0,cream)
 }
 c.restore()
}
export function cascade(x:number,y:number,n:number,R:number,col:string,u:number,drift=30){
 for(let i=0;i<n;i++){
  const theta=i*2.3999+x*.1,v=R*(.36+Math.sin(i*53.66)*.2+i/n*.56)
  const dx=Math.cos(theta)*v,dy=Math.sin(theta)*v*.57
  const point=(k:number)=>[x+dx*k,y+dy*k-4*drift*k*(1-k)]
  const q=point(u)
  path([point(Math.max(0,u-.1)),q],col+'ef',i%3+1)
  if(i%4===0)shine(q[0],q[1],5+i%8,col,u*2)
  else oval(q[0],q[1],1.7,cream)
 }
}
