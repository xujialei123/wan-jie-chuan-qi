import assert from 'node:assert/strict'
import {Store} from './storage.ts'
import {Hub} from '../server/hub.ts'
import {post,threads} from '../server/post.ts'
import {contact} from '../server/society.ts'
import type {Packet} from '../shared/protocol.ts'
const db=new Store(':memory:'),h=new Hub(db)
function player(name:string){
 const owner=db.login(''),id=db.create(owner.aid,name,0).id,events:Packet[]=[]
 const link=h.open(owner.aid,owner.key,m=>events.push(m))
 h.enter(link,id)
 return {owner,id,events,link,u:link.member!}
}
try{
 const a=player('见青山'),b=player('落梅'),c=player('晓月')
 const letter={t:'letter',rid:'from_a_0001',text:'回城后一起炼器吗？',other:b.id}
 assert.throws(()=>post(h,a.u,letter))
 assert.throws(()=>post(h,a.u,{...letter,other:a.id}))
 contact(db,a.id,b.id,'friend')
 contact(db,b.id,c.id,'friend')
 for(const text of ['','\u200b\u202d','仙'.repeat(61),{},null])assert.throws(()=>post(h,a.u,{...letter,text}))
 h.close(b.link)
 post(h,a.u,letter);post(h,a.u,letter)
 assert.equal(db.get('SELECT count(*) n FROM letters')!.n,1)
 assert.throws(()=>post(h,a.u,{...letter,rid:'0002_long'}),/发言过快/)
 const id=db.get('SELECT id FROM letters')!.id
 const receive={t:'mailbox',other:a.id}
 assert.throws(()=>post(h,c.u,receive))
 post(h,c.u,{t:'mailbox',other:b.id})
 assert.ok(!JSON.stringify(c.events).includes('一起炼器'))
 const after:Packet[]=[],back=h.open(b.owner.aid,b.owner.key,q=>after.push(q))
 h.enter(back,b.id)
 const other=back.member!
 const overview=after.find(v=>v.t==='threads')!
 assert.equal(overview.rows[0].unread,1)
 assert.equal(overview.rows[0].other,a.id)
 assert.ok(!JSON.stringify(overview).includes('一起炼器'))
 post(h,other,receive)
 assert.ok(db.get('SELECT opened FROM letters')!.opened>0)
 const rows=after.filter(p=>p.t==='letters').at(-1)!.rows
 assert.equal(rows[0].body,letter.text)
 assert.equal(after.filter(v=>v.t==='threads').at(-1)!.rows[0].unread,0)
 const objection={t:'report',other:a.id,message:id,reason:1,rid:'my_case_01',text:'测试说明'}
 assert.throws(()=>post(h,c.u,objection),/不能作为证据/)
 post(h,other,objection);post(h,other,objection)
 assert.equal(db.get('SELECT count(*) n FROM objections')!.n,1)
 assert.equal(JSON.parse(db.get('SELECT evidence FROM objections')!.evidence).body,letter.text)
 assert.throws(()=>post(h,other,{...objection,rid:'my_case_02'}),/刚刚已经提交/)
 db.run('INSERT INTO silences VALUES(?,?,?)',a.id,'test',Date.now()+10000)
 a.link.lastMsg=0
 assert.throws(()=>post(h,a.u,{...letter,rid:'from_a_0002'}),/不能发言/)
 assert.throws(()=>h.chat(a.u,{channel:'world',text:'你好'}),/不能发言/)
 db.run('UPDATE silences SET expires=0 WHERE owner=?',a.id)
 db.tx(()=>{for(let i=0;i<8;i++)db.run('INSERT INTO letters(sender,recipient,nonce,body,created) VALUES(?,?,?,?,?)',a.id,b.id,'batch_0'+i,'位置 '+i,1)})
 post(h,other,receive)
 const recent=after.filter(p=>p.t==='letters').at(-1)!
 assert.ok(recent.older);assert.equal(recent.rows.length,5)
 assert.equal(recent.rows[4].body,'位置 7')
 assert.equal(after.filter(q=>q.t==='threads').at(-1)!.rows[0].unread,3)
 post(h,other,{...receive,before:recent.rows[0].id})
 assert.equal(after.filter(q=>q.t==='threads').at(-1)!.rows[0].unread,0)
 contact(db,b.id,a.id,'block')
 assert.throws(()=>post(h,other,receive))
 assert.throws(()=>post(h,a.u,{...letter,rid:'from_a_0003'}))
 threads(h,other)
 assert.deepEqual(after.filter(q=>q.t==='threads').at(-1)!.rows,[])
 h.chat(a.u,{channel:'world',text:'屏蔽后的消息'})
 assert.ok(!JSON.stringify(after).includes('屏蔽后的消息'))
 assert.ok(JSON.stringify(c.events).includes('屏蔽后的消息'))
 console.log('PASS three-party messages, offline return, double submit, pagination, read scope, private evidence, silence, blocking and channel visibility')
}finally{db.close()}
