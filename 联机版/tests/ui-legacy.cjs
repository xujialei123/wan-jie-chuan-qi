module.exports=async({a,z,db,hub,client,until,wait,assert})=>{
 const x=await a.create('灵医','霁雪')
 await a.tap('修炼');await a.tap('职业传承');await a.point('玄枪卫')
 assert.ok(!(await a.controls()).some(m=>m[0]==='接受传承'))
 const u=hub.online.get(x)
 u.setProfile(db.mutate(x,'test-unlock','达成前置',p=>Object.assign(p.counts,{clear0:1,visit4:1,fate_nine:1,gather:3,clear1:1,visit3:1,fates:3})))
 const names=['玄枪卫','御灵师','司辰使']
 for(let j=0;j<3;j++){
  await a.tap(names[j])
  await a.shot((46+j)+'-'+names[j]+'传承')
  await a.tap('接受传承');await a.tap('切换职业')
  await until(()=>db.profile(x).counts.form===4+j)
  await a.tap('关闭');await until(async()=>(await a.scene()).page==='training')
  await a.tap('关闭');await until(async()=>(await a.scene()).page==='')
  await a.tap('秘境试炼');await a.tap('进入秘境')
  await a.point(['枪刺','追星','星芒'][j])
  await a.tap(['挑阵','灵契','停云'][j]);await a.shot((49+j)+'-'+names[j]+'试炼')
  if(j===1)assert.equal(u.fighter.companion.i,-4)
  await a.tap('暂停');await a.tap('返回城镇');await a.point('取消');await a.tap('返回城镇')
  await a.tap('修炼');await a.tap('职业传承')
 }
 await a.tap('回归灵医');await a.tap('切换职业')
 await until(()=>db.profile(x).counts.form===0)
 assert.equal(u.info().job,3)
 console.log('PASS special job panels, battle controls, ice fox and original job recovery')
}
