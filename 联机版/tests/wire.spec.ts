import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {Battle} from '../server/battle.ts'
import {Reader,Writer} from '../shared/wire.ts'
import type {BattleFrame} from '../shared/protocol.ts'
import {gkey} from '../shared/model.ts'

const db=new Store(':memory:'),ids=['雨落','云归','花开'].map((name,i)=>db.create(db.login('').aid,name,i).id)
try{
 const r=new Battle(db,'trial',0,0,ids)
 const readers=ids.map(()=>new Reader()),writers=ids.map(()=>new Writer())
 const [a,b]=[...r.players.values()]
 let raw=0,compact=0
 const send=(i:number,f:BattleFrame)=>{
  const data={t:'frame' as const,f}
  const text=writers[i].encode(data)
  const value=readers[i].decode(text)
  const expected=JSON.parse(JSON.stringify(data))
  for(const v of expected.f.fx)for(const obj of [v,v.end])for(const k of ['x','y'])obj[k]=Math.round(obj[k]*10)/10
  assert.deepEqual(value,expected)
  raw+=JSON.stringify(data).length;compact+=text.length
  return value
 }
 const k=gkey(2,2,2)
 r.started=true;r.countdown=0
 for(let j=0;j<90;j++){
  if(j===3||j===16)r.board.award(a.id,'k'+j,a,[{sku:k,qty:1}])
  if(j===7||j===21)r.pick(a,undefined,false,true)
  if(j===10)r.remove(ids[2])
  if(j===12){r.add(ids[2]);r.press(a,2)}
  if(j===30){readers[0]=new Reader();writers[0]=new Writer()}
  if(j===52)b.offline=true
  if(j===55)b.offline=false
  if(j%7===0)r.input(a,.8,.2,true)
  for(let n=0;n<3;n++)r.step()
  r.sendFrames(p=>{
   const i=ids.indexOf(p.id)
   if(i===1&&j%3===0)return
   const f=r.snapshot(p)
   if(p!==a)assert.equal(f.drops.length,0)
   if(j===4||j===17)assert.equal(f.drops.length,p===a?1:0)
   send(i,f)
  })
  r.clearEvents()
 }
 const next=new Battle(db,'trial',1,0,ids)
 send(0,next.snapshot(next.players.get(a.id)!))
 assert.ok(compact<raw*.68)
 console.log('PASS ordered wire: private drops, add/remove, reconnect, skipped sends, 24-frame keys, new room. Bytes '+Math.round(compact*100/raw)+'%')
}finally{db.close()}
