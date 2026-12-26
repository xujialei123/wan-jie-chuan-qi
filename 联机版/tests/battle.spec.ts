import assert from 'node:assert/strict'
import {Store} from '../server/store.ts'
import {Battle} from '../server/battle.ts'
import {seek,dir,clear,dist,valid,chest} from '../shared/ground.ts'
import {strike} from '../server/impact.ts'

const s=new Store(':memory:'),ids=['雨师','灵枢','莲叶','清风'].map((n,j)=>s.create(s.login('').aid,n,j).id)
function run(w:Battle,n:number){for(let i=0;i<n;i++)w.step()}
let w=new Battle(s,'trial',0,0,[ids[0],ids[3]])
const p=w.players.get(ids[0])!,h=w.players.get(ids[3])!
run(w,180);assert.equal(h.companion,undefined)
p.hp=105;h.hp=185;w.press(h,1);run(w,14);assert.ok(p.hp>105&&h.hp>185)
run(w,18);w.press(h,2);run(w,14);assert.ok(p.shield>0&&h.shield>0)
const dead=w.mobs[0];strike(w,p,dead,30)
assert.equal(w.kills,1);assert.equal(p.profile.counts.kills,1);assert.equal(h.profile.counts.kills,1)
p.x=chest.x;p.y=chest.y;w.pick(p,'chest')
assert.equal(w.opened.size,1);assert.ok(w.board.for(p.id).some(d=>d.sku.includes('g.10')))
assert.ok(!w.board.for(h.id).some(d=>d.uid.includes('chest')))
w.mobs=[];p.hp=0;p.x=h.x;p.y=h.y;w.press(h,6);run(w,96);assert.ok(p.hp>0)
w.phase=2;w.spawn()
const e=w.mobs[0];e.x=470;e.y=790;p.x=935;p.y=790;h.x=1100;h.y=790
run(w,125);assert.ok(w.crashes>0);assert.ok(e.breakTime>0)
strike(w,p,e,100);run(w,1)
assert.ok(w.ended);assert.equal(w.outcomes.get(p.id),'win')
assert.equal(s.profile(h.id).counts.team,1);assert.equal(s.all("SELECT * FROM records").length,2)
w.finish(true);assert.equal(s.profile(h.id).counts.team,1)
w.remove(h.id);assert.ok(s.profile(h.id).mail.feather)
w.remove(p.id);assert.ok(s.profile(p.id).mail['g.10.1.-1.0'])
w=new Battle(s,'trial',1,0,[ids[1]])
w.phase=2;w.spawn();w.mobs[0].cycle=2
const first=w.players.get(ids[1])!
w.input(first,.75,0,false);run(w,40)
assert.equal(w.mobs[0].cast?.kind,'tide')
const x=first.x;run(w,12);assert.equal(first.x,x)
run(w,110);assert.ok(w.mobs[0].breakTime>0)
for(const j of [0,1,2,3,4,5,6]){
 const i=ids[j%4];s.mutate(i,'reset'+j,'测试',a=>{a.counts.form=j>=4?j:0;a.bag.pot=12})
 const b=new Battle(s,'trial',0,0,[i]),a=b.players.get(i)!
 assert.equal(a.job,j)
 run(b,120);assert.equal(b.elapsed,0)
 b.press(a,3);run(b,4);assert.ok(a.immune>0)
 a.hp=130;b.press(a,4);run(b,10);assert.ok(a.hp>130)
 const count=s.profile(i).bag.pot
 for(let k=0;k<60*125&&!b.ended;k++){
  const t=b.target(a)
  if(t){
   const d=dist(t,a),u=dir(a,t),near=j===0||j===4?86:211
   let vector=d>near||!clear(a,t)?seek(a,t):{x:0,y:0}
   const risk=b.mobs.some(m=>m.cast&&m.cast.t<.15)
   if(risk&&!a.cold[3]){vector={x:-u.y,y:u.x};b.press(a,3)}
   else if(a.hp<a.max*.5&&!a.cold[4]&&a.profile.bag.pot)b.press(a,4)
   else if(!a.cold[2]&&(j!==0||d<210))b.press(a,2)
   else if(!a.cold[1]&&(j!==3||a.hp<a.max*.78||(a.companion?.hp||0)<300))b.press(a,1)
   b.input(a,vector.x,vector.y,true)
  }
  b.step()
  if(k%4===0)b.clearEvents()
  assert.ok(valid(a,a.r))
 }
 assert.ok(count>=s.profile(i).bag.pot)
 console.log('trial job',j,b.kills,Math.round(b.elapsed),b.outcomes.get(i))
 assert.ok(b.kills>=5&&b.ended)
 b.remove(i)
}
s.close();console.log("PASS battle: team heal, ward, rescue, personal chest, shared kill, boss crash, tides, timeout, record and 7 rotations")
