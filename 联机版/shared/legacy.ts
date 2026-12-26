import type {Profile} from './model.ts'
export const legacies=[
 {tag:'烽火留枪',path:'闯归羽台，赴赤霄关',conditions:[['clear0',1,'通关归羽台'],['visit4',1,'抵达赤霄关']],story:'关门内只剩一把枪。你接过它时，听到万千甲叶齐响。挑阵能迫使群兽转向自己，山河为同伴撑起护盾。'},
 {tag:'白狐认主',path:'寻狐缘，采灵草',conditions:[['fate_nine',1,'完成「借一尾春风」'],['gather',3,'野外采集']],story:'有只白狐从桃溪一路跟着你。与它签订契约，雪狐就会随你并肩作战。灵契治疗并鼓舞雪狐，月狩会让它扑向标记的敌人。'},
 {tag:'拾回星刻',path:'平定悬潮，亲历机缘',conditions:[['clear1',1,'通关悬潮宫'],['fates',3,'亲历奇遇'],['visit3',1,'抵达玉霄城']],story:'倒流的潮水里藏着一根金针。你把它嵌进星仪，可短暂定住敌群，或回到三秒前的位置，追回部分损失的气血。'}
] as const
export const canInherit=(p:Profile,job:number)=>{
 const legacy=legacies[job-4]
 return !!legacy&&legacy.conditions.every(([k,n])=>(p.counts[k]||0)>=n)
}
