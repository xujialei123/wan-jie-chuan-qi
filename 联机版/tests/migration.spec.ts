import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {Store} from '../server/store.ts'
import {migrations} from '../server/schema.ts'
import {settleKill,history} from '../server/outlaw.ts'
import {change} from '../server/economy.ts'
import {sellOrder,listMarket,buyOrder} from '../server/trade.ts'
import {gkey} from '../shared/model.ts'

const dir=mkdtempSync(join(tmpdir(),'wj-migrate-')),file=join(dir,'legacy.db')
try{
 const before=new DatabaseSync(file)
 before.exec('PRAGMA foreign_keys=ON;BEGIN IMMEDIATE;'+migrations.slice(0,4).join(';')+';PRAGMA user_version=4;COMMIT')
 before.exec(`INSERT INTO accounts VALUES(1,1),(2,2);
 INSERT INTO heroes(id,aid,name,norm,job,created,prefs,counts,revision) VALUES
 (1,1,'行云','行云',0,1,'{"volume":0,"fx":false}','{"kills":20}',7),
 (2,2,'鹤渡','鹤渡',2,2,'{}','{"place":3}',3);
 INSERT INTO fates VALUES('first',0,1,1,2);
 INSERT INTO guilds VALUES(1,'旧梦','旧梦',1,27,1);
 INSERT INTO members VALUES(1,1,12,1);`)
 const sku=gkey(2,3,7,5)
 before.prepare('INSERT INTO items VALUES(1,?,?,1)').run('wear',sku)
 before.close()
 let store=new Store(file)
 assert.equal(store.get('PRAGMA user_version')!.user_version,migrations.length)
 assert.equal(store.profile(1).revision,7);assert.equal(store.profile(1).prefs.volume,0)
 assert.equal(store.profile(1).prefs.fx,false);assert.equal(store.profile(1).prefs.music,true)
 assert.equal(store.profile(2).counts.place,3)
 assert.equal(store.profile(1).equipped[1],sku)
 assert.equal(store.get('SELECT score FROM guilds WHERE id=1')!.score,27)
 assert.equal(store.get('SELECT owner FROM fates WHERE scope=0')!.owner,1)
 settleKill(store,{id:'crash',winner:2,fallen:1,room:'hunt',point:{x:700,y:800},land:'雪松径',defense:false,free:false},()=>0)
 // Simulate process loss after commit, before any client received the ground packet.
 store.close();store=new Store(file)
 assert.equal(store.rescue(),1);assert.equal(store.rescue(),0)
 assert.equal(store.profile(1).equipped[1],null);assert.equal(store.profile(2).mail[sku],1)
 assert.equal(store.profile(2).counts.crime,100);assert.equal(history(store,2)[0].sku,sku)
 change(store,2,'claim','receive',{k:sku,n:1})
 sellOrder(store,2,'resale',sku,1,25)
 const [listing]=listMarket(store,1)
 assert.equal(listing.sku,sku)
 store.mutate(1,'money','测试',p=>p.gold=100)
 buyOrder(store,1,listing.id,'buyer')
 assert.equal(buyOrder(store,1,listing.id,'buyer'),0)
 assert.equal(store.profile(1).bag[sku],1);assert.equal(store.profile(2).bag[sku],undefined)
 assert.equal(store.profile(2).mail[sku],undefined)
 assert.equal(store.get('SELECT SUM(qty) n FROM items WHERE sku=?',sku)!.n,1)
 assert.deepEqual(store.all('PRAGMA foreign_key_check'),[])
 assert.equal(store.get('PRAGMA integrity_check')!.integrity_check,'ok')
 store.close()
 console.log('PASS SQLite v4 migration, saved mute compatibility, guild and global fate, committed PK loss reclaimed once after restart')
}finally{rmSync(dir,{recursive:true,force:true})}
