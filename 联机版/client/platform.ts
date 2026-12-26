import type {Runtime,GameSocket} from './ports.ts'
import {version} from '../shared/protocol.ts'
declare const WJ_REVISIONS:Record<string,string>
const rev=(file:string)=>'?v='+(WJ_REVISIONS[file]||version)
const canvas=document.querySelector('canvas')!
const entry=document.getElementById('entry')!, field=document.getElementById('field') as HTMLInputElement
let finishInput:((value:string)=>void)|undefined
const typing=()=>!entry.hidden
function cancel(){
 if(!typing())return
 entry.hidden=true;field.blur();finishInput=undefined
}
entry.querySelector('button')!.onclick=cancel
entry.querySelector('form')!.onsubmit=e=>{
 e.preventDefault()
 const s=field.value.trim(),go=finishInput
 cancel();go?.(s)
}
const hand=(e:PointerEvent)=>({x:e.clientX,y:e.clientY,id:e.pointerId,mouse:e.pointerType==='mouse'})
canvas.addEventListener('contextmenu',e=>e.preventDefault())
if(location.hash?.startsWith('#invite='))history.replaceState(null,'',location.pathname+location.search)
export const runtime:Runtime={
 canvas,qa:location.search.includes('qa=1'),mobile:false,
 accountLabel:location.protocol==='https:'?'云端测试':'局域网访客',
 size:()=>({w:innerWidth,h:innerHeight,x:0,y:0,width:innerWidth,height:innerHeight,dpr:devicePixelRatio||1}),
 image:id=>new Promise((resolve,reject)=>{
  const im=new Image()
  im.decoding='async'
  im.fetchPriority=['idle','locals','village','faces','main','bg'].includes(id)?'high':'auto'
  im.onload=()=>{if(im.decode)im.decode().then(()=>resolve(im),reject);else resolve(im)}
  im.onerror=reject;im.src='/art/'+id+'.webp'+rev(id+'.webp')
 }),
 audio(){
  const AudioClass=window.AudioContext||(window as any).webkitAudioContext
  if(AudioClass)return new AudioClass()
 },
 async clip(ctx,name){
  const res=await fetch('/audio/'+name+rev(name),{priority:'low'} as RequestInit)
  if(!res.ok)throw Error('audio')
  return ctx.decodeAudioData(await res.arrayBuffer())
 },
 edit(title,initial,max,go,numeric){
  entry.hidden=false;entry.querySelector('label')!.textContent=title
  field.inputMode=numeric?'numeric':'text';field.value=initial;field.maxLength=max;finishInput=go
  field.focus();field.select()
 },cancel,typing,
 keyHints:()=>!window.matchMedia('(pointer:coarse)').matches,
 now:()=>performance.now(),hidden:()=>document.hidden,
 nonce:()=>crypto.getRandomValues(new Uint32Array(2)).join('_'),
 down(cb,first=false){canvas.addEventListener('pointerdown',e=>{
  if(!first){e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch{}}
  cb(hand(e))
 },{capture:first})},
 move(cb){canvas.addEventListener('pointermove',e=>cb(hand(e)))},
 cursor(on){canvas.style.cursor=on?'pointer':'default'},
 up(cb){
  for(const name of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(name,e=>cb(hand(e)))
 },
 keys(up,cb,first=false){window.addEventListener(up?'keyup':'keydown',cb,{capture:first})},
 blur:cb=>window.addEventListener('blur',cb),
 visibility:cb=>document.addEventListener('visibilitychange',cb),
 resize:cb=>window.addEventListener('resize',cb),
 frame:cb=>requestAnimationFrame(cb),
 memory:()=>{},
 reload:()=>location.reload(),
 connect:()=>new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/game') as unknown as GameSocket
}
