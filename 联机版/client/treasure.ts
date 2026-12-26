import {c,now,pi,oval,light,gem,path,text,fade,rect,box,cream,gold,red,jade,icon,hit,popup,drawIcon,rule} from './art.ts'
import {s,send} from './state.ts'
import {quality,colors} from '../shared/loot.ts'
import {describe} from '../shared/model.ts'
import {dist,clamp} from '../shared/ground.ts'
import {rune} from './lightfx.ts'
import {arrange} from './lootlayout.ts'
import {shine,cascade} from './runes.ts'
import type {Drop,Visual} from '../shared/protocol.ts'

const tone=(sku:string)=>{
 const t=describe(sku)
 return t.gear?colors[t.q]:sku==='jade'?'#86ffe9':'#f3d9a1'
}
function beam(x:number,y:number,tier:number,col:string,t:number,rich:boolean){
 const h=([31,52,112,192,238][tier])*(1+Math.sin(4*t)*.045),r=9+2*tier
 c.save();c.globalCompositeOperation='lighter'
 light(x,y-8,43+tier*15,col+'81',.43)
 fade(x-r,y-h,r*2,h,[col+'00',col+'16',col+'a2'],true)
 fade(x-r*.35,y-h*1.35,r*.7,h*1.35,[col+'00',col+'35','#ffffffbc'],true)
 if(rich){
  for(let j=0;j<4+tier*2;j++){
   const k=(j*.618+t*.44)%1
   const u=x+Math.sin(6*k+j*3)*r*1.7
   oval(u,y-h*k,1.9,col+'ac','',0,4)
  }
  if(tier===4)rune(8,x,y-59,168+Math.sin(5*t)*9,0,.68)
  if(tier===3)rune(12,x,y-h*.28,131+Math.sin(4*t)*10,0,.4)
  if(tier>=2)shine(x,y-h*.62,10+Math.sin(3*t)*6,col,t)
 }
 c.restore()
}
export function flying(f:Visual,k:number,rich:boolean){
 const x=f.x,y=f.y*.6,dx=f.end.x-x,dy=f.end.y*.6-y,collect=f.type==='collect'
 if(collect){
  const u=k*k,x1=x+dx*u,y1=y+dy*u-25-67*Math.sin(pi*k)
  light(x1,y1,40,f.color+'87')
  icon(f.r,x1,y1,16*(1-.65*u),f.color)
  if(rich)shine(x1,y1,10*k,f.color,u)
  return
 }
 const item=describe(f.label),r=f.r?19:14,colour=f.color
 const t=Math.min(1,k*1.28),z=69+Math.sin(f.end.x)*16+(f.r||0)*13
 const height=Math.sin(pi*t)*z+(1-t)*37+(k>.78?Math.sin((k-.78)*pi/.22)*12:0)
 const u=x+dx*t,v=y+dy*t-height-r*.65
 const theta=Math.sign(dx)*pi*2*(1-t)
 if(rich&&k<.68){
  const b=Math.max(0,t-.11)
  path([[x+dx*b,y+dy*b-z*Math.sin(pi*b)-(1-b)*37-r*.65],[u,v]],colour+'8f',3+f.r)
 }
 if(rich&&f.r>=4)rune(12,u,v-26,92+Math.sin(pi*k)*69,0,.8)
 light(u,v,r*3.4,colour+'8e')
 c.save();c.translate(u,v);c.rotate(theta);icon(item.icon,0,0,r*(.49+.51*Math.min(1,k*5)),colour);c.restore()
 if(rich&&k>.64)cascade(x+dx,y+dy,5+f.r*3,32+f.r*18,colour,(k-.64)/.36,26)
}
export function groundDrops(zoom:number,ox:number,oy:number){
 const {drops}=s.frame!,me=s.hero!,p=s.p!.prefs
 const launches=s.fx.filter(v=>v.type==='loot'&&v.time>now-v.born)
 const visible=drops.filter(d=>d.x>=ox-92&&d.x<=ox+1280/zoom+92&&d.y*.6>=oy-42&&d.y*.6<=oy+720/zoom+219
  &&!launches.some(v=>d.sku===v.label&&dist(v.end,d)<2.5))
 const ordered=arrange(visible,me,p.labels,oy+94/zoom,oy+714/zoom)
 for(const {x,y,tag,d} of ordered)if(tag){
  if(tag.y>y+26||tag.y<y||tag.x!==x)path([[x,y-8],[tag.x,tag.y]],tone(d.sku)+'8a',1.25)
 }
 for(const {d,item:t,near,x,y} of ordered.slice().reverse()){
  const color=tone(d.sku),phase=now+d.x*.1
  const r=t.gear?20:14
  oval(x,y,r+5,'#0c1826bd',color,1.8,r*.41)
  if(t.gear)beam(x,y,t.q,color,phase,p.fx)
  icon(t.icon,x,y-r*.88+Math.sin(phase*3)*2.5,r,color)
  const pick=()=>send('pick',{uid:d.uid})
  hit((x-25-ox)*zoom,(y-46-oy)*zoom,51*zoom,59*zoom,'地面·'+t.name,pick)
 }
 for(const {item:t,near,d,tag} of ordered){
  if(tag){
   const {x,y:by,label,w}=tag,color=tone(d.sku),pick=()=>send('pick',{uid:d.uid})
   box(x-w/2,by-13,w,26,'#061016d7',near?color:'#08181d83',4)
   text(label,x,by,17,color,'center',false,w-12)
   hit((x-w/2-ox)*zoom,(by-13-oy)*zoom,w*zoom,26*zoom,'拾取·'+t.name,pick)
  }
 }
}
export function rareNotice(){
 const a=s.fx.filter(v=>v.type==='loot'&&v.r>=3&&now-v.born<2.1).sort((a,b)=>b.r-a.r||b.born-a.born)[0]
 if(!a)return
 const k=now-a.born
 c.save();c.globalAlpha=clamp(Math.min(k*5,(2.1-k)*2),0,1)
 const t=describe(a.label)
 const col=colors[t.q],y=192-Math.min(k*21,18)
 fade(389,y-35,509,71,['#0d1d2900','#121b25dd','#1e2025f5','#121b25df','#0d1d2900'])
 light(642,y,173,col+'45',.24)
 rule(456,y+33,366,col);rule(456,y-34,366,col)
 if(s.p!.prefs.fx&&t.q>=3)rune(6,525,y,111,now,.55)
 icon(t.icon,525,y,26,col)
 text(quality[t.q]+' · '+t.name,683,y,28,col,'center',true,248)
 if(s.p!.prefs.fx)shine(528,y,11+Math.sin(now*6)*8,col,now)
 c.restore()
}
