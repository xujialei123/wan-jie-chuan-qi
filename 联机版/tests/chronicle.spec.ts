import assert from 'node:assert/strict'
import {gazetteer} from '../shared/realms.ts'
import {book,accessLeaf,writeChoice,goal,afterword,suggested} from '../shared/chronicle.ts'
import {Store} from './storage.ts'
import {change} from '../server/economy.ts'
import {localLine} from '../shared/residents.ts'
const db=new Store(':memory:')
try{
 const a=db.login(''),p=db.create(a.aid,'溪桥望月',3),id=p.id
 const c=book(p)
 assert.equal(c.length,14)
 assert.equal(new Set(gazetteer.map(q=>q[0])).size,9)
 assert.equal(new Set(gazetteer.map(q=>q[2])).size,9)
 assert.equal(new Set(c.map(leaf=>leaf.name)).size,c.length)
 assert.equal(suggested(p),0)
 for(const [i,v] of c.entries()){
  assert.equal(accessLeaf(p,i),i===0)
  assert.ok(v.lines.length>=3&&v.lines.every(([who,s])=>who>=-2&&who<=9&&s.trim().length>0&&s.length<=75))
  if(i>0)assert.ok(goal(p,i).length>5)
 }
 assert.equal(c.flatMap(v=>v.options||[]).length,6)
 assert.throws(()=>writeChoice(p,6,1),/尚未开启/)
 assert.throws(()=>writeChoice(p,0,3))
 assert.throws(()=>writeChoice(p,'0',2))
 const first=change(db,id,'choice-00001','chime',{i:0,choice:2})
 const replay=change(db,id,'choice-00001','chime',{i:0,choice:2})
 assert.equal(replay.revision,first.revision)
 assert.equal(db.profile(id).counts.chime0,2)
 assert.match(localLine(first,0,'story'),/写的名字/)
 assert.equal(first.gold,p.gold)
 assert.deepEqual(first.bag,p.bag)
 assert.throws(()=>change(db,id,'choice-00002','chime',{i:0,choice:1}),/选择已记录/)
 assert.throws(()=>change(db,id,'choice-00003','chime',{i:6,choice:2}),/尚未开启/)
 assert.equal(db.profile(id).counts.chime6,undefined)
 const q=db.mutate(id,'all-quests','剧情前置',r=>{for(let i=0;i<10;i++)r.counts['q'+i]=1})
 assert.equal(suggested(q),9)
 for(let i=10;i<=13;i++)assert.equal(accessLeaf(q,i),false)
 assert.ok(goal(q,10).includes('饕餮'))
 const six=change(db,id,'choice-00006','chime',{i:6,choice:2})
 const ending=change(db,id,'choice-00009','chime',{i:9,choice:1})
 assert.match(afterword(six,4),/拓到/)
 assert.match(book(ending)[9].lines[0][1],/写在我手上/)
 assert.match(book(ending)[13].lines[1][1],/接你/)
 assert.equal(ending.gold,p.gold)
 const fight=db.mutate(id,'participation','争夺前置',r=>{r.counts.mob15=1;r.counts.mob16=2})
 assert.equal(accessLeaf(fight,10),true)
 assert.equal(accessLeaf(fight,12),false)
 assert.equal(accessLeaf(fight,13),false)
 const last=db.mutate(id,'witnesses','世界首领',r=>{r.counts.mob17=1})
 assert.equal(suggested(last),13)
 assert.ok(afterword(last,0).includes('锅'))
 assert.equal(accessLeaf(last,14),false)
 console.log('PASS fourteen chapters, choices, replay, invalid branches, unlocks, town dialogue, alternative ending and no economic impact')
}finally{db.close()}
