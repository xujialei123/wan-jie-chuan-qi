import {s,send,person,open,stop,close,ask,tell,edit,tab} from './state.ts'
import {text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words,gem} from './art.ts'
import {tabs,lineV,money,stepper,section,scroll,detail,available,costLine,clock,statusLabel} from './common.ts'
import {jobs} from '../shared/data.ts'
import {areas,difficulty,level,realms} from '../shared/model.ts'
import {portrait} from './sprites.ts'

export function clan(){
 const g=s.selfGuild,master=s.id===g?.chief
 overlay('宗 门',close,'宗门最多容纳 40 人')
 btn(895,55,195,53,'刷新',()=>send('view',{tab:'people'}))
 btn(701,55,175,53,'竞技战报',()=>open('reports'))
 lineV(745)
 tabs(['宗门名录','门人'],90,148,612)
 if(!s.tab){
  const list=scroll(s.soc.guilds,5,220,606,344)
  if(!list.length){icon(73,392,344,60);text('此地尚无宗门，谁来开山立派？',394,466,23,pale)}
  list.forEach((v,i)=>{
   const y=218+i*76,self=v.id===g?.id
   box(90,y,612,66,self?'#14433f':'#0a1e2b',self?jade:'#385866')
   icon(73,133,y+33,23)
   text(v.name,184,y+31,22,gold,'left',true,201)
   text(v.n+' 人',395,y+31,19,pale,'left',false,74)
   text(v.score+' 分',461,y+31,19,jade,'left',false,84)
   if(!g)btn(559,y+8,124,50,'加入',()=>ask('加入宗门','加入「'+v.name+'」与同门共闯山海。','加入宗门',()=>send('clan',{act:'join',id:v.id})),v.n>=40?'dim':'plain',20)
   else if(self)btn(559,y+8,124,50,'门人',()=>tab(1),'on',20)
   else if(master){
    const rival=person(v.chief)
    const ready=rival?.online&&rival.mode==='town'&&!s.soc.war
    btn(551,y+8,137,50,ready?'约战':!rival?.online?'宗主离线':'正在交战',()=>ask('约战「'+v.name+'」','双方宗主先入场，同门可增援至四人。\n占点每秒 1 分，击败 4 分，率先 120 分获胜。\n限时两分钟，阵亡六秒复活，不掉装备。','发起约战',()=>send('invite',{kind:'war',id:v.chief})),ready?'hot':'dim',19)
   }
  })
 }else{
  const members=scroll(s.soc.clan,5,220,606,344)
  if(!g)text('请先加入宗门',391,388,24,pale)
  members.forEach((v,i)=>{
   const y=218+i*76,a=person(v.id)
   const change=(transfer:boolean)=>{
    const label=transfer?'移交宗主':'逐出宗门'
    ask(label,transfer?'将宗主职位交给 '+v.name+'？':'确定让 '+v.name+' 离开宗门？',label,()=>send('clan',{act:transfer?'transfer':'expel',id:v.id}))
   }
   box(90,y,612,66,'#0a1e2b','#385866')
   portrait(a?.job??v.job,136,y+33,23)
   text(v.name,183,y+19,22,gold,'left',true,208)
   text((v.id===g?.chief?'宗主':'门人')+' · '+(a?.online?'在线':'离线')+'   功勋 '+v.merit,183,y+48,17,pale,'left')
   if(master&&v.id!==s.id){
    btn(458,y+8,104,50,'移交',()=>change(true),'plain',20)
    btn(580,y+8,104,50,'逐出',()=>change(false),'danger',20)
   }
  })
 }
 if(!g){
  text('自立山门',966,237,33,gold,'center',true)
  words('选择一个宗门加入，或自立山门。宗主可以在同游列表中邀请其他道友。',809,304,339,22,pale,5)
  btn(810,507,332,73,'创建宗门',()=>edit('宗门名  ·  2 至 10 个字','',10,name=>send('clan',{act:'create',name})),'hot',26)
 }else{
  section(783,177,390,g.name)
  text((master?'宗主':'门人')+'    '+g.n+' / 40 人    战功 '+g.score,976,234,22,jade)
  const war=s.soc.war
  btn(805,269,344,56,'宗门频道',()=>{s.channel='guild';open('chat',2)},'on')
  if(war){
   text('交战中  ·  '+war.rival,976,370,23,gold,'center',true,374)
   text('我方 '+war.allies+' / 4       敌方 '+war.rivals+' / 4',976,418,21,pale)
   btn(805,462,344,66,war.eligible?'加入宗门战':'本场暂不可加入',()=>ask('驰援烽火台','每个据点占领后每秒得 1 分，击败得 4 分。\n争夺时不计分，率先 120 分获胜。\n阵亡六秒复活，不掉装备，撤离记负。','奔赴战场',()=>send('warJoin',{id:war.id})),war.eligible?'hot':'dim')
   return
  }
  btn(805,339,344,56,master?'招募门人':'同游列表',()=>open('people'))
  words('宗主可在名录约战。对方应战后，已入宗的门人可在此增援。攻占三处据点，获胜为宗门添 10 战功。',805,439,352,20,pale,4)
  const label=master?'解散宗门':'退出宗门'
  btn(805,570,344,62,label,()=>{
   if(master&&g.n!==1)return tell('仍有其他门人，请先移交宗主')
   ask(label,master?'确认解散「'+g.name+'」？此操作无法撤回。':'确认退出「'+g.name+'」？',label,()=>send('clan',{act:'leave'}))
  },'danger')
 }
}
export function ranks(){
 overlay('风 云 榜',close,'境界、秘境、宗门、切磋与战力')
 btn(907,55,192,55,'刷新榜单',()=>send('view',{tab:'ranks'}))
 tabs(['问道榜','秘境榜','宗门榜','论剑榜','战力榜'],93,148,1094)
 if(!s.board)return
 const entries=[
  s.board.top.map(a=>[a.name,jobs[a.job].name,realms[a.rank],level(a.xp)+' 级']),
  s.board.races.map(a=>[a.name,areas[a.zone].name,difficulty[a.difficulty]+' · '+a.party_size+' 人',clock(a.elapsed/1000)]),
  s.board.guilds.map(a=>[a.name,'宗门',a.n+' 人',a.score+' 分']),
  s.board.duels.map(a=>[a.name,'论剑台','切磋',a.wins+' 胜']),
  s.board.power.map(a=>[a.name,jobs[a.job].name,realms[a.rank],a.value+' 战力'])
 ][s.tab]
 const rows=scroll(entries,6,468,605,332)
 if(!rows.length)text('虚位以待',640,405,29,gold,'center',true)
 rows.forEach((a,i)=>{
  const y=221+63*i,rank=s.off*6+i+1
  box(94,y,1094,54,'#0b202e','#355460')
  if(rank<=3)icon(27,139,y+27,18)
  text(rank,204,y+27,24,rank<=3?gold:pale,'center',true)
  a.forEach((v,j)=>text(v,[385,642,855,1089][j],y+27,22,j===0?cream:j===3?jade:pale,'center',!j,j===0?259:189))
 })
}
