import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {Hub} from '../server/hub.ts'
import {Contest} from '../server/contest.ts'
import {gkey} from '../shared/model.ts'
import {dist,dir} from '../shared/ground.ts'
import {rng} from '../shared/loot.ts'

const db=new Store(':memory:'),h=new Hub(db),r=new Contest(h,1,rng(1735))
const keys:string[]=[]
h.rooms.add(r)
try{
 for(let i=0;i<17;i++){
  const a=db.login(''),user=db.create(a.aid,'混战'+i,i%4)
  const k=gkey(i,3,7,5)
  db.mutate(user.id,'equipment','混战测试',p=>{p.counts.place=1;p.xp=250;p.equipped[Math.floor(i/2)]=k;p.prefs.pickup='auto'})
  const link=h.open(a.aid,a.key,()=>{});h.enter(link,user.id)
  if(i===16){assert.throws(()=>r.enter(user.id),/客满/);break}
  keys.push(k)
  const p=r.enter(user.id);h.assign(link.member!,r);r.setAttack(p,true)
 }
 const players=[...r.players.values()]
 for(let i=0;i<60*48;i++){
  if(i%15===0){
   for(const p of players){
    if(!p.hp)continue
    if(!r.parties.get(p.id)!.open)r.setAttack(p,true)
    const t=players.filter(x=>x!==p&&x.hp).sort((a,b)=>dist(p,a)-dist(p,b))[0]
    if(!t)continue
    const u=r.ground.seek(p,t)
    if(i%60===0)r.press(p,5,t.id)
    const run=dist(p,t)>p.reach*.8
    r.input(p,run?u.x:0,run?u.y:0,true)
    if(i%120===15)r.press(p,1)
    if(i%120===75)r.press(p,2)
   }
  }
  r.step()
  if(i%4===0)h.frames()
 }
 const kills=db.all('SELECT * FROM field_kills')
 assert.ok(kills.length>=4)
 for(const p of players){
  assert.ok(p.hp>=0&&p.hp<=p.max)
  assert.ok(r.ground.valid(p,p.r))
  assert.equal(p.profile.revision,db.profile(p.id).revision)
 }
 for(const v of h.online.values())if(v.room)h.returnHome(v)
 const items=db.all('SELECT sku,qty FROM items')
 for(const k of keys)assert.equal(items.filter(v=>v.sku===k).reduce((n,v)=>n+v.qty,0),1,'gear conservation '+k)
 assert.equal(db.all('SELECT * FROM pending').length,0)
 console.log('PASS 16-way contested field: cap, 48 simulated seconds, '+kills.length+' KOs, '+kills.filter(k=>k.sku).length+' losses, 16 unique upgraded items conserved')
}finally{db.close()}
