module.exports=async({a,z,db,hub,client,until,wait,assert})=>{
 const x=await a.create('法修','远山青'),y=await z.create('灵医','落雪无声')
 const towns=['桃溪村','云津城','沧澜港','玉霄城','赤霄关'],wilds=['桃花涧','白石古道','潮生洲','雪松径','烬铁原']
 const origin=hub.online.get(x)
 await a.tap('桃溪药膳');await a.tap('免费领取');await a.tap('关闭')
 assert.equal(db.profile(x).bag.pot,9)
 await a.tap('山海图');await a.shot('30-山海舆图')
 async function leave(user){
  await user.tap('回城');await user.tap('返回城镇');await until(async()=>!(await user.scene()).room)
 }
 for(let j=0;j<5;j++){
  if(j){
   await a.tap('山海图');await a.tap('地图·'+towns[j]);await a.tap('前往'+towns[j])
   await until(async()=>(await a.scene()).loc===j)
   await a.shot((30+j*2)+'-'+towns[j])
   assert.equal(db.profile(x).counts.place,j)
   await a.tap('山海图')
  }
  await a.tap('出城 · '+wilds[j]);await until(async()=>(await a.scene()).room==='field')
  const r=origin.room
  if(j===0){
   await z.tap('山海图');await z.tap('出城 · 桃花涧');await until(()=>r===hub.online.get(y).room)
   await z.shot('40-野外同屏')
   await leave(z)
   assert.equal(r.players.size,1)
  }
  const p=origin.fighter
  const site=r.region.mines[0]
  Object.assign(p,{x:site.x+92,y:site.y+28})
  await a.tap('采集');await until(()=>db.profile(x).counts.gather===j+1)
  const boss=r.mobs.find(m=>m.boss)
  Object.assign(p,{x:boss.x-301,y:boss.y+20})
  await wait(340)
  await a.shot((31+j*2)+'-'+wilds[j])
  await leave(a)
  assert.equal(hub.rooms.size,0)
 }
 await a.p.reload();await a.tap('进 入 万 界');await until(async()=>(await a.scene()).loc===4)
 console.log('PASS town benefits, all 5 travel routes, shared wilderness, harvest, return, location persisted')
}
