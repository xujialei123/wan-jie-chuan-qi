import {runtime} from './platform.ts'
import type {Practice} from '../shared/combat/practice.ts'
import type {GameSocket} from './ports.ts'
import type {PkHistory} from '../shared/outlaw.ts'
import type {RecordEntry} from '../shared/fates.ts'
import type {Report} from '../shared/protocol.ts'
import type {RiftInfo} from '../shared/rifts.ts'
import {career} from '../shared/model.ts'
import type {HeroCard, Profile,Prefs} from '../shared/model.ts'
import type {BattleFrame, Packet, Pose, Board, Chat, Society, Notice,Visual,Channel,Letter,Thread} from '../shared/protocol.ts'
import type {Listing} from '../shared/trade.ts'
import {version} from '../shared/protocol.ts'
import {Reader} from '../shared/wire.ts'
import {now,fit,load} from './art.ts'

export type Page=''|'bag'|'people'|'trade'|'market'|'clan'|'ranks'|'history'|'settings'|'trials'|'quest'|'training'|'forge'|'shop'|'chat'|'help'|'map'|'townOffer'|'fates'|'legacies'|'reports'|'bestiary'|'talk'|'notebook'|'hunt'|'rift'|'exposure'|'pkHistory'|'sets'|'character'|'dress'|'discoveries'|'mailbox'|'report'|'chapter'
const emptySoc=():Society=>({members:[],friends:[],blocked:[],party:null,inbox:[],deal:null,guilds:[],clan:[]})
type Question={title:string,body:string,yes:string,accept:()=>void}
export const typing=runtime.typing,cancelInput=runtime.cancel
export function edit(title:string,initial:string,max:number,go:(s:string)=>void,numeric=false){
 stop();runtime.edit(title,initial,max,go,numeric)
}
export function numberBox(title:string,n:number,min:number,max:number,go:(n:number)=>void){
 edit(title+'  ·  '+min+' 至 '+max,String(n),String(max).length,s=>{
  const v=Number(s)
  if(!/^\d+$/.test(s)||v<min||v>max)return tell('请输入 '+min+' 到 '+max+' 的整数',true)
  go(v)
 },true)
}
class Session{
 socket?:GameSocket
 connectionError=''
 schooling=false;practice?:Practice;sample=0;lessonZone=0
 connected=false; retry=0; seq=0; delay=0; hello=false; mismatch=false; waiting=false
 heroes:HeroCard[]=[]; job=0; selected=0; creating=true;name=''; changed=0
 p?:Profile
 previous?:BattleFrame;frame?:BattleFrame; stamp=0
 town:Pose[]=[];was:Pose[]=[];location=0; townStamp=0
 fx:(Visual&{born:number})[]=[]
 soc=emptySoc();active=0;targetId=0
 threads:Thread[]=[];letters:Letter[]=[];older=false;cursors:number[]=[];thread=0;message=0
 chats:Chat[]=[]; channel:Channel='world'; list:Listing[]=[]; board?:Board;logs:Notice[]=[]
 fates:Record<string,RecordEntry>={};walkEvent=-1
 pk:PkHistory[]=[];hunters:number[]=[];huntTimes:number[]=[]
 reports:Report[]=[]
 lands:RiftInfo[]=[];landRefresh=0
 goTo=-1;canAsk=false;asked='';reply='';turn=0;live=false;pendingAt=0
 population:number[]=[];deadlines:number[]=[];offsetTime=0
 code=''; codeEnd=0
 page:Page='';tab=0;index=0;off=0;key='';qty=1;slot=-1;price=0
 zone=0;hard=0;detail='';opt=0
 alert?:Question; notes:{text:string,bad:boolean,at:number}[]=[]
 keys=new Set<string>();held=-1; stick?:{x:number,y:number,d:number,e:number,id:number}
 lastInput=0;sent=false;at=0;endAt=0;tap?:{x:number,y:number,at:number}
 get id(){return this.p?.id||0}
 get me(){return this.soc.members.find(m=>m.id===this.id)}
 get hero(){return this.frame?.actors.find(a=>a.id===this.id)}
 get paused(){return this.frame?.paused}
 get party(){return this.soc.party}
 get selfGuild(){return this.soc.guilds.find(v=>v.id===this.me?.gid)}
 get busy(){return !!(this.alert||this.page||typing()||!this.connected)}
}
export const s=new Session()
export const person=(id:number)=>s.soc.members.find(m=>m.id===id)
export function tell(text:string,bad=false){
 s.notes=s.page?[]:s.notes.filter(n=>n.text!==text&&n.at>now-2.1).slice(-1)
 s.notes.push({text,bad,at:now})
}
export function ask(title:string,body:string,yes:string,accept:()=>void){
 stop();s.alert={title,body,yes,accept}
}
export function send(t:string,data:Record<string,unknown>={}){
 if(s.practice){
  if(t==='home'){leaveLesson();return}
  try{s.practice.command(t,data)}catch{tell('无法使用，请稍后重试',true)}
  return
 }
 const ws=s.socket
 if(!ws||ws.readyState!==1)return
 const seq=++s.seq
 const rid=['item','prefs','stall','travel','roam','gather','offering','fate','errand','letter','report'].includes(t)?Date.now().toString(36)+'_'+seq+'_'+runtime.nonce():undefined
 ws.send(JSON.stringify({...data,t,seq,rid}))
}
export function item(act:string,d:Record<string,unknown>={}){send('item',{act,...d})}
export function pref(prefs:Partial<Prefs>){send('prefs',{prefs})}
export function stop(){
 s.held=-1;s.keys.clear();s.stick=undefined;s.sent=false
 if(s.id&&s.connected)send('stop')
}
export function tab(i:number){
 s.tab=i;s.index=0;s.off=0;s.key='';s.detail='';s.slot=-1;s.qty=1;s.price=0;s.opt=0
}
export function open(page:Page='',i=0){
 if(s.soc.deal&&page!=='trade')return
 if(page&&page!==s.page){s.notes=[];s.walkEvent=-1}
 s.goTo=-1;s.reply='';s.asked='';s.pendingAt=0;s.live=false;s.turn++
 stop();s.page=page;tab(i);s.alert=undefined;cancelInput()
 if(page==='fates')send('view',{tab:'fates'})
 if(page==='pkHistory')send('pkHistory')
 if(page==='rift'){s.landRefresh=now;send('riftInfo')}
 if(page==='map'||page==='hunt')send('view',{tab:'atlas'})
 if(page==='reports')send('view',{tab:'reports'})
 if(page==='clan')send('view',{tab:'people'})
 if(page==='ranks'||page==='market'||page==='history'||page==='people')send('view',{tab:page})
 if(page!=='settings')s.code=''
}
export const close=()=>open()
export const press=(k:number,target?:number)=>send('press',{k,target})
export function playCard(id:number){
 if(s.waiting)return
 s.waiting=true;send('enter',{id})
}
export function newCharacter(){
 if(s.waiting)return
 if(!s.name)return edit('起名  ·  2 至 10 个字',s.name,10,v=>{s.name=v;if(s.name)newCharacter()})
 s.waiting=true;send('create',{name:s.name,job:s.job})
}
function clear(){
 s.pk=[];s.reports=[];s.threads=[];s.letters=[];s.thread=s.message=0;s.cursors=[];s.older=false
 stop();s.walkEvent=-1;s.p=undefined;s.soc=emptySoc();s.frame=s.previous=undefined;s.town=[];s.was=[];s.fx=[];s.chats=[];s.list=[];s.logs=[];s.board=undefined
 s.name=s.code='';s.fates={};s.channel='world';s.selected=0;s.notes=[];s.waiting=false;s.targetId=0;s.zone=s.hard=0;close()
}
export const getTime=()=>runtime.now()*.001
const listeners=new Set<(message:Packet)=>void>()
export const onPacket=(fn:(message:Packet)=>void)=>listeners.add(fn)
function sync(message:Packet){
 switch(message.t){
 case 'hello':{
  s.waiting=false;s.connected=true;s.retry=0;s.hello=true;s.heroes=message.heroes
  s.canAsk=!!message.canAsk
  s.mismatch=message.version!==version
  if(s.mismatch)return
  s.creating=s.heroes.length===0
  s.selected=Math.min(s.selected,Math.max(0,s.heroes.length-1))
  const id=s.active||message.active
  s.active=0
  if(id&&s.heroes.some(v=>v.id===id))playCard(id)
  break
 }
 case 'reset':clear();s.hello=false;send('hello');break
 case 'profile':{
  const fresh=!s.p
  if(fresh||s.p?.prefs.hd!==message.p.prefs.hd)fit(message.p.prefs.hd)
  s.p=message.p;s.waiting=false
  if(fresh){
   close();s.location=message.p.counts.place||0
   if(!runtime.mobile){
    const j=career(message.p)
    const series=j===0?['hero']:j<=3?['steps','casts']:['legacyStep','legacyCast']
    void (async()=>{
     for(const id of [...series,'ascendMotion','ready','citizens']){
      if(!s.p||s.frame)return
      await load(id)
     }
    })()
   }
  }
  break
 }
 case 'people':{
  const deal=s.soc.deal,party=s.party
  s.soc=message.soc
  if(s.thread&&!s.soc.friends.includes(s.thread)&&s.page==='mailbox'){s.letters=[];s.thread=0;s.cursors=[];s.older=false}
  if(s.soc.deal&&!deal)open('trade')
  if(deal&&!s.soc.deal)close()
  if(!s.frame&&!deal&&!s.soc.deal&&!party&&s.party&&s.party.leader!==s.id)open('trials')
  break
 }
 case 'threads':{
  const fresh=message.rows.find(row=>row.other===s.thread&&row.recent>(s.threads.find(a=>a.other===row.other)?.recent||0))
  s.threads=message.rows
  if(fresh&&s.page==='mailbox'&&!s.cursors.length)send('mailbox',{other:s.thread,before:0})
  break
 }
 case 'letters':
  if(s.page==='mailbox'&&s.thread===message.other&&(s.cursors.at(-1)||0)===message.before){
   s.letters=message.rows;s.older=message.older
  }
  break
 case 'filed':if(s.page==='report'){close();tell('举报已记录，编号 '+message.id)}break
 case 'chat':s.chats.push(message.msg);s.chats=s.chats.slice(-100);break
 case 'market':s.list=message.list;break
 case 'journal':s.logs=message.logs;break
 case 'board':s.board=message.board;break
 case 'reports':s.reports=message.matches;break
 case 'answer':if(s.page==='talk'&&s.index===message.i&&s.turn===message.turn){
  s.reply=message.text;s.live=message.live;s.pendingAt=0
 }break
 case 'inviteCode':s.code=message.value;s.codeEnd=now+120;break
 case 'pkHistory':s.pk=message.records;break
 case 'riftInfo':s.lands=message.lands;s.offsetTime=message.ts-Date.now();break
 case 'atlas':s.hunters=message.hunters;s.huntTimes=message.huntTimes;s.population=message.population;s.deadlines=message.deadlines;s.offsetTime=message.ts-Date.now();break
 case 'fates':s.fates=message.records;break
 case 'toast':s.waiting=false;tell(message.text,!!message.bad);break
 case 'pong':s.delay=Math.min(9999,Math.max(0,Date.now()-message.at));break
 case 'town':
  if(s.frame||s.location!==message.location){s.town=[];s.frame=s.previous=undefined;s.fx=[];close()}
  s.was=s.town;s.town=message.players;s.location=message.location;s.townStamp=getTime()
  break
 case 'frame':{
  const f=message.f,stamp=getTime()
  if(f.room!==s.frame?.room){s.frame=undefined;s.fx=[];close();s.notes=[]}
  if(f.outcome&&!s.frame?.outcome){close();s.endAt=stamp;s.notes=[]}
  s.previous=s.frame;s.stamp=stamp;s.frame=f
  for(const a of f.fx)s.fx.push({...a,born:stamp})
  if(s.fx.length>250)s.fx=s.fx.slice(-220)
  break
 }
 }
 for(const fn of listeners)fn(message)
}
let prev=0,sendAt=0,acc=0
let memoryPrefs:Prefs|undefined
let returnStatus=''
export function chooseLesson(){
 if(!runtime.mobile||s.connected||!s.connectionError)return
 returnStatus=s.connectionError
 s.schooling=true;s.hello=true;s.alert=undefined;s.socket=undefined;s.active=0;s.connectionError=''
}
export function quitPractice(){
 if(s.practice)return
 s.schooling=false;s.hello=false;s.connectionError=returnStatus
}
export function startLesson(){
 if(!s.schooling||s.practice||!runtime.practice)return
 const room=s.practice=runtime.practice(s.sample,s.lessonZone,memoryPrefs)
 prev=getTime();sendAt=0;acc=0
 s.connected=true;s.notes=[]
 sync({t:'profile',p:{...room.profile,prefs:{...room.profile.prefs}}})
 lessonFrame(prev)
}
function leaveLesson(){
 if(!s.practice)return
 memoryPrefs={...s.practice.profile.prefs}
 s.practice=undefined;s.connected=false;clear();s.hello=true
}
export function lessonFrame(t:number){
 const room=s.practice
 if(!room)return
 acc+=Math.max(0,Math.min(.15,t-prev));prev=t
 while(acc>=1/60){room.step();acc-=1/60}
 if(t<sendAt&&!room.dirty.size&&!room.messages.length)return
 sendAt=t+.04
 if(room.dirty.size)sync({t:'profile',p:{...room.profile,prefs:{...room.profile.prefs}}})
 sync({t:'frame',f:room.snapshot(room.me)})
 for(const m of room.messages)sync({t:'toast',text:m.text})
 room.clearEvents()
}
export function connect(){
 if(s.schooling)return
 s.connectionError=''
 const ws=runtime.connect()
 s.socket=ws;s.seq=0
 const reader=new Reader()
 ws.onmessage=e=>{if(s.socket===ws)sync(reader.decode(e.data))}
 ws.onclose=reason=>{
  if(s.socket!==ws)return
  s.connected=false;s.hello=false;s.active=s.id||s.active;clear()
  if(runtime.mobile&&reason){s.connectionError=reason;return}
  const t=Math.min(5,.45*2**Math.min(4,s.retry++))
  setTimeout(connect,t*1000)
 }
}
export function beginNetwork(){
 connect()
 setInterval(()=>{if(s.connected)send('ping',{at:Date.now()})},4500)
}
