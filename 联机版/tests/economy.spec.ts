import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {change,type Data,type Action} from '../server/economy.ts'
import {gkey,pack,statBlock} from '../shared/model.ts'
const s=new Store(':memory:'),p=s.create(s.login('').aid,"庄生",2)
let i=0
function go(a:Action,d:Data={}){return change(s,p.id,'op'+i++,a,d)}
s.mutate(p.id,'seed','测试',x=>{x.counts.arrive=1;x.counts.kills=12;x.gold=350;x.bag.ore=16})
go('claim',{i:0});assert.throws(()=>go('claim',{i:0}));go('claim',{i:1})
go('store',{k:'herb',n:2});assert.equal(go('withdraw',{k:'herb',n:1}).bank.herb,1)
const k=gkey(10,1)
go('craft',{i:3});go('lock',{k});assert.throws(()=>go('sell',{k}));go('lock',{k})
const q=go('equip',{k});assert.equal(statBlock(q).cut,1.2)
assert.equal(pack(go('unequip',{slot:5})).load,pack(q).load)
assert.equal(go('upgrade',{k}).bag[gkey(10,1,-1,1)],1)
go('claim',{i:2});go('skill',{i:1});go('advance')
go('root',{i:2});go('expand')
const old=s.profile(p.id);assert.equal(old.rank,1)
assert.throws(()=>go('buy',{k:'ore',n:999}))
assert.throws(()=>go('buy',{k:'__proto__'}));assert.throws(()=>go('buy',{n:-1}))
assert.throws(()=>go('prefs',{prefs:{admin:true}}))
assert.deepEqual(old,s.profile(p.id))
s.mutate(p.id,'mailtest','测试',x=>x.mail.herb=999)
const r=go('receiveAll')
assert.equal(pack(r).load,pack(r).max);assert.ok(r.mail.herb)
assert.throws(()=>go('receive',{k:'herb'}))
assert.ok(s.get('PRAGMA integrity_check')?.integrity_check==='ok')
s.close();console.log('PASS economy: claim once, vault, mail, crafting, locks, skill, rank, gear, upgrades, rollback and validation')
