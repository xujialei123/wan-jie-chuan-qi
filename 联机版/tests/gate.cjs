// Release verification runs on isolated test data. This never publishes, pushes or opens a listening public interface.
const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
process.chdir(path.resolve(__dirname,'..'))
const {version}=require('../package.json')
const env={...process.env}
assert.equal(env.WJ_QA_PG,'1');assert.equal(env.PGHOST,'127.0.0.1');assert.equal(env.PGDATABASE,'wanjie_qa');assert.equal(env.PGUSER,'wjtester')
for(const k of ['WJ_WX_SECRET','WJ_PUBLIC_ORIGIN','WJ_INVITE_HASH','WJ_DATA','WJ_DB','WJ_HOST','WJ_PORT','OPENAI_API_KEY','WJ_NPC_AI','WJ_STRESS_RIFT','WJ_WX_LAN'])delete env[k]
const list=fs.readdirSync('tests')
const specs=list.filter(v=>v.endsWith('.spec.ts')).sort()
const views=['wx','sets','rift','beauty','','atlas','stories','legacy','duel','npc','sound','contest']
for(const f of list.filter(v=>/^ui-[\w-]+\.cjs$/.test(v)).sort()){
 const id=f.slice(3,-4)
 if(!views.includes(id))views.push(id)
}
const reports=[],metrics=[]
function step(label,args,profile){
 const start=Date.now()
 const proc=spawnSync(process.execPath,['--no-warnings',...args],{env:profile,stdio:'inherit',windowsHide:true,timeout:480000})
 if(proc.error||proc.status!==0)throw Error('检查未通过，禁止投放。'+label)
 const duration=Math.round((Date.now()-start)/100)/10
 reports.push([label,duration])
 console.log('✓',label,duration+'s')
}
function release(name,postgres){
 const vars={...env}
 if(!postgres)for(const k of ['WJ_QA_PG','PGHOST','PGDATABASE','PGUSER','PGPASSWORD','PGPORT'])delete vars[k]
 const run=(label,...args)=>step(name+' · '+label,args,vars)
 run('业务与持久化用例','tests/run.cjs')
 if(postgres){
  run('旧库迁移与跨库恢复','tests/run.cjs','postgres')
  run('独立 TLS 代理与双设备重连','tests/public.cjs')
 }else{
  run('发布产物启动与停服','tests/release.cjs')
  run('七职业战斗平衡','tests/run.cjs','balance')
 }
 for(const world of [false,true]){
  const mode=world?'十六人争夺':'十六个房间'
  step(name+' · '+mode,['tests/run.cjs','stress'],{...vars,WJ_STRESS_RIFT:world?'1':'0'})
  const result=JSON.parse(fs.readFileSync('验证/'+(world?'首领':'')+'并发实测.json','utf8'))
  metrics.push([name,mode,result.perClientMeanFPS,result.perClientMinFPS,result.loopP99ms,result.lagOver200ms,result.errors])
 }
 for(const key of views)run('浏览器 '+(key||'主流程'),'tests/browser.cjs',...(key?[key]:[]))
}
const local={...env}
for(const k of ['WJ_QA_PG','PGHOST','PGDATABASE','PGUSER','PGPASSWORD','PGPORT'])delete local[k]
step('类型检查',['node_modules/typescript/bin/tsc','--noEmit'],local)
step('浏览器与服务端构建',['build.cjs'],local)
step('封测凭据与反向代理',['tests/edge.cjs'],local)
if(env.WJ_WX_LAN_ORIGIN)step('局域网微信包',['wechat/build.cjs'],{...local,WJ_WX_ORIGIN:env.WJ_WX_LAN_ORIGIN,WJ_WX_LAN:'1',WJ_WX_LOGIN:'0'})
step('微信小游戏构建',['wechat/build.cjs'],local)
release('SQLite',false)
release('PostgreSQL',true)
const bound=['dist/serve.cjs','dist/pg.cjs','public/play.js','deploy/Caddyfile'].map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')])
function table(header,rows){
 return ['|'+header+'|','|'+header.split('|').map(()=> '---').join('|')+'|',...rows.map(r=>'|'+r.join('|')+'|')].join('\n')
}
const report=[
 '# '+version+' 版本联机回归',
 '完成时间 '+new Date().toISOString()+'。全部 '+reports.length+' 个步骤通过。测试程序 tests/gate.cjs 不会主动上传或部署。',
 '业务套件按 '+specs.length+' 个文件运行。浏览器按 '+views.length+' 组场景运行。两种数据库分别执行。SQLite 备份与旧档专项始终在临时 SQLite 上执行。微信端程序测试使用本机适配器，不包含正式登录或真机验收。',
 '## 同场与分房压力',
 '帧率统计为每个客户端收到的服务端帧数，不能代表实体手机的画面帧率。',
 table('数据库|场景|每端平均帧率|最低帧率|主循环 P99 毫秒|超过 200 毫秒次数|错误',metrics),
 '## 逐项结果',table('项目|通过用时（秒）',reports),
 '## 业务用例',specs.join('、'),
 '## 验证对应产物',table('文件|SHA256',bound)
].join('\n\n')+'\n'
fs.writeFileSync('验证/联机回归.md',report)
console.log('PASS release gate',version,reports.length,'steps,',specs.length,'suite files and',views.length,'browser scenarios per driver')
