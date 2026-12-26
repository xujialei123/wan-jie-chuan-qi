import type {Drop} from '../shared/protocol.ts'
import {describe} from '../shared/model.ts'
import {dist,type Pt} from '../shared/ground.ts'

type Footprint=Pt&{w:number,h:number}
export const collides=(a:Footprint,b:Footprint)=>Math.abs(a.y-b.y)<(a.h+b.h)/2+2&&Math.abs(a.x-b.x)<(a.w+b.w)/2+2
// Draw positions only. The server always uses the unchanged drop location and uid.
export function arrange(drops:Drop[],me:Pt,labels:boolean,top:number,bottom:number){
 const footprints:Footprint[]=[]
 const rows=drops.map(d=>{
  const item=describe(d.sku)
  return {d,item,near:dist(me,d)<=185,x:d.x,y:d.y*.6,tag:undefined as undefined|Footprint&{label:string}}
 }).sort((a,b)=>Number(!!b.item.gear)-Number(!!a.item.gear)||b.item.q-a.item.q||a.d.uid.localeCompare(b.d.uid))
 for(const v of rows){
  const spot={x:v.x,y:v.y-16,w:v.item.gear?46:37,h:v.item.gear?46:37}
  for(let i=1;i<=16&&footprints.some(t=>collides(spot,t));i++){
   const radius=47*Math.ceil(i/8),angle=i*Math.PI/4+(i>8?.38:0)
   spot.x=v.x+Math.cos(angle)*radius;spot.y=v.y-16+Math.sin(angle)*radius
  }
  footprints.push(spot);v.x=spot.x;v.y=spot.y+16
 }
 if(labels)for(const v of rows){
  const {d,item,near,x,y}=v
  if(!item.gear&&!near&&d.sku==='jade')continue
  const label=item.name+(d.qty>1?' ×'+d.qty:''),w=label.length*18+24
  for(const [dx,dy] of [[0,25],[0,54],[0,-58],[0,83],[-w*.57,30],[w*.57,30],[0,-87],[0,112]]){
   const b={x:x+dx,y:y+dy,w,h:26,label}
   if(b.y<top+14||b.y>bottom-14||footprints.some(t=>collides(t,b)))continue
   v.tag=b;footprints.push(b);break
  }
 }
 return rows
}
