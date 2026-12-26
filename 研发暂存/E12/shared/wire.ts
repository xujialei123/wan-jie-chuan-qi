import type {BattleFrame,Entity,Packet,Sheet,Visual} from './protocol.ts'

// A separate baseline per ordered socket. Call encode only for packets actually sent.
// Complete rows on joins and periodic keyframes, changes in between. An omitted entity left the scene.
type Row={id:number}
type Update<T extends Row>=T|number|[number,...unknown[]]
type Columns<T>=ReadonlyArray<Exclude<keyof T,'id'>>
const actors=['name','job','i','camp','x','y','face','moving','hp','max','r','shield','flash','stun','pose','air','cast','dash','immune','wind','charge','breakTime','skill','revive','ward','owner','offline','slow','guild','mark','crime','open','safe','aura','lucky'] as const satisfies Columns<Entity>
const sheets=['name','job','camp','damage','healed','absorbed','rescues','dodges','slain','downs','aided','guarded'] as const satisfies Columns<Sheet>
type AssertComplete<T extends never>=T
type ActorCoverage=AssertComplete<Exclude<keyof Entity,typeof actors[number]|'id'>>
type ScoreCoverage=AssertComplete<Exclude<keyof Sheet,typeof sheets[number]|'id'>>
function pack<T extends Row>(rows:T[],keys:Columns<T>,before:T[]):Update<T>[]{
 if(!before.length)return rows
 const known=new Map(before.map(row=>[row.id,row]))
 return rows.map((row):Update<T>=>{
  const last=known.get(row.id)
  if(!last)return row
  let values:[number,...unknown[]]|undefined
  for(let i=0;i<keys.length;i++){
   const k=keys[i]
   if(row[k]===last[k])continue
   if(!values)values=[row.id]
   values.push(i,row[k]??null)
  }
  return values||row.id
 })
}
function unpack<T extends Row>(rows:Update<T>[],keys:Columns<T>,before:T[]):T[]{
 const known=new Map(before.map(row=>[row.id,row]))
 return rows.map(row=>{
  if(typeof row==='number')return known.get(row)!
  if(!Array.isArray(row))return row
  const out={...known.get(row[0])!}
  for(let i=1;i<row.length;i+=2){
   const k=keys[Number(row[i])]
   if(row[i+1]===null)delete out[k]
   else out[k]=row[i+1] as T[typeof k]
  }
  return out
 })
}
const precise=(n:number)=>Math.round(n*10)/10
function visual(v:Visual){
 const a=[v.type,precise(v.x),precise(v.y),v.color,v.r,v.time,v.label]
 if(v.end.x!==v.x||v.end.y!==v.y)a.push(precise(v.end.x),precise(v.end.y))
 return a
}
function effect(a:ReturnType<typeof visual>):Visual{
 return {type:String(a[0]),x:+a[1],y:+a[2],color:String(a[3]),r:+a[4],time:+a[5],label:String(a[6]),end:{x:+(a[7]??a[1]),y:+(a[8]??a[2])}}
}
type Wire=Omit<BattleFrame,'actors'|'totals'|'fx'|'drops'>&{actors:Update<Entity>[],totals:Update<Sheet>[],fx:ReturnType<typeof visual>[],drops?:BattleFrame['drops']}
export class Writer{
 last?:BattleFrame
 private index=0
 encode(v:Packet){
  if(v.t!=='frame'){
   if(v.t==='town'||v.t==='reset')this.last=undefined
   return JSON.stringify(v)
  }
  const f=v.f,prev=this.last?.room===f.room&&++this.index%24!==0?this.last:undefined
  const same=prev&&prev.drops.length===f.drops.length&&f.drops.every((d,i)=>d===prev.drops[i])
  const data:Wire={...f,actors:pack(f.actors,actors,prev?.actors||[]),totals:pack(f.totals,sheets,prev?.totals||[]),fx:f.fx.map(visual),drops:same?undefined:f.drops}
  const out=JSON.stringify({t:'tick',f:data})
  this.last=f
  return out
 }
}
export class Reader{
 last?:BattleFrame
 decode(text:string):Packet{
  const v=JSON.parse(text) as Packet|{t:'tick',f:Wire}
  if(v.t!=='tick'){
   if(v.t==='town'||v.t==='reset')this.last=undefined
   return v
  }
  const d=v.f,prev=this.last?.room===d.room?this.last:undefined
  const f:BattleFrame={...d,actors:unpack(d.actors,actors,prev?.actors||[]),totals:unpack(d.totals,sheets,prev?.totals||[]),fx:d.fx.map(effect),drops:d.drops??prev?.drops??[]}
  this.last=f
  return {t:'frame',f}
 }
}
