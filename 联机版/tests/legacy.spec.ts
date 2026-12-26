import {Store} from '../server/store.ts'
import {change} from '../server/economy.ts'
import {legacies} from '../shared/legacy.ts'
import {career} from '../shared/model.ts'
import assert from 'node:assert/strict'
const db=new Store(':memory:'),aid=db.login('').aid,p=db.create(aid,'化生',3)
try{
 let i=0
 const form=(n:number)=>change(db,p.id,'form'+i++,'form',{i:n})
 for(const k of [0,1,2,4,5,6])assert.throws(()=>form(k))
 for(let k=4;k<=6;k++){
  db.mutate(p.id,'finish'+k,'条件',v=>{
   for(const [field,n] of legacies[k-4].conditions)v.counts[field]=n
  })
  const v=form(k)
  assert.equal(career(v),k);assert.equal(db.cards(aid)[0].job,k)
  assert.equal(v.counts['class'+k],1)
  assert.equal(v.job,3);assert.equal(v.counts.legend,undefined)
  assert.equal(career(form(3)),3)
  assert.deepEqual(v.equipped,p.equipped)
 }
 console.log('PASS 3 special classes: independent progression, original job preserved, account card and equipment')
}finally{db.close()}
