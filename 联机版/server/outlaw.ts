import {check,counted,describe,take,type Profile} from '../shared/model.ts'
import {debt,exposed,justice,risk,type PkHistory} from '../shared/outlaw.ts'
import type {Pt} from '../shared/ground.ts'
import {chance,type Drop} from './drops.ts'
import type {Store} from './store.ts'

export type PkOutcome={id:string,room:string,land:string,winner:number,fallen:number,defense:boolean,free:boolean,point:Pt}
export function chooseLoss(p:Profile,random=chance){
 const candidates=exposed(p)
 let n=Math.floor(random()*candidates.reduce((s,e)=>s+e.n,0))
 for(const e of candidates)if((n-=e.n)<0)return e
}
export function settleKill(db:Store,event:PkOutcome,random=chance,now=Date.now()){
 const {id,room,winner,fallen,point,defense,land,free}=event
 return db.tx(()=>{
  if(db.get('SELECT 1 FROM field_kills WHERE id=?',id))return undefined
  const won=db.profile(winner),lost=db.profile(fallen)
  const accounts=db.all('SELECT DISTINCT aid FROM heroes WHERE id IN (?,?)',winner,fallen)
  check(accounts.length===2,'同账号不能相互交战')
  const reason=free?'自由争夺':defense?'正当还击':debt(lost)?'讨伐红名':'主动击杀'
  const gain=reason==='主动击杀'?Math.min(justice.crime,justice.cap-debt(won)):0
  if(gain)counted(won,'crime',gain)
  counted(won,'pkWins');counted(lost,'pkLosses')
  if(reason==='讨伐红名')counted(won,'outlaws')
  const shield=(lost.counts.safeLootUntil||0)>now
  const rate=shield?0:risk(debt(lost),free)
  const gear=rate&&random()<rate/100?chooseLoss(lost,random):undefined
  const sku=gear?.k||'',origin=gear?gear.slot<0?'包裹':'穿戴':shield?'护装期':''
  const drops:Drop[]=[]
  if(gear){
   if(gear.slot<0)take(lost,sku,1,true)
   else lost.equipped[gear.slot]=null
   lost.counts.safeLootUntil=now+justice.shield*1000
   const uid='pk:'+id
   db.run('INSERT INTO pending VALUES(?,?,?,?,?,?,?,?)',uid,room,winner,sku,1,point.x,point.y,now)
   drops.push({uid,sku,qty:1,...point})
  }
  db.run('INSERT INTO field_kills VALUES(?,?,?,?,?,?,?,?,?,?)',id,winner,fallen,land,gain,rate,sku,origin,reason,now)
  db.save(won);db.save(lost)
  const detail={区域:land,缘由:reason,装备:sku?describe(sku).name:'无',位置:origin}
  db.log(winner,'fight:'+id,'争夺胜出',0,{...detail,对手:lost.name,恶值:gain})
  db.log(fallen,'fight:'+id,'争夺落败',0,{...detail,对手:won.name})
  return {won,lost,gain,drops,rate,reason,origin}
 })
}
export function history(db:Store,id:number):PkHistory[]{
 return db.all(`SELECT k.winner,k.land,k.crime,k.rate,k.sku,k.origin,k.reason,k.created,w.name AS win_name,f.name AS loss_name
 FROM field_kills k JOIN heroes w ON w.id=k.winner JOIN heroes f ON f.id=k.fallen
 WHERE k.winner=? OR k.fallen=? ORDER BY k.created DESC,k.id DESC LIMIT 40`,id,id)
 .map(e=>({won:e.winner===id,opponent:e.winner===id?e.loss_name:e.win_name,
  where:e.land,crime:e.winner===id?e.crime:0,sku:e.sku,origin:e.origin,rate:e.rate,why:e.reason,created:e.created}))
}
