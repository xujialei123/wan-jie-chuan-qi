import {grade} from './combat/grades.ts'
// Percent per eligible player, independently of all existing quality draws.
export function fortune(i:number,rich=false){
 const kind=grade(i),elite=kind==='elite'
 const spawn=kind==='boss'?0:(elite?4:2)*(rich?2:1)
 const myth=kind==='boss'?0:(elite?.01:.002)*(rich?3:1)
 return {spawn,myth,luckyMyth:myth*25}
}
export function bonus(i:number,rich:boolean,lucky:boolean,random:()=>number){
 const f=fortune(i,rich),rate=lucky?f.luckyMyth:f.myth
 return rate>0&&random()*100<rate
}
export const tradeDistance=204
