import {regalia,setIndex} from './sets.ts'
import {describe, gkey, int, realms, type Counts, type Profile} from "./model.ts"

export type Reward={gold:number,xp:number,items:Counts}
export type Mission={name:string,goal:string,kind:'主线'|'支线'|'日常',field:string,need:number,prize:Reward,story:string}
function quest(name:string,goal:string,field:string,need:number,gold:number,xp:number,items:Counts,story:string,kind:Mission['kind']='主线'):Mission{
 return {name,goal,field,need,prize:{gold,xp,items},story,kind}
}
export const quests=[
 quest('桃溪启程','进入游戏，领取村长的托付','arrive',1,38,25,{pot:3},'沈砚说，昨夜他亲手替你合上了眼。可今早，你又带着满身桃花站在桥头。点「听钟声」找回昨夜。'),
 quest('林间兽影','累计击败 3 只妖兽','kills',3,45,65,{ore:3,herb:3},'日头晚升一刻，林中就空一座巢。白芨托你查查妖兽牙缝里的铜屑。'),
 quest('薄刃初开','穿上一件新装备','equip',1,45,65,{seal:2},'万宝楼收到了旧兵册，兵器上的纹路正是册中的失时印。'),
 quest('听钟人','前往云津城','visit1',1,50,90,{tonic:1},'有人听见归羽台传来了失踪者的声音。'),
 quest('日羽之囚','通过归羽台一次','clear0',1,120,160,{feather:1,seal:2},'穷奇吐出赤翎。沈砚认出上面刻着东海的潮汐。'),
 quest('往海之路','到达沧澜港','visit2',1,85,110,{pot:5},'港口的老水手把你的羽毛放进水里，它竟指向海底。'),
 quest('逆流的刻度','通过悬潮宫一次','clear1',1,170,230,{scale:1,seal:4},'蛟龙用一片逆鳞挡住了流逝的时辰。'),
 quest('循星问道','前往玉霄城','visit3',1,100,150,{ore:8},'天上少了一颗星，正好对应着海图上的缺口。'),
 quest('燃烽之约','前往赤霄关','visit4',1,110,180,{seal:4},'都尉把仅有的一盏烽灯交给你。'),
 quest('古道封印','击败任一野外首领','world',1,180,360,{[gkey(18,2,2,0,true)]:1},'秦照雪已许守军归乡。还缺一声兽鸣，才能唤醒九域的古钟。完成后去九域长卷，替沈砚敲最后一响。'),
 quest('匠心','锻造或淬炼 1 次','forge',1,45,100,{ore:4},'打铁声从炉膛传来，旧时兵器又有了温度。','支线'),
 quest('结伴同行','与队友通关一次','team',1,100,160,{seal:4},'你们的名字被一起刻在了铜碑上。','支线'),
 quest('三生有幸','完成 3 次不同奇遇','fates',3,125,240,{scale:1},'驿站收到一封写给三年前的你的信。','支线'),
 quest('险地寻宝','完成一次险境或绝境','hard',1,150,300,{[gkey(10,2,0,0,true)]:1},'宝图的另一半藏在更危险的地方。','支线'),
 quest('野渡除妖','今日击败 8 只妖兽','dailyKills',8,60,85,{pot:3},'巡夜人终于可以安心换班了。','日常'),
 quest('镇守山海','今日通关任意秘境','dailyWin',1,100,145,{seal:2},'一枚信物正从远方寄来。','日常')
]
export const dayStamp=(t=Date.now())=>Math.floor((t+28800000)/86400000)
export function resetDay(p:Profile,day=dayStamp()){
 if(p.counts.day===day)return
 p.counts.day=day;p.counts.dailyKills=0;p.counts.dailyWin=0
 quests.forEach((q,i)=>{if(q.kind==='日常')delete p.counts['q'+i]})
}
export function status(p:Profile,i:number){
 const q=quests[i],v=p.counts[q.field]||0,claimed=!!p.counts['q'+i],open=q.kind!=='主线'||i===0||!!p.counts['q'+(i-1)]
 return {v,claimed,open,ready:open&&!claimed&&v>=q.need}
}
export const focusQuest=(p:Profile)=>quests.findIndex((q,i)=>q.kind==='主线'&&!status(p,i).claimed)
export const stock:Record<string,number>={pot:5,herb:3,ore:7,tonic:25,seal:40,[gkey(2)]:33,[gkey(5)]:48,[gkey(14)]:35}
export const formatCost=(c:Counts)=>Object.entries(c).map(([k,n])=>describe(k).name+'×'+n).join('  ')
export type Recipe={name:string,output:string,n:number,cost:Counts}
export const recipes:Recipe[]=[
 {name:'炼制回春丹',output:'pot',n:3,cost:{herb:3,jade:3}},
 {name:'炼制清心露',output:'tonic',n:1,cost:{herb:4,jade:6}},
 {name:'铸造裂玉锋',output:gkey(1,1),n:1,cost:{ore:5,jade:25}},
 {name:'锻造断岳戒',output:gkey(10,1),n:1,cost:{ore:4,jade:28}},
 {name:'织造明心簪',output:gkey(3,1),n:1,cost:{herb:4,ore:2,jade:18}},
 {name:'赤翎折风刃',output:gkey(0,2,3),n:1,cost:{ore:10,feather:2,jade:95}},
 {name:'鳞光白虹衣',output:gkey(5,2,5),n:1,cost:{ore:8,scale:2,jade:110}},
 {name:'龙吟引雷印',output:gkey(19,3,7),n:1,cost:{ore:20,scale:5,feather:4,jade:340}},
 {name:'龙血饮血戒',output:gkey(11,3,6),n:1,cost:{ore:18,scale:4,feather:5,jade:320}},
 {name:'凤舞净世莲',output:gkey(18,3,2),n:1,cost:{herb:50,scale:4,feather:5,jade:300}},
 {name:'百炼归戈铠',output:gkey(4,4,5),n:1,cost:{tooth:10,ore:28,feather:5,jade:580}},
 {name:'碧海泽鳞履',output:gkey(14,4,6),n:1,cost:{venom:10,ore:25,scale:5,jade:580}},
 {name:'幽河渡夜符',output:gkey(16,4,2),n:1,cost:{wick:9,ore:30,seal:15,jade:680}}
]
// Preserve all earlier recipe numbers and add deterministic alternatives for every set slot.
export const setRecipes=Array.from({length:20},(_,id)=>{
 const group=setIndex[id]
 const i=recipes.findIndex(r=>{const t=describe(r.output);return t.q===2&&t.gear?.id===id})
 if(i>=0)return i
 const output=gkey(id,2,[5,3,2,7][group]),name=regalia[group].name.slice(0,2)+' · '+describe(output).name
 const cost:Counts={ore:8+id%3*2,jade:95+id%3*10}
 cost[group===0||group===1?'feather':'scale']=2
 return recipes.push({name,output,n:1,cost})-1
})
export function upgradeCost(k:string){
 const t=describe(k),n=t.upgrade+1
 const cost:Counts={ore:n*2,jade:12*n*(t.q+1)}
 if(n>=4)cost[n===4?'feather':'scale']=n-3
 return cost
}
export function packCost(n:number){return {ore:6+4*n,jade:90+80*n}}
export function skillCost(n:number){return {seal:1+n,jade:20+15*n}}
export function breakReq(r:number){
 int(r,0,7)
 const kills=[6,16,30,50,80,120,175,250][r],wins=[0,1,2,4,6,9,13,18][r]
 const cost:Counts={jade:(r+1)*45,seal:r+1}
 if(r>=1)cost.feather=r
 if(r>=2)cost.scale=r-1
 const zone=r>=4?1:0
 return {name:realms[r+1],kills,wins,cost,zone}
}
export const hintRate=(h:number)=>Math.round(h*100)
