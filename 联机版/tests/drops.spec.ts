import {Store} from '../server/store.ts'
import {gkey} from '../shared/model.ts'
import {rng,names,pools} from '../shared/loot.ts'
import {DropBoard,loot} from '../server/drops.ts'
import assert from 'node:assert/strict'
const s=new Store(':memory:'),b=new DropBoard(s,'secret')
const a=s.create(s.login('').aid,'顾归',2).id,o=s.create(s.login('').aid,'风流',3).id
const x={x:650,y:630},k=gkey(1,1)
const win=()=>b.award(a,'K1',x,[{sku:k,qty:1},{sku:'jade',qty:6},{sku:'herb',qty:3}],{enemy:2})
const {created}=win()
assert.equal(created.length,3);assert.equal(win().created.length,0)
assert.equal(b.pick(o,x,'one',created[0].uid).taken.length,0)
assert.equal(b.pick(a,{x:300,y:1500},'batch').taken.length,0)
assert.equal(b.pick(a,x,'auto').taken.length,0)
assert.equal(b.pick(a,x,'one',created[0].uid).taken.length,1)
assert.equal(b.pick(a,x,'one',created[0].uid).taken.length,0)
assert.equal(b.pick(a,x,'batch').taken.length,2)
assert.equal(s.profile(a).gold,6);assert.equal(s.profile(a).counts.kills,1)
s.mutate(a,'pref','测试',p=>{p.prefs={...p.prefs,pickup:'auto',materials:false,quality:2}})
b.award(a,'K2',x,[{sku:gkey(0,2,2),qty:1},{sku:k,qty:1},{sku:'herb',qty:20}],{enemy:4})
assert.equal(b.pick(a,x,'auto').taken.length,1)
s.mutate(a,'load','测试',p=>p.bag.herb=260)
assert.equal(b.pick(a,x,'batch').blocked,true)
b.retire(a);assert.ok(s.profile(a).mail[k]);assert.equal(s.all("SELECT * FROM pending").length,0)
for(const n of [1000,10000])for(let i=0;i<names.length;i++){
 const r=rng(7744+i),expected=pools[i][3]/100
 let count=0,multi=0
 for(let j=0;j<n;j++){
 const items=loot(i,0,r)
 if(items.some(d=>d.sku.startsWith("g.")&&d.sku.split('.')[2]==='1'))count++
 if(items.filter(d=>d.sku.startsWith("g.")).length>1)multi++
 }
 assert.ok(Math.abs(count-n*expected)<=4*Math.sqrt(n*expected*(1-expected)))
 if(n===10000)assert.ok(multi)
}
s.close();console.log("PASS drops: personal rights, range, once, manual, batch, auto grade/materials, overweight, mail, "+names.length+" x 11000 rolls")
