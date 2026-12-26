const {mkdtempSync,existsSync,readFileSync,readdirSync,rmSync}=require('node:fs')
const {tmpdir}=require('node:os')
const {join,resolve}=require('node:path')
const {spawn,spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const home=mkdtempSync(join(tmpdir(),'wj-stage-')),env={...process.env,WJ_PORT:'0',WJ_DATA:home,WJ_HOST:'127.0.0.1'}
const args=['--no-warnings','dist/serve.cjs'],opt={env,windowsHide:true}
async function run(){
 const p=spawn(process.execPath,args,opt),status=join(home,'status.json')
 p.stderr.pipe(process.stderr);p.stdout.pipe(process.stdout)
 try{
  for(let i=0;i<80&&!existsSync(status);i++)await wait(80)
  const {address,pid,version}=JSON.parse(readFileSync(status,'utf8'))
  assert.equal(pid,p.pid)
  assert.equal((await (await fetch(address+'/health')).json()).version,version)
  assert.ok((await (await fetch(address+'/')).text()).includes('万界传奇'))
  for(const name of ['data/wanjie.sqlite','data/status.json','backup.cjs','../server/main.ts','server/hub.ts'])assert.equal((await fetch(address+'/'+name)).status,404)
  for(const d of ['art','audio']){
   const list=readdirSync('public/'+d)
   for(const name of list){
    const res=await fetch(address+'/'+d+'/'+name)
    assert.equal(res.status,200,name)
    assert.ok((await res.arrayBuffer()).byteLength>128,name)
    if(d==='audio'){
     assert.equal(res.headers.get('content-type'),name.endsWith('.mp3')?'audio/mpeg':'audio/wav')
     const clip=await fetch(address+'/audio/'+name,{headers:{Range:'bytes=0-63'}})
     assert.equal(clip.status,206);assert.match(clip.headers.get('content-range'),/^bytes 0-63\/[0-9]+$/)
     assert.deepEqual(Buffer.from(await clip.arrayBuffer()),readFileSync('public/audio/'+name).subarray(0,64))
    }
   }
   console.log(d,list.length)
  }
  const also=spawnSync(process.execPath,args,{...opt,timeout:6500})
  assert.notEqual(also.status,0);assert.match(also.stderr.toString(),/已有联机服务运行/)
  const backup=spawnSync(process.execPath,['--no-warnings','backup.cjs'],{...opt,timeout:6500})
  assert.equal(backup.status,0,backup.stderr.toString())
  const stop=spawnSync(process.execPath,['stop.cjs'],{...opt,timeout:12000})
  assert.equal(stop.status,0,stop.stderr.toString())
  await wait(300)
  assert.ok(!existsSync(status))
  console.log('PASS isolated release: assets, process lock, online backup, health, private data excluded, controlled shutdown')
 }finally{
  if(p.exitCode===null){p.kill();await new Promise(r=>p.once('exit',r))}
  rmSync(home,{recursive:true,force:true})
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
