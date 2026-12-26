const {DatabaseSync,backup}=require('node:sqlite')
const {existsSync,mkdirSync}=require('node:fs')
const {resolve,join}=require('node:path')
const {randomUUID}=require('node:crypto')
async function snapshot(root=resolve(process.env.WJ_DATA||join(__dirname,'data'))){
 const path=join(root,'wanjie.sqlite')
 if(!existsSync(path))throw Error('尚未生成存档')
 const folder=join(root,'backups')
 mkdirSync(folder,{recursive:true})
 const out=join(folder,'wanjie-'+new Date().toISOString().replaceAll(/[-:.]/g,'')+'-'+randomUUID().slice(0,8)+'.sqlite')
 const db=new DatabaseSync(path,{readOnly:true})
 try{
  db.exec('PRAGMA busy_timeout=10000')
  await backup(db,out)
 }finally{db.close()}
 const check=new DatabaseSync(out,{readOnly:true})
 try{
  const health=check.prepare('PRAGMA integrity_check').all(),fks=check.prepare('PRAGMA foreign_key_check').all()
  if(health.length!==1||health[0].integrity_check!=='ok'||fks.length)throw Error('未通过存档校验，请保留原始数据')
  console.log('备份与校验已完成',out)
  return out
 }finally{check.close()}
}
module.exports={snapshot}
if(require.main===module)snapshot().catch(e=>{console.error(e.message);process.exitCode=1})
