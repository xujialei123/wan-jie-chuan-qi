module.exports=async({a,z,hub,db,wait,until,assert})=>{
 const x=await a.create('法修','江上雪')
 const mix=(v=a)=>v.p.evaluate(()=>JSON.parse(document.querySelector('canvas').dataset.sound||'{}'))
 const expect=async fn=>{try{await until(async()=>fn(await mix()))}catch(e){console.error(await mix());throw e}}
 await expect(m=>m.ctx==='running'&&m.music==='peace'&&m.water==='grove'&&m.loaded>=18)
 await a.tap('设置');await a.tap('画面与声音');await a.shot('92-音画设置')
 await a.tap('背景音乐  开');await expect(m=>!m.music&&m.water==='grove')
 await a.tap('环境音  开');await expect(m=>!m.music&&!m.water)
 await a.tap('背景音乐  关');await a.tap('环境音  关')
 await a.tap('完整特效  开');await a.tap('音乐音量')
 await expect(m=>m.music==='peace'&&m.water==='grove')
 const [cx,cy]=await a.point('总音量')
 await a.p.mouse.click(cx-241,cy);await expect(m=>m.level===0&&!m.music&&!m.water)
 const calls=(await mix()).played
 await a.tap('操作指南');await a.tap('画面与声音');assert.equal((await mix()).played,calls)
 await a.p.mouse.click(cx,cy);await expect(m=>m.level===50&&m.music==='peace')
 await a.tap('关闭');await a.p.reload();await a.tap('进 入 万 界')
 await expect(m=>m.music==='peace'&&m.level===50)
 assert.equal(db.profile(x).prefs.musicVolume,50)
 assert.equal(db.profile(x).prefs.fx,false)
 await a.tap('山海图');await a.tap('地图·沧澜港');await a.tap('前往沧澜港')
 await expect(m=>m.music==='peace'&&m.water==='shore')
 await a.tap('秘境试炼');await a.tap('进入秘境')
 await expect(m=>m.music==='raid'&&!m.water&&m.loaded===20)
 const u=hub.online.get(x),r=u.room,p=u.fighter
 r.started=true
 await until(()=>r.countdown<=0)
 const mob=r.mobs[0];r.mobs=[mob]
 Object.assign(p,{x:880,y:817,immune:60});Object.assign(mob,{x:1127,y:847,cd:99})
 const center={x:1058,y:812}
 mob.cast={kind:'sky',t:1.55,total:1.55,from:{x:1127,y:847},to:center,r:131}
 await a.shot('93-精简特效保留预警')
 await a.tap('闪避');await expect(m=>m.playedById.dodge>0)
 await a.tap('设置');await a.tap('画面与声音');await a.tap('完整特效  关');await a.tap('关闭')
 if(r.paused)await a.tap('继续战斗')
 await until(()=>p.cold[0]<=0&&p.recover<=0)
 Object.assign(p,{x:812,y:832,immune:60});Object.assign(mob,{x:1074,y:804,cd:99,hp:5000,max:5000})
 await a.tap('凝霜');await expect(m=>m.playedById.ice>0)
 await a.shot('94-凝霜')
 await until(()=>p.recover<=0);await a.tap('天陨');await expect(m=>m.playedById.fire>0)
 await a.shot('95-天陨')
 const loc={x:p.x+151,y:p.y+64},sku='g.1.3.1.0'
 const result=r.board.award(x,'illustration',loc,[{sku,qty:1},{sku:'jade',qty:5}])
 r.sync(p,result.p);r.burst(p,loc,result.created)
 await expect(m=>m.playedById.relic>0);await wait(520);await a.shot('96-极品金光')
 await a.tap('一键拾取');await expect(m=>m.playedById.bag>0)
 assert.equal(db.profile(x).bag[sku],1)
 const y=await z.create('灵医','月照溪')
 await z.tap('设置');await z.tap('画面与声音');await z.tap('音乐音量')
 await z.shot('97-横屏调音')
 assert.equal(db.profile(y).prefs.musicVolume,50)
 const m=await mix(z);assert.equal(m.ctx,'running');assert.equal(m.music,'peace')
 console.log('PASS 20 decoded clips, ambience, score transitions, mute, saved volumes, reduced telegraphs, dodge, skill and loot cues, touch',JSON.stringify((await mix()).playedById))
}
