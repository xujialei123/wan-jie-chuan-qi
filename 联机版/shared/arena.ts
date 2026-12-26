import type {NodePoint} from './protocol.ts'
export const pointRadius=138, goal=120, revival=6, campLimit=4
export const banners=['#ff9774','#7bdeff']
export function nodes():NodePoint[]{
 return [{x:536,y:575,name:'天枢'},{x:960,y:905,name:'中军'},{x:1384,y:1235,name:'摇光'}].map(p=>({...p,held:0,progress:0,contested:false}))
}
export const arenaTitle=(mode:string)=>mode==='war'?'烽火台':'论剑台'
export const isArena=(mode?:string)=>mode==='duel'||mode==='war'
export const decision={win:'胜',lose:'负',draw:'平'}
export const agreement=(war:boolean)=>war?'双方宗主先入场，同门可自愿增援至四人。占点得分，阵亡六秒复活。提前离场记负。':'九十秒单挑，先倒地或提前离场判负。时间到比较剩余气血比例。'
export const fairness='按职业统一属性，禁用丹药，不掉装备。'
