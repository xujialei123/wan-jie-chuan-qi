import {MessageChannel,Worker,receiveMessageOnPort,type MessagePort} from 'node:worker_threads'
import {resolve} from 'node:path'
import {existsSync} from 'node:fs'
import type {SQLInputValue} from 'node:sqlite'

export type PgTarget={schema:string,worker?:string,host:string,database:string,user:string,port:number,password?:string}
export function localTarget(schema='wanjie',worker?:string):PgTarget{
 const {PGHOST:host,PGDATABASE:database,PGUSER:user,PGPORT:port,PGPASSWORD:password}=process.env
 if(!host||!(host==='127.0.0.1'||host==='/var/run/postgresql'||host==='/run/postgresql'))throw Error('PostgreSQL 只允许本机连接')
 if(!database?.match(/^wanjie_[a-z0-9_]{2,44}$/)||!user?.match(/^(?:wanjie|wjtester)(?:_[a-z0-9_]{1,34})?$/))throw Error('需要使用万界专用库和专用角色')
 if(!/^wanjie$|^wjqa_[a-z0-9_]{1,30}$/.test(schema))throw Error('不是有效的游戏架构名')
 if(!Number.isInteger(+(port||5432))||+(port||5432)<1||+(port||5432)>65535)throw Error('数据库端口无效')
 return {schema,worker,host,database,user,port:+(port||5432),password:password||undefined}
}
type Reply={error?:string,fatal?:boolean,rows?:Record<string,unknown>[],changes?:number}
type Request={kind:'start'|'close'|'exec'|'query',sql?:string,args?:SQLInputValue[]}
// Keep one session per authority. Battle, trading and inventory transactions cannot interleave.
// No requests are replayed after lost acknowledgements. Reopen through the service manager.
export class Postgres{
 readonly connection:Worker
 private channel:MessagePort
 private signal=new Int32Array(new SharedArrayBuffer(4))
 private failed=false
 isTransaction=false
 constructor(config:PgTarget){
  const entry=config.worker||resolve('dist/pg.cjs')
  if(!existsSync(entry))throw Error('缺少 PostgreSQL 驱动，请先构建')
  const {port1,port2}=new MessageChannel()
  this.channel=port1
  this.connection=new Worker(entry,{workerData:{config,port:port2,signal:this.signal},transferList:[port2]})
  this.connection.on('error',()=>{this.failed=true})
  this.connection.unref()
  try{this.call({kind:'start'})}catch(err){this.destroy();throw err}
 }
 private destroy(){this.failed=true;this.channel.close();void this.connection.terminate()}
 private call(request:Request):Reply{
  if(this.failed)throw Error('PostgreSQL 连接已关闭')
  Atomics.store(this.signal,0,0)
  this.channel.postMessage(request)
  const result=Atomics.wait(this.signal,0,0,request.kind==='exec'?22000:9500)
  const reply=receiveMessageOnPort(this.channel)?.message as Reply|undefined
  if(result==='timed-out'||!reply){
   this.destroy();throw Error('PostgreSQL 操作未确认，已停止写入')
  }
  if(reply.fatal)this.destroy()
  if(reply.error)throw Error('PostgreSQL '+reply.error)
  return reply
 }
 close(){
  try{if(!this.failed)this.call({kind:'close'})}finally{this.destroy()}
 }
 get available(){return !this.failed}
 exec(sql:string){
  this.call({kind:'exec',sql})
  if(sql==='BEGIN')this.isTransaction=true
  if(sql==='COMMIT'||sql==='ROLLBACK')this.isTransaction=false
 }
 prepare(statement:string){
  // Statements are internal constants. Literal strings and quoted identifiers keep their question marks.
  let index=0
  const sql=statement.replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|\?/g,token=>token==='?'?'$'+(++index):token)
  const query=(args:SQLInputValue[])=>{
   if(args.length!==index)throw Error('数据库参数数量不符')
   return this.call({kind:'query',sql,args})
  }
  return {
   get:(...args:SQLInputValue[])=>query(args).rows?.[0],
   all:(...args:SQLInputValue[])=>query(args).rows||[],
   run:(...args:SQLInputValue[])=>({changes:query(args).changes||0})
  }
 }
}
