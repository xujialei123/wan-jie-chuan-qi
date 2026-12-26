module.exports=async({a,z,hub,db,wait,until,assert})=>{
 const x=await a.create('剑修','顾寒舟'),y=await z.create('灵医','白露')
 const u=hub.online.get(x),v=hub.online.get(y)
 const names=['沈砚','白芨','段生铁','夜铃','罗渡','鲛绡','素衡','闻竹','秦照雪','纪长庚']
 await a.shot('78-桃溪故人')
 await a.tap('拜访·沈砚');await a.point('自由提问');await a.shot('79-村长沈砚')
 await a.type('自由提问','穷奇怎么躲？');await a.point('继续交谈');await a.shot('80-首领问答')
 await a.tap('继续交谈');await a.tap('主线任务');await a.tap('领取奖励');await a.tap('故人委托');await a.shot('81-委托簿')
 await a.tap('拜访沈砚');await a.tap('委托');await a.tap('接下委托');await until(()=>u.p.counts.errand0===1)
 await a.tap('关闭');await z.tap('拜访·白芨');await z.point('自由提问');await z.tap('委托');await z.tap('接下委托')
 await z.point('交付委托');await z.shot('82-药师委托');await z.tap('交付委托');await z.tap('确认交付')
 await until(()=>v.p.counts.errand1===2);await z.tap('关闭')
 assert.equal(v.p.bag.herb,4);assert.equal(v.p.bag.pot,10);assert.equal(v.p.bag.tonic,1)
 await z.p.reload();await z.tap('进 入 万 界');await z.tap('拜访·白芨');await z.point('自由提问')
 await z.shot('83-白芨回信');await z.tap('百草堂');await z.tap('关闭')
 assert.equal(db.profile(y).counts.errands,1)
 for(let loc=1;loc<5;loc++){
  const city=['桃溪村','云津城','沧澜港','玉霄城','赤霄关'][loc]
  await a.tap('山海图');await a.tap('地图·'+city);await a.tap('前往'+city)
  await until(()=>u.location===loc)
  for(const [j,user] of [[0,a],[1,z]]){
   if(j===1){
    await z.tap('山海图');await z.tap('地图·'+city);await z.tap('前往'+city);await until(()=>hub.online.get(y).location===loc)
   }
   const i=loc*2+j
   await user.tap('拜访·'+names[i]);await user.point('往事')
   await user.tap('往事');await user.shot((82+i)+'-故人'+names[i])
   await user.tap('奇遇');await user.tap('首领');await user.tap('委托');await user.point('接下委托');await user.tap('关闭')
  }
 }
 console.log('PASS NPC scenes: 10 meetings in five towns, typed help, journal, accept, deliver, inventory, reconnect and remembered answer')
}
