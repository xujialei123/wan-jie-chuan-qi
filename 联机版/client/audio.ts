import {s,events} from './state.ts'
import type {Packet,Visual} from '../shared/protocol.ts'
import {dist} from '../shared/ground.ts'

type Cue='sfx'|'magic'|'hurt'
let ctx:AudioContext|undefined,bus:GainNode|undefined
const assets=new Map<Cue,AudioBuffer>(),last=new Map<Cue,number>()
const enabled=()=>!!ctx&&ctx.state==='running'&&!document.hidden
async function start(){
 try{
  if(!ctx){
   const AudioClass=window.AudioContext||(window as any).webkitAudioContext
   if(!AudioClass)return
   const c:AudioContext=ctx=new AudioClass()
   bus=c.createGain();bus.connect(c.destination)
   bus.gain.value=(s.p?.prefs.volume??60)/100
   for(const cue of ['sfx','magic','hurt'] as Cue[]){
    fetch('/audio/'+cue+'.wav').then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b)).then(v=>assets.set(cue,v)).catch(()=>{})
   }
  }
  if(ctx.state==='suspended')await ctx.resume()
 }catch{}
}
function play(name:Cue,volume:number,speed=1){
 const buffer=assets.get(name)
 if(!ctx||!bus||!buffer||!enabled()||ctx.currentTime-(last.get(name)??-1)<.135)return
 const source=ctx.createBufferSource(),gain=ctx.createGain()
 last.set(name,ctx.currentTime)
 source.buffer=buffer;source.playbackRate.value=speed;gain.gain.value=volume
 source.connect(gain);gain.connect(bus)
 source.start(0)
}
function cue(f:Visual){
 const p=s.hero
 if(!p||dist(p,f)>710)return
 if(f.type==='text'&&f.label.startsWith('−')&&dist(p,f)<50)play('hurt',.44,.95)
 else if(['arc','blade','lance','whirl','dodge'].includes(f.type))play('sfx',.4,f.type==='dodge'?1.3:1)
 else if(['bolt','meteor','bloom','moon','ice','ward','heal','frost','star','talisman','lotus'].includes(f.type))play('magic',.31,1.05)
 else if(f.type==='loot'&&f.r)play('magic',.45,1.4)
 else if(f.type==='crash')play('hurt',.48,.61)
}
export function audio(){
 document.addEventListener('pointerdown',start,{capture:true})
 document.addEventListener('keydown',start,{capture:true})
 events.addEventListener('packet',e=>{
  const m=(e as CustomEvent<Packet>).detail
  if(m.t==='profile'&&bus&&ctx)bus.gain.setTargetAtTime(m.p.prefs.volume/100,ctx.currentTime,.025)
  if(m.t==='frame')m.f.fx.forEach(cue)
 })
}
