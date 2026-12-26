import {chronicle} from './chronicle.ts'
import {filing,correspondence} from './messages.ts'
import {runtime} from './platform.ts'
import {c,canvas,now,reclaim,begin,finish,fit,reset,load,loginArt,ready,failed,bar,backdrop,text,popup,cream,red,gold} from './art.ts'
import {s,beginNetwork,getTime,stop,typing,lessonFrame} from './state.ts'
import {entrance,loading,confirmation,school} from './entrance.ts'
import {town} from './town.ts'
import {movement,setup} from './input.ts'
import {version} from '../shared/protocol.ts'

import {transit} from './stream.ts'
import {audio} from './audio.ts'
import {landscape} from './field.ts'
import {hud} from './hud.ts'
const testing=runtime.qa
let portrait=false
import {inventory} from './inventory.ts'
import {shop,forge} from './shops.ts'
import {quest,training} from './growth.ts'
import {people,chat,pending} from './people.ts'
import {trade,market,history} from './exchange.ts'
import {settings} from './preferences.ts'
import {trials} from './trials.ts'
import {clan,ranks} from './guilds.ts'
import {atlas,townOffer} from './atlas.ts'
import {stories} from './stories.ts'
import {inheritance} from './inheritance.ts'
import {reports} from './arena.ts'
import {bestiary} from './bestiary.ts'
import {notebook,talk} from './residents.ts'
import {hunt,pkHistory,exposure} from './contest.ts'
import {riftMenu} from './rift.ts'
import {character,dress,newGear,finds} from './character.ts'
import {setHall} from './regalia.ts'
function scene(){
 if(!s.hello||s.mismatch||ready()!==loginArt.length||failed()){loading();return}
 if(s.p&&transit())return
 if(!s.p){if(s.schooling)school();else if(!runtime.mobile||s.hello)entrance()}
 else if(s.frame){landscape();hud()}
 else town()
 if(s.p&&s.page==='bag')inventory()
 if(s.p&&s.page==='shop')shop()
 if(s.p&&s.page==='forge')forge()
 if(s.p&&s.page==='quest')quest()
 if(s.p&&s.page==='chapter')chronicle()
 if(s.p&&s.page==='training')training()
 if(s.p&&s.page==='people')people()
 if(s.p&&s.page==='chat')chat()
 if(s.p&&s.page==='trade')trade()
 if(s.p&&s.page==='market')market()
 if(s.p&&s.page==='history')history()
 if(s.p&&s.page==='settings')settings()
 if(s.p&&s.page==='trials')trials()
 if(s.p&&s.page==='clan')clan()
 if(s.p&&s.page==='ranks')ranks()
 if(s.p&&s.page==='map')atlas()
 if(s.p&&s.page==='townOffer')townOffer()
 if(s.p&&s.page==='fates')stories()
 if(s.p&&s.page==='legacies')inheritance()
 if(s.p&&s.page==='reports')reports()
 if(s.p&&s.page==='bestiary')bestiary()
 if(s.p&&s.page==='notebook')notebook()
 if(s.p&&s.page==='talk')talk()
 if(s.p&&s.page==='hunt')hunt()
 if(s.p&&s.page==='pkHistory')pkHistory()
 if(s.p&&s.page==='exposure')exposure()
 if(s.p&&s.page==='rift')riftMenu()
 if(s.p&&s.page==='sets')setHall()
 if(s.p&&s.page==='mailbox')correspondence()
 if(s.p&&s.page==='report')filing()
 if(s.p&&s.page==='character')character()
 if(s.p&&s.page==='dress')dress()
 if(s.p&&s.page==='discoveries')finds()
 if(s.p){newGear();pending()}
 if(s.alert)confirmation()
 s.notes=s.notes.filter(a=>now-a.at<2.8)
 s.notes.forEach((v,i)=>{
  c.save();c.globalAlpha=Math.min(1,3*(2.8-now+v.at))
  const battle=!!s.frame?.danger&&!s.page
  const width=Math.min(battle?591:925,Math.max(300,v.text.length*21+106))
  popup(battle?542:640,(battle?462:128)+i*43,width,v.text,v.bad?red:cream,21);c.restore()
 })
 if(portrait&&!typing()){
  reset();backdrop('#061a27e6')
  text('请将屏幕横过来',640,270,72,gold,'center',true)
  text('关闭手机竖屏锁定，横屏畅玩',640,406,42,cream)
 }
}
function draw(){
 const t=getTime()
 begin(t);movement();if(s.practice)lessonFrame(t);scene();finish()
 if(testing)canvas.dataset.scene=JSON.stringify({page:s.page,id:s.id,room:s.frame?.mode||'',loc:s.location,
  ready:s.hello,lock:s.frame?.danger?.lock,name:s.p?.name,players:s.town.length,notice:s.notes.map(m=>m.text),version})
 runtime.frame(draw)
}
const resize=()=>{const {w,h}=runtime.size();portrait=h>w;fit(s.p?.prefs.hd)}
runtime.resize(resize)
runtime.memory(()=>reclaim(true))
for(const v of loginArt)load(v)
resize();audio();setup();beginNetwork();runtime.frame(draw)
