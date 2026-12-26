import {c,oval,gem,light,gold,picture,now,pi} from './art.ts'
import {mythOrder,tales} from '../shared/bestiary.ts'

export function painting(i:number,x:number,y:number,w:number){
 const im=picture(i?'citizenFaces':'faces')
 if(!im)return
 const k=i===0?7:i-1,cols=i?3:4,rows=i?3:2,cw=im.width/cols,ch=im.height/rows
 c.drawImage(im,k%cols*cw+6,Math.floor(k/cols)*ch+6,cw-12,ch-12,x,y,w,w)
}
export function portrait(job:number,x:number,y:number,r:number,selected=false){
 const i=job
 oval(x,y,r+5,'#162733',selected?gold:'#a48b56',selected?3:1.25)
 c.save()
 oval(x,y,r,selected?'#98774c':'#34505b');c.clip()
 const im=picture('faces')
 if(im){
  const n=im.width/4,m=im.height/2
  c.drawImage(im,i%4*n+3,Math.floor(i/4)*m+3,n-6,m-6,x-r,y-r,2*r,2*r)
 }
 c.restore()
 if(selected){gem(x,y+r+5,7);gem(x,y-r-5,6)}
}
export function deity(id:number,x:number,y:number,w:number,h=w){
 const deep=id>=16
 const k=deep?id-16:mythOrder.indexOf(id),im=picture(deep?'deepfaces':'deities')
 if(k===-1||!im)return
 const n=im.width/(deep?2:3),m=im.height/(deep?1:2),pad=7
 const sw=Math.min(n,m*w/h)-2*pad,sh=Math.min(m,n*h/w)-2*pad
 c.drawImage(im,k%3*n+(n-sw)/2,Math.floor(k/3)*m+(m-sh)/2,sw,sh,x,y,w,h)
}
export function bust(id:number,x:number,y:number,r:number){
 const col=tales[id]?.color||gold
 oval(x,y,r+3,'#201713',col,1.9)
 c.save();oval(x,y,r,'#0c1820');c.clip();deity(id,x-r,y-r,r*2);c.restore()
}
export function full(job:number,x:number,bottom:number,h:number){
 const i=job
 const [sx,w]=[[0,1024],[0,540],[550,551],[1116,556],[0,559],[561,539],[1103,569]][i]
 const im=picture(i>=4?'ascended':i?'team':'main')
 if(!im){
  const inset=Math.min(154,h*.22)
  portrait(job,x,bottom-h*.56,inset,true)
  return
 }
 const width=w*h/im.height
 c.drawImage(im,sx,0,w,im.height,x-width/2,bottom-h,width,h)
}
type Sheet='units'|'atk'|'hero'|'casts'|'steps'|'props'|'deep'|'wildprops'|'guardians'|'legacyCast'|'legacyStep'|'ready'|'ascendMotion'|'citizens'
const grids:Record<Sheet,number[][]>={
 citizens:[[0,418,836,1254],[0,416,835,1254]],
 ready:[[0,418,836,1254],[0,417,835,1254]],
 ascendMotion:[[0,418,836,1254],[0,418,836,1254]],
 units:[[0,424,835,1254],[0,380,766,1209]],
 atk:[[0,407,826,1254],[0,395,796,1210]],
 hero:[[0,394,833,1254],[0,406,819,1215]],
 casts:[[0,383,839,1254],[0,394,820,1244]],
 steps:[[0,397,841,1254],[0,418,826,1254]],
 props:[[0,510,1024,1536],[0,497,1024]],
 legacyCast:[[0,418,836,1254],[0,418,836,1254]],
 legacyStep:[[0,418,836,1254],[0,418,836,1254]],
 wildprops:[[0,417,835,1254],[0,415,829,1254]],
 guardians:[[0,411,842,1254],[0,390,794,1254]],
 deep:[[0,480,959,1440],[0,460,960]],
}
export function sprite(key:Sheet,i:number,x:number,y:number,w:number,face=-1){
 const im=picture(key)||(key==='ready'?picture('idle'):key==='citizens'?picture('locals'):undefined)
 if(!im)return false
 const [xs,ys]=grids[key],col=i%3,row=Math.floor(i/3)
 let a=xs[col],b=ys[row],sw=xs[col+1]-a,sh=ys[row+1]-b
 if(key==='ascendMotion'){
  if(i===2){a=827;sw=427}
  if(i===3){a=0;sw=443;w*=1.02}
  if(i===4){a=413;sw=444}
  if(i===5){a=844;sw=410}
  if(i===8){a=826;sw=428}
 }
 if(key==='legacyCast'&&i===1){a=381;sw=465;w*=1.13}
 if(key==='legacyCast'&&i===2){a=849;sw=405}
 if(key==='legacyStep'&&i===7){a=398;sw=440;w*=1.05}
 if(key==='guardians'){
  if(i===3){a=0;sw=405}
  if(i===4){a=330;sw=523;w*=1.17}
  if(i===5){a=871;sw=383}
  if(i===8){a=825;sw=429}
 }
 if(key==='props'&&i<3)sh=438
 if(key==='hero'&&i===1){a=436;sw=377}
 if(key==='hero'&&i===2){a=855;sw=399}
 if(key==='units'&&i===8){b=777;sh=430}
 if(key==='deep'&&i>=3){b=469;sh=487}
 const m=im.width/xs.at(-1)!
 c.save();c.translate(x,y)
 if(face>0)c.scale(-1,1)
 if(key==='ascendMotion'&&i<6){
  const seamA=row?[[411,418],[411,593],[454,640],[454,738],[404,831]]:[[419,0],[420,166],[458,195],[459,233],[421,246],[421,418]]
  const seamB=row?[[842,418],[840,567],[826,580],[830,624],[874,643],[872,683],[837,730],[837,836]]:[[828,0],[828,418]]
  const edgeL=col===0?[[0,b],[0,b+sh]]:col===1?seamA:seamB
  const edgeR=col===2?[[1254,b],[1254,b+sh]]:col===1?seamB:seamA
  c.beginPath()
  for(const [u,v] of [...edgeL,...edgeR.slice().reverse()])c.lineTo((u-a)*w/sw-w/2,(v-b-sh)*w/sw)
  c.closePath();c.clip()
 }
 if(key==='guardians'&&(i===3||i===4)){
  // The guandao extends left of the attacking pose's cell and above the other pose's cloak.
  const contour=[[407,390],[399,480],[334,534],[337,590],[375,633],[420,668],[419,794]]
  const edge=i===3?0:857
  c.beginPath()
  for(const [x0,y0] of [[edge,390],...contour,[edge,794]])c.lineTo((x0-a)*w/sw-w/2,(y0-b-sh)*w/sw)
  c.closePath();c.clip()
 }
 c.drawImage(im,a*m,b*m,sw*m,sh*m,-w/2,-w*sh/sw,w,w*sh/sw);c.restore();return true
}
function swarm(t:number,near:boolean){
 for(let i=0;i<5;i++){
  const a=t*1.9+i*pi*.4,x=52*Math.cos(a),y=-33+16*Math.sin(a)-12*Math.sin(a*1.7)
  if((Math.sin(a)>0)!==near)continue
  for(let j=1;j<=6;j++)oval(52*Math.cos(a-j*.049),-33+16*Math.sin(a-j*.049)-12*Math.sin((a-j*.049)*1.7),2-j*.25,'#9bfffcac')
  light(x,y,13,'#43e6ffbd')
  c.save();c.translate(x,y);c.rotate(Math.sin(a)*.5)
  const h=2+3*Math.abs(Math.sin(t*12+i))
  for(const k of [-1,1])oval(k*3,-1,2.4,'#a5eaff','',0,h)
  oval(0,0,1.8,'#ffffb3');c.restore()
 }
}
type SocialPose={job:number,face:number,moving:boolean,id:number,stun?:number,hp?:number,dash?:number,wind?:number,skill?:number,pose?:number,air?:number,aura?:boolean}
export function adventurer(p:SocialPose,x:number,y:number,size=1,t=now){
 const stride=Math.sin(t*15+p.id),lift=p.air?Math.sin(p.air/.38*pi)*53:0
 const down=p.hp===0||p.stun,casting=p.wind||p.pose
 const job=p.job
 const pose=(sheet:Sheet,i:number,y:number,w:number)=>{
  if(!sprite(sheet,i,0,y,w,p.face))sprite('ready',job,0,5,121,p.face)
 }
 c.save();c.translate(x,y-lift-(p.moving?Math.abs(stride)*6:Math.sin(t*2.7+p.id)*1.3));c.scale(size,size)
 if(p.aura&&!down)swarm(t,false)
 if(!down&&!p.dash&&!casting&&!p.moving){
  sprite('ready',job,0,5,121,p.face)
 }else if(p.moving&&!down&&!p.dash&&!casting&&stride>.67){
  pose('ascendMotion',job,8,134)
 }else if(!job){
  const n=down?8:p.dash?7:p.wind?p.skill===2?6:3:p.pose?p.pose>.12?4:5:p.moving?stride>0?1:2:0
  pose('hero',n,8,n?130:123)
 }else if(down||p.dash||(p.moving&&!casting&&stride>0)){
  pose(job>3?'legacyStep':'steps',((job-1)%3)*3+(down?2:p.dash?1:0),8,124)
 }else pose(job>3?'legacyCast':'casts',((job-1)%3)*3+(casting?p.skill?2:1:0),8,128)
 if(p.aura&&!down)swarm(t,true)
 c.restore()
}
const sizes=[85,94,98,107,94,140,142,238,124,111,144,252,226,254,233,264,298,231]
function ancient(i:number,act:number,x:number,y:number,width:number,face:number){
 const im=picture('calamities')
 if(!im)return
 const row=i-15,col=act===3?2:act?1:0
 const [u,v,w,h]=[
  [0,0,418,387],[418,0,402,387],[820,0,434,387],
  [0,395,406,376],[369,398,463,380],[830,450,424,321],
  [0,772,380,460],[371,779,488,453],[829,837,425,402]
 ][row*3+col]
 const m=width/[408,413,388][row]
 const ax=row===2&&col===1?238:w*.5
 c.save();c.translate(x,y);c.scale(face>0?-m:m,m);c.translate(-u-ax,-v-h+19)
 if(row&&col<2){
  const seam=row===1?[[365,v],[367,580],[388,623],[413,673],[415,v+h]]:[[368,v],[364,932],[395,992],[390,v+h]]
  const edge=col===0?0:row===1?830:860
  c.beginPath();c.moveTo(edge,v)
  for(const [a,b] of seam)c.lineTo(a,b)
  if(row===2&&col===1){c.lineTo(811,1231);c.lineTo(857,1120)}
  else c.lineTo(edge,v+h)
  c.closePath();c.clip()
 }
 if(row===2&&col===2){
  c.beginPath();c.moveTo(871,837);c.lineTo(863,1116);c.lineTo(823,1240);c.lineTo(1254,1240);c.lineTo(1254,837);c.clip()
 }
 c.drawImage(im,u,v,w,h,u,v,w,h)
 c.restore()
}
export const mobWidth=(i:number)=>sizes[i]||98
export function monster(i:number,x:number,y:number,w=mobWidth(i),face=-1,act=0){
 if(i>=15)ancient(i,act,x,y,w,face)
 else if(i>=12)sprite('guardians',(i-12)*3+(act===3?2:act?1:0),x,y,w,face)
 else if(i===-3)sprite('props',5,x,y,w)
 else if(i===-2)sprite('units',0,x,y,w,face)
 else if(i===-4){if(!act||!sprite('ascendMotion',8,x,y,w*.87,face))sprite('ready',8,x,y,w*.87,face)}
 else if(i===7&&act)sprite('props',act===3?2:act===2?0:1,x,y,w,face)
 else if(i===11)sprite('deep',act===3?2:act?1:0,x,y,w,face)
 else if(i>=8&&i<11)sprite('deep',i-5,x,y,w,face)
 else if(!sprite(act?'atk':'units',i+1,x,y,w,face)&&act)sprite('units',i+1,x,y,w,face)
}
