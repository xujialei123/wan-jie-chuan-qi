import {Combat,type GroundLoot,type Ledger} from './combat.ts'
import type {Player} from './actors.ts'
import {dist,type Pt} from '../ground.ts'
import {roll} from '../loot.ts'
import {jobs} from '../data.ts'
import {defaults,describe,expAt,fit,grant,gkey,int,type Profile,type Prefs} from '../model.ts'
import type {Drop} from '../protocol.ts'

// Practice data is volatile and never crosses the online protocol. There are no account, mail or trade APIs here.
type Prize=Pick<Drop,'qty'|'sku'>
class PracticeBag implements Ledger,GroundLoot{
 readonly p:Profile
 private floor:Drop[]=[]
 constructor(job:number,prefs:Prefs){
  int(job,0,6)
  this.p={id:1,name:jobs[job].name,job:job<4?job:0,rank:1,xp:expAt(6),focus:0,gold:0,
   stretch:0,bag:{pot:5},bank:{},mail:{},prefs:{...prefs},equipped:Array(10).fill(null),counts:job>=4?{form:job}:{},
   revision:0,skills:[1,1,1],locked:[]}
  for(const id of [0,4,13]){
   const k=gkey(id,1,-1,0,true),d=describe(k)
   this.p.equipped[d.gear!.slot]=k
  }
 }
 profile(){return this.p}
 mutate(_id:number,_op:string,_label:string,fn:(p:Profile)=>unknown){fn(this.p);return this.p}
 for(){return this.floor}
 award(_id:number,nonce:string,center:Pt,prizes:Prize[]){
  const created=prizes.map((q,i)=>({...q,x:center.x+i*24,y:center.y,uid:'lesson:'+nonce+':'+i}))
  this.floor.push(...created)
  return {p:this.p,created}
 }
 pick(_id:number,from:Pt,mode:'one'|'batch'|'auto'|'settled',uid?:string){
  const taken:Drop[]=[],p=this.p
  let blocked=false
  const entries=this.floor.filter(d=>(!uid||d.uid===uid)&&dist(d,from)<=(mode==='one'?185:mode==='batch'?270:mode==='auto'?118:Infinity))
  entries.sort((a,b)=>dist(a,from)-dist(b,from))
  for(const d of entries){
   const t=describe(d.sku)
   if(mode==='auto'&&(p.prefs.pickup!=='auto'||(t.gear?t.q<p.prefs.quality:t.key!=='jade'&&!p.prefs.materials)))continue
   if(d.sku!=='jade'&&fit(p,d.sku)<d.qty){blocked=true;continue}
   grant(p,d.sku,d.qty,false);taken.push(d)
   if(mode==='one')break
  }
  this.floor=this.floor.filter(d=>!taken.includes(d))
  return {p,taken,blocked}
 }
 retire(){this.floor=[]}
}
let serial=0
export class Practice extends Combat<PracticeBag,PracticeBag>{
 readonly me:Player
 constructor(job:number,zone:number,prefs:Prefs=defaults,random:()=>number=Math.random){
  int(zone,0,1)
  const memory=new PracticeBag(job,prefs)
  super(memory,'trial',zone,0,[1],'practice-'+(++serial),random,()=>memory)
  this.me=this.players.get(1)!
 }
 protected prizes(i:number){
  const {gear,gold}=roll(i,this.combatRandom)
  const rewards:Prize[]=gear.map(x=>({sku:gkey(x.id,x.q,x.affix,0,true),qty:1}))
  if(gold)rewards.push({sku:'jade',qty:gold})
  return rewards
 }
 protected settleTrial(){this.me?.cancel()}
 get profile(){return this.store.p}
 command(t:string,d:Record<string,unknown>){
  const p=this.me
  switch(t){
   case 'input':this.input(p,Number(d.x),Number(d.y),d.held===true);break
   case 'press':this.press(p,Number(d.k),typeof d.target==='number'?d.target:undefined);break
   case 'stop':p.cancel();break
   case 'pause':this.paused=d.on===true;p.cancel();break
   case 'pick':this.pick(p,typeof d.uid==='string'?d.uid:undefined,false,d.all===true);break
   case 'prefs':
    this.profile.prefs={...this.profile.prefs,...(d.prefs as Partial<Prefs>)}
    this.dirty.add(1)
    break
   case 'ping':break
   default:this.note(p,'离线演武只用于练习，离开后物品清空')
  }
 }
}
