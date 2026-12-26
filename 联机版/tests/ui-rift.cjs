module.exports=async({a,z,hub,db,wait,until,assert})=>{
 const x=await a.create('剑修','余烬'),y=await z.create('灵医','杜若')
 const one=hub.online.get(x),two=hub.online.get(y)
 const enter=async(v,u,i,name)=>{
  await v.tap('秘境试炼');await v.tap('自由夺宝')
  await v.tap(['断旌原','盐骨泽','世界首领'][i])
  if(v===a){
   await v.shot((108+i*3)+'-夺宝'+name)
   await v.tap('首领图鉴');await v.shot((109+i*3)+'-异闻'+name)
   await v.tap('查看夺宝规则')
  }
  await v.tap('进入'+name);await v.tap('接受风险')
  await until(()=>u.room?.mode==='rift'&&u.room.zone===i)
 }
 for(const v of [one,two])v.setProfile(db.mutate(v.id,'stand','场景',p=>{p.xp=130;p.equipped[1]='g.2.2.1.1'}))
 for(const [i,name] of ['断旌原','盐骨泽','倒渡津'].entries()){
  if(i===2)await enter(z,two,i,name)
  await enter(a,one,i,name)
  const r=one.room,p=one.fighter,e=r.boss
  assert.ok(e)
  r.random=()=>0;r.mobs=[e]
  Object.assign(p,{x:732,y:960,face:1,immune:60})
  Object.assign(e,{x:1120,y:956,face:-1,cd:.23,cycle:2,cast:undefined,alerted:true})
  if(i===2){
   assert.equal(two.room,r);assert.notEqual(p.camp,two.fighter.camp)
   Object.assign(two.fighter,{x:946,y:1241,immune:60})
  }
  await until(()=>e.cast?.kind==='ritual')
  await wait(180)
  await a.shot((110+i*3)+'-机关'+name)
  Object.assign(p,r.land.points[0])
  await until(()=>r.rite.progress[0]===1)
  await until(()=>!e.cast,5200)
  assert.ok(r.snapshot(p).rite.eligible)
  if(i===2){
   await wait(600);await z.shot('117-触屏鬼王破防')
   assert.equal(r.snapshot(two.fighter).rite.own,0,'no idle pet credit')
   e.hp=84;Object.assign(p,{x:e.x-95,y:e.y})
   await a.tap('目标·幽冥鬼王')
   await a.p.keyboard.down('j')
   try{await until(()=>e.hp===0,6500)}finally{await a.p.keyboard.up('j')}
   await wait(1050);await a.shot('118-神话掉落')
   assert.equal(r.board.for(y).length,0)
   await a.tap('一键拾取');await until(()=>db.profile(x).bag.wisp===1)
  }
  await a.tap('回城');await a.tap('确认撤出');await until(()=>!one.room)
 }
 await a.tap('包裹');await a.tap('物品·流萤珠');await a.tap('启用流萤')
 await until(()=>db.profile(x).counts.wisp===1)
 await a.tap('物品·渡魂古卷');await a.tap('参悟渡魂诀')
 await until(()=>db.profile(x).counts.lore===1)
 await a.tap('关闭');await a.shot('119-流萤外观')
 await a.tap('秘境试炼');await a.tap('自由夺宝');await a.tap('世界首领');await a.tap('上次战功')
 await until(()=>db.all('SELECT * FROM myth_kills').length===1)
 await a.shot('120-鬼王首功')
 await z.tap('回城');await z.tap('确认撤出')
 console.log('PASS 3 shared PvPvE battles, myth portraits, 3 live objectives, last-hit, personal drop, rescue tome, aura and ranking in Chrome + touch')
}
