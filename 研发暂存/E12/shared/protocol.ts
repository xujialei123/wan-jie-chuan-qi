import type {RiteState,RiftInfo} from './rifts.ts'
import type {DangerState,PkHistory} from './outlaw.ts'
import type {RecordEntry} from './fates.ts'
import type {Pt} from './ground.ts'
import type {HeroCard,Profile} from './model.ts'
import type {Deal,Listing} from './trade.ts'
export const version='0.16.0'
export type FighterInfo={damage:number,healed:number,absorbed:number,aided:number,guarded:number,rescues:number,dodges:number,slain:number,downs:number}
export type Cast={kind:'line'|'rush'|'claw'|'sky'|'tide'|'nova'|'fan'|'frost'|'rays'|'ritual'|'souls',from:Pt,to:Pt,r:number,t:number,total:number,extra?:Pt[]}
export type Visual=Pt&{type:string,color:string,r:number,end:Pt,label:string,time:number}
export type Entity=Pt&{id:number,name:string,i:number,job:number,hp:number,max:number,face:number,camp:number,r:number,moving:boolean,shield:number,
 flash?:number,stun?:number,pose?:number,air?:number,cast?:Cast,dash?:number,immune?:number,wind?:number,charge?:number,breakTime?:number,
 skill?:number,revive?:number,ward?:number,owner?:number,aura?:boolean,offline?:boolean,slow?:boolean,guild?:string,mark?:number,crime?:number,open?:boolean,safe?:number,lucky?:boolean}
export type Drop=Pt&{uid:string,sku:string,qty:number}
export type Mode='trial'|'field'|'duel'|'war'|'hunt'|'rift'
export type NodePoint=Pt&{name:string,held:number,progress:number,contested:boolean}
export type Sheet=FighterInfo&{id:number,name:string,job:number,camp:number}
export type WarInfo={id:string,rival:string,allies:number,rivals:number,side:number,scores:number[],eligible:boolean}
export type Report={id:string,mode:'duel'|'war',red:string,blue:string,red_score:number,blue_score:number,elapsed:number,created:number,side:number,result:'win'|'lose'|'draw',reason:string,details:Sheet[]}
export type BattleFrame={
 room:string,mode:Mode,zone:number,hard:number,elapsed:number,paused:boolean,countdown:number,
 outcome:'win'|'lose'|'draw'|'',actors:Entity[],cd:number[],target:number,fx:Visual[],fields:(Pt&{r:number,camp:number,color:string,time:number})[],drops:Drop[],
 phase:number,kills:number,crashes:number,next:number,chest:boolean,totals:Sheet[],rescue:number,remaining:number,points:NodePoint[],scores:number[],
 reviveCost:number,mayRevive:boolean,tonic:number,reason?:string,factions?:string[],danger?:DangerState,rite?:RiteState
}
export type Member={id:number,name:string,job:number,rank:number,xp:number,mode:string,location:number,guild:string,gid:number,online:boolean,ready:boolean,party:number,crime?:number}
export type Party={leader:number,ids:number[],ready:number[],zone:number,hard:number}
export type Invitation={kind:'party'|'trade'|'friend'|'duel'|'war'|'guild',id:string,from:number,name:string,ends:number,detail:string}
export type Channel='world'|'party'|'guild'
export type Chat={id:number,name:string,channel:Channel,text:string,at:number}
export type Board={power:{name:string,job:number,rank:number,value:number}[],top:{name:string,job:number,xp:number,rank:number}[],races:{name:string,zone:number,party_size:number,elapsed:number,difficulty:number}[],duels:{name:string,wins:number}[],guilds:{name:string,score:number,n:number}[]}
export type Guild={id:number,name:string,chief:number,score:number,n:number}
export type Society={members:Member[],party:Party|null,deal:Deal|null,inbox:Invitation[],friends:number[],blocked:number[],guilds:Guild[],clan:{id:number,name:string,job:number,merit:number}[],war?:WarInfo}
export type Notice={label:string,delta:number,info:Record<string,unknown>,created:number}
export type Pose=Pt&{id:number,job:number,name:string,moving:boolean,face:number,guild:string,title:string,crime?:number,aura?:boolean}
export type Letter={id:number,sender:number,recipient:number,body:string,created:number,opened:number}
export type Thread={other:number,unread:number,recent:number}
export const reasons=['辱骂骚扰','虚假交易','异常行为','其他'] as const
export type Packet={t:'threads',rows:Thread[]}|{t:'letters',other:number,rows:Letter[],older:boolean,before:number}|{t:'filed',id:number}|{t:'riftInfo',lands:RiftInfo[],ts:number}|{t:'hello',heroes:HeroCard[],version:string,canAsk?:boolean,active?:number}|{t:'profile',p:Profile}|{t:'people',soc:Society}|{t:'chat',msg:Chat}|{t:'frame',f:BattleFrame}|{t:'town',location:number,players:Pose[]}|{t:'toast',text:string,bad?:boolean}|{t:'market',list:Listing[]}|{t:'board',board:Board}|{t:'journal',logs:Notice[]}|{t:'inviteCode',value:string}|{t:'pong',at:number}|{t:'reset'}|{t:'fates',records:Record<string,RecordEntry>}|{t:'atlas',population:number[],deadlines:number[],hunters:number[],huntTimes:number[],ts:number}|{t:'reports',matches:Report[]}|{t:'pkHistory',records:PkHistory[]}|{t:'answer',turn:number,i:number,text:string,live:boolean}
