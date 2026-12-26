// Usage: node deploy/pg-backup.cjs backup
// To recover, use a separate empty wanjie_restore... database and pass restore /path/file.dump
const {spawnSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {PGDATABASE:database='',PGHOST:host='',PGUSER:user='',WJ_QA_PG:qa,WJ_BACKUP_DIR:dir}=process.env
function need(ok,msg){if(!ok)throw Error(msg)}
function run(tool,args){
 const child=spawnSync(tool,[...args],{windowsHide:true,encoding:'utf8',maxBuffer:24*1024*1024,timeout:600000})
 if(child.error||child.status!==0)throw Error(tool+' 执行失败，原数据库保持不变。请核对连接、客户端版本与目标库是否为空。')
 return child.stdout
}
function sha256(file){
 const h=crypto.createHash('sha256'),buf=Buffer.alloc(1024*1024)
 const fd=fs.openSync(file,'r')
 try{let n=0;while((n=fs.readSync(fd,buf,0,buf.length,null))>0)h.update(buf.subarray(0,n))}finally{fs.closeSync(fd)}
 return h.digest('hex')
}
function manifest(file,schema){
 const list=run('pg_restore',['--list',file])
 for(const name of ['game_schema','accounts','devices','heroes','items','journal','field_kills','myth_kills']){
  need(list.includes('TABLE DATA '+schema+' '+name+' '),'备份缺少必需数据表')
 }
}
function execute(action,file){
 process.umask(0o077)
 need(['127.0.0.1','/var/run/postgresql','/run/postgresql'].includes(host),'备份仅支持本机 PostgreSQL')
 need(/^(wanjie|wjtester)(_[a-z0-9_]{1,34})?$/.test(user)&&/^wanjie_[a-z0-9_]{2,44}$/.test(database),'仅允许游戏专用库')
 const qaMode=qa==='1'&&database.match(/^wanjie_(qa|restore)$/)&&host==='127.0.0.1'&&user==='wjtester'
 const schema=qaMode?process.env.WJ_QA_SCHEMA:'wanjie'
 need(schema&&/^(wanjie|wjqa_[a-z0-9_]{1,30})$/.test(schema),'架构名异常')
 if(action==='backup'){
  need(dir&&path.isAbsolute(dir),'请设置 WJ_BACKUP_DIR 绝对路径')
  fs.mkdirSync(dir,{recursive:true,mode:0o700})
  const dest=path.join(dir,'wanjie-'+new Date().toISOString().replace(/[-:.]/g,'')+'-'+crypto.randomUUID().slice(0,8)+'.dump')
  const temp=dest+'.partial'
  run('pg_dump',['--no-password','-Fc','--no-owner','--no-privileges','--schema='+schema,'--file='+temp,'--dbname='+database])
  manifest(temp,schema)
  fs.renameSync(temp,dest);fs.chmodSync(dest,0o600)
  fs.writeFileSync(dest+'.sha256',sha256(dest)+'\n',{mode:0o600,flag:'wx'})
  console.log(dest)
 }else if(action==='restore'){
  need(/^wanjie_restore(?:_[a-z0-9_]{1,24})?$/.test(database),'禁止覆盖运行库，仅可恢复到独立恢复库')
  need(file&&path.isAbsolute(file)&&file.endsWith('.dump'),'需要指定备份文件绝对路径')
  need(fs.readFileSync(file+'.sha256','utf8').trim()===sha256(file),'校验值不符，停止恢复')
  manifest(file,schema)
  // No --clean. A nonempty target schema causes the complete transaction to roll back.
  run('pg_restore',['--no-password','--exit-on-error','--single-transaction','--no-owner','--no-privileges','--dbname='+database,file])
  console.log('恢复库写入成功，请完成抽查后再切换')
 }else throw Error('使用 backup 或 restore')
}
try{execute(process.argv[2],process.argv[3])}catch(e){console.error(e.message);process.exitCode=1}
