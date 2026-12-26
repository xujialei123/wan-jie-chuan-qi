import type {Pt} from './ground.ts'
import type {Province} from './world.ts'

export type RiftLand=Province&{
 cooldown:number
 points:Pt[]
 bounds:{left:number,right:number,minY:number,maxY:number}
 role:string
 seal:string
}
const base={service:'',pay:{},reward:{},mines:[],hp:1,obstacles:[]}
export const rifts:RiftLand[]=[
 {
  ...base,name:'断旌原',scene:'brokenflag',danger:6,boss:15,damage:.97,cooldown:180,
  description:'封炉之夜，三面军旗无人收。饕餮每吞一面，炉中便多响一声战鼓。',
  hint:'守在发光战旗旁，阻止饕餮吞旗。',role:'夺宝秘境',seal:'军旗',
  points:[{x:780,y:668},{x:1350,y:925},{x:860,y:1290}],
  bounds:{left:155,right:1765,minY:275,maxY:1582},
  nests:[{i:0,x:610,y:900},{i:3,x:628,y:1320},{i:5,x:1044,y:484},{i:1,x:1526,y:1380},{i:15,x:1178,y:941}]
 },
 {
  ...base,name:'盐骨泽',scene:'brine',danger:7,boss:16,damage:1.04,cooldown:180,
  description:'潮水退后，闸下露出一条白骨垒成的长堤。九声嘶鸣，从堤下依次响起。',
  hint:'踩亮水闸，在青色圈里避洪。双闸齐开可破防。',role:'夺宝秘境',seal:'水闸',
  points:[{x:798,y:881},{x:1294,y:1205}],
  bounds:{left:178,right:1742,minY:633,maxY:1540},
  nests:[{i:8,x:643,y:1050},{i:9,x:710,y:1380},{i:10,x:1300,y:765},{i:8,x:1555,y:1310},{i:16,x:1150,y:990}]
 },
 {
  ...base,name:'倒渡津',scene:'ferry',danger:8,boss:17,damage:1.08,cooldown:300,
  description:'渡船逆流，鬼王提灯点名。每一盏亮起的河灯，都是世上一个没能等到天明的人。',
  hint:'避开脚下残影，循亮灯进入青圈。破咒后集火。',role:'世界首领',seal:'引魂灯',
  points:[{x:765,y:832},{x:1325,y:861},{x:1040,y:1292}],
  bounds:{left:291,right:1629,minY:515,maxY:1415},
  nests:[{i:4,x:609,y:1120},{i:6,x:910,y:656},{i:4,x:1499,y:1130},{i:17,x:1104,y:994}]
 }
]
export const qualify=(max:number)=>Math.ceil(max*.015)
export const riftKey=(zone:number)=>200+zone
export type Honor={id:number,name:string,job:number,damage:number,help:number,points:number}
export type RiftInfo={population:number,deadline:number,hp:number,max:number,top:Honor[],at:number}
export type RiteState={top:Honor[],own:number,need:number,rank:number,eligible:boolean,lost:number[],active:number[],progress:number[],hint:string,finished:boolean}
