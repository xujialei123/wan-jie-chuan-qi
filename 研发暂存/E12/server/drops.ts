import {bonus} from '../shared/fortune.ts'
import { randomInt } from 'node:crypto'
import { dist,standard,unit,type Pt } from '../shared/ground.ts'
import { roll,names,ancients } from '../shared/loot.ts'
import { add,check,counted,describe,fit,gkey,grant,type Profile } from '../shared/model.ts'
import { resetDay } from '../shared/economy.ts'
import type { Store } from './store.ts'

export const chance=()=>randomInt(0x1000000)/0x1000000
export type Drop=Pt&{uid:string,sku:string,qty:number}
export type Prize={sku:string,qty:number}
import {grade} from '../shared/combat/grades.ts'
export {grade,type Grade} from '../shared/combat/grades.ts'
export function loot(i:number,hard:number,random=chance,free=false,lucky=false){
 const g=grade(i),prizes:Prize[]=[],d=roll(i,random,free)
 if(d.gold)prizes.push({sku:"jade",qty:d.gold*(1+hard)})
 if(d.mat)prizes.push({sku:[0,2,4,9].includes(i)?'herb':'ore',qty:(g==='boss'?4:g==='elite'?2:1)+hard})
 for(const a of d.gear)prizes.push({sku:gkey(a.id,a.q,a.affix),qty:1})
 if(g==='boss'){
   prizes.push({sku:i===11||i===14?'scale':'feather',qty:1+hard})
   prizes.push({sku:'seal',qty:2+hard})
   if(hard>0&&random()<[0,.25,.58][hard])prizes.push({sku:gkey(Math.floor(random()*20),random()<.16*hard?3:2,Math.floor(random()*9)),qty:1})
 }else if(g==='elite'&&random()<.6)prizes.push({sku:'seal',qty:1})
 if(free){
  if(g==='boss'){
   const rare=ancients[i]
   if(rare){
    prizes.push({sku:rare.resource,qty:1})
    if(random()*100<rare.myth)prizes.push({sku:gkey(rare.id,4,Math.floor(random()*9)),qty:1})
    if(random()*100<rare.lore)prizes.push({sku:'lore',qty:1})
    if(random()*100<rare.wisp)prizes.push({sku:'wisp',qty:1})
   }
  }
 }
 if(g!=='boss'){
  if(lucky){
   for(const d of prizes)if(!d.sku.startsWith('g.'))d.qty*=2
   prizes.push({sku:gkey(Math.floor(random()*20),random()<.18?2:1,Math.floor(random()*9)),qty:1})
  }
  if(bonus(i,free,lucky,random))prizes.push({sku:gkey(Math.floor(random()*20),4,Math.floor(random()*9)),qty:1})
 }
 return prizes
}
export class DropBoard{
 private piles=new Map<number,Drop[]>()
 constructor(readonly s:Store,readonly room:string,readonly ground=standard){}
 for(id:number){return this.piles.get(id)||[]}
 award(owner:number,nonce:string,center:Pt,prizes:Prize[],meta:{enemy?:number,hard?:number,world?:boolean,chest?:boolean,lucky?:boolean}={}){
  const result=this.s.tx(()=>this.prepare(owner,nonce,center,prizes,meta))
  this.attach(owner,result.created)
  return result
 }
 prepare(owner:number,nonce:string,center:Pt,prizes:Prize[],meta:{enemy?:number,hard?:number,world?:boolean,chest?:boolean,lucky?:boolean}={}){
  const op='drop:'+this.room+':'+nonce
  const created:Drop[]=[]
  const p=this.s.apply(owner,op,meta.chest?'开启宝匣':'击败',p=>{
   resetDay(p)
   const {enemy,hard,world}=meta
   if(enemy!==undefined){
    const type=grade(enemy)
    counted(p,'kills');counted(p,'dailyKills');counted(p,'mob'+enemy)
    if(meta.lucky)counted(p,'luckyKills')
    if(type==='boss'){counted(p,'boss');if(world)counted(p,'world')}
    if(p.counts.crime>0)p.counts.crime=Math.max(0,p.counts.crime-(type==='boss'?15:type==='elite'?4:1))
    p.xp+=(type==='boss'?92:type==='elite'?30:12)*(1+(hard||0))
   }
   if(meta.chest)counted(p,'chests')
   for(const [idx,d] of prizes.entries()){
    const angle=idx*2.39996
    const a={x:center.x,y:center.y,r:4}
    this.ground.move(a,unit(Math.cos(angle),Math.sin(angle)),(idx===0?0:50+idx*10))
    const entry={...d,x:a.x,y:a.y,uid:op+':'+owner+':'+idx}
    this.s.run("INSERT INTO pending VALUES(?,?,?,?,?,?,?,?)",entry.uid,this.room,owner,d.sku,d.qty,a.x,a.y,Date.now())
    created.push(entry)
   }
   return {来源:enemy===undefined?'宝匣':(meta.lucky?'幸运 · ':'')+names[enemy],掉落:prizes}
  })
  return {p,created}
 }
 attach(owner:number,created:Drop[]){
  if(created.length){
   const pile=this.for(owner)
   pile.push(...created);this.piles.set(owner,pile)
  }
 }
 pick(owner:number,from:Pt,mode:'one'|'batch'|'auto'|'settled',uid?:string){
  const pile=this.for(owner)
  const p=this.s.profile(owner)
  const nearby=pile.filter(d=>(mode==='settled'||dist(from,d)<=(mode==='one'?185:mode==='batch'?270:118))&&(!uid||uid===d.uid))
  if(mode==='auto'&&p.prefs.pickup!=='auto')return {p,taken:[],blocked:false,found:0}
  const candidates=nearby.filter(d=>{
   if(mode!=='auto')return true
   const t=describe(d.sku)
   return t.gear?t.q>=p.prefs.quality:t.key==='jade'||p.prefs.materials
  }).sort((a,b)=>mode==='one'?dist(a,from)-dist(b,from):describe(b.sku).q-describe(a.sku).q)
  if(mode==='one')candidates.splice(1)
  if(!candidates.length)return {p,taken:[],blocked:false,found:nearby.length}
  const taken:Drop[]=[]
  let blocked=false
  this.s.tx(()=>{
   const initial=p.gold
   for(const d of candidates){
    if(d.sku!=='jade'&&fit(p,d.sku)<d.qty){blocked=true;continue}
    const res=this.s.run("DELETE FROM pending WHERE owner=? AND room=? AND uid=?",owner,this.room,d.uid)
    check(res.changes===1,'物品已被取走')
    grant(p,d.sku,d.qty,false)
    if(describe(d.sku).gear)counted(p,'loot',d.qty)
    taken.push(d)
   }
   if(taken.length){
    this.s.save(p);this.s.log(owner,'take:'+taken[0].uid,'拾取',p.gold-initial,taken.map(d=>[d.sku,d.qty]))
   }
  })
  this.piles.set(owner,pile.filter(d=>!taken.includes(d)))
  return {p,taken,blocked,found:nearby.length}
 }
 retire(id:number){
  this.s.rescue(id,this.room);this.piles.delete(id)
 }
}
