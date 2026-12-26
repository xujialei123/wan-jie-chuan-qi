import {workerData,type MessagePort} from 'node:worker_threads'
import {Client,types} from 'pg'
import type {PgTarget} from './postgres.ts'
const {config,port,signal}=workerData as {config:PgTarget,port:MessagePort,signal:Int32Array}
types.setTypeParser(20,v=>{
 const n=Number(v)
 if(!Number.isSafeInteger(n))throw Error('integer range')
 return n
})
const client=new Client({
 host:config.host,user:config.user,database:config.database,
 password:config.password,port:config.port,ssl:false,
 application_name:'wanjie',connectionTimeoutMillis:4500,
 statement_timeout:6500,lock_timeout:2200,idle_in_transaction_session_timeout:12000
})
let lost=false
client.on('error',()=>{lost=true})
async function connect(){
 await client.connect()
 // A second process may never reclaim floor items from a live game on a different port.
 const lock=await client.query('SELECT pg_try_advisory_lock(182731,hashtext($1)) AS ok',[config.schema])
 if(!lock.rows[0].ok)throw Object.assign(Error(),{code:'LEASE_BUSY'})
 if(!/^(wanjie|wjqa_[a-z0-9_]{1,30})$/.test(config.schema))throw Error('schema')
 const role=await client.query('SELECT rolsuper,rolcreatedb,rolcreaterole FROM pg_roles WHERE rolname=current_user')
 if(!role.rowCount||Object.values(role.rows[0]).some(Boolean))throw Object.assign(Error(),{code:'HIGH_PRIVILEGE'})
 await client.query('CREATE SCHEMA IF NOT EXISTS "'+config.schema+'" AUTHORIZATION CURRENT_USER')
 await client.query('SET search_path TO "'+config.schema+'", pg_catalog')
 await client.query("SET synchronous_commit TO on")
 await client.query("CREATE TABLE IF NOT EXISTS game_schema(id smallint PRIMARY KEY CHECK(id=1),version integer NOT NULL)")
 await client.query("INSERT INTO game_schema VALUES(1,0) ON CONFLICT(id) DO NOTHING")
}
function notify(response:object){
 port.postMessage(response)
 Atomics.store(signal,0,1)
 Atomics.notify(signal,0)
}
port.on('message',async({kind,sql,args})=>{
 try{
  if(lost)throw Object.assign(Error(),{code:'CONNECTION_LOST'})
  if(kind==='start')await connect()
  else if(kind==='close')await client.end()
  else if(kind==='exec')await client.query(sql)
  else if(kind==='query'){
   const result=await client.query(sql,args)
   notify({rows:result.rows,changes:result.rowCount});return
  }else throw Error('operation')
  notify({})
 }catch(err){
  const code=(err as {code?:string}).code||'DB_ERROR'
  // Avoid returning SQL, bindings, player data or connection strings in logs.
  notify({error:code,fatal:lost||kind==='start'||code.startsWith('08')||code.startsWith('57')||code==='DB_ERROR'})
 }
})
