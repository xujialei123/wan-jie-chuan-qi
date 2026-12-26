// Run the actual Mini Game bundle, with real canvas/audio/files and a local SocketTask bridge.
const {WebSocket}=require('ws')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {build}=require('../wechat/build.cjs')
function harness(){
 Object.defineProperty(window,'matchMedia',{value:undefined})
 const handlers={},tasks=new Map()
 let id=0
 const win=()=>({windowWidth:innerWidth,windowHeight:innerHeight,pixelRatio:devicePixelRatio,safeArea:{left:44,top:0,bottom:innerHeight-16,right:innerWidth-44}})
 const loaded=new Set()
 const state=window.wxProbe={answers:[],requests:0,opened:0,packages:[],lost:0,emulate(name,input){for(const f of handlers[name]||[])f(input)}}
 const emit=state.emulate
 window.deliver=(id,event,data)=>{const entry=tasks.get(id);if(entry)entry[event]?.(data)}
 function resource(src){
  if(src.startsWith('bundles/')&&!loaded.has(src.split('/')[1]))throw Error('分包未就绪 '+src)
  return fetch(src).then(res=>{if(!res.ok)throw Error('File '+src);return res})
 }
 const wx=window.wx={
  getWindowInfo:win,getMenuButtonBoundingClientRect:()=>({left:innerWidth-102,right:innerWidth-16,top:8,bottom:40}),
  createCanvas(){return document.body.appendChild(document.createElement('canvas'))},
  createImage(){return new Image()},
  loadSubpackage(o){state.packages.push(o.name);resourceCheck()
   async function resourceCheck(){
    try{const r=await fetch('bundles/'+o.name+'/game.js');if(!r.ok)throw Error();loaded.add(o.name);o.success()}
    catch(e){o.fail(e)}finally{o.complete()}
   }
  },
  createWebAudioContext(){return new AudioContext()},
  getFileSystemManager(){return {readFile:o=>resource(o.filePath).then(r=>r.arrayBuffer()).then(data=>o.success({data}),o.fail)}},
  showModal(o){const content=state.answers.shift();queueMicrotask(()=>o.success({confirm:content!==undefined,content:content||''}))},
  showToast(o){state.toast=o.title},
  getStorageSync:k=>localStorage.getItem(k),setStorageSync:(k,v)=>localStorage.setItem(k,v),removeStorageSync:k=>localStorage.removeItem(k),
  request(o){state.requests++;fetch(o.url,{method:o.method,headers:o.header,body:JSON.stringify(o.data)}).then(async r=>o.success({statusCode:r.status,data:await r.json()})).catch(o.fail)},
  connectSocket(o){
   const t=++id,actions={}
   tasks.set(t,actions)
   window.bindSocket(t,o.url,o.header)
   return {
    onOpen(f){actions.open=()=>{state.opened++;f({})}},onMessage(f){actions.message=data=>f({data})},
    onError(f){actions.error=f},onClose(f){actions.close=()=>{state.lost++;f({})}},
    send({data}){window.sendSocket(t,data)},close(){window.closeSocket(t)}
   }
  }
 }
 for(const name of ['Show','Hide','TouchStart','TouchMove','TouchEnd','TouchCancel','WindowResize','DeviceOrientationChange','MemoryWarning']){
  wx['on'+name]=fn=>(handlers[name]??=[]).push(fn)
 }
 for(const name of ['Start','Move','End','Cancel']){
  addEventListener('touch'+name.toLowerCase(),e=>emit('Touch'+name,{changedTouches:Array.from(e.changedTouches)}),{passive:true})
 }
 addEventListener('resize',()=>emit('WindowResize'))
}
module.exports=async({a,hub,db,base,wait,until,assert,errors})=>{
 const out=fs.mkdtempSync(path.join(os.tmpdir(),'wanjie-game-')),links=new Map(),launch='https://qa.example.test'
 const cfg={appid:'touristappid',origin:launch,qa:true}
 const compiled=await build(out,cfg)
 assert.ok(compiled.bytes.main<4e6&&compiled.total<30e6)
 const game=JSON.parse(fs.readFileSync(path.join(out,'game.json'),'utf8'))
 assert.equal(game.deviceOrientation,'landscape')
 assert.equal(JSON.parse(fs.readFileSync(path.join(out,'project.config.json'))).setting.urlCheck,true)
 for(const name of Object.values(compiled.assets))assert.ok(fs.statSync(path.join(out,name)).size>10)
 await assert.rejects(()=>build(out,{...cfg,official:true}))
 await assert.rejects(()=>build(out,{...cfg,origin:'http://game.example.test'}))
 const ctx=await a.ctx.browser().newContext({isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:2})
 const page=await ctx.newPage()
 const fileByName=new Set(['game.js',...Object.values(compiled.assets),...game.subpackages.map(v=>v.root+'game.js')])
 const seen=new Set()
 let returnInvite=false,connectionClosed=false,latest
 page.on('pageerror',err=>errors.push(String(err)))
 await ctx.route('**/*',async r=>{
  const req=r.request(),url=new URL(req.url()),rel=url.pathname.slice(1)
  if(url.origin!==launch){errors.push('unexpected origin');return r.abort()}
  if(rel==='api/wx/session'){
   const data=req.postDataJSON()
   assert.equal(data.mode,'test')
   const authorization=req.headers().authorization
   if(!returnInvite&&!authorization&&data.invite!=='abcdefgh12345678')return r.fulfill({status:400,json:{error:'邀请码有误或已失效'}})
   const result=await fetch(base+'/api/wx/session',{method:'POST',headers:{'Content-Type':'application/json',...(authorization?{authorization}:{})},body:JSON.stringify(data)})
   returnInvite=true
   return r.fulfill({status:result.status,json:await result.json()})
  }
  if(!rel)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}canvas{width:100vw;height:100vh;display:block;touch-action:none}</style><body><script src="game.js"></script>'})
  if(!fileByName.has(rel)){if(rel!=='favicon.ico')errors.push('missing '+rel);return r.abort()}
  seen.add(rel);return r.fulfill({path:path.join(out,rel)})
 })
 await page.addInitScript(harness)
 await page.exposeFunction('bindSocket',(id,url,headers)=>{
  assert.equal(url,launch.replace('https','wss')+'/wx-game')
  assert.match(headers.Authorization,/^Bearer [a-zA-Z0-9_-]{43}$/)
  const socket=latest=new WebSocket(base.replace('http','ws')+'/wx-game',{headers})
  links.set(id,socket)
  const notify=(event,data)=>{if(!connectionClosed&&socket===latest)void page.evaluate(([i,e,d])=>window.deliver(i,e,d),[id,event,data]).catch(()=>{})}
  socket.on('open',()=>notify('open'));socket.on('error',()=>notify('error'))
  socket.on('message',raw=>notify('message',String(raw)));socket.on('close',()=>notify('close'))
 })
 await page.exposeFunction('sendSocket',(id,p)=>{const l=links.get(id);if(l?.readyState===1)l.send(p)})
 await page.exposeFunction('closeSocket',id=>links.get(id)?.close())
 const read=()=>page.evaluate(()=>{
  const data=document.querySelector('canvas')?.dataset||{}
  return {scene:JSON.parse(data.scene||'{}'),buttons:JSON.parse(data.controls||'[]'),audio:JSON.parse(data.sound||'{}'),probe:wxProbe}
 })
 const point=async label=>{
  let r
  try{await until(async()=>!!(r=(await read()).buttons.find(v=>v[0]===label)),9500)}
  catch(e){console.error('unavailable',label,(await read()).buttons.map(v=>v[0]),(await read()).scene,errors);throw e}
  return r.slice(1)
 }
 const tap=async(label,answer)=>{
  const [x,y]=await point(label)
  if(answer!==undefined)await page.evaluate(a=>wxProbe.answers.push(a),answer)
  await page.touchscreen.tap(x,y)
  await Promise.all([wait(130),page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r(true))))])
 }
 const shot=async n=>{await wait(350);await page.screenshot({path:'验证/'+n+'.jpg',quality:94})}
 try{
  await page.goto(launch)
  await point('输入邀请码');await shot('132-微信受邀首屏')
  assert.equal((await read()).probe.requests,0)
  await tap('离线演武');await tap('试招·御灵师');await tap('悬潮宫  ·  远古蛟龙')
  await shot('137-演武选择')
  await tap('开始练习');await point('闪避')
  await tap('闪避');await shot('138-演武御灵')
  await tap('暂停');await tap('重选职业');await point('取消');await tap('重选职业');await point('退出演武')
  await tap('试招·玄枪卫');await tap('归羽台  ·  穷奇');await tap('开始练习')
  await tap('设置');await tap('画面与声音');await tap('关闭')
  await tap('包裹');await tap('关闭');await tap('暂停');await tap('重选职业');await point('取消');await tap('重选职业');await point('退出演武')
  await tap('退出演武')
  assert.equal((await read()).probe.requests,0)
  assert.equal(hub.online.size,0)
  await tap('输入邀请码');await point('输入邀请码')
  await tap('输入邀请码','wrong0123456789');await point('输入邀请码')
  await tap('输入邀请码','abcdefgh12345678')
  await tap('灵医');await tap('角色名','云津小满')
  await shot('133-微信建角');await tap('创 建 角 色')
  await until(async()=>(await read()).scene.name==='云津小满')
  const id=(await read()).scene.id
  assert.ok(id)
  await a.create('剑修','剑上秋霜')
  await until(async()=>(await read()).scene.players===2)
  await until(async()=>(await read()).audio.loaded>=18,9000)
  await shot('134-微信与网页同屏')
  await tap('任务');await tap('听钟声');await point('下一句')
  await until(()=>[...seen].some(v=>v.endsWith('witness.webp')))
  await tap('下一句');await shot('169-微信长卷对白')
  await tap('回目录');await tap('翻开长卷')
  for(let i=0;i<4;i++)await tap('下一句')
  await tap('在桥头留灯');await tap('记入长卷')
  await until(()=>db.profile(id).counts.chime0===1)
  await tap('返回任务');await tap('关闭')
  const [x,y]=await point('摇杆')
  const before=hub.online.get(id).x
  const touch=async(name,dx)=>page.evaluate(([name,x,y])=>wxProbe.emulate(name,{changedTouches:[{clientX:x,clientY:y,identifier:7}]}),[name,x+dx,y])
  await touch('TouchStart',0);await touch('TouchMove',56);await until(()=>hub.online.get(id).x>before+24)
  await touch('TouchCancel',56)
  await page.evaluate(()=>{wxProbe.emulate('Hide');wxProbe.emulate('MemoryWarning')})
  await wait(240);const still=hub.online.get(id).x
  await wait(250);assert.equal(hub.online.get(id).x,still)
  await page.evaluate(()=>wxProbe.emulate('Show'))
  await tap('包裹');await tap('关闭')
  latest.terminate()
  await until(async()=>{const r=await read();return r.probe.opened===2&&r.scene.id===id},10000)
  await tap('秘境试炼');await tap('进入秘境')
  await until(async()=>(await read()).scene.room==='trial')
  const actor=hub.online.get(id).fighter
  await until(()=>hub.online.get(id).room.countdown<=0,8500)
  await tap('闪避');await until(()=>actor.cold[2]>0||actor.dash>0||(actor.immune||0)>0)
  await shot('135-微信首战')
  await page.evaluate(()=>wxProbe.emulate('Hide'));await until(()=>!!hub.online.get(id).room.paused)
  await page.evaluate(()=>wxProbe.emulate('Show'));await tap('继续战斗')
  assert.equal(db.profile(id).name,'云津小满')
  const {probe,scene}=await read()
  assert.equal(scene.id,id);assert.equal(probe.packages.length,new Set(probe.packages).size)
  assert.ok(probe.packages.includes('action')&&probe.packages.includes('sounds')&&probe.packages.includes('village'))
  assert.ok([...seen].some(v=>v.endsWith('village.webp')))
  assert.ok([...seen].some(v=>v.endsWith('map.webp')))
  assert.deepEqual(errors,[])
  console.log('PASS WeChat adapter: compiled game.js, blocked/invalid invite, native input, shared town, socket reopen, visibility, movement, audio, battle and asset subpackages',probe.packages)
 }finally{
  connectionClosed=true
  for(const socket of links.values())socket.terminate()
  await ctx.close()
  fs.rmSync(out,{force:true,recursive:true})
 }
}
