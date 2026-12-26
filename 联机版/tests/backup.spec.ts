import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Store} from '../server/store.ts'
const {snapshot}=require('../backup.cjs')
async function test(){
 const dir=mkdtempSync(join(tmpdir(),'wj-backup-'))
 const db=new Store(join(dir,'wanjie.sqlite'))
 try{
  const c=db.login(''),a=db.create(c.aid,'上元夜',1)
  db.mutate(a.id,'a','备份测试',p=>p.gold=370)
  const dest=await snapshot(dir)
  db.mutate(a.id,'b','备份之后',p=>p.gold-=5)
  const restored=new Store(dest)
  try{
   assert.equal(restored.device(c.key),c.aid)
   assert.equal(restored.profile(a.id).gold,370)
   assert.equal(db.profile(a.id).gold,365)
  }finally{restored.close()}
  console.log('PASS live SQLite backup: WAL contents, device identity, restore and independence')
 }finally{db.close();rmSync(dir,{recursive:true,force:true})}
}
test().catch(e=>{console.error(e);process.exitCode=1})
