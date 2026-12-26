import {afterword} from './chronicle.ts'
import {career,pack,weight,level,type Profile,type Counts} from './model.ts'
import {quests,focusQuest,status,formatCost} from './economy.ts'
import {cities,provinces} from './world.ts'
import {jobs} from './data.ts'
import {tales} from './fates.ts'
import {entry} from './bestiary.ts'

type Route='quest'|'shop'|'forge'|'map'|'trials'|'market'|'legacies'|'fates'|'clan'|'bag'
type Job={why:string,title:string,goal:string,key:string,n:number,pay:Counts,reward:Counts,xp:number,done:string}
type Neighbor={name:string,work:string,place:number,x:number,y:number,color:string,story:string,line:string,service:string,action:Route,fate:number,job:Job}
const work=(title:string,why:string,goal:string,key:string,n:number,reward:Counts,xp:number,done:string,pay:Counts={}):Job=>({title,why,goal,key,n,reward,xp,done,pay})
type Person=[string,string,string,string,string,string,Route,number,Job]
const roster:Person[]=[
 ['沈砚','桃溪村长','#f3d09a','我每天卯时敲钟。昨晚铜钟在梦里响了十三声，今早起来，井水里尽是秋叶。可你看，桃花还没谢呢。','先歇一歇。顺溪水往东走就是桃花涧，小心路口的焰狼。','主线任务','quest',0,
  work('溪桥巡夜','小桥那头总有蓝色火光。今晚我敲三声钟，你能替我去看看吗？','接下后击败两只焰狼','mob0',2,{jade:32,pot:4},55,'蓝火熄了。来，给你留了碗热汤。你左肩那朵桃花，别抖掉。')],
 ['白芨','药师','#c0f1b1','师父总说药材要趁着太阳落下去之前采。后来我才知道，他是怕我天黑后找不到回家的路。','手心朝上，让我瞧瞧脉。包里留几颗回春丹，受伤时八息服一次。','百草堂','shop',5,
  work('雨前青','雨落之前，要替河滩上吹了一夜风的船夫们煮一锅药。可愿分我两株月白草？','交付月白草 ×2','',1,{pot:5,tonic:1},35,'药香一飘起来，船夫们都醒了。这一瓶清心露给你留着。',{herb:2})],
 ['段生铁','铸剑师','#ffbb81','钟舌上的裂纹我见过。三十年前我铸了一把剑，用的正是同一块陨铁。那把剑从来没开过锋。','手不抖才能打出好东西。先挑中装备看清词条，常用的记得上锁。','器坊','forge',1,
  work('初开炉','炉里守了三天的火，总不该白烧。过来，亲手铸点东西。','接下后完成一次合成或淬炼','forge',1,{ore:6,seal:2},85,'铁冷了还可以再烧。手上的准头，可别丢了。')],
 ['夜铃','巡夜使','#fea9a4','街上每盏灯都挂着一只铃。风从西门吹到东门，偏偏在我脚下没了声音。','我记得城里所有的路。白石古道上那两根柱子，倒比我更会拦人。','山海图','map',1,
  work('第三声铃','有一段回声困在归羽台。请替我听一听，穷奇倒下时，钟到底响了几声？','接下后通关一次归羽台','clear0',1,{jade:100,feather:1},125,'三声，果然是他教我的暗号。下次巡城，我会多带一盏灯。')],
 ['罗渡','摆渡人','#a5dcee','我送过七船人回家，帐上却只记得六船。每年大潮，我都把第七条缆绳系在码头。','想不想下海？潮头再凶都有风平浪静的地方。别在浪里跟蛟龙硬拼。','秘境试炼','trials',2,
  work('破网','赤螯兵在礁石间剪断了渔网。帮我赶走两只，这网好歹还能再补一补。','接下后击败两名赤螯兵','mob8',2,{scale:1,jade:45},100,'网补好了，明日会有新鱼。港口第三家摊子，你报我名字就行。')],
 ['鲛绡','海市掌柜','#8ee7ee','你若问我什么最贵，我会说是潮水。退潮时遍地是宝，晚一盏茶工夫，什么都没了。','客官看看海市的新货？在这儿寄售，成交后才会扣除手续费。','集市','market',2,
  work('鳞光照夜','远航船要点一盏雨打不灭的灯。寻来一片逆鳞，我给你做几页防潮的藏书纸。','交付逆鳞 ×1','',1,{seal:5,jade:32},85,'灯下写出的名字，海潮再也抹不掉了。',{scale:1})],
 ['素衡','司星官','#dec8ff','人间每吹灭一盏灯，天上就亮起一颗星。去年我在西天望见一片漆黑，才知道有人偷走了一整座城的夜。','星盘的走向随心而变。传承一旦学会，便能随时在城中切换。','职业传承','legacies',6,
  work('空星位','霜麒麟守着经楼的钥匙。请它借一刻钟，让我补上星历最后一行。','接下后参与降伏一只霜麒麟','mob14',1,{scale:2,seal:3},155,'天边的空位终于亮了。抬头看，那三颗星连在一起，像不像你来时的船？')],
 ['闻竹','吹笛人','#bdeafb','我这支笛子开了八孔，只有七孔能响。第八孔借给山里等信的人，风一过，他就知道了。','不必把所有奇遇都揽在自己身上。你走到这里，已是别人的一场机缘。','奇遇录','fates',3,
  work('笛心','笛芯冻坏了。若有三株月白草，我便能用清露把它养回来。','交付月白草 ×3','',1,{tonic:2,jade:64},75,'听，这一声没被山谷吞掉。剩下的清露你带着吧。',{herb:3})],
 ['秦照雪','镇关都尉','#ffc291','关外十里，铠甲里早没了人，军旗却还在移动。我记得那支队伍出发时每个人的脸。','你若有同门同行，轮流引敌。玄甲魔将的长刀最忌被战鼓绊住。','宗门','clan',7,
  work('烽下除魔','替我夺回关外的点将台。若遇上玄甲魔将，先让他冲进战鼓之间。','接下后参与降伏玄甲魔将','mob13',1,{feather:3,seal:3},200,'点将台的火灭了。今夜，守关的孩子们能回家吃一次饭。')],
 ['纪长庚','执旗老兵','#ffcc92','那面旗缝了十七回，每次都用一件旧战衣补上。如今我一看它，就知道老兄弟们都在。','路远，带不动的东西先放仓库。甲穿在身上也有分量，横竖是自己的肩挑。','行囊','bag',4,
  work('归乡名册','给我两页天书残页吧。写在上面的字，哪怕过上一百年也还能认出来。','交付天书残页 ×2','',1,{ore:10,jade:65},95,'最后一行写好，再走一程我也走得动。',{seal:2})]
]
export const residents:Neighbor[]=roster.map(([name,work,color,story,line,service,action,fate,job],i)=>({
 name,work,color,story,line,service,action,fate,job,place:i>>1,x:i%2?1542:367,y:i%2?1240:1160
}))
export function errand(p:Profile,i:number){
 const job=residents[i].job,step=p.counts['errand'+i]||0,base=p.counts['base'+i]||0
 const v=job.key?(p.counts[job.key]||0)-base:Number(Object.entries(job.pay).every(([k,n])=>(p.bag[k]||0)>=n&&!p.locked.includes(k)))
 const progress=step===2?job.n:step===0?0:Math.min(job.n,Math.max(0,v))
 return {step,progress,ready:step===1&&v>=job.n}
}
export function localLine(p:Profile,i:number,topic='hello',ask=''){
 const npc=residents[i],region=provinces[npc.place],boss=entry(region.boss),quest=focusQuest(p)
 const tale=tales[npc.fate],fate=p.counts['fate_'+tale.key]||0,job=jobs[career(p)],task=errand(p,i)
 if(ask){
  if(/交易|卖|寄售|摆摊|集市/.test(ask))return '想和道友当面交换，去同游名册点交易。两方都锁好价后还要各确认一次。也可以到集市挂单。'
  if(/切磋|宗门战|打人|公会|约战/.test(ask))return '同游名册里可以找人切磋。宗门战要两位宗主点头，再由门人自愿增援，占住据点才有胜算。'
  if(/包裹|行囊|背包|负重|太重|拾取|仓库/.test(ask)){
   const t=pack(p)
   return '负重已到 '+weight(t.load)+' / '+weight(t.max)+' 斤。沉东西存进仓里，合堆不会减重。设置里能改成手捡、一键或按品质自动拾取。'
  }
  if(/职业|传承|技能|招式|修炼|转职/.test(ask))return '你修的是'+job.name+'，'+job.skills[1]+'能'+job.info[0]+'。修炼里的传承页列着每一门的条件，入门后还能切回本职。'
  if(/升级|经验|主线|去哪|下一步|任务|干嘛|怎么(开始|玩)/.test(ask))topic='main'
  else if(/奇遇|传说|传闻|线索|唯一/.test(ask))topic='tale'
  else if(/委托|差事|帮忙/.test(ask))topic='work'
  else if(/首领|打怪|击败|穷奇|蛟龙|天狐|麒麟|魔将|boss|掉落|装备/i.test(ask)){
   for(const v of provinces){
    const who=entry(v.boss)
    if(ask.includes(who.name.replace('远古','').replace('九尾','').replace('玄甲','').replace('霜','')))return who.name+'在'+v.name+'。'+who.wind+who.reply
   }
   topic='boss'
  }else if(/你好|再见|谢|辛苦/.test(ask))topic='hello'
  else if(/谁|故事|往事|来历|名字/.test(ask))topic='story'
  else return '这事我也拿不准。你可以问我这里的首领、奇遇、委托、职业或下一步主线该往哪儿走。'
 }
 switch(topic){
  case 'main':return quest<0?'这一路的钟声，你都找齐了。没去过的地方，看看山海图。':quests[quest].story+'「'+quests[quest].name+'」'+(status(p,quest).ready?'已办妥，到任务里领取报酬吧。':'要做的是'+quests[quest].goal+'。')
  case 'story':return afterword(p,i)||npc.story
  case 'boss':return region.name+'的'+boss.name+'，最难躲的是'+boss.style+'。'+boss.reply+' 能拿到'+formatCost({[boss.mat]:1})+'。'
  case 'tale':return fate?'当年你选了「'+tale.replies[fate-1].label+'」。'+tale.replies[fate-1].result:'你可曾听过「'+tale.name+'」？'+tale.hint+'。然后在'+cities[tale.town]+'找一件发光的信物。'+(tale.legacy?'这机缘全服只有一次，看看奇遇录上的归属。':'')
  case 'work':return task.step===2?npc.job.done:task.ready?'办得好。来，我把答应你的谢礼备齐了。':npc.job.why
  default:if(task.step===2)return npc.job.done
   if(task.ready)return '我一直在等你。'+npc.job.title+'的事有了眉目？去委托里把事情了结吧。'
   if(i===0&&fate)return fate===2?'那封信我还收在匣里。那枚指环，你还留着吗？':'桃根底下那封信，已经长出一树的花。'
   if(i===0&&!p.counts.q0)return '你醒了。这里是桃溪村，我叫沈砚。昨夜钟声少了一刻，能替我寻一寻么？先从主线任务领些盘缠。'
   return npc.line
 }
}
