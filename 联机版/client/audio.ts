import {s,events} from './state.ts'
import {version,type Packet,type Visual,type BattleFrame} from '../shared/protocol.ts'
import {dist,clamp} from '../shared/ground.ts'
import {canvas,rawPoint,find} from './art.ts'

export const cues=['sfx','hurt','magic','tap','bag','relic','dodge','ice','fire','lotus','crash','roar','tide','forge','clear','knell'] as const
type Cue=typeof cues[number]
type Loop='peace'|'raid'|'grove'|'shore'
type AudioID=Cue|Loop
type Track={name:Loop,node:AudioBufferSourceNode,gain:GainNode}
const loops={music:undefined,water:undefined} as Record<'music'|'water',Track|undefined>
let ctx:AudioContext|undefined,bus:GainNode|undefined
const assets=new Map<AudioID,AudioBuffer>(),last=new Map<Cue,number>(),jobs=new Map<AudioID,Promise<void>>()
const enabled=()=>!!ctx&&ctx.state==='running'&&!document.hidden
const intervals:Partial<Record<Cue,number>>={tap:.06,bag:.24,relic:1.2,lotus:.49,tide:.83,ice:.18,fire:.44,hurt:.28,crash:.43,roar:3.7,forge:.38}
const paths=(id:AudioID)=>'/audio/'+id+((cues as readonly string[]).includes(id)?'.wav':'.mp3')+'?v='+version
let count=0,current='',settled='',voices=0
let warnings=new Set<number>()
const qa=location.search.includes('qa=1')
const played:Partial<Record<Cue,number>>={}
function trace(name:string){
 if(qa)canvas.dataset.sound=JSON.stringify({name,played:count,playedById:played,loaded:assets.size,ctx:ctx?.state,music:loops.music?.name,water:loops.water?.name,voices,level:s.p?.prefs.volume})
}
function preload(id:AudioID){
 if(!ctx||assets.has(id)||jobs.has(id))return
 const audio=ctx
 const pending=fetch(paths(id)).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()})
  .then(b=>audio.decodeAudioData(b)).then(data=>{assets.set(id,data);mix();trace(id)})
  .catch(()=>{setTimeout(()=>jobs.delete(id),30000)})
 jobs.set(id,pending)
}
function fadeTrack(which:keyof typeof loops,name:Loop|undefined,level:number){
 if(!ctx||!bus)return
 const old=loops[which],t=ctx.currentTime
 if(old&&old.name===name){
  old.gain.gain.setTargetAtTime(level,t,.22)
  return
 }
 if(name&&!assets.has(name)){preload(name);return}
 if(old){
  old.gain.gain.setTargetAtTime(0,t,.25);old.node.stop(t+1.6);loops[which]=undefined
 }
 if(name){
  const node=ctx.createBufferSource(),gain=ctx.createGain()
  node.buffer=assets.get(name)!
  node.loop=true;node.connect(gain);gain.connect(bus)
  gain.gain.value=0;gain.gain.setTargetAtTime(level,t,.48)
  node.onended=()=>{node.disconnect();gain.disconnect()}
  node.start(t)
  loops[which]={name,node,gain}
 }
 trace('mix')
}
function mix(){
 if(!ctx||!bus)return
 const p=s.p?.prefs,f=s.frame,room=!!f,town=s.location
 const currentVolume=p?.volume??52
 const muted=document.hidden||!s.connected
 bus.gain.setTargetAtTime((muted?0:currentVolume/100)*(f?.paused?.37:1),ctx.currentTime,.028)
 const force=room&&f.mode!=='field'
 const fighting=room&&!f.outcome&&(force||!!f.actors.find(a=>a.i>=0&&a.cast&&s.hero&&dist(s.hero,a)<580))
 if(fighting)engaged=performance.now()+9000
 const battle=room&&!f.outcome&&engaged>performance.now()
 const song=!currentVolume||p?.music===false||p?.musicVolume===0?undefined:battle?'raid':'peace'
 fadeTrack('music',song,(p?.musicVolume??48)/100*(battle?.52:.47))
 const air=currentVolume&&p?.ambience&&s.id&&!force?(town===2?'shore':town!==4?'grove':undefined):undefined
 fadeTrack('water',air,battle?.064:.145)
 trace('mix')
}
let engaged=0,here=-1
async function start(){
 try{
  if(!ctx){
   const AudioClass=window.AudioContext||(window as any).webkitAudioContext
   if(!AudioClass)return
   const c:AudioContext=ctx=new AudioClass()
   bus=c.createGain();bus.gain.value=0
   if(c.createDynamicsCompressor){
    const limit=c.createDynamicsCompressor()
    limit.threshold.value=-12;limit.ratio.value=5;limit.attack.value=.004;limit.release.value=.15
    bus.connect(limit);limit.connect(c.destination)
   }else bus.connect(c.destination)
   for(const cue of cues)preload(cue)
   mix()
  }
  if(ctx.state==='suspended'&&!document.hidden)await ctx.resume()
 }catch{}
}
function play(name:Cue,volume:number,speed=1,pan=0){
 const buffer=assets.get(name)
 if(!ctx||!bus||!buffer||!enabled()||s.p?.prefs.volume===0||voices>=15)return
 const t=ctx.currentTime
 if(t-(last.get(name)??-10)<(intervals[name]??.14))return
 const source=ctx.createBufferSource(),gain=ctx.createGain()
 last.set(name,t)
 source.buffer=buffer;source.playbackRate.value=speed;gain.gain.value=volume
 source.connect(gain)
 const stereo=Math.abs(pan)>.03&&ctx.createStereoPanner?ctx.createStereoPanner():undefined
 if(stereo){stereo.pan.value=clamp(pan,-.74,.74);gain.connect(stereo);stereo.connect(bus)}
 else gain.connect(bus)
 source.onended=()=>{voices--;source.disconnect();gain.disconnect();stereo?.disconnect()}
 source.start(t);voices++;count++
 if(qa)played[name]=(played[name]||0)+1
 trace(name)
}
const effects:Record<string,[Cue,number,number?]>={
 dodge:['dodge',.46],arc:['sfx',.39],blade:['sfx',.48,.9],lance:['sfx',.46,.78],whirl:['sfx',.5,.65],
 ice:['ice',.32,1.15],frost:['ice',.48,.77],fire:['fire',.44],meteor:['fire',.5,.91],
 star:['magic',.24,1.21],moon:['magic',.34,.73],talisman:['magic',.26,.9],lotus:['magic',.27,1.28],
 ward:['lotus',.34,1.13],bloom:['lotus',.41],heal:['lotus',.43],warp:['relic',.25,.78],
 crash:['crash',.63],collect:['bag',.44],wave:['tide',.6],bolt:['fire',.34,1.35],nova:['knell',.46,1.23],
 foxfire:['fire',.28,1.38],glacier:['ice',.34,.85],spark:['hurt',.16,1.15],unmask:['roar',.49]
}
function cue(f:Visual){
 const p=s.hero
 if(!p)return
 const d=dist(p,f),own=f.type==='loot'||f.type==='collect'
 if(!own&&d>925)return
 const attenuate=own?1:clamp(1.09-d/1010,.16,1),pan=(f.x-p.x)/730
 if(f.type==='text'&&f.label.startsWith('−')&&d<38)play('hurt',.47,.94)
 else if(effects[f.type]){
  const [name,level,speed=1]=effects[f.type]
  play(name,level*attenuate,speed*(.969+Math.random()*.062),pan)
 }else if(f.type==='loot'&&f.r)play(f.r>=3?'relic':'bag',f.r>=3?.65:.41,f.r>=4?.9:1.13,pan)
}
function packet(f:BattleFrame){
 if(current!==f.room){current=f.room;settled='';warnings.clear();engaged=0;mix()}
 if(f.outcome&&settled!==current){
  settled=current;mix()
  play(f.outcome==='win'?'clear':'knell',.66,f.outcome==='draw'?1.31:1)
 }
 const warning=new Set<number>()
 for(const enemy of f.actors){
  if(!(enemy.i===7||enemy.i>=11)||!enemy.cast||!s.hero||dist(s.hero,enemy)>835)continue
  warning.add(enemy.id)
  if(warnings.has(enemy.id))continue
  if(enemy.cast.kind==='ritual')play(enemy.i===15?'roar':enemy.i===16?'tide':'knell',.46,.82)
  else if(enemy.cast.kind==='tide')play('tide',.42,.86)
  else if(['rush','nova'].includes(enemy.cast.kind))play('roar',.42,enemy.i===7?1:.8,(enemy.x-s.hero.x)/690)
 }
 warnings=warning
 for(const e of f.fx)if(e.type==='loot'&&e.r>=3)cue(e)
 for(const e of f.fx)if(e.type!=='loot'||e.r<3)cue(e)
}
function gesture(e:PointerEvent){
 void start()
 if(e.target!==canvas)return
 const q=rawPoint(e.clientX,e.clientY),a=find(q.x,q.y)
 if(a&&!['摇杆','地面'].includes(a.name)&&(!s.frame||s.page||s.frame.outcome))play('tap',.25,.95+.09*Math.random())
}
export function audio(){
 document.addEventListener('pointerdown',gesture,{capture:true})
 document.addEventListener('keydown',start,{capture:true})
 document.addEventListener('visibilitychange',()=>{
  mix()
  if(document.hidden&&ctx?.state==='running')void ctx.suspend().catch(()=>{})
  else if(!document.hidden&&ctx)void start()
 })
 setInterval(()=>{if(ctx)mix()},750)
 events.addEventListener('packet',e=>{
  const m=(e as CustomEvent<Packet>).detail
  if(m.t==='profile'||m.t==='reset'||m.t==='hello')mix()
  if(m.t==='town'&&(current||s.location!==here)){current='';here=s.location;mix()}
  if(m.t==='frame')packet(m.f)
  if(m.t==='toast'&&!m.bad){
   if(/锻造|淬炼|合成/.test(m.text))play('forge',.54)
   else if(/委托|交付成功|完成任务|突破|传承|奇遇录/.test(m.text))play('relic',.47,1.18)
   else if(/购|交易完成|寄售成功|存入|取回|领取/.test(m.text))play('bag',.41)
  }
 })
}
