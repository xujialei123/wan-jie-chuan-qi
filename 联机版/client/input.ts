import {canvas,rawPoint,find,hit,oval,path,now} from './art.ts'
import {s,send,press,open,stop,close,typing,cancelInput,ask,tell} from './state.ts'
import {gatherNearest} from './atlas.ts'
import {proceed} from './entrance.ts'
import {unit} from '../shared/ground.ts'

const enable=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyJ']
const skills:Record<string,number>={KeyJ:0,KeyK:1,KeyL:2,Space:3,KeyQ:4,Tab:5,KeyV:6}
export function batch(){
 if(s.p?.prefs.pickup==='manual')return send('pick')
 send('pick',{all:true})
}
export function exit(){
 if(s.soc.deal)return ask('取消交易','本次报价将被撤销，已持有的财物不变。','取消交易',()=>send('trade',{id:s.soc.deal?.id,act:'cancel'}))
 if(s.page)return close()
 if(s.frame){
  if(s.frame.outcome)return send('home')
  if(s.frame.mode==='trial'&&s.frame.totals.length===1)return send('pause',{on:!s.frame.paused})
  open('settings')
 }else if(s.id)open('settings')
}
export function setup(){
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('pointerdown',e=>{
  e.preventDefault()
  const q=rawPoint(e.clientX,e.clientY)
  const b=find(q.x,q.y)
  if(!b)return
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  b.go(e.pointerId,q.x,q.y)
 })
 canvas.addEventListener('pointermove',e=>{
  const q=rawPoint(e.clientX,e.clientY)
  if(e.pointerType==='mouse')canvas.style.cursor=find(q.x,q.y)?'pointer':'default'
  const j=s.stick
  if(j&&j.id===e.pointerId){
   const dx=q.x-j.x,dy=q.y-j.y,l=Math.hypot(dx,dy)
   j.d=dx/Math.max(58,l);j.e=dy/Math.max(58,l)
  }
 })
 const release=(e:PointerEvent)=>{
  if(e.pointerId===s.held)s.held=-1
  if(e.pointerId===s.stick?.id)s.stick=undefined
 }
 for(const v of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(v,release)
 window.addEventListener('keydown',e=>{
  if(typing()){if(e.code==='Escape')cancelInput();return}
  if(e.altKey||e.ctrlKey||e.metaKey||!s.connected)return
  if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
  if(e.repeat)return
  if(s.alert){
   if(e.code==='Escape')s.alert=undefined
   return
  }
  if(!s.id){
   if(e.code==='Enter')proceed()
   if(s.creating&&/^Digit[1-4]$/.test(e.code))s.job=Number(e.code[5])-1
   return
  }
  if(e.code==='Escape')return exit()
  if(s.page){
   if(e.code==='KeyB'&&s.page==='bag')close()
   return
  }
  if(e.code==='KeyB')return open('bag')
  if(e.code==='Enter')return open('chat')
  if(s.paused)return
  if(enable.includes(e.code)){s.goTo=-1;s.walkEvent=-1;s.keys.add(e.code)}
  if(s.frame){
   if(Object.hasOwn(skills,e.code))press(skills[e.code])
   if(e.code==='KeyF')batch()
   if(e.code==='KeyE'){
    if(['field','hunt'].includes(s.frame.mode))gatherNearest()
    else send('pick',{uid:'chest'})
   }
  }else{
   if(e.code==='KeyM'){open('map');s.index=s.location}
   if(e.code==='KeyT')open('people')
   if(e.code==='KeyR')open('trials')
   if(e.code==='KeyQ')open('quest')
  }
 })
 window.addEventListener('keyup',e=>s.keys.delete(e.code))
 const blur=()=>{
  stop()
  const f=s.frame
  if(f?.mode==='trial'&&f.totals.length===1&&!f.paused&&!f.outcome)send('pause',{on:true})
 }
 window.addEventListener('blur',blur)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
}
export function movement(){
 if(!s.id||s.busy||s.paused||s.frame?.outcome)return
 const has=(a:string,b:string)=>Number(s.keys.has(a)||s.keys.has(b))
 const j=s.stick
 let x=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')
 let y=has('KeyS','ArrowDown')-has('KeyW','ArrowUp')
 if(j&&Math.hypot(j.d,j.e)>.13){x=j.d;y=j.e}
 const held=!!s.frame&&(s.held>=0||s.keys.has('KeyJ'))
 const active=!!(x||y||held)
 if((active&&(now-s.lastInput>=.078||!s.sent))||(!active&&s.sent)){
  send('input',{...unit(x,y),held})
  s.lastInput=now;s.sent=active
 }
}
export function joystick(show=true){
 const j=s.stick
 const x=j?.x??155,y=j?.y??555
 hit(15,393,322,315,'摇杆',(id,u,v)=>{
  s.goTo=-1;s.walkEvent=-1
  if(!s.stick)s.stick={id,x:u,y:v,d:0,e:0}
 })
 if(!show&&!j)return
 oval(x,y,91,'#0818215f','#cde9d890',2)
 oval(x,y,81,'#14303b39','#bceddf57',1.3)
 for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])path([[x+a*64+9*b,y+b*64+9*a],[x+a*74,y+b*74],[x+a*64-9*b,y+b*64-9*a]],'#f6e8c1be',3)
 oval(x+(j?.d||0)*58,y+(j?.e||0)*58,36,'#88c2c87b','#f4e3b2cc',2.4)
}
