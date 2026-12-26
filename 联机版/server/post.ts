import {check,int} from '../shared/model.ts'
import {reasons,type Letter,type Thread} from '../shared/protocol.ts'
import type {Hub} from './hub.ts'
import type {Store} from './store.ts'
import type {Citizen} from './member.ts'
import {blocked} from './society.ts'
import type {Data} from './economy.ts'

export function allowedSpeech(db:Store,id:number,now:number){
 const mute=db.get('SELECT expires FROM silences WHERE owner=? AND expires>?',id,now)
 check(!mute,'当前角色暂不能发言')
}
function clean(v:unknown,optional=false){
 check(typeof v==='string','内容格式不正确')
 const msg=v.replace(/[\x00-\x1f\x7f-\x9f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').trim()
 check((optional||msg.length>0)&&[...msg].length<=60,'内容限 1–60 个字')
 return msg
}
function nonce(v:unknown){
 check(typeof v==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(v),'消息编号无效')
 return v
}
function friends(db:Store,a:number,b:number){
 check(a!==b&&!blocked(db,a,b)&&db.get("SELECT 1 FROM contacts x JOIN contacts y ON x.owner=y.other AND x.other=y.owner WHERE x.owner=? AND x.other=? AND x.type='friend' AND y.type='friend'",a,b),'仅限好友之间传书')
}
export function threads(h:Hub,u?:Citizen){
 if(!u?.link)return
 const id=u.id
 const rows=h.db.all<Thread>(
  "SELECT x.other,MAX(m.id) AS recent,SUM(CASE WHEN m.recipient=? AND m.opened=0 THEN 1 ELSE 0 END) AS unread "+
  "FROM contacts x JOIN contacts y ON x.owner=y.other AND x.other=y.owner "+
  "JOIN letters m ON ((m.sender=x.owner AND m.recipient=x.other) OR (m.sender=x.other AND m.recipient=x.owner)) "+
  "WHERE x.owner=? AND x.type='friend' AND y.type='friend' GROUP BY x.other ORDER BY recent DESC",id,id)
 u.send({t:'threads',rows})
}
function read(h:Hub,u:Citizen,other:number,before:number){
 const id=u.id,db=h.db
 friends(db,id,other)
 const rows=db.all<Letter>('SELECT id,sender,recipient,body,created,opened FROM letters WHERE ((sender=? AND recipient=?) OR (sender=? AND recipient=?)) AND id<? ORDER BY id DESC LIMIT 6',id,other,other,id,before||Number.MAX_SAFE_INTEGER)
 const older=rows.length>5
 if(older)rows.pop()
 const unread=rows.filter(m=>m.recipient===id&&!m.opened)
 if(unread.length){
  const at=Date.now()
  db.run('UPDATE letters SET opened=? WHERE recipient=? AND opened=0 AND id IN ('+unread.map(()=>'?').join(',')+')',at,id,...unread.map(m=>m.id))
  for(const a of unread)a.opened=at
  threads(h,u)
 }
 u.send({t:'letters',other,rows:rows.reverse(),older,before})
}
function deliver(h:Hub,u:Citizen,other:number,d:Data){
 const from=u.id,db=h.db,rid=nonce(d.rid)
 const now=Date.now(),l=u.link!
 friends(db,from,other)
 const text=clean(d.text)
 if(db.get('SELECT id FROM letters WHERE sender=? AND nonce=?',from,rid)){threads(h,u);return}
 allowedSpeech(db,from,now)
 check(now-l.lastMsg>=950,'发言过快')
 db.tx(()=>{
  const summary=db.get('SELECT count(*) AS n,max(created) AS latest FROM letters WHERE sender=? AND recipient=? AND opened=0',from,other)!
  check(summary.n<50,'对方待查收的信件较多，请等候回复')
  check(!summary.latest||now-summary.latest>=950,'发言过快')
  db.run('INSERT INTO letters(sender,recipient,nonce,body,created) VALUES(?,?,?,?,?)',from,other,rid,text,now)
  // Retain the most recent 120, plus any undelivered letters. A report copies verified evidence.
  const cutoff=db.get('SELECT id FROM letters WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?) ORDER BY id DESC LIMIT 1 OFFSET 119',from,other,other,from)
  if(cutoff)db.run('DELETE FROM letters WHERE opened>0 AND id<? AND ((sender=? AND recipient=?) OR (sender=? AND recipient=?))',cutoff.id,from,other,other,from)
 })
 l.lastMsg=now
 threads(h,u);threads(h,h.online.get(other))
}
function file(h:Hub,u:Citizen,target:number,d:Data){
 const reporter=u.id,db=h.db,rid=nonce(d.rid),reason=int(d.reason,0,reasons.length-1)
 const details=clean(d.text??'',true),message=int(d.message??0,0,Number.MAX_SAFE_INTEGER),now=Date.now()
 const id=db.tx(()=>{
  const existing=db.get('SELECT id FROM objections WHERE reporter=? AND nonce=?',reporter,rid)
  if(existing)return existing.id
  const proof=message?db.get('SELECT id,body,created FROM letters WHERE id=? AND sender=? AND recipient=?',message,target,reporter):undefined
  check(!message||proof,'这封信件不能作为证据')
  check(target!==reporter&&(proof||h.online.has(target)||db.get('SELECT 1 FROM contacts WHERE owner=? AND other=?',reporter,target)),'请选择接触过的角色')
  check(!db.get('SELECT id FROM objections WHERE reporter=? AND target=? AND created>?',reporter,target,now-60000),'刚刚已经提交，请稍后再试')
  const recent=db.get('SELECT count(*) AS n FROM objections WHERE reporter=? AND created>?',reporter,now-3600000)!
  check(recent.n<12,'提交过于频繁')
  return db.get('INSERT INTO objections(reporter,target,nonce,reason,details,evidence,created) VALUES(?,?,?,?,?,?,?) RETURNING id',reporter,target,rid,reason,details,proof?JSON.stringify(proof):'',now)!.id
 })
 u.send({t:'filed',id})
}
export function post(h:Hub,u:Citizen,d:Data){
 if(d.t==='threads')return threads(h,u)
 const other=int(d.other,1)
 if(d.t==='mailbox')read(h,u,other,int(d.before??0,0,Number.MAX_SAFE_INTEGER))
 if(d.t==='letter')deliver(h,u,other,d)
 if(d.t==='report')file(h,u,other,d)
}
