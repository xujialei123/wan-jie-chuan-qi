import {runtime} from './platform.ts'
import {colors, quality} from '../shared/loot.ts'
import {describe} from '../shared/model.ts'
import {clamp} from '../shared/ground.ts'

export const canvas=runtime.canvas,c=canvas.getContext('2d',{alpha:false})!
export const cream='#fff5db',pale='#b2cad0',gold='#efce8b',sand='#b49256',jade='#81eed8',muted='#859da7',red='#ff9683',ink='#081a23',night='#061622',pi=Math.PI
export let left=0,top=0,scale=1,now=0
let ratio=1
const pics=new Map<string,HTMLImageElement>()
const loads=new Map<string,Promise<void>>()
const missing=new Set<string>()
// Town actors are boot assets. Full-resolution sheets are optional refinements.
export const loginArt=['idle','locals','bg','main','faces','arts','treasure','menu','village']
const substitutes:Record<string,string>={idle:'ready',locals:'citizens'}
const permanent=new Set(['idle','locals'])
const pinned=new Set<string>()
export function retain(keys:string[]){pinned.clear();for(const id of keys)pinned.add(id)}
const decoded=new Set<string>(),seen=new Map<string,number>()
let imageBytes=0,limit=108*1024*1024
export function reclaim(force=false){
 if(!runtime.mobile)return
 if(force)limit=72*1024*1024
 if(imageBytes<=limit)return
 const old=[...seen].filter(([id,time])=>!permanent.has(id)&&!pinned.has(id)&&pics.has(id)&&now-time>(force?.25:2.4)).sort((a,b)=>a[1]-b[1])
 for(const [id] of old){
  const pic=pics.get(id)!
  imageBytes-=pic.width*pic.height*4
  pics.delete(id);loads.delete(id);seen.delete(id)
  if(imageBytes<=limit)break
 }
}
export function load(id:string){
 if(runtime.mobile)seen.set(id,now)
 if(!loads.has(id))loads.set(id,runtime.image(id).then(im=>{
  pics.set(id,im);decoded.add(id);missing.delete(id)
  imageBytes+=im.width*im.height*4
  reclaim()
 }).catch(()=>{
  missing.add(id)
  if(substitutes[id])void load(substitutes[id])
  setTimeout(()=>{loads.delete(id);if(loginArt.includes(id)||pinned.has(id)||now-(seen.get(id)??-10)<6)void load(id)},2400)
 }))
 return loads.get(id)!
}
export const loaded=(id:string)=>pics.has(id)
export function picture(id:string){
 if(!pics.has(id)){load(id);return undefined}
 if(runtime.mobile)seen.set(id,now)
 return pics.get(id)
}
export const available=(id:string)=>pics.has(id)||pics.has(substitutes[id])
export function ready(){return loginArt.filter(id=>decoded.has(id)||available(id)).length}
export const failed=()=>loginArt.filter(id=>missing.has(id)&&!available(id)&&!decoded.has(id)&&(!substitutes[id]||missing.has(substitutes[id]))).join(' ')
export const broken=(id:string)=>missing.has(id)&&!available(id)
export function fit(hd=true){
 const {w,h,width,height,x,y,dpr}=runtime.size()
 scale=Math.min(width/1280,height/720);left=x+(width-1280*scale)/2;top=y+(height-720*scale)/2
 ratio=Math.min(dpr,(hd?2:1.04)/scale)
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality=hd?'high':'medium'
}
export type Touch={x:number,y:number,w:number,h:number,name:string,go:(id:number,x:number,y:number)=>void}
let buttons:Touch[]=[]
export function hit(x:number,y:number,w:number,h:number,name:string,go:Touch['go']){buttons.push({x,y,w,h,go,name})}
export function find(x:number,y:number){
 for(let i=buttons.length-1;i>=0;i--){
  const b=buttons[i]
  if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return b
 }
}
export function reset(){buttons=[]}
export function rawPoint(x:number,y:number){return {x:(x-left)/scale,y:(y-top)/scale}}
const qa=runtime.qa
export function begin(t:number){
 if(runtime.mobile&&Math.floor(t)!==Math.floor(now))reclaim()
 reset();now=t
 c.setTransform(1,0,0,1,0,0)
 c.fillStyle='#061521';c.fillRect(0,0,canvas.width,canvas.height)
 c.setTransform(scale*ratio,0,0,scale*ratio,left*ratio,top*ratio)
 c.save()
}
export function finish(){
 c.restore()
 if(qa)canvas.dataset.controls=JSON.stringify(buttons.map(b=>[b.name,Math.round((b.x+b.w/2)*scale+left),Math.round((b.y+b.h/2)*scale+top)]))
}
export function text(s:unknown,x:number,y:number,size=22,col=cream,align:CanvasTextAlign='center',serif=false,max=2000){
 c.save();c.fillStyle=col;c.textAlign=align;c.textBaseline='middle'
 c.font=(serif?'bold ':'500 ')+size+'px '+(serif?'KaiTi,STKaiti,"Songti SC","SimSun",serif':'"Microsoft Yahei", "PingFang SC",sans-serif')
 c.shadowColor='#010c15e8';c.shadowBlur=3*scale*ratio;c.shadowOffsetY=1
 c.fillText(String(s),x,y,max);c.restore()
}
export function words(s:string,x:number,y:number,width:number,size=21,col=pale,max=3){
 c.font='500 '+size+'px "Microsoft Yahei", "PingFang SC",sans-serif'
 let line='',n=0
 for(const ch of s.match(/[0-9]+(?:\.[0-9]+)?[%％]?|[A-Za-z]+|[\s\S]/gu)||[]){
  const punctuation='。！？、，：」）】》…'.includes(ch)
  if(ch==='\n'||line&&!punctuation&&c.measureText(line+ch).width>width){
   text(line+(n===max-1?'…':''),x,y+n*(size+9),size,col,'left',false,width)
   line='';n++
   if(n>=max)return n
   if(ch==='\n')continue
  }
  line+=ch
 }
 if(line)text(line,x,y+n*(size+9),size,col,'left',false,width)
 return n+1
}
export function rect(x:number,y:number,w:number,h:number,col:string|CanvasGradient){
 c.fillStyle=col;c.fillRect(x,y,w,h)
}
export function fade(x:number,y:number,w:number,h:number,colors:string[],vertical=false){
 const g=c.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0))
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));rect(x,y,w,h,g)
}
export function light(x:number,y:number,r:number,col:string,ratioY=1){
 c.save();c.translate(x,y);c.scale(1,ratioY)
 const f=c.createRadialGradient(0,0,0,0,0,r)
 f.addColorStop(0,col);f.addColorStop(1,col.slice(0,7)+'00')
 rect(-r,-r,r*2,r*2,f);c.restore()
}
export function oval(x:number,y:number,r:number,fill:string,stroke='',line=1,ry=r){
 if(r<0||ry<0)return
 c.beginPath();c.ellipse(x,y,r,ry,0,0,2*pi);c.fillStyle=fill;c.fill()
 if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke()}
}
export function path(points:number[][],color:string,lw=2,fill=''){
 c.beginPath()
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(color){c.strokeStyle=color;c.lineWidth=lw;c.stroke()}
}
export function gem(x:number,y:number,r=5,color=gold){path([[x-r,y],[x,y-r],[x+r,y],[x,y+r]],color,1,color)}
export function rule(x:number,y:number,w:number,color=gold){
 fade(x,y,w,1.35,[color+'00',color,color+'00']);gem(x+w*.5,y,4,color)
}
export function box(x:number,y:number,w:number,h:number,bg=ink,col='#ae8e58',a=9){
 path([[x+a,y],[x+w-a,y],[x+w,y+a],[x+w,y+h-a],[x+w-a,y+h],[x+a,y+h],[x,y+h-a],[x,y+a]],col,1.4,bg)
}
export function corner(x:number,y:number,dx:number,dy:number){
 c.save();c.translate(x,y);c.scale(dx,dy)
 path([[0,51],[0,13],[13,0],[56,0]],gold,2.4)
 path([[4,34],[15,23],[15,12],[23,12],[32,3]],sand,1.4)
 gem(6,7,3);gem(43,0,3);gem(0,43,3)
 c.restore()
}
export function plate(x:number,y:number,w:number,h:number){
 c.save();c.shadowColor='#0009';c.shadowBlur=26;box(x,y,w,h,'#05141dfc','#947749',17);c.restore()
 box(x+6,y+6,w-12,h-12,'#102733e9','#866c4190',13)
 c.save();c.clip()
 fade(x,y,w,h,['#183440','#0e252f','#081a25'],true)
 light(x+w*.18,y+h,435,'#266c6b4d')
 for(let i=0;i<5;i++)oval(x+w+32,y+h+95,198+i*13,'#0000','#a4e7eb0a',4)
 c.restore()
 for(const a of [1,-1])for(const b of [1,-1])corner(x+(a===1?10:w-10),y+(b===1?10:h-10),a,b)
}
export function backdrop(alpha='#020f18a5'){
 const a=left/scale,b=top/scale
 rect(-a,-b,1280+a*2,720+b*2,alpha)
}
export function overlay(title:string,close:()=>void,subtitle=''){
 reset();backdrop();plate(40,26,1200,668)
 text(title,94,83,36,gold,'left',true,360)
 text(subtitle,430,84,20,pale,'left',false,670)
 rule(70,128,1140)
 closeBtn(1171,82,close)
}
export function closeBtn(x:number,y:number,go:()=>void){
 oval(x,y,27,'#0b202b',sand,1.6);oval(x,y,23,'#112d36','#eed09877')
 for(const d of [1,-1])path([[x-10,y-d*10],[x+10,y+d*10]],gold,2.6)
 hit(x-41,y-40,82,80,'关闭',go)
}
export type Style='plain'|'hot'|'on'|'danger'|'dim'|'soft'
export function btn(x:number,y:number,w:number,h:number,s:string,go:()=>void,style:Style='plain',n=23){
 const hot=style==='hot',on=style==='on',dim=style==='dim',warn=style==='danger'
 const outer=hot?gold:on?'#85d5c6':warn?'#dc7959':dim?'#566a70':'#b89b6b'
 box(x,y,w,h,hot?'#763326':on?'#11514f':dim?'#172932':warn?'#442322':'#0a1e2c',outer,10)
 if(style!=='soft'){
  box(x+4,y+4,w-8,h-8,hot?'#ab452d':on?'#185552':warn?'#5e3028':'#153544',outer+'57',7)
  c.save();c.clip()
  fade(x,y,w,h,['#fff9c422','#00000000','#0000002a'],true)
  c.restore()
 }
 if(w>=151){gem(x+15,y+h/2,3.8,outer);gem(x+w-15,y+h/2,3.8,outer)}
 text(s,x+w/2,y+h/2,n,dim?muted:on?jade:cream,'center',true,w-(w>=151?39:15))
 if(!dim)hit(x-2,y-3,w+4,h+6,s,go)
}
export function pager(x:number,y:number,w:number,page:number,total:number,go:(p:number)=>void){
 if(total<=1)return
 btn(x,y,77,50,'上页',()=>go(page-1),page<=0?'dim':'plain',20)
 text((page+1)+' / '+total,x+w/2,y+25,20,gold)
 btn(x+w-77,y,77,50,'下页',()=>go(page+1),page>=total-1?'dim':'plain',20)
}
export function bar(x:number,y:number,w:number,h:number,v:number,col:string,base='#251e23'){
 box(x-1,y-1,w+2,h+2,base,'#a58450',3)
 if(v>0){
  const n=w*clamp(v,0,1)
  rect(x,y,n,h,col);fade(x,y,n,h,['#fff7dd4a','#fff2c300','#00000042'],true)
  if(n>4)rect(x+1,y+1,n-2,1.2,'#fff0c47a')
 }
}
export function image(id:string,x:number,y:number,w:number,h:number){
 const p=picture(id)
 if(p)c.drawImage(p,x,y,w,h)
}
export function background(key:string){
 const a=left/scale,b=top/scale
 const w=1280+a*2,h=720+b*2
 const factor=Math.max(w/1280,h/720)
 image(key,640-factor*640,360-factor*360,1280*factor,720*factor)
}
export function drawIcon(i:number,x:number,y:number,r:number,round=true){
 if(i>=96&&i<120){
  const tier=Math.floor((i-96)/6),index=(i-96)%6,row=Math.floor(index/3),col=index%3
  const im=picture(['basalt','firebird','moonlotus','starstorm'][tier])
  if(!im)return
  const grid=[
   [[0,512,1024,1536],[0,512,1024,1536],[0,512,1024]],
   [[0,512,1024,1536],[0,492,994,1536],[0,503,1024]],
   [[0,517,1023,1536],[0,505,1023,1536],[0,480,1024]],
   [[0,469,836,1536],[0,450,966,1536],[0,483,1024]]
  ][tier]
  const a=grid[row],b=grid[2],pad=tier?12:2
  const u=(a[col]+pad)*im.width/1536,v=(b[row]+pad)*im.height/1024
  const w=(a[col+1]-a[col]-pad*2)*im.width/1536,h=(b[row+1]-b[row]-2*pad)*im.height/1024
  const m=2*r/Math.max(w,h)
  c.save()
  if(round){oval(x,y,r,'#071522');c.clip()}
  c.drawImage(im,u,v,w,h,x-w*m/2,y-h*m/2,w*m,h*m)
  c.restore();return
 }
 const im=picture(['icons','treasure','arts','sigils','menu','omens'][Math.floor(i/16)]||'icons')
 if(!im)return
 const size=im.width/4,j=i%16
 c.save()
 if(round){oval(x,y,r,'#071522');c.clip()}
 c.drawImage(im,j%4*size,Math.floor(j/4)*size,size,size,x-r,y-r,2*r,2*r)
 c.restore()
}
export function icon(i:number,x:number,y:number,r:number,col=gold){
 oval(x,y,r+3,'#0a1b24',col,1.65);oval(x,y,r,'#141921','#efd49755')
 drawIcon(i,x,y,r-1)
}
export function orb(x:number,y:number,r:number,i:number,label:string,go:()=>void,col=gold){
 icon(i,x,y,r,col)
 fade(x-r-22,y+r*.49,r*2+44,32,['#05161d00','#05161df9','#05161df9','#05161d00'])
 text(label,x,y+r*.49+16,20,cream,'center',true,2*r+31)
 hit(x-r-10,y-r-10,2*r+20,2*r+34,label,go)
}
export function tile(k:string,x:number,y:number,size:number,count=0,selected=false,locked=false){
 const t=describe(k),color=colors[t.q]
 box(x,y,size,size,'#061b27',selected?jade:color,8)
 c.save();c.clip();drawIcon(t.icon,x+size/2,y+size/2,size/2-3,false)
 fade(x,y+size*.6,size,size*.4,[color+'00',color+'64'],true)
 c.restore()
 if(selected){box(x-3,y-3,size+6,size+6,'#0000',jade,10);gem(x+size/2,y,4,jade)}
 if(count>1)text(count,x+size-4,y+size-11,19,cream,'right',true)
 if(locked||t.bound)text(locked?'锁':'绑',x+3,y+11,16,gold,'left')
 if(t.upgrade)text('+'+t.upgrade,x+size-3,y+11,16,gold,'right')
}
export function popup(x:number,y:number,w:number,s:string,col=cream,n=20){
 fade(x-w/2,y-19,w,38,['#05192300','#051923da','#051923da','#05192300'])
 text(s,x,y,n,col,'center',false,w-22)
}
export function motes(count=33,wind=14){
 for(let i=1;i<=count;i++){
  const y=(i*163.82+wind*now*(1+(i%3)*.51))%800-46
  const x=((i*372.415+Math.sin(y*.012+i)*60+2000)%1600)-160
  c.save();c.translate(x,y);c.rotate(i+now*.49)
  if(i%3===0)oval(0,0,3+i%6,'#ff815ab3','',0,1.7)
  else oval(0,0,1+i%3,'#fff1a5bd')
  c.restore()
 }
}
