module.exports=async({a,z,hub,db,wait,until,assert})=>{
 const x=await a.create('剑修','萧长夜'),y=await z.create('法修','寒江月')
 const one=hub.online.get(x),two=hub.online.get(y),k='g.2.3.2.2'
 for(const [v,u] of [[a,one],[z,two]]){
  u.setProfile(db.mutate(u.id,'valley','场景',p=>{
   p.xp=90;p.equipped[1]=k;p.locked=[k]
   if(u===one)p.bag['g.9.2.1.0']=2
  }))
  await v.tap('山海图');await v.tap('地图·云津城')
  await v.tap('前往云津城');await until(()=>u.location===1)
  await v.tap('山海图');await v.tap('野外争夺')
  if(v===a){
   await v.shot('98-野外争夺');await v.tap('检查装备');await v.shot('99-爆装清单')
   await v.tap('返回争夺页')
  }
  await v.tap('进入争夺区')
  if(v===z){await v.shot('100-触控风险提示');await v.tap('取消');assert.ok(!two.room);await v.tap('进入争夺区')}
  await v.tap('接受风险');await until(()=>u.room?.mode==='hunt')
 }
 const r=one.room,p=one.fighter,q=two.fighter
 assert.equal(r,two.room)
 // Predetermine positions, loot die and test inventory. The attack and pickup still come from real clients.
 r.random=()=>0;r.mobs=[]
 Object.assign(p,{x:848,y:888});Object.assign(q,{x:960,y:888,face:-1})
 await a.tap('仅还击');await a.tap('确认开战')
 await until(()=>r.snapshot(p).danger.open)
 await until(()=>!r.snapshot(q).danger.guard,8000)
 await a.tap('目标·寒江月')
 await a.tap('挥剑')
 await until(()=>q.hp<q.max)
 await z.shot('101-触控正当还击')
 await z.tap('冰弹');await until(()=>p.hp<p.max)
 await a.tap('回城');await until(async()=>(await a.scene()).notice.some(t=>t.includes('仍在交战')))
 assert.equal(one.room,r)
 await a.p.keyboard.down('j')
 try{await until(()=>q.hp===0,12000)}finally{await a.p.keyboard.up('j')}
 await wait(510);await a.shot('102-红名与爆装');await z.shot('103-败方护装提示')
 assert.equal(db.profile(y).equipped[1],null)
 assert.equal(db.profile(x).counts.crime,100)
 await a.tap('一键拾取');await until(()=>db.profile(x).bag[k]===1)
 await z.tap('返回城镇');await z.tap('确认撤出');await until(()=>!two.room)
 await z.tap('山海图');await z.tap('野外争夺');await z.tap('恩怨录');await z.shot('104-恩怨录')
 assert.equal(db.all('SELECT * FROM field_kills').length,1)
 await until(async()=>(await a.scene()).lock===0,14000);assert.ok(r.mayLeave(p));await a.tap('回城');await a.tap('确认撤出')
 await until(()=>!one.room);await a.shot('105-城内红名')
 await a.p.reload();await a.tap('进 入 万 界');await a.tap('山海图');await a.tap('野外争夺')
 await a.shot('106-红名重登');await a.tap('恩怨录')
 await a.shot('107-野外战利品归属')
 assert.equal(hub.online.get(x).p.counts.crime,100)
 assert.equal(hub.online.get(x).p.bag[k],1)
 console.log('PASS desktop + mobile PK: risk list and consent, sword and ice exchange, combat lock, KO, red name, gear ownership, history and reload')
}
