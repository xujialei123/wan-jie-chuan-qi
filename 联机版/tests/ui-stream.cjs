// Delay and drop real texture requests. Instrument actual canvas draws, without game-side test shortcuts.
function trackImages(){
 const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,reset=proto.setTransform
 const frames=window.villageFrames=[]
 let history=[]
 proto.setTransform=function(...args){
  if(args[0]===1&&args[1]===0&&args[3]===1&&args[4]===0&&args[5]===0&&history.length){
   if(history.includes('village'))frames.push({t:performance.now(),keys:history})
   history=[]
  }
  return reset.apply(this,args)
 }
 proto.drawImage=function(im,...args){
  if(im?.src?.includes('/art/'))history.push(im.src.split('/art/').pop().split('.')[0])
  return draw.call(this,im,...args)
 }
}
module.exports=async({a,z,hub,wait,until,assert,errors})=>{
 const page=a.p,requests=[],sent=[]
 let allowBoot,allowHigh
 const gate=new Promise(r=>allowBoot=r),fast=new Promise(r=>allowHigh=r)
 const held=new Set(['ready','citizens','ascendMotion','hero'])
 let rejected=false,delayFloor=true
 await page.addInitScript(trackImages)
 await page.route('**/art/**',async route=>{
  const id=new URL(route.request().url()).pathname.split('/').pop().split('.')[0]
  requests.push(id)
  if(id==='locals')await gate
  if(held.has(id))await fast
  if(id==='ready'&&!rejected){rejected=true;return route.abort('failed')}
  if(id==='units'&&delayFloor)await wait(660)
  await route.continue().catch(()=>{})
 })
 await page.reload({waitUntil:'domcontentloaded'})
 await until(()=>requests.includes('locals'))
 await wait(340)
 assert.equal((await a.controls()).some(v=>v[0]==='创 建 角 色'),false)
 await page.keyboard.press('Enter')
 assert.equal(hub.online.size,0)
 allowBoot()
 const x=await a.create('剑修','桃溪初晴')
 await a.point('包裹')
 await until(async()=>await page.evaluate(()=>villageFrames.length>2))
 const first=await page.evaluate(()=>villageFrames[0])
 const verify=frames=>{
  assert.ok(frames.length>0)
  for(const {keys} of frames){
   assert.ok(keys.filter(k=>['idle','ready','hero','ascendMotion'].includes(k)).length>=2,JSON.stringify(keys))
   assert.ok(keys.includes('locals')||keys.includes('citizens'),JSON.stringify(keys))
  }
 }
 verify([first])
 assert.ok(!requests.some(id=>['calamities','tide','units','legacyCast','deities','map','spells'].includes(id)))
 await a.shot('139-限速首帧桃溪村')
 const before=hub.online.get(x).x
 await page.keyboard.down('d')
 await until(()=>hub.online.get(x).x>before+60)
 await a.shot('140-高清未到仍可见')
 await page.keyboard.up('d')
 const slow=await page.evaluate(()=>villageFrames)
 verify(slow)
 allowHigh()
 await until(()=>rejected)
 await a.point('包裹');await a.tap('包裹');await a.tap('关闭')
 await until(async()=>await page.evaluate(()=>villageFrames.at(-1)?.keys.includes('ready')),8000)
 await a.shot('141-断载重试恢复高清')
 const frames=await page.evaluate(()=>villageFrames)
 verify(frames)
 assert.ok(requests.filter(v=>v==='ready').length>=2)
 await a.tap('秘境试炼');await a.tap('进入秘境')
 await a.tap('取消启程')
 await wait(800)
 assert.equal(hub.online.get(x).room==null,true)
 delayFloor=false
 await a.tap('进入秘境');await a.point('闪避')
 assert.ok(hub.online.get(x).room)
 assert.deepEqual(errors,[])
 console.log('PASS stream: first village frame, every movement frame, retry, no dungeon prefetch, travel cancellation',slow.length,frames.length)
}
