import {strict as assert} from 'node:assert'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {Store} from '../server/store.ts'
import {Postgres,localTarget} from '../server/postgres.ts'
import {testConfig} from './storage.ts'
import {pgMigrations} from '../server/pg-schema.ts'
import {gkey} from '../shared/model.ts'
import {leaders} from '../server/society.ts'
import {sellOrder,listMarket,buyOrder} from '../server/trade.ts'
import {settleKill} from '../server/outlaw.ts'
const target=testConfig()
if(typeof target==='string')throw Error('Use an isolated, local WJ_QA_PG=1 environment')
const schema=target.schema
const previous=new Postgres(target)
try{
 previous.exec('BEGIN')
 previous.exec(pgMigrations.slice(0,4).join(';'))
 previous.exec("UPDATE game_schema SET version=4 WHERE id=1")
 previous.exec("INSERT INTO accounts(created) VALUES (10),(20)")
 previous.exec("INSERT INTO heroes(aid,name,norm,job,created) VALUES(1,'长风','长风',0,10),(2,'南海','南海',1,20)")
 previous.exec("INSERT INTO fates VALUES('unique',0,2,1,1)")
 previous.exec('COMMIT')
}finally{previous.close()}
let db=new Store(target)
const sku=gkey(2,3,7,5),dir=mkdtempSync(join(tmpdir(),'wj-postgres-'))
function backup(action:string,dbname:string,file='',want=0){
 const env={...process.env,WJ_QA_SCHEMA:schema,PGDATABASE:dbname,WJ_BACKUP_DIR:dir}
 const cp=spawnSync(process.execPath,['deploy/pg-backup.cjs',action,file],{env,encoding:'utf8',windowsHide:true})
 assert.equal(cp.status,want,cp.stderr);return cp.stdout.trim()
}
try{
 assert.equal(db.get('SELECT version FROM game_schema')!.version,pgMigrations.length)
 assert.equal(db.profile(1).name,'长风');assert.equal(db.profile(1).prefs.music,true)
 assert.throws(()=>new Store(target),/LEASE_BUSY/)
 assert.throws(()=>db.tx(()=>db.run("INSERT INTO items VALUES(0,'bag','pot',1)")),/23503/)
 assert.throws(()=>db.tx(()=>db.run("UPDATE heroes SET gold=-1 WHERE id=1")),/23514/)
 assert.equal(db.get("SELECT '?' AS q,CAST(? AS bigint) AS n",8900001000)?.n,8900001000)
 const user=db.login(''),id=db.create(user.aid,'浮云客',3).id
 assert.equal(id,3)
 db.mutate(id,'gain','测试',p=>{p.counts.duels=5;p.counts.form=6;p.gold=2**39+12;p.prefs.volume=0})
 assert.equal(db.cards(user.aid)[0].job,6)
 assert.equal(leaders(db).duels[0].wins,5)
 db.mutate(1,'armor','战利品',p=>p.equipped[1]=sku)
 settleKill(db,{id:'crash',winner:2,fallen:1,room:'hunt',point:{x:700,y:800},land:'雪松径',defense:false,free:false},()=>0)
 const path=backup('backup','wanjie_qa')
 assert.equal(db.rescue(),1);assert.equal(db.rescue(),0)
 assert.equal(db.profile(2).mail[sku],1)
 assert.equal(db.profile(1).equipped[1],null)
 db.mutate(2,'move','测试',p=>{p.bag[sku]=p.mail[sku];delete p.mail[sku]})
 sellOrder(db,2,'sell',sku,1,20)
 buyOrder(db,id,listMarket(db,id)[0].id,'buy')
 assert.equal(db.profile(id).bag[sku],1)
 assert.equal(db.profile(id).gold,2**39-8)
 assert.ok(db.integrity())
 db.close();db=new Store(target)
 assert.equal(db.device(user.key),user.aid)
 assert.equal(db.profile(id).bag[sku],1)
 backup('restore','wanjie_qa',path,1)
 const sha=readFileSync(path+'.sha256')
 writeFileSync(path+'.sha256','x'.repeat(64))
 backup('restore','wanjie_restore',path,1)
 writeFileSync(path+'.sha256',sha)
 backup('restore','wanjie_restore',path)
 backup('restore','wanjie_restore',path,1)
 const mirror=new Store({...localTarget(target.schema),database:'wanjie_restore'})
 try{
  assert.equal(mirror.get('SELECT owner FROM fates WHERE scope=0')?.owner,2)
  assert.equal(mirror.device(user.key),user.aid)
  assert.equal(mirror.profile(id).gold,2**39+12)
  assert.equal(mirror.profile(id).prefs.volume,0)
  assert.equal(mirror.rescue(),1);assert.equal(mirror.rescue(),0)
  assert.equal(mirror.profile(2).mail[sku],1)
  assert.equal(mirror.profile(1).equipped[1],null)
  assert.equal(mirror.profile(id).bag[sku],undefined)
  assert.equal(mirror.create(user.aid,'晚钟',1).id,4)
  assert.ok(mirror.integrity())
 }finally{mirror.close()}
 console.log('PASS PostgreSQL v4 upgrade, Unicode, int64, exclusive session, foreign key & check rollback, trade, dump/restore, checksum, identity sequence and pending gear recovery')
}finally{db.close();rmSync(dir,{recursive:true,force:true})}
