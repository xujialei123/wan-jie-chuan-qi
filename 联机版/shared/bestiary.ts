import {mobs} from './data.ts'
import {pools,names} from './loot.ts'
import {provinces} from './world.ts'
export const mythOrder=[12,7,11,14,13]
export type Tale={epithet:string,style:string,bio:string,wind:string,reply:string,color:string}
export const tales:Record<number,Tale>={
 12:{epithet:'桃林照影',style:'狐火三叠',color:'#ffb6bc',bio:'村人说，山洪来那夜，九条白尾铺成了一座桥。后来，桥上第一个过河的孩子再也没回来。',wind:'狐火在目标两侧同时点燃，约一秒后落下。',reply:'沿纵向走出火圈。留一次闪避应对残血时的连发。'},
 7:{epithet:'噬日之翼',style:'裂地冲锋',color:'#ff9c6d',bio:'它曾是归羽台的守门兽。山门坍塌后，仍在白石道上扑向每一道持剑的影子。',wind:'振翅蓄势约一秒，按锁定时的方向冲锋。',reply:'隔柱诱撞，破绽时伤害提升六成。过半血后防天雷。'},
 11:{epithet:'渊海旧主',style:'逆流潮眼',color:'#89e7ff',bio:'蛟龙用一片逆鳞封住海底的裂隙。每天退潮，鳞下都会传来一阵从未停过的鼓声。',wind:'每第三次施法召来大潮，青色潮眼在附近显现。',reply:'站进潮眼，不要躲柱后。退潮后一息半，逆鳞暴露。'},
 14:{epithet:'玉霄踏雪',style:'霜环回震',color:'#b8eeff',bio:'玉霄藏经楼前的石麟在大雪中醒来。它寸步不离山径，守着一行被人刮去的经文。',wind:'霜印落地后，麟角敲出一圈向外扩张的寒气。',reply:'贴近麟身或远离外圈。半血后，霜印会分裂为三道。'},
 13:{epithet:'烽火不息',style:'破阵三式',color:'#ffb879',bio:'守关的最后一夜，他把军令烧成了灰。如今铁甲下只剩一把火，关外的亡魂却仍听他号令。',wind:'突进、近身挥斩、环形震荡，三式交替。',reply:'先借战鼓挡冲锋，绕开近斩，再贴身穿过震荡内环。'}
}
export function entry(i:number){
 const zone=provinces.findIndex(a=>a.boss===i)
 const [hp,def]=mobs[i]
 return {i,zone,name:names[i],stats:{hp:Math.round(hp*provinces[zone].hp),def},q:pools[i][5],mat:[11,14].includes(i)?'scale':'feather',...tales[i]}
}
