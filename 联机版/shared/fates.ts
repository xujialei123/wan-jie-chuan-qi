import {gkey,type Profile,type Counts} from './model.ts'
import type {Pt} from './ground.ts'
type Reply={label:string,result:string,prize:Counts}
export type Tale=Pt&{key:string,town:number,name:string,icon:number,hint:string,requires:Counts,story:string,replies:Reply[],legacy?:string}
export type RecordEntry={owner:number,name:string,choice:number,created:number}
const option=(label:string,result:string,prize:Counts):Reply=>({label,result,prize})
const gear=(id:number,perk:number,tier=2)=>({[gkey(id,tier,perk,0,true)]:1})
export const tales:Tale[]=[
 {key:'peach',town:0,x:598,y:1035,name:'水中春信',icon:67,hint:'领取村长的第一份托付',requires:{q0:1},
 story:'桃溪忽然倒流。你在水面拾到一封未干的信，落款是三十年后的自己。信里只有一句话：别让这朵桃花开第二次。',
 replies:[
  option('将信埋入桃根','一夜之间，老树在信上扎了根。第二天醒来，你听懂了第一句鸟鸣。',{seal:2,herb:6}),
  option('把信交给村长','沈砚认得信封上的花押。他打开铁匣，取出一枚原本留给未来的指环。',gear(11,2,1))
 ]},
 {key:'bell',town:1,x:1375,y:1110,name:'负铃之人',icon:78,hint:'累计击败三只妖兽',requires:{kills:3},
 story:'城中报时的青铜铃少了一声。守夜人背着沉重的铃舌，走过你刚刚留下的脚印。铃舌上有一道裂缝，正吐出微弱的日光。',
 replies:[
  option('铸好铃舌','你将日光打入裂隙。敲响的第一声，老匠人终于听见了失散女儿的笑声。',{ore:12,jade:45}),
  option('让光照回长街','三更的长街亮如白昼。许多迟归的人找到了家，从灯下送来一条腰带。',gear(12,5))
 ]},
 {key:'ferry',town:2,x:540,y:1190,name:'第七艘船',icon:71,hint:'在野外采集一次',requires:{gather:1},
 story:'船名册里明明只有六艘，海上却有七盏灯。最远的一盏上下颠簸，船身装满碎裂的时辰。掌舵的孩子问你，岸上的人还记得他吗？',
 replies:[
  option('举灯引船入港','第七艘船缓缓靠岸，孩子跳进母亲怀中。甲板上多了一片幽蓝的逆鳞。',{scale:1,seal:2}),
  option('为孩子补上船名','你刻下“归潮”二字。孩子向你一笑，抛来向东海借的一双靴子。',gear(15,4))
 ]},
 {key:'flute',town:3,x:1320,y:1215,name:'一笛两声',icon:79,hint:'亲历两次奇遇',requires:{fates:2},
 story:'雪松下一管玉笛无人自鸣。一曲是你的昨日，一曲是尚未到来的明天。吹笛人坐在月亮的倒影里，邀你替他选出最后一段。',
 replies:[
  option('续写昨日','你吹回第一次离村时的风。风中传来旧友的一句保重。',gear(3,6)),
  option('留白明日','笛声停下，未落的最后一片雪变成几页星历。',{seal:6,jade:60})
 ]},
 {key:'drum',town:4,x:605,y:1005,name:'无声军鼓',icon:73,hint:'通过一次归羽台',requires:{clear0:1},
 story:'关上的军鼓蒙着一层灰。鼓旁的老兵说，每击一次，就有一个阵亡的名字被人重新记起。他手里的名簿停在了最后一页。',
 replies:[
  option('替老兵再击一声','声浪穿过群山。最后一页浮出老兵自己的名字，他笑了，盔甲轻轻落地。',gear(4,5)),
  option('亲笔抄录名簿','你和老兵并肩守到天亮。风吹开军帐，几片朱红的羽毛落到书页间。',{feather:2,ore:9})
 ]},
 {key:'nine',town:0,x:1340,y:1266,name:'借一尾春风',icon:45,hint:'在桃花涧参与击败九尾天狐',requires:{mob12:1},
 story:'天狐落下的不是尾巴，是一支画笔。你轻轻一挥，本该开在明春的花提早绽放。远处传来一阵小狐狸的喷嚏声。',
 replies:[
  option('画一座小小的家','草丛里亮起一盏灯。你离开时，一串细小的爪印始终跟在你身后。',gear(18,2)),
  option('把春风还给山谷','春风兜了一圈钻进你的袖口，留下一粒玲珑的朱砂。',gear(17,8))
 ]},
 {key:'solstice',town:3,x:582,y:1030,name:'天衡独刻',icon:79,hint:'完成三次奇遇，击败一位野外首领',requires:{fates:3,world:1},legacy:'执晷人',
 story:'星仪之下，最后一粒金砂悬在半空。自万界诞生以来，只会有一人能够移动它。藏星者向你行礼，问这一刻该留给谁。',
 replies:[
  option('留给黎明前的行人','人间的黑夜从此短了一瞬。星仪记下你的名字，后来者都能看见。',gear(1,3,3)),
  option('留给守夜的人','星光为所有值夜的人亮了一次。你把自己的名字刻在了黄昏与黎明之间。',gear(18,6,3))
 ]},
 {key:'warfire',town:4,x:1324,y:1231,name:'烽灯长明',icon:78,hint:'亲历五次奇遇，通过悬潮宫，击败玄甲魔将',requires:{fates:5,clear1:1,mob13:1},legacy:'守关人',
 story:'山河尽头的烽灯只等一个名字。将军的铠甲已空，披风却仍然向着东方。天亮之前，你可以为这场百年征战写下最后一笔。',
 replies:[
  option('熄灭最后的烽火','黑夜散去，众魂随春水归乡。石碑上刻着你的名字，和一句“从此无兵”。',gear(4,5,3)),
  option('让烽火化作归灯','关城百姓抬头看见满天流萤，从此再没有人迷失在雪夜的山道。',gear(10,7,3))
 ]}
]
export const eligibleTale=(p:Profile,t:Tale)=>Object.entries(t.requires).every(([k,n])=>(p.counts[k]||0)>=n)
export function titleOf(p:Profile){return tales.find(t=>t.legacy&&p.counts['fate_'+t.key])?.legacy||''}
