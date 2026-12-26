import {terrain,standard,type Body,type Pt} from './ground.ts'
import type {Counts} from './model.ts'
import type {Mode} from './protocol.ts'
import {rifts} from './rifts.ts'
export const cities=['桃溪村','云津城','沧澜港','玉霄城','赤霄关']
export const scenes=['village','city','port','summit','fort']
export type Feature=Body&{art:number}
export type Mine=Pt&{k:string,n:number}
export type Nest=Pt&{i:number}
export type Province={
 name:string,scene:string,description:string,danger:number,boss:number,hint:string,service:string,pay:Counts,reward:Counts,
 nests:Nest[],obstacles:Feature[],mines:Mine[],hp:number,damage:number
}
function group(entries:number[][]):Nest[]{return entries.map(([i,x,y])=>({i,x,y}))}
function cover(entries:number[][]):Feature[]{return entries.map(([art,x,y,r])=>({art,x,y,r}))}
const herb=(x:number,y:number,n=3)=>({x,y,n,k:'herb'})
const ore=(x:number,y:number,n=2)=>({x,y,n,k:'ore'})
const seal=(x:number,y:number)=>({x,y,n:1,k:'seal'})
export const provinces:Province[]=[
 {
  name:'桃花涧',scene:'spring',description:'一条水渠穿过桃林，木桥那头总有白狐替人引路。',danger:1,boss:12,
  hint:'天狐落下三道狐火，沿纵向走开。',service:'桃溪药膳',pay:{},reward:{pot:4,tonic:1},
  nests:group([[0,612,925],[0,756,460],[2,985,370],[1,977,1175],[2,524,1370],[6,1417,1340],[12,1490,518]]),
  obstacles:cover([[0,773,724,57],[1,1072,932,59],[0,1255,1273,47],[1,510,1127,38]]),
  mines:[herb(392,694),herb(1048,1469),ore(1604,1078),seal(1297,373)],hp:.82,damage:.66
 },
 {
  name:'白石古道',scene:'path',description:'从前南来的马帮都在此歇脚。近来驿铃一响，山石便自行移位。',danger:2,boss:7,
  hint:'引穷奇冲向古柱，撞晕后再追击。',service:'驿馆赏金',pay:{ore:3},reward:{jade:35,seal:1},
  nests:group([[1,604,821],[2,866,466],[3,871,961],[0,630,1424],[5,1374,495],[4,1201,1441],[7,1509,1070]]),
  obstacles:cover([[2,766,682,55],[1,753,1169,50],[2,1167,1050,54],[1,1212,680,43]]),
  mines:[ore(398,691),herb(432,1247),ore(1331,1375,4),seal(1520,342)],hp:1,damage:.82
 },
 {
  name:'潮生洲',scene:'shore',description:'退潮露出的古洲，入夜便沉于波涛。沉船下面传来若有若无的龙吟。',danger:3,boss:11,
  hint:'逆潮席卷全场，进入青色潮眼躲避。',service:'海市易货',pay:{feather:1},reward:{scale:1,ore:3},
  nests:group([[8,721,860],[9,842,1343],[8,887,410],[9,971,772],[10,1238,490],[8,1537,907],[11,1443,1329]]),
  obstacles:cover([[3,560,645,43],[4,771,1111,51],[3,1153,943,67],[4,1458,645,58]]),
  mines:[herb(463,1087),ore(1009,533),seal(1636,823),ore(1004,1466,4)],hp:1.04,damage:.9
 },
 {
  name:'雪松径',scene:'snow',description:'雪封千年，松间的石兽第一次踩出了蹄印。',danger:4,boss:14,
  hint:'霜麟震荡时，贴身躲进内圈或远离。',service:'玉霄藏经',pay:{herb:6,ore:2},reward:{seal:3},
  nests:group([[2,670,814],[4,630,1370],[2,994,525],[3,1138,1093],[6,1352,1409],[9,1560,819],[14,1439,465]]),
  obstacles:cover([[5,591,597,60],[6,821,1012,54],[5,1207,678,54],[6,1497,1169,55]]),
  mines:[herb(428,666),ore(939,1385,4),seal(1566,1011),herb(1253,364,4)],hp:1.12,damage:1.03
 },
 {
  name:'烬铁原',scene:'ember',description:'旧朝战旗在无风的荒原上猎猎作响，玄甲军还在等最后一道军令。',danger:5,boss:13,
  hint:'魔将先突进再震地，借战鼓挡冲锋。',service:'关城军需',pay:{scale:1},reward:{feather:1,jade:45},
  nests:group([[1,649,837],[3,706,460],[4,1079,422],[5,1255,790],[8,964,1333],[3,623,1388],[13,1510,1138]]),
  obstacles:cover([[7,736,1128,51],[8,916,702,69],[7,1267,1154,56],[8,1408,589,48]]),
  mines:[ore(408,1057,4),herb(830,422),seal(1573,692),ore(1222,1447,5)],hp:1.22,damage:1.13
 }
]
const fields=provinces.map(v=>terrain(v.obstacles))
const riftFields=rifts.map(v=>terrain(v.obstacles,v.bounds))
const lists=terrain([])
export const openLand=(mode:Mode)=>mode==='field'||mode==='hunt'
export function layout(mode:Mode,zone:number){return mode==='rift'?riftFields[zone]:openLand(mode)?fields[zone]:mode==='duel'?lists:standard}
export function floorArt(mode:Mode,zone:number){
 if(mode==='war'||mode==='duel')return mode
 if(mode==='rift')return rifts[zone].scene
 if(openLand(mode))return provinces[zone].scene
 return mode==='trial'&&zone===1?'tide':'map'
}
export const tileKey=(zone:number,n:number)=>'gather'+zone+'_'+n
export const perTown=(loc:number)=>'grant'+loc
export const spawnSite=(id:number)=>({x:322+id%3*41,y:869+id%4*54})
