import {s,send,stop,onPacket,type Page} from './state.ts'
import {available,load,retain,broken,reset,background,backdrop,text,bar,btn,now,cream,jade,pale} from './art.ts'
import {scenes,floorArt,openLand,provinces} from '../shared/world.ts'
import type {Mode} from '../shared/protocol.ts'
import {career} from '../shared/model.ts'
import {rifts} from '../shared/rifts.ts'

type Intent='start'|'roam'|'hunt'|'rift'|'travel'|'party'
type Waypoint={intent:Intent,keys:string[],data:{zone:number,hard?:number,accept?:boolean,act?:string},id:number,party?:number,screen:Page}
let route:Waypoint|undefined
let waiting=false
export const blocked=()=>!!route||waiting
const people=['idle','locals']
function list(mode:Mode,zone:number){
 const result=[floorArt(mode,zone),'idle','menu','arts','icons']
 if(mode==='war')result.push('props')
 if(mode==='trial')result.push('props',zone?'deep':'units')
 if(mode==='rift'||openLand(mode)){
  const area=(mode==='rift'?rifts:provinces)[zone]
  if(area.obstacles.length)result.push('wildprops')
  for(const n of area.nests)result.push(n.i>=15?'calamities':n.i>=12?'guardians':n.i>=8?'deep':'units')
 }
 if(s.p){
  const job=career(s.p)
  if(job===3)result.push('units')
  if(job>3)result.push('sigils')
 }
 return [...new Set(result)]
}
function fetchList(keys:string[]){
 retain(keys)
 for(const key of keys)if(!available(key))void load(key)
}
function dispatch(r:Waypoint){
 route=undefined
 if(r.intent==='party')send('party',{act:'ready'})
 else send(r.intent,r.data)
}
export function travel(intent:Intent,data:Waypoint['data']){
 if(!s.p||s.frame||route)return
 const mode=intent==='roam'?'field':intent==='hunt'||intent==='rift'?intent:'trial'
 const keys=intent==='travel'?[...people,scenes[data.zone]]:list(mode,data.zone)
 stop()
 const request={keys,data,intent,id:s.id,party:s.party?.leader,screen:s.page}
 fetchList(keys)
 if(keys.every(available))dispatch(request)
 else route=request
}
onPacket(packet=>{
 if(packet.t==='reset'||packet.t==='hello'||packet.t==='frame')route=undefined
})
let previous='',needs:string[]=[]
export function transit(){
 const f=s.frame
 const key=f?'room:'+f.room:'town:'+s.location
 if(key!==previous){
  previous=key
  needs=f?list(f.mode,f.zone):[...people,scenes[s.location],'menu','treasure','faces']
 }
 const r=route
 if(r&&(s.id!==r.id||r.screen!==s.page||r.party!==s.party?.leader||s.party&&['party','start'].includes(r.intent)&&s.party.zone!==r.data.zone))route=undefined
 const keys=route?.keys||needs
 fetchList(keys)
 const done=keys.filter(available).length
 const arrived=!!f||s.town.some(h=>h.id===s.id)
 waiting=done<keys.length||!arrived
 if(!waiting){
  if(route)dispatch(route)
  return false
 }
 reset()
 background('bg');backdrop('#061521bd')
 const retry=keys.some(broken)
 text(retry?'正在重试载入…':arrived?'正在载入场景与人物':'正在等候角色进入',640,307,31,cream,'center',true)
 bar(413,367,454,7,done/keys.length,jade)
 text(done+' / '+keys.length+'    ·    '+(route?'准备好后再启程':'即将抵达'),640,420,21,pale)
 if(route)btn(540,482,200,60,'取消启程',()=>{route=undefined;waiting=false})
 return true
}
