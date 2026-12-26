import type {Store} from './store.ts'
import {check,normalizeName,int} from '../shared/model.ts'
import type {Guild,Board} from '../shared/protocol.ts'

export function guild(s:Store,id:number){
 return s.get<Guild>('SELECT g.id,g.name,g.chief,g.score,(SELECT count(*) FROM members WHERE guild=g.id) n FROM guilds g JOIN members m ON m.guild=g.id WHERE m.hero=?',id)
}
export function guildList(s:Store){
 return s.all<Guild>('SELECT g.id,g.name,g.chief,g.score,count(*) n FROM guilds g JOIN members m ON m.guild=g.id GROUP BY g.id ORDER BY g.score DESC,g.id')
}
export function clan(s:Store,id:number){
 const g=guild(s,id)
 return !g?[]:s.all<{id:number,name:string,job:number,merit:number}>("SELECT h.id,h.name,"+s.job('h')+" job,m.merit FROM members m JOIN heroes h ON h.id=m.hero WHERE m.guild=? ORDER BY m.merit DESC",g.id)
}
export function establish(s:Store,id:number,input:unknown){
 const name=normalizeName(input),norm=name.toLowerCase()
 s.tx(()=>{
  check(!guild(s,id),'已加入宗门，请先退出')
  check(!s.get('SELECT 1 FROM guilds WHERE norm=?',norm),'宗门名称已被使用')
  const now=Date.now(),gid=s.get<{id:number}>('INSERT INTO guilds(name,norm,chief,created) VALUES(?,?,?,?) RETURNING id',name,norm,id,now)!.id
  s.run('INSERT INTO members(hero,guild,joined) VALUES(?,?,?)',id,gid,now)
 })
}
export function enlist(s:Store,id:number,gid:number){
 int(gid,1)
 s.tx(()=>{
  check(!guild(s,id),'已经加入其他宗门')
  check(s.get('SELECT 1 FROM guilds WHERE id=?',gid),'宗门已解散')
  check(s.get('SELECT count(*) n FROM members WHERE guild=?',gid)!.n<40,'宗门已满')
  s.run('INSERT INTO members(hero,guild,joined) VALUES(?,?,?)',id,gid,Date.now())
 })
}
export function leaveClan(s:Store,id:number,target?:number,transfer=false){
 s.tx(()=>{
  const g=guild(s,id);check(g,'尚未加入宗门')
  if(target){
   check(id===g.chief&&id!==target&&guild(s,target)?.id===g.id,'只有宗主可管理成员')
   if(transfer)s.run('UPDATE guilds SET chief=? WHERE id=?',target,g.id)
   else s.run('DELETE FROM members WHERE hero=?',target)
  }else if(id===g.chief){
   check(g.n===1,'请先移交宗主')
   s.run('DELETE FROM guilds WHERE id=?',g.id)
  }else s.run('DELETE FROM members WHERE hero=?',id)
 })
}
export function blocked(s:Store,a:number,b:number){
 return !!s.get("SELECT 1 FROM contacts WHERE type='block' AND ((owner=? AND other=?) OR (owner=? AND other=?))",a,b,b,a)
}
export function contact(s:Store,id:number,other:number,action:'friend'|'block'|'remove'){
 check(id!==other&&s.get('SELECT 1 FROM heroes WHERE id=?',other),'无效角色')
 s.tx(()=>{
  if(action==='friend')check(!blocked(s,id,other),'双方不可建立关系')
  s.run("DELETE FROM contacts WHERE (owner=? AND other=?) OR (owner=? AND other=? AND type='friend')",id,other,other,id)
  if(action==='remove')return
  s.run("INSERT INTO contacts VALUES(?,?,?)",id,other,action)
  if(action==='friend')s.run("INSERT INTO contacts VALUES(?,?,'friend')",other,id)
 })
}
export function leaders(s:Store):Board{
 return {
  power:s.all("SELECT name,"+s.job()+" job,rank,COALESCE("+s.counter('power')+",0) AS value FROM heroes ORDER BY value DESC,id LIMIT 50"),
  top:s.all("SELECT name,"+s.job()+" job,xp,rank FROM heroes ORDER BY rank DESC,xp DESC,id LIMIT 40"),
  races:s.all("SELECT h.name,r.zone,r.party_size,r.difficulty,min(r.elapsed) elapsed FROM records r JOIN heroes h ON h.id=r.owner WHERE r.win=1 GROUP BY r.zone,r.difficulty,r.party_size,h.id ORDER BY difficulty DESC,zone,party_size,elapsed LIMIT 80"),
  duels:s.all("SELECT name,"+s.counter('duels')+" wins FROM heroes WHERE "+s.counter('duels')+">0 ORDER BY wins DESC LIMIT 50"),
  guilds:guildList(s).slice(0,40)
 }
}
