// Real Caddy, a local certificate, two independent client authorities and a disposable loopback upstream.
const {execFileSync,spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path')
const {init,issue}=require('../deploy/testers.cjs')
const assert=require('node:assert/strict'),http=require('node:http'),https=require('node:https'),os=require('node:os')
const openssl=process.env.OPENSSL||(process.platform==='win32'?'C:/Program Files/Git/usr/bin/openssl.exe':'openssl')
const caddy=process.env.CADDY||'caddy'
const {WebSocketServer,WebSocket}=require('ws')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const listen=async s=>{await new Promise(r=>s.listen(0,'127.0.0.1',r));return s.address().port}
async function run(){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wj-edge-'))
 const one=path.join(tmp,'trusted'),two=path.join(tmp,'alternate')
 let service,seen=0,problems=[],lastSeat
 const {render,create}=require('../deploy/guests.cjs'),seats=create(3)
 seats[2].revoked=true
 fs.writeFileSync(path.join(tmp,'guests.caddy'),render(seats))
 const upstream=http.createServer((req,res)=>{
  seen++;lastSeat=req.headers['x-wj-seat']
  if(req.headers['x-real-ip']!=='127.0.0.1'||req.headers['x-forwarded-proto']!=='https'||req.headers['x-wj-admin'])problems.push('proxy')
  if(req.headers.host!=='cloud.test')problems.push('host')
  res.writeHead(200);res.end('joined '+req.url)
 })
 try{
  const wss=new WebSocketServer({noServer:true})
  upstream.on('upgrade',(req,socket,head)=>{
   if(req.url!=='/game'||req.headers['x-wj-seat']!==seats[0].cookie){socket.destroy();return}
   wss.handleUpgrade(req,socket,head,ws=>{ws.send('ready');ws.close()})
  })
  init(one);init(two)
  const make=d=>{const {pfxPath,passphrase}=issue(d,'seat-local',1);return {pfx:fs.readFileSync(pfxPath),passphrase}}
  const allowed=make(one),wrong=make(two)
  const env={...process.env,WJ_SITE:'cloud.test',WJ_FRIENDS:path.join(tmp,'guests.caddy').replaceAll('\\','/'),WJ_TEST_CA:'trusted/clients.pem',HOME:tmp,XDG_DATA_HOME:tmp,XDG_CONFIG_HOME:tmp,APPDATA:tmp,LOCALAPPDATA:tmp}
  const opts={env,windowsHide:true,cwd:tmp,stdio:'ignore'}
  const source=path.resolve('deploy/Caddyfile')
  execFileSync(caddy,['validate','--config',source,'--adapter','caddyfile'],{...opts,stdio:'inherit'})
  execFileSync(openssl,['req','-x509','-newkey','rsa:2048','-sha256','-nodes','-days','1','-subj','/CN=cloud.test','-addext','subjectAltName=DNS:cloud.test,DNS:www.cloud.test','-keyout','loopback.key','-out','loopback.pem'],opts)
  const sock=http.createServer(),port=await listen(sock),to=await listen(upstream)
  await new Promise(r=>sock.close(r))
  const config=fs.readFileSync(source,'utf8').replace(/\r/g,'')
   .replace('auto_https disable_redirects','auto_https off\n\thttps_port '+port)
   .replace('\ttls {','\tbind 127.0.0.1\n\ttls loopback.pem loopback.key {')
   .replace(/\t\tissuer acme \{[\s\S]+?\n\t\t\}/,'').replace('127.0.0.1:18080','127.0.0.1:'+to)
  assert.ok(!config.includes('acme-')&&config.includes('verify_if_given'))
  fs.writeFileSync(path.join(tmp,'Caddyfile'),config)
  service=spawn(caddy,['run','--config','Caddyfile','--adapter','caddyfile'],{...opts,stdio:['ignore','ignore','pipe']})
  let log=''
  service.stderr.on('data',v=>{log+=v.toString()})
  const ca=fs.readFileSync(path.join(tmp,'loopback.pem'))
  const check=(keys={},host='cloud.test',headers={})=>new Promise((resolve,reject)=>{
   const q=https.request({hostname:'127.0.0.1',port,servername:host,ca,path:'/play?q=1',...keys,agent:false,headers:{Host:host,...headers}},res=>{
    let body=''
    res.on('data',data=>{body+=data});res.on('end',()=>resolve({code:res.statusCode,body,location:res.headers.location,cookie:res.headers['set-cookie']?.[0],cache:res.headers['cache-control']}))
   })
   q.setTimeout(3000,()=>q.destroy(Error('timeout')))
   q.on('error',reject);q.end()
  })
  let ok
  for(let i=0;i<35&&!ok;i++){
   try{ok=await check(allowed,'cloud.test',{'x-wj-seat':seats[0].cookie,'x-wj-admin':'blocked','x-real-ip':'203.0.113.12','x-forwarded-proto':'http'})}
   catch(e){if(e.code!=='ECONNREFUSED')throw e;await sleep(100)}
  }
  assert.ok(ok,log.slice(-900))
  assert.equal(ok.code,200);assert.equal(ok.body,'joined /play?q=1')
  assert.ok(!lastSeat)
  assert.equal((await check()).code,404)
  await assert.rejects(check(wrong))
  assert.equal((await check({},'www.cloud.test')).code,404)
  const alias=await check(allowed,'www.cloud.test')
  assert.equal(alias.code,308);assert.equal(alias.location,'https://cloud.test/play?q=1')
  assert.equal(seen,1)
  for(const path of ['/','/health','/game','/api/admit','/play.js','/art/idle.webp',seats[2].path,seats[0].path+'1']){
   const q=await check({path},'cloud.test',{'x-wj-seat':seats[0].cookie,'Cookie':'__Host-wj_friend='+seats[2].cookie})
   assert.equal(q.code,404);assert.ok(!q.cookie)
  }
  assert.equal((await check({path:seats[0].path,method:'POST'})).code,404)
  const join=await check({path:seats[0].path})
  assert.equal(join.code,303);assert.equal(join.location,'/play')
  assert.equal(join.cache,'no-store')
  assert.ok(join.cookie.includes('HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000'))
  const token=join.cookie.split(';')[0]
  assert.ok(token.endsWith(seats[0].cookie))
  for(const bad of ['X'+token,token+'x','abc='+token]){
   assert.equal((await check({},'cloud.test',{Cookie:bad})).code,404)
  }
  const guest=await check({},'cloud.test',{Cookie:'other=value; '+token+'; last=1','x-wj-seat':'forged'})
  assert.equal(guest.code,200);assert.ok(lastSeat===seats[0].cookie)
  assert.equal(seen,2);assert.deepEqual(problems,[])
  const upgrade=async cookie=>new Promise((resolve,reject)=>{
   const ws=new WebSocket('wss://127.0.0.1:'+port+'/game',{ca,servername:'cloud.test',headers:{Host:'cloud.test',Cookie:cookie},handshakeTimeout:2500})
   ws.once('message',m=>{ws.close();resolve(String(m))})
   ws.once('error',reject)
  })
  assert.equal(await upgrade(token),'ready')
  await assert.rejects(upgrade(''),/404/)
  console.log('PASS private edge: real Caddy, correct and foreign identity, no visitor access, both hosts, redirect, TLS, no forged forwarding headers')
 }finally{
  upstream.closeAllConnections();upstream.close()
  if(service&&service.exitCode===null){const p=new Promise(r=>service.once('exit',r));service.kill();await p}
  fs.rmSync(tmp,{force:true,recursive:true})
 }
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
