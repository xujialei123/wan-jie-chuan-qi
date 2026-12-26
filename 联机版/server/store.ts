import {DatabaseSync,type SQLInputValue,type StatementSync} from "node:sqlite"
import {randomBytes,createHash} from "node:crypto"
import {migrations} from "./schema.ts"
import {add,amount,check,defaults,describe,gkey,int,normalizeName,safe,type HeroCard,type Profile,type Area} from "../shared/model.ts"

export type Value=SQLInputValue
export const token=()=>randomBytes(32).toString('base64url')
const digest=(key:string)=>createHash("sha256").update(key).digest("hex")
export class Store{
 readonly db:DatabaseSync
 private sql=new Map<string,StatementSync>()
 constructor(file:string){
  this.db=new DatabaseSync(file)
  this.db.exec('PRAGMA foreign_keys=ON;PRAGMA busy_timeout=3500;PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;')
  const version=Number(this.db.prepare("PRAGMA user_version").get()?.user_version)
  check(version<=migrations.length,'数据库版本过新，请更新服务端')
  for(let i=version;i<migrations.length;i++){
    this.tx(()=>this.db.exec(migrations[i]+';PRAGMA user_version='+(i+1)))
  }
 }
 close(){this.db.close()}
 stmt(sql:string){
  if(!this.sql.has(sql))this.sql.set(sql,this.db.prepare(sql))
  return this.sql.get(sql)!
 }
 run(sql:string,...args:Value[]){return this.stmt(sql).run(...args)}
 get<T=Record<string,any>>(sql:string,...args:Value[]){return this.stmt(sql).get(...args) as T|undefined}
 all<T=Record<string,any>>(sql:string,...args:Value[]){return this.stmt(sql).all(...args) as T[]}
 tx<T>(fn:()=>T):T{
  this.db.exec('BEGIN IMMEDIATE')
  try{const x=fn();this.db.exec('COMMIT');return x}
  catch(e){this.db.exec('ROLLBACK');throw e}
 }
 device(key:string){return /^[a-zA-Z0-9_-]{43}$/.test(key)?this.get<{aid:number}>('SELECT aid FROM devices WHERE key=?',digest(key))?.aid:undefined}
 login(key:string){
  let aid=this.device(key)
  if(aid){
   this.run('UPDATE devices SET last_seen=? WHERE key=?',Date.now(),digest(key))
   return {aid,key}
  }
  return this.tx(()=>{
    const key=token(),aid=Number(this.run("INSERT INTO accounts(created) VALUES(?)",Date.now()).lastInsertRowid)
    this.run("INSERT INTO devices VALUES(?,?,?)",digest(key),aid,Date.now())
    return {aid,key}
  })
 }
 // A new, empty visitor can join the account of another device via an expiring pairing code.
 pair(visitor:number,owner:number,key:string){
  return this.tx(()=>{
   check(visitor!==owner&&this.cards(visitor).length===0,"请在未创建角色的新浏览器接入")
   check(this.device(key)===visitor,"设备已变更，请刷新")
   this.run("UPDATE devices SET aid=? WHERE key=?",owner,digest(key))
   this.run("DELETE FROM accounts WHERE id=? AND NOT EXISTS(SELECT 1 FROM devices WHERE aid=?)",visitor,visitor)
  })
 }
 cards(aid:number){return this.all<HeroCard>("SELECT id,name,COALESCE(NULLIF(json_extract(counts,'$.form'),0),job) job,xp,rank FROM heroes WHERE aid=? ORDER BY id",aid)}
 owns(aid:number,id:number){return !!this.get("SELECT 1 FROM heroes WHERE id=? AND aid=?",id,aid)}
 create(aid:number,input:unknown,job:number){
  const name=normalizeName(input),norm=name.toLowerCase();int(job,0,3)
  return this.tx(()=>{
   check(this.cards(aid).length<4,"每个账号最多创建四名角色")
   check(!this.get("SELECT 1 FROM heroes WHERE norm=?",norm),"这名字已有人使用")
   const id=Number(this.run("INSERT INTO heroes(aid,name,norm,job,created) VALUES(?,?,?,?,?)",aid,name,norm,job,Date.now()).lastInsertRowid)
   const p=this.profile(id)
   p.equipped[0]=gkey(0,0,-1,0,true)
   // Entry supplies are small, sufficient to immediately try trade and crafting.
   p.bag={pot:5,ore:3,herb:6}
   this.save(p)
   this.log(id,'birth','初到桃溪',0,{物资:p.bag})
   return p
  })
 }
 profile(id:number):Profile{
  const row=this.get("SELECT id,name,job,xp,gold,rank,stretch,prefs,counts,skills,focus,locked,revision FROM heroes WHERE id=?",id)
  check(row,"找不到角色")
  const p={...row,bag:{},bank:{},mail:{},equipped:Array(10).fill(null),prefs:{...defaults,...JSON.parse(row.prefs)},counts:JSON.parse(row.counts),skills:JSON.parse(row.skills),locked:JSON.parse(row.locked)} as Profile
  for(const entry of this.all("SELECT area,sku,qty FROM items WHERE owner=?",id)){
   const k=entry.sku as string
   if(entry.area==="wear"){
    const g=describe(k).gear
    check(g&&!p.equipped[g.slot]&&entry.qty===1,"装备栏数据异常")
    p.equipped[g.slot]=k
   }else p[entry.area as Area][k]=entry.qty
  }
  return p
 }
 save(p:Profile){
  check(this.db.isTransaction,"存档需要事务")
  safe(p)
  int(p.gold,0,2**45);int(p.xp,0,2**45)
  const {changes}=this.run("UPDATE heroes SET xp=?,gold=?,rank=?,stretch=?,prefs=?,counts=?,skills=?,focus=?,locked=?,revision=revision+1 WHERE id=? AND revision=?",p.xp,p.gold,p.rank,p.stretch,JSON.stringify(p.prefs),JSON.stringify(p.counts),JSON.stringify(p.skills),p.focus,JSON.stringify(p.locked),p.id,p.revision)
  check(changes===1,"存档已变化，请刷新后重试")
  const old=this.all("SELECT area,sku,qty FROM items WHERE owner=?",p.id)
  const wear:Record<string,number>={}
  for(const [slot,k] of p.equipped.entries())if(k){
   check(describe(k).gear?.slot===slot,"装备部位不匹配")
   wear[k]=1
  }
  const areas={bag:p.bag,bank:p.bank,mail:p.mail,wear}
  const known=new Map<string,number>()
  for(const {area,sku,qty} of old){
   known.set(area+':'+sku,qty)
   if(!amount(areas[area as keyof typeof areas],sku))this.run("DELETE FROM items WHERE owner=? AND area=? AND sku=?",p.id,area,sku)
  }
  for(const [a,items] of Object.entries(areas)){
   for(const [k,n] of Object.entries(items)){
    if(known.get(a+':'+k)===n)continue
    describe(k);check(k!=="jade","灵石只能记入钱包");int(n,1,999999)
    this.run("INSERT INTO items VALUES(?,?,?,?) ON CONFLICT(owner,area,sku) DO UPDATE SET qty=excluded.qty",p.id,a,k,n)
   }
  }
  p.revision++
 }
 log(id:number,op:string,label:string,delta=0,info:unknown={}){
  this.run('INSERT INTO journal(owner,op,label,delta,info,created) VALUES(?,?,?,?,?,?)',id,op,label,delta,JSON.stringify(info),Date.now())
 }
 seen(id:number,op:string){return !!this.get("SELECT 1 FROM journal WHERE owner=? AND op=?",id,op)}
 mutate(id:number,op:string,label:string,fn:(p:Profile)=>unknown){
  return this.tx(()=>this.apply(id,op,label,fn))
 }
 apply(id:number,op:string,label:string,fn:(p:Profile)=>unknown){
   check(this.db.isTransaction,'操作需要事务')
   const p=this.profile(id)
   if(!this.seen(id,op)){
    const before=p.gold,result=fn(p)
    this.save(p);this.log(id,op,label,p.gold-before,result??{})
   }
   return p
 }
 history(id:number){
  return this.all("SELECT label,delta,info,created FROM journal WHERE owner=? AND label NOT IN ('拾取','拾取设置','击败','使用丹药') ORDER BY id DESC LIMIT 40",id).map(x=>({...x,info:JSON.parse(x.info)}))
 }
 // Compact ground records to mail once a room closes, or after an unclean shutdown.
 rescue(owner?:number,room?:string){
  const rows=this.all<{owner:number,room:string}>("SELECT DISTINCT owner,room FROM pending WHERE (? IS NULL OR owner=?) AND (? IS NULL OR room=?)",owner??null,owner??null,room??null,room??null)
  for(const a of rows)this.tx(()=>{
   const p=this.profile(a.owner)
   const lost=this.all('SELECT uid,sku,qty FROM pending WHERE owner=? AND room=?',a.owner,a.room)
   let n=0
   for(const {sku,qty} of lost){
    if(sku==='jade')p.gold+=qty
    else add(p.mail,sku,qty)
    n+=qty
   }
   if(!n)return
   this.run('DELETE FROM pending WHERE owner=? AND room=?',a.owner,a.room)
   this.save(p)
   this.log(a.owner,'mail:'+lost[0].uid,'驿站代收',lost.filter(x=>x.sku==='jade').reduce((n,x)=>n+x.qty,0),{件数:n})
  })
  return rows.length
 }
}
