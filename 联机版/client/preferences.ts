import {runtime} from './platform.ts'
import {s,send,person,open,stop,close,ask,tell,pref} from './state.ts'
import {text,btn,icon,hit,box,bar,tile,overlay,pager,fade,gold,cream,pale,muted,red,jade,light,drawIcon,rule,words,gem,now} from './art.ts'
import {tabs,lineV,money,stepper,section,scroll,detail,available,costLine,clock,statusLabel} from './common.ts'
import {quality,colors} from '../shared/loot.ts'
import type {Prefs} from '../shared/model.ts'
import {version} from '../shared/protocol.ts'
const modes=['manual','batch','auto'] as const
const labels=['手动','一键拾取','自动拾取']
export const how=['靠近物品，点图标或点拾取键取最近的一件。','点地面单独捡，点一键拾取收走附近的物品。','靠近后自动收取，也可以手动点选和一键拾取。']
function pickup(p:Prefs){
 text('拾取方式',94,252,25,gold,'left',true)
 const i=modes.indexOf(p.pickup)
 modes.forEach((v,j)=>btn(258+j*209,222,193,62,labels[j],()=>pref({pickup:v}),i===j?'on':'plain'))
 text(how[i],257,320,21,pale,'left',false,860)
 rule(110,362,1055)
 text('自动收取',94,433,25,gold,'left',true)
 quality.forEach((n,j)=>btn(241+j*137,403,126,59,n+'起',()=>pref({quality:j}),p.quality===j?'on':'plain'))
 btn(943,403,215,59,p.materials?'材料  开':'材料  关',()=>pref({materials:!p.materials}),p.materials?'on':'plain')
 text('只影响自动拾取，灵石始终自动收入。手选和一键没有品质限制。',258,499,20,pale,'left')
 text('掉落标签',94,551,25,gold,'left',true)
 btn(258,525,197,53,p.labels?'显示名称':'仅图标',()=>pref({labels:!p.labels}),p.labels?'on':'plain')
 text(s.practice?'离线物品只在本次练习期间有效。':'超重捡不到的物品留在地面，回城后请去驿站取回。',484,551,20,cream,'left',false,680)
 text('装备提醒',94,629,25,gold,'left',true)
 ;(['all','up','off'] as const).forEach((value,i)=>btn(258+i*209,602,194,53,['高级及以上','仅看战力提升','关闭提醒'][i],()=>pref({notify:value}),p.notify===value?'on':'plain',20))
 text('回城后可查看对比',912,629,19,pale,'left')
}
function qualitySettings(p:Prefs){
 const opts:[string,'hd'|'fx'|'music'|'ambience',string][]=[
  ['高清画面','hd','提升画面分辨率'],['完整特效','fx','精简时保留危险预警'],
  ['背景音乐','music','探索与战斗配乐'],['环境音','ambience','溪流、鸟鸣与海浪']
 ]
 opts.forEach(([v,key,z],i)=>{
  const y=226+Math.floor(i/2)*94,x=105+(i%2)*542
  btn(x,y,224,61,v+(p[key]?'  开':'  关'),()=>pref({[key]:!p[key]}),p[key]?'on':'plain')
  text(z,x+251,y+31,20,pale,'left',false,274)
 })
 rule(92,413,1095)
 const slider=(key:'volume'|'musicVolume',title:string,y:number)=>{
  const v=p[key],change=(n:number)=>pref({[key]:Math.max(0,Math.min(100,n))})
  text(title,111,y,24,gold,'left',true)
  btn(321,y-30,78,59,'－',()=>change(v-10))
  bar(437,y-8,483,15,v/100,'#66c9ac')
  hit(427,y-33,503,66,title,(_,x)=>change(Math.round((x-437)/48.3)*10))
  btn(959,y-30,78,59,'＋',()=>change(v+10))
  text(v+'%',1113,y,22,jade)
 }
 slider('volume','总音量',479)
 slider('musicVolume','音乐音量',576)
 if(s.p!.counts.wisp)btn(95,611,218,49,p.aura?'流萤外观  开':'流萤外观  关',()=>pref({aura:!p.aura}),p.aura?'on':'plain',20)
 text(s.practice?'演武设置仅在本次体验期间保留。':'声音设置随角色保存，切到后台会暂停播放。',640,642,18,pale)
}
const guidance=[
 [65,'移动与背包','城镇点地面走动。左下拖动或按 WASD 移动，B 打开包裹。负重达到 85% 时移速下降。'],
 [39,'普通攻击 · J','按住普攻持续攻击，点选敌人锁定。Tab 切换目标，K、L 施放招式，空格闪避。'],
 [43,'打宝与补给','F 拾取，靠近遗匣按 E 开启，Q 使用回春丹。回城可在驿站补领个人掉落。'],
 [66,'组队与救援','组队邀请好友，队员在秘境页准备。靠近倒地队友按 V 救援，原地坚持 1.5 秒。'],
 [35,'阵地与闪避','红色预警需要躲避，可引穷奇撞柱。蛟龙掀起巨浪时进入青色潮眼。'],
 [31,'暂停与退出','Esc 暂停单人秘境，组队全程实时。断线后 90 秒内重新进入可续战。']
] as const
function guide(){
 guidance.forEach(([i,title,v],j)=>{
  const x=99+j%2*554,y=255+Math.floor(j/2)*139
  icon(i,x+33,y+19,30)
  text(title,x+96,y+7,24,gold,'left',true)
  words(v,x+96,y+46,401,19,pale,3)
 })
}
function account(){
 text('访客角色  ·  '+s.p!.name,112,265,30,gold,'left',true)
 words('请保留当前浏览器的站点数据。若想更换设备，在原设备生成接入码，在新设备的建角页选择“使用接入码”。两个设备需连接同一个服务器，新设备须尚未创建角色。',116,326,1010,21,pale,3)
 if(!s.frame){
  btn(115,436,270,66,'生成接入码',()=>{
   ask('授权另一台设备','接入码可以登录本账号下所有角色。\n仅在自己的设备输入，请勿转发或截图给别人。','生成',()=>send('code'))
  },'on')
  if(s.code&&now<s.codeEnd){
   text(s.code,565,469,38,cream,'center',true)
   text('一次有效，剩余 '+Math.ceil(s.codeEnd-now)+' 秒',896,469,20,jade)
  }
  btn(115,558,270,66,'切换角色',()=>ask('切换角色','退出当前队伍，回到角色列表。','切换角色',()=>send('logout')))
  text('每个账号可拥有四名角色',421,590,20,pale,'left')
 }else btn(116,478,286,75,'返回城镇',backHome,'danger')
}
export function backHome(){
 const f=s.frame;if(!f)return
 if(f.outcome)return send('home')
 if(s.practice)return ask('结束本次演武','练习物品将在离开后清空。','重选职业',()=>send('home'))
 if(f.danger?.lock&&s.hero?.hp)return tell('仍在交战，'+f.danger.lock+' 秒后可回城')
 if(f.danger)return ask('撤出争夺区','返回安全区，战斗状态结束。\n未拾取的个人战利品由驿站代收。','确认撤出',()=>send('home'))
 if(f.mode==='war'||f.mode==='duel')return ask('退出竞技','主动撤离按负场记录，无法再次加入本局。\n不会扣除装备或灵石。','确认撤离',()=>send('home'))
 const line=f.mode==='trial'?'本次挑战不计通关。':['field','hunt','rift'].includes(f.mode)?'离开野外，返回出发地。':'提前离场将计为退出战斗。'
 ask('返回城镇',line+'\n留在地上的个人掉落由驿站代收。','返回城镇',()=>send('home'))
}
export function settings(){
 overlay('游 戏 设 置',close,s.practice?'离线演武  ·  本次体验':runtime.accountLabel+'  ·  '+(s.delay||'< 1')+' ms     '+(s.frame&&!s.paused?'战斗仍在继续':'版本 '+version))
 if(s.frame)btn(906,55,180,57,s.practice?'结束演武':'返回城镇',backHome,'danger')
 tabs(s.practice?['物品拾取','画面与声音','操作指南']:['物品拾取','画面与声音','操作指南','我的角色'],92,149,1091)
 const p=s.p!.prefs
 if(!s.tab)pickup(p)
 if(s.tab===1)qualitySettings(p)
 if(s.tab===2)guide()
 if(s.tab===3)account()
}
