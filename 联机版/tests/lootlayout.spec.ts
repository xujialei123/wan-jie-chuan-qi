import assert from 'node:assert/strict'
import {arrange,collides} from '../client/lootlayout.ts'
const items=['jade','g.0.3.2.0','g.2.2.-1.0','jade','scale','feather','pot'].map((sku,i)=>({sku,uid:String(i),x:424,y:700,qty:i+1}))
const rows=arrange(items,items[0],true,0,720)
assert.equal(rows[0].item.q,3);assert.ok(rows[0].tag)
assert.equal(rows.length,items.length)
const tags=rows.flatMap(v=>v.tag?[v.tag]:[])
for(const row of rows){
 assert.equal(row.d.x,424);assert.equal(row.d.y,700)
 const spot={x:row.x,y:row.y-16,w:row.item.gear?46:37,h:row.item.gear?46:37}
 assert.ok(tags.every(v=>!collides(v,spot)))
}
for(const a of tags)for(const b of tags)if(a!==b)assert.ok(!collides(a,b))
assert.ok(!arrange(items,items[0],false,0,720).some(r=>r.tag))
console.log('PASS loot labels: dense drops, rarity order, independent hit locations, unchanged server coordinates')
