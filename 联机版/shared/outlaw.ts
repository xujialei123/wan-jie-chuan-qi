import {describe,type Profile} from './model.ts'

export const justice={level:2,crime:100,cap:600,fight:10,answer:20,grace:6,shield:90}
export const infamy=(n=0)=>n>=300?2:n>0?1:0
export const nameState=(n=0)=>['白名','红名','深红'][infamy(n)]
export const risk=(n=0,free=false)=>Math.max(free?30:0,[15,55,90][infamy(n)])
export const nameColor=(n=0)=>['#fff5db','#ff7769','#ff4357'][infamy(n)]
export const debt=(p:Profile)=>p.counts.crime||0
export function exposed(p:Profile){
 const entries:{k:string,slot:number,n:number}[]=[]
 for(const [slot,k] of p.equipped.entries())if(k&&!describe(k).bound)entries.push({k,slot,n:1})
 for(const [k,n] of Object.entries(p.bag)){
  const item=describe(k)
  if(item.gear&&!item.bound)entries.push({k,slot:-1,n})
 }
 return entries
}
export const amountAtRisk=(p:Profile)=>exposed(p).reduce((s,e)=>s+e.n,0)
export type PkHistory={won:boolean,opponent:string,crime:number,sku:string,where:string,rate:number,origin:string,why:string,created:number}
export type DangerState={open:boolean,guard:number,lock:number,grace:number,revenges:number[],free:boolean}
