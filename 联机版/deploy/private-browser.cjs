// Developer-only test browser. No changes to the system certificate store, default profile or security settings.
const path=require('node:path'),fs=require('node:fs'),https=require('node:https'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
function read(directory){
 const root=path.resolve(directory)
 const {origin,invite,passphrase}=JSON.parse(fs.readFileSync(path.join(root,'entry.local.json'),'utf8'))
 const target=new URL(origin)
 assert.ok(target.origin===origin&&target.protocol==='https:'&&/^[a-z0-9.-]+\.[a-z]+$/.test(target.hostname))
 assert.match(invite,/^[a-zA-Z0-9_-]{20,64}$/)
 return {origin,invite,client:{origin,pfxPath:path.join(root,'access.p12'),passphrase}}
}
function browser(){
 return process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(v=>fs.existsSync(v))
}
async function health(info){
 const {origin,client}=info
 return new Promise((resolve,reject)=>{
  const req=https.get(origin+'/health',{agent:false,pfx:fs.readFileSync(client.pfxPath),passphrase:client.passphrase,rejectUnauthorized:true},r=>{
   const trusted=r.socket.authorized
   let buf=''
   r.on('data',d=>buf+=String(d));r.once('end',()=>{
    try{assert.equal(r.statusCode,200);const h=JSON.parse(buf);assert.ok(h.version&&trusted);resolve(h)}
    catch(e){reject(e)}
   })
  })
  req.setTimeout(12000,()=>req.destroy(Error('timeout')));req.on('error',reject)
 })
}
async function launch(directory,profile,headless=false){
 const info=read(directory),status=await health(info)
 const ctx=await chromium.launchPersistentContext(profile,{executablePath:browser(),headless,
  clientCertificates:[info.client],viewport:headless?{width:1280,height:720}:null,ignoreHTTPSErrors:false})
 try{
  const page=ctx.pages()[0]||await ctx.newPage()
  // Keep the invitation out of subprocess arguments, URL and history.
  await page.goto(info.origin+'/play',{waitUntil:'domcontentloaded',timeout:45000})
  const field=page.getByLabel('测试邀请码')
  if(await field.count()){
   await field.fill(info.invite)
   await page.getByRole('button',{name:'进入万界'}).click()
  }
  await page.waitForSelector('canvas',{timeout:30000})
  return {ctx,page,version:status.version}
 }catch(e){await ctx.close();throw e}
}
module.exports={browser,read,health,launch}
if(require.main===module){
 const [folder,profile]=process.argv.slice(2)
 if(!folder||!profile)throw Error('Missing private profile')
 launch(folder,profile).then(({version})=>console.log('已连接万界传奇 '+version+'。关闭游戏窗口即可退出。')).catch(e=>{
  console.error('暂时无法进入封测。请确认网络正常、凭据有效且该试玩窗口没有重复打开。')
  if(e.code)console.error('Code',e.code)
  process.exitCode=1
 })
}
