import {check,counted,int} from '../shared/model.ts'
import {dist} from '../shared/ground.ts'
import {tales,eligibleTale,type RecordEntry} from '../shared/fates.ts'
import {reward,type Data} from './economy.ts'
import type {Citizen} from './member.ts'
import type {Hub} from './hub.ts'
export function records(h:Hub,u:Citizen){
 const found=h.db.all<RecordEntry&{event:string}>('SELECT event,owner,choice,h.name,f.created FROM fates f JOIN heroes h ON h.id=f.owner WHERE scope=0 OR scope=?',u.id)
 u.send({t:'fates',records:Object.fromEntries(found.map(({event,...rest})=>[event,rest]))})
}
export function fate(h:Hub,u:Citizen,d:Data,op:string){
 if(d.t!=='fate')return false
 check(!u.room&&op.length>5,'请在城镇中寻找线索')
 const tale=tales[int(d.i,0,tales.length-1)]
 const n=int(d.choice,0,1),answer=tale.replies[n]
 check(u.location===tale.town&&dist(u,tale)<=150,'请先走到奇遇发生处')
 const scope=tale.legacy?0:u.id
 u.setProfile(h.db.mutate(u.id,op,'奇遇 · '+tale.name,p=>{
  check(eligibleTale(p,tale),'尚未满足奇遇条件')
  check(!h.db.get('SELECT owner FROM fates WHERE event=? AND scope=?',tale.key,scope),tale.legacy?'这次奇遇已有归属':'此生已遇过一次')
  h.db.run('INSERT INTO fates VALUES(?,?,?,?,?)',tale.key,scope,u.id,n,Date.now())
  const mail=reward(p,answer.prize)
  counted(p,'fates');p.counts['fate_'+tale.key]=n+1
  if(tale.legacy)counted(p,'legend')
  p.xp+=tale.legacy?260:85
  return {选择:answer.label,奖励:answer.prize,代收:mail}
 }))
 if(tale.legacy){
  for(const a of h.online.values())if(a.link){
   records(h,a)
   a.note('「'+u.name+'」成为本服唯一的'+tale.legacy)
  }
 }else{
  records(h,u);u.note('已记入奇遇录 · '+tale.name)
 }
 h.social()
 return true
}
