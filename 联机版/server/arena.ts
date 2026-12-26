import {Battle} from './battle.ts'
import {dist,clamp} from '../shared/ground.ts'
import {tick} from '../shared/data.ts'
import {check,counted} from '../shared/model.ts'
import {nodes,pointRadius,banners,revival,campLimit,goal} from '../shared/arena.ts'
import type {Report,Sheet,WarInfo} from '../shared/protocol.ts'
import {Player,Pet,type Unit} from './actors.ts'
import type {Hub} from './hub.ts'
import type {Citizen} from './member.ts'
import type {Store} from './store.ts'
type Kind='duel'|'war'
const seats=[0,178,-178,305]

export function matches(db:Store,id:number):Report[]{
 return db.all<Report&{details:string}>(`SELECT c.*,m.side,m.result,m.reason,m.details
 FROM conflict_members m JOIN conflicts c ON c.id=m.id
 WHERE m.owner=? ORDER BY c.created DESC LIMIT 20`,id).map(row=>({...row,details:JSON.parse(row.details)}))
}
export function findWar(h:Hub,gid?:number){
 if(gid)for(const r of h.rooms)if(r instanceof Arena&&r.mode==='war'&&!r.ended&&r.guilds.includes(gid))return r
}
export function canChallenge(h:Hub,a:Citizen,b:Citizen,k:Kind){
 check(a.link&&b.link&&!a.room&&!b.room&&!a.deal&&!b.deal,'请双方回城并结束交易')
 check(a.link.aid!==b.link.aid,'同账号角色不可互相约战')
 if(k==='war'){
  check(a.guild&&b.guild&&a.guild.id!==b.guild.id,'需要两家不同宗门')
  check(a.id===a.guild.chief&&b.id===b.guild.chief,'宗门战只能由两位宗主发起和应战')
  check(!findWar(h,a.guild.id)&&!findWar(h,b.guild.id),'已有宗门正在交战')
 }
}
export function challenge(h:Hub,a:Citizen,b:Citizen,k:Kind){
 canChallenge(h,a,b,k)
 const r=new Arena(h,k,a,b)
 h.rooms.add(r)
 for(const u of [a,b])r.join(u)
 if(k==='war')for(const u of h.online.values()){
  if(u!==a&&u!==b&&u.guild&&r.guilds.includes(u.guild.id))u.note('烽火已燃，可在宗门加入战场')
 }
}
export function enlistWar(h:Hub,u:Citizen,match:string){
 const r=findWar(h,u.guild?.id)
 check(r&&r.id===match,'本场宗门战已结束')
 r.join(u);h.social()
}
const score=(p:Player)=>Math.ceil(100*p.hp/p.max)
export class Arena extends Battle{
 guilds:number[]=[]
 names:string[]
 reason=''
 readonly roster=new Map<number,number>()
 readonly accounts=new Set<number>()
 readonly departures=new Map<number,Sheet>()
 readonly allowed=new Set<number>()
 readonly limit:number
 constructor(readonly hub:Hub,k:Kind,red:Citizen,blue:Citizen){
  super(hub.db,k,0,0,[])
  this.started=true;this.countdown=3
  this.limit=this.remaining=k==='duel'?90:120
  if(k==='duel'){
   this.allowed=new Set([red.id,blue.id])
   this.names=[red.name,blue.name]
   this.scores=[100,100]
  }else{
   this.names=[red.guild!.name,blue.guild!.name]
   this.guilds=[red.guild!.id,blue.guild!.id]
   for(const g of this.guilds)for(const m of this.store.all('SELECT hero FROM members WHERE guild=?',g))this.allowed.add(m.hero)
   this.points=nodes()
  }
 }
 team(side:number){return [...this.players.values()].filter(p=>p.camp===side)}
 info(u:Citizen):WarInfo{
  const side=this.guilds.indexOf(u.guild!.id)+1
  return {id:this.id,side,rival:this.names[2-side],allies:this.team(side).length,rivals:this.team(3-side).length,scores:[...this.scores],
    eligible:!!u.link&&this.allowed.has(u.id)&&!this.accounts.has(u.link.aid)&&this.team(side).length<campLimit&&this.remaining>8}
 }
 join(u:Citizen){
  check(!this.ended&&this.remaining>8,'已进入决胜时刻，不能再加入')
  check(u.link&&!u.room&&!u.deal,'请回城后再参战')
  check(this.allowed.has(u.id),'仅开战时已入宗的成员可以参战')
  check(!this.accounts.has(u.link.aid),'本账号已参加过这场对局')
  const side=this.mode==='war'?this.guilds.indexOf(u.guild!.id)+1:this.names.indexOf(u.name)+1
  const n=this.team(side).length
  check(side&&n<campLimit,'己方席位已满')
  const p=this.add(u.id,side,this.spawnAt(side,n))
  p.face=side===1?1:-1
  if(this.elapsed>0)p.immune=2
  this.roster.set(u.id,side);this.accounts.add(u.link.aid)
  if(u.party)u.party.ready=[u.party.leader]
  this.hub.assign(u,this)
  if(this.elapsed>0)this.broadcast(u.name+' 赶来增援')
 }
 spawnAt(side:number,n:number){
  const half=this.mode==='duel'?330:660
  return {x:960+(side===1?-half:half),y:905+seats[n]*(side===1?1:-1)}
 }
 snapshot(p:Player){return {...super.snapshot(p),reason:this.reason,factions:this.names}}
 remove(id:number){
  const a=this.players.get(id)
  if(!a)return
  if(!this.ended){
   const alone=this.team(a.camp).length===1
   this.departures.set(id,this.totals().find(f=>f.id===id)!)
   if(alone)this.settle(3-a.camp,a.offline?'断线超时':'提前离场',true)
   else this.broadcast(a.name+' 已撤出战场')
  }
  super.remove(id)
 }
 onPlayerDown(a:Player,source:Unit){
  this.kills++
  if(source instanceof Player)source.totals.slain++
  if(this.mode==='war'){
   this.scores[source.camp-1]+=4
   this.fields=this.fields.filter(f=>f.owner!==a)
   a.revive=revival
   this.broadcast(source.name+' 击败 '+a.name+'  +4')
  }
 }
 reopen(p:Player){
  Object.assign(p,this.spawnAt(p.camp,this.team(p.camp).indexOf(p)))
  this.revive(p)
  p.hp=p.max;p.immune=2;p.ward=p.shield=p.mark=p.air=p.pose=p.recover=p.lock=0
  p.face=p.camp===1?1:-1
  p.cold.fill(0);p.cancel()
  if(p.job===5)p.companion=new Pet(this.nextId(),p,-4)
 }
 capture(){
  for(const node of this.points){
   let red=false,blue=false
   for(const p of this.players.values())if(p.hp&&!p.offline&&dist(p,node)<=pointRadius){
    if(p.camp===1)red=true
    else blue=true
   }
   node.contested=red&&blue
   if(node.contested)continue
   const here=red?1:blue?2:0
   // +1 is fully held by vermilion, -1 by blue. A raid first neutralizes the banner.
   if(here){
    node.progress=clamp(node.progress+(red?1:-1)*tick/3,-1,1)
    if(node.held===1&&node.progress<=0||node.held===2&&node.progress>=0)node.held=0
    if(Math.abs(node.progress)>.99999&&node.held!==here){
     node.held=here;node.progress=red?1:-1
     this.fx('bloom',node,banners[here-1],pointRadius,.65)
     this.broadcast(this.names[here-1]+' 占领 '+node.name)
    }
   }else{
    const goal=node.held===1?1:node.held===2?-1:0
    node.progress+=clamp(goal-node.progress,-tick/4,tick/4)
   }
   if(node.held&&(!here||here===node.held)&&this.frame%60===0)this.scores[node.held-1]++
  }
 }
 advance(){
  this.remaining=Math.max(0,this.limit-this.elapsed)
  const all=[...this.players.values()]
  if(this.mode==='duel'){
   const [a,b]=all
   this.scores=[score(a),score(b)]
   if(!a.hp||!b.hp||!this.remaining){
    const d=a.hp*b.max-b.hp*a.max
    this.settle(d>0?1:d<0?2:0,!a.hp||!b.hp?'击倒':'限时比血')
    return
   }
  }else{
   for(const p of all)if(!p.hp&&(p.revive-=tick)<.00001)this.reopen(p)
   this.capture()
   const [a,b]=this.scores
   if(!this.remaining||Math.max(a,b)>=goal){
    this.settle(a===b?0:a>b?1:2,this.remaining?'据点达标':'限时积分')
    return
   }
  }
  const gone=all.filter(p=>p.offline&&this.elapsed-p.offlineAt>=15)
  if(gone.length===all.length){this.settle(0,'双方离线',true);return}
  for(const p of gone){
   if(this.ended)break
   const u=this.hub.online.get(p.id)
   if(u?.room===this)this.hub.returnHome(u)
  }
  if(gone.length)this.hub.social()
 }
 settle(winner:number,reason:string,forfeit=false){
  if(this.ended)return
  const war=this.mode==='war'
  const sheets=[...this.departures.values(),...this.totals().filter(p=>!this.departures.has(p.id))].sort((a,b)=>a.camp-b.camp)
  const db=this.store,now=Date.now(),duration=Math.round(this.elapsed*1000)
  const results=new Map<number,'win'|'lose'|'draw'>()
  // A withdrawal is recorded. Neither leaving nor a disconnected opponent can farm wins.
  const rated=!forfeit&&(war?Math.max(...this.scores)>0:sheets.some(a=>a.damage>0))
  const report=JSON.stringify(sheets)
  db.tx(()=>{
   db.run('INSERT INTO conflicts VALUES(?,?,?,?,?,?,?,?)',this.id,this.mode,...this.names,...this.scores,duration,now)
   if(war&&winner&&rated)db.run('UPDATE guilds SET score=score+10 WHERE id=?',this.guilds[winner-1])
   for(const row of sheets){
    const side=row.camp,away=this.departures.has(row.id)
    const result=away?'lose':winner===0?'draw':side===winner?'win':'lose'
    const p=db.profile(row.id)
    const detail=away?'提前离场':reason
    db.run('INSERT INTO conflict_members VALUES(?,?,?,?,?,?)',this.id,row.id,side,result,detail,report)
    counted(p,war?'wars':'matches')
    if(result==='win'&&rated)counted(p,war?'warWins':'duels')
    if(war&&rated&&!away)db.run('UPDATE members SET merit=merit+? WHERE hero=? AND guild=?',result==='win'?3:1,row.id,this.guilds[side-1])
    db.save(p)
    db.log(row.id,'arena:'+this.id,(war?'宗门战':'切磋')+({win:'告捷',lose:'惜败',draw:'平局'})[result],0,{对阵:this.names[2-side],判定:detail,计榜:rated&&!away?'是':'否'})
    results.set(row.id,result)
   }
  })
  this.sheets=sheets;this.outcomes=results;this.ended=true;this.endedAt=now
  this.reason=reason+(rated?'':' · 不计榜')
  if(war)this.hub.refreshGuild()
  for(const row of sheets)this.hub.refresh(row.id)
  this.hub.social()
 }
}
