import {randomUUID} from 'node:crypto'
import {Combat} from '../shared/combat/combat.ts'
import {counted} from '../shared/model.ts'
import {resetDay} from '../shared/economy.ts'
import type {Mode} from '../shared/protocol.ts'
import {DropBoard,loot,chance} from './drops.ts'
import type {Player} from './actors.ts'
import type {Store} from './store.ts'

export class Battle extends Combat<Store,DropBoard>{
 constructor(store:Store,mode:Mode,zone:number,hard:number,ids:number[]){
  const id=randomUUID()
  super(store,mode,zone,hard,ids,id,chance,ground=>new DropBoard(store,id,ground))
 }
 protected prizes(i:number){return loot(i,this.hard,undefined,this.mode==='rift')}
 protected settleTrial(p:Player,win:boolean){
   const saved=this.store.mutate(p.id,'report:'+this.id,win?'秘境通关':'秘境失利',a=>{
    resetDay(a)
    if(win){
     counted(a,'wins');counted(a,'clear'+this.zone);counted(a,'dailyWin')
     if(this.hard)counted(a,'hard')
     if(this.partySize>1)counted(a,'team')
     a.gold+=30*(1+this.hard);a.xp+=80*(1+this.hard)
    }
    const ms=Math.round(this.elapsed*1000)
    this.store.run('INSERT INTO records VALUES (?,?,?,?,?,?,?,?,?)',this.id,p.id,this.zone,this.hard,this.partySize,ms,win?1:0,JSON.stringify(this.sheets),Date.now())
    return {用时:Math.floor(this.elapsed)+'秒',击败:this.kills}
   })
   this.sync(p,saved)
 }
}
