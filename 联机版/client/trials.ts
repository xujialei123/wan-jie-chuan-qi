import {travel} from './stream.ts'
import {s,send,person,open,stop,close,ask,tell,pref} from './state.ts'
import {c,now,image,text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words,gem,oval} from './art.ts'
import {tabs,lineV,money,stepper,section,scroll,detail,available,costLine,clock,statusLabel} from './common.ts'
import {jobs} from '../shared/data.ts'
import {areas,difficulty,level} from '../shared/model.ts'
import {monster,portrait,deity} from './sprites.ts'

export function trials(){
 const p=s.party,leader=!p||p.leader===s.id,ready=p?.ready.includes(s.id)
 const z=p?p.zone:s.zone,h=p?p.hard:s.hard,a=areas[z]
 const members=(p?.ids||[s.id]).map(i=>person(i))
 const can=members.every(m=>m?.online&&(!p||m.ready)&&m.mode==='town')
 overlay('山 海 秘 境',close,leader?'1 至 4 人，独立掉落':'选定难度后，请点击准备')
 btn(917,56,186,55,'操作指南',()=>open('settings',2))
 btn(744,56,157,55,'首领图鉴',()=>{open('bestiary');s.index=z===1?2:1;s.detail='trial'})
 const choose=(zone:number,hard:number)=>{
  if(!leader)return tell('由队长选择秘境和难度')
  if(p)send('party',{act:'select',zone,hard})
  else{s.zone=zone;s.hard=hard}
 }
 areas.forEach((v,i)=>btn(86+i*219,150,206,59,v.name,()=>choose(i,h),z===i?'on':'plain',23))
 btn(524,150,217,59,'自由夺宝',()=>open('rift'),'danger',23)
 c.save()
 box(86,228,655,271,'#0b202e','#d1ab6a');c.clip()
 image(z?'tide':'map',86,208,655,369)
 deity(z?11:7,378,214,364,317)
 fade(86,228,655,271,['#04101dfa','#021723ed','#061522dc','#061a28db','#081826ba','#08182652','#0818260a','#08182600','#08182600'])
 fade(367,228,25,271,['#06182300','#06182364','#07172500'])
 text(a.boss,115,282,37,cream,'left',true)
 words(a.story,116,353,316,22,pale)
 text(a.tip,116,458,19,gold,'left',false,345)
 c.restore()
 difficulty.forEach((v,i)=>btn(86+i*224,519,206,57,v,()=>choose(z,i),h===i?'on':'plain',24))
 icon(a.icon,119,625,23)
 text(['普通强度，适合初次闯关','敌人增强，首领有额外高品掉落机会','强敌联手，额外高品掉落概率提高'][h],169,625,19,pale,'left',false,541)
 lineV(764)
 section(794,178,385,p?'同行者  ·  '+p.ids.length+' / 4':'独自历练')
 for(let j=0;j<4;j++){
  const m=members[j],y=222+j*77
  if(m){
   portrait(m.job,839,y+30,27,m.id===p?.leader)
   text(m.name,890,y+14,21,cream,'left',true,197)
   text(jobs[m.job].name+'  ·  '+level(m.xp)+'级',891,y+48,18,pale,'left')
   text(!m.online?'断线':!p?'本人':p.leader===m.id?'队长':m.ready?'已准备':'未准备',1181,y+30,19,m.online&&(m.ready||!p)?jade:gold,'right')
  }else{
   box(801,y,377,60,'#091c269e','#365061')
   text(leader?'＋  邀请道友':'等待队长邀请',990,y+30,20,leader?pale:muted)
   if(leader)hit(801,y,377,59,'邀请道友',()=>open('people'))
  }
 }
 if(!leader)btn(805,563,372,77,ready?'取消准备':'准备',()=>ready?send('party',{act:'ready'}):travel('party',{zone:z,act:'ready'}),ready?'on':'hot',26)
 else btn(805,563,372,77,can?p?'带队启程':'进入秘境':'等候队员准备',()=>travel('start',{zone:z,hard:h}),can?'hot':'dim',27)
}
