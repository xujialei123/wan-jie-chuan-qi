module.exports=async({a,z,hub,db,wait,until,assert,client})=>{
 await a.shot('66-新职业头像')
 const x=await a.create('剑修','顾寒舟')
 const v=hub.online.get(x)
 await a.tap('秘境试炼');await a.shot('67-归羽台图景');await a.tap('首领图鉴')
 for(const [i,name] of ['九尾天狐','穷奇','远古蛟龙','霜麒麟','玄甲魔将'].entries()){
  await a.tap('图鉴·'+name)
  await a.shot((68+i)+'-图鉴'+name)
 }
 await a.tap('返回秘境');await a.tap('关闭')
 await a.tap('山海图');await a.tap('首领图鉴');await a.tap('图鉴·玄甲魔将')
 await a.tap('查看路线');await a.tap('前往赤霄关');await until(()=>v.location===4)
 await a.tap('山海图');await a.tap('首领图鉴');await a.tap('出城 · 烬铁原')
 await until(()=>v.room?.mode==='field')
 for(const [idx,name] of ['天狐','穷奇','蛟龙','霜麟','魔将'].entries()){
  if(idx!==4){
   await a.tap('回城');await a.tap('返回城镇');await until(()=>!v.room)
   await a.tap('山海图');await a.tap('地图·'+['桃溪村','云津城','沧澜港','玉霄城'][idx])
   await a.tap('前往'+['桃溪村','云津城','沧澜港','玉霄城'][idx]);await until(()=>v.location===idx)
   await a.tap('山海图');await a.tap('首领图鉴');await a.tap('出城 · '+['桃花涧','白石古道','潮生洲','雪松径'][idx]);await until(()=>v.room?.mode==='field')
  }else{
   await a.tap('回城');await a.tap('返回城镇')
   await a.tap('山海图');await a.tap('地图·赤霄关');await a.tap('前往赤霄关')
   await a.tap('山海图');await a.tap('出城 · 烬铁原');await until(()=>v.room?.mode==='field')
  }
  const r=v.room,hero=v.fighter,enemy=r.mobs.find(e=>e.boss)
  assert(enemy);r.mobs=[enemy];hero.immune=50
  Object.assign(hero,{x:711,y:973,face:1})
  Object.assign(enemy,{x:1143,y:901,face:-1,cd:0,home:{x:1143,y:901}})
  await until(()=>!!enemy.cast)
  await a.shot((73+idx)+'-野外'+name)
 }
 console.log('PASS 5 illustrated bestiary pages, world navigation, battle sprites and HUD; test isolates boss positions in memory')
}
