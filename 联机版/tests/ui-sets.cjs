module.exports=async({a,z,hub,db,wait,until,assert})=>{
 const x=await a.create('剑修','巫山雪'),y=await z.create('灵医','白鹤影')
 const first=hub.online.get(x),second=hub.online.get(y)
 const key=(id,q=2)=>'g.'+id+'.'+q+'.0.0'
 first.setProfile(db.mutate(x,'gear','场景',p=>{
  p.equipped.fill(null)
  for(const id of [0,4,12,16])p.equipped[id/2]=key(id,id===4?4:2)
  p.bag={[key(14,4)]:1,[key(15,3)]:1,[key(1,3)]:1,ore:28,feather:8,scale:5}
  p.gold=1700
 }))
 second.setProfile(db.mutate(y,'heals','场景',p=>{
  p.equipped.fill(null)
  for(const id of [3,5,7,15,18])p.equipped[Math.floor(id/2)]=key(id,id===15?3:2)
 }))
 await a.tap('包裹');await a.tap('物品·泽鳞履')
 await a.shot('121-换装达成五件');await a.tap('穿戴');await until(()=>db.profile(x).equipped[7]===key(14,4))
 await a.tap('物品·听潮靴');await a.tap('穿戴');await a.shot('122-拆套提示')
 await a.tap('取消');assert.equal(db.profile(x).equipped[7],key(14,4))
 await a.tap('套装')
 for(const [i,name] of ['玄武镇岳','朱雀逐日','月鹤清莲','星龙御雷'].entries()){
  await a.tap('套装·'+name)
  await a.shot((123+i)+'-'+name)
 }
 await a.tap('套件·腰带');await a.tap('锻造高级套件');await a.tap('确认锻造')
 await until(()=>Object.keys(db.profile(x).bag).some(k=>k.startsWith('g.13.2.')))
 await a.tap('包裹中查看');await a.point('物品·伏虎带')
 await a.tap('物品·听潮靴');await a.tap('穿戴');await a.tap('确认更换')
 await until(()=>db.profile(x).equipped[7]===key(15,3))
 await z.tap('包裹');await z.tap('身上·衣甲');await z.tap('查看套装')
 await z.shot('127-横屏五件护莲');await z.tap('返回包裹')
 await z.tap('身上·衣甲');await z.tap('卸下');await z.tap('确认更换')
 await until(()=>!db.profile(y).equipped[2])
 console.log('PASS four equipment set codices, five-piece equip, break warning, cancel, craft, touch and unequip')
}
