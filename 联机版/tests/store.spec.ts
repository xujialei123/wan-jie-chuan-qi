import assert from "node:assert/strict"
import {mkdtempSync,rmSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {Store} from "../server/store.ts"
import {add,gkey} from "../shared/model.ts"
const dir=mkdtempSync(join(tmpdir(),"wj-regress-")),file=join(dir,"test.db")
try{
 let s=new Store(file)
 const a=s.login(''),b=s.login(''),c=s.login('')
 const p=s.create(a.aid,'栖迟',3)
 assert.equal(s.login(a.key).aid,a.aid)
 assert.equal(s.owns(b.aid,p.id),false)
 assert.throws(()=>s.create(b.aid,'栖迟',0))
 s.create(b.aid,'Lan01',2)
 assert.throws(()=>s.create(b.aid,'lan01',0))
 assert.throws(()=>s.pair(b.aid,a.aid,b.key))
 s.pair(c.aid,a.aid,c.key);assert.equal(s.device(c.key),a.aid)
 for(let i=0;i<3;i++)s.create(a.aid,'角色'+i,i)
 assert.throws(()=>s.create(a.aid,'第五角色',0))
 s.mutate(p.id,'gain','测试',x=>{x.gold+=320;x.prefs.pickup='manual';add(x.bag,gkey(2,2,1),2)})
 s.mutate(p.id,'gain','测试',x=>{x.gold+=320})
 assert.throws(()=>s.mutate(p.id,'rollback','测试',x=>{x.gold+=40;add(x.bag,'ore',500)}))
 assert.throws(()=>s.tx(()=>s.save(p)))
 assert.equal(s.profile(p.id).gold,320)
 s.run("INSERT INTO pending VALUES('D1','R',?,'herb',13,17,18,0)",p.id)
 s.close()
 s=new Store(file)
 assert.equal(s.device(a.key),a.aid);assert.equal(s.cards(a.aid).length,4)
 assert.equal(s.rescue(),1);assert.equal(s.rescue(),0)
 const restored=s.profile(p.id)
 assert.equal(restored.mail.herb,13);assert.equal(restored.prefs.pickup,'manual')
 assert.equal(restored.bag[gkey(2,2,1)],2)
 assert.equal(restored.equipped[0],p.equipped[0])
 assert.equal(s.get('PRAGMA integrity_check')?.integrity_check,'ok')
 s.close()
 console.log('PASS SQL: device pairing, ownership, 4 slots, Unicode, duplicate op, stale writes, rollback, restart & orphan recovery')
}finally{rmSync(dir,{recursive:true,force:true})}
