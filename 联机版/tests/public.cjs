// End-to-end public entry in an isolated local database, with a temporary HTTPS reverse proxy.
const assert=require('node:assert/strict'),http=require('node:http'),https=require('node:https'),crypto=require('node:crypto')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn,execFileSync}=require('node:child_process'),{chromium}=require('playwright-core')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(v=>fs.existsSync(v))
const openssl=process.env.OPENSSL||(process.platform==='win32'?'C:/Program Files/Git/usr/bin/openssl.exe':'openssl')
function proxy(tmp){
 const key=path.join(tmp,'key.pem'),cert=path.join(tmp,'cert.pem')
 execFileSync(openssl,['req','-x509','-newkey','rsa:2048','-sha256','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',cert],{stdio:'ignore',windowsHide:true})
 const opts=q=>({host:'127.0.0.1',port:proxy.upstream,method:q.method,path:q.url,headers:{...q.headers,'x-real-ip':'127.0.0.1','x-forwarded-proto':'https'}})
 const server=https.createServer({key:fs.readFileSync(key),cert:fs.readFileSync(cert)},(req,res)=>{
  const up=http.request(opts(req),r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res)})
  up.on('error',()=>res.destroy());req.pipe(up)
 })
 server.on('upgrade',(req,socket,head)=>{
  const up=http.request(opts(req))
  up.on('upgrade',(r,u,h)=>{
   socket.on('error',()=>u.destroy());u.on('error',()=>socket.destroy())
   socket.on('close',()=>u.destroy());u.on('close',()=>socket.destroy())
   socket.write('HTTP/1.1 101 Switching Protocols\r\n'+Object.entries(r.headers).map(([k,v])=>k+': '+v).join('\r\n')+'\r\n\r\n')
   if(h.length)socket.write(h)
   if(head.length)u.write(head)
   socket.pipe(u).pipe(socket)
  })
  up.on('error',()=>socket.destroy());up.end()
 })
 return server
}
async function run(){
 const {PGHOST,PGUSER,PGDATABASE}=process.env
 assert.equal(PGHOST,'127.0.0.1');assert.equal(PGUSER,'wjtester');assert.equal(PGDATABASE,'wanjie_qa')
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wj-tls-')),s=proxy(tmp),status=path.join(tmp,'status.json')
 await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve))
 const origin='https://127.0.0.1:'+s.address().port
 const invite=crypto.randomBytes(18).toString('base64url'),env={...process.env,WJ_PORT:'0',WJ_DATA:tmp,WJ_HOST:'127.0.0.1',WJ_DB:'postgres',WJ_PUBLIC_ORIGIN:origin,WJ_INVITE_HASH:crypto.createHash('sha256').update(invite).digest('hex')}
 let service,b
 const errors=[]
 async function start(){
  service=spawn(process.execPath,['--no-warnings','dist/serve.cjs'],{windowsHide:true,env,stdio:['ignore','ignore','inherit']})
  for(let i=0;i<100&&!fs.existsSync(status);i++)await wait(80)
  proxy.upstream=Number(new URL(JSON.parse(fs.readFileSync(status)).address).port)
 }
 async function stop(){
  if(!service||service.exitCode!==null)return
  const exit=new Promise(r=>service.once('exit',r))
  if(fs.existsSync(status))fs.writeFileSync(path.join(tmp,JSON.parse(fs.readFileSync(status)).channel+'.stop'),'')
  const timer=setTimeout(()=>service.kill(),4200)
  await exit;clearTimeout(timer)
 }
 try{
  await start()
  b=await chromium.launch({executablePath:exe,headless:true,args:['--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
  async function seat(mobile){
   const ctx=await b.newContext({ignoreHTTPSErrors:true,viewport:mobile?{width:390,height:844}:{width:1440,height:840},hasTouch:mobile,isMobile:mobile})
   const page=await ctx.newPage()
   page.on('pageerror',err=>errors.push(String(err)))
   await page.goto(origin+'/play'+(mobile?'#invite='+invite:''))
   assert.equal(new URL(page.url()).hash,'')
   const shot=async n=>{await page.screenshot({path:'验证/'+n+'.jpg',quality:94});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1))}
   const field=page.getByLabel('测试邀请码')
   if(mobile){
    await shot('129-邀请竖屏');await page.setViewportSize({width:844,height:390});await wait(300)
    await shot('130-邀请横屏');assert.equal(await field.inputValue(),invite)
   }else{
    await shot('128-云津测试入口')
    await page.getByText('试玩说明',{exact:true}).click();await page.getByText('知道了',{exact:true}).click()
    await field.fill(invite)
   }
   await page.getByRole('button',{name:'进入万界'}).click()
   await page.waitForSelector('canvas')
   assert.equal(await page.evaluate(()=>document.cookie),'')
   assert.ok((await ctx.cookies()).some(c=>c.name==='__Host-wj_device'&&c.secure&&c.httpOnly))
   async function load(){await page.goto(origin+'/play?qa=1')}
   const tap=async label=>{
    await page.waitForFunction(label=>JSON.parse(document.querySelector('canvas')?.dataset.controls||'[]').some(v=>v[0]===label),label,{timeout:12000})
    const [,x,y]=await page.evaluate(label=>JSON.parse(document.querySelector('canvas').dataset.controls).find(v=>v[0]===label),label)
    if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
    await wait(135)
   }
   const name=(mobile?'岚':'玄')+crypto.randomBytes(3).toString('hex')
   await load();await tap(mobile?'灵医':'剑修');await tap('角色名')
   await page.locator('#field').fill(name);await page.locator('#entry [type=submit]').click()
   await wait(120);await tap('创 建 角 色')
   const town=async n=>page.waitForFunction(([name,n])=>{const a=JSON.parse(document.querySelector('canvas')?.dataset.scene||'{}');return a.players===n&&a.name===name},[name,n],{timeout:9500})
   return {page,town,tap,load,shot}
  }
  // Simulate the already-tested private edge for a guest on a browser without a client certificate.
  const ticket=crypto.randomBytes(32).toString('base64url')
  async function guest(){
   const ctx=await b.newContext({ignoreHTTPSErrors:true,extraHTTPHeaders:{'x-wj-seat':ticket},viewport:{width:1366,height:768}})
   const p=await ctx.newPage()
   p.on('pageerror',err=>errors.push(String(err)))
   await p.goto(origin+'/play')
   assert.equal(await p.getByLabel('测试邀请码').isVisible(),false)
   assert.ok(!(await p.content()).includes(ticket))
   await p.getByRole('button',{name:'进入万界'}).click()
   return p
  }
  const guestPage=await guest()
  await guestPage.waitForSelector('canvas')
  await guestPage.goto(origin+'/play?qa=1')
  await guestPage.waitForFunction(()=>JSON.parse(document.querySelector('canvas')?.dataset.scene||'{}').ready)
  const reused=await guest()
  await reused.getByText('此链接已在其他浏览器激活',{exact:false}).waitFor()
  await reused.context().close()
  await guestPage.context().close()
  console.log('PASS isolated per-browser invitation: activated once, reconnect, reuse refused')
  const a=await seat(false);await a.town(1)
  const z=await seat(true);await Promise.all([a.town(2),z.town(2)])
  await z.shot('131-云津同屏')
  await stop()
  await a.page.waitForFunction(()=>!JSON.parse(document.querySelector('canvas').dataset.scene).ready)
  await start()
  await Promise.all([a.town(2),z.town(2)])
  console.log('PASS automatic reconnect after server restart')
  await z.load();await z.tap('进 入 万 界');await z.town(2)
  assert.deepEqual(errors,[])
  console.log('PASS isolated HTTPS public entry, browser invitation and mobile link, WSS, two characters, PostgreSQL service restart and same devices')
 }finally{
  if(b)await b.close()
  await stop()
  s.closeAllConnections();s.close()
  fs.rmSync(tmp,{recursive:true,force:true})
 }
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
