import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {ancients,names,pools,richPools,rng} from '../shared/loot.ts'
import {fortune} from '../shared/fortune.ts'
import {grade,loot} from '../server/drops.ts'
import {rifts} from '../shared/rifts.ts'
import {describe} from '../shared/model.ts'

const rows=[['怪物','机制','击杀数','中级率%','实掉中级','高级率%','实掉高级','极品率%','实掉极品','神话率%','实掉神话','实掉古卷','实掉流萤','每杀灵石均值','装备全部出售后每杀总灵石均值','每件神话平均击杀数'].join(',')]
const hourly=[['怪物','机制','每分钟击杀','中级每小时','高级每小时','极品每小时','神话每小时','纯灵石每小时','含装备变卖每小时','口径'].join(',')]
for(let i=0;i<names.length;i++){
 const a=ancients[i]
 assert.equal(richPools[i][5],pools[i][5]*2)
 assert.equal(richPools[i][3],Math.min(100,pools[i][3]*1.5))
 assert.equal(richPools[i][4],Math.min(100,pools[i][4]*1.5))
 for(const n of [1000,10000]){
  let basic=0
  for(const free of [false,true]){
   const kind=free?'自由争夺':i>14?'同表理论基准':'普通'
   const odds=[...(free?richPools:pools)[i].slice(2),free&&a?a.myth:fortune(i,free).myth,free&&a?a.lore:0,free&&a?a.wisp:0]
   const hits=odds.map(()=>0)
   let jade=0,sell=0,multi=0
   for(let j=0;j<n;j++){
    // Coupled seeds keep the six base draws identical in both branches.
    const r=rng((11425897+Math.imul(i*100000+j,0x9e3779b1))>>>0)
    const prizes=loot(i,0,r,free)
    if(free&&a)assert.equal(prizes.filter(d=>d.sku===a.resource).length,1)
    if(prizes.filter(p=>p.sku.startsWith('g.')).length>1)multi++
    for(const d of prizes){
     if(d.sku==='jade')jade+=d.qty
     if(d.sku==='lore')hits[5]++
     if(d.sku==='wisp')hits[6]++
     if(!d.sku.startsWith('g.'))continue
     const item=describe(d.sku)
     hits[item.q]++;sell+=item.sell
    }
   }
   for(const [j,pct] of odds.entries()){
    const p=pct/100
    const limit=5*Math.sqrt(n*p*(1-p))+(pct===0||pct===100?0:1)
    assert.ok(Math.abs(hits[j]-n*p)<=limit,n+' '+names[i]+' '+kind+' '+j+' '+hits[j]+' vs '+n*p)
   }
   if(n===10000)assert.ok(multi)
   if(!free)basic=hits[3]
   else assert.ok(hits[3]>=basic)
   rows.push([names[i],kind,n,odds[1],hits[1],odds[2],hits[2],odds[3],hits[3],odds[4],hits[4],hits[5],hits[6],(jade/n).toFixed(3),((jade+sell)/n).toFixed(3),odds[4]?(100/odds[4]).toFixed(2):'—'].join(','))
   if(n===10000){
    const type=grade(i),speed=type==='boss'?[60/(rifts[i-15]?.cooldown||150),60/((rifts[i-15]?.cooldown||150)+60)]:type==='elite'?[.5,1]:[6,12,20]
    for(const k of speed)hourly.push([names[i],kind,k.toFixed(3),...odds.slice(1,5).map(v=>(v/100*k*60).toFixed(2)),(jade/n*k*60).toFixed(1),((jade+sell)/n*k*60).toFixed(1),type==='boss'?'单点刷新上限及额外用时 60 秒':'同类怪物合计假设'].join(','))
   }
  }
 }
}
if(process.env.WJ_LOOT_CSV==='1'){
 mkdirSync('验证',{recursive:true})
 writeFileSync('验证/争夺爆率.csv','\uFEFF'+rows.join('\n')+'\n')
 writeFileSync('验证/争夺经济.csv','\uFEFF'+hourly.join('\n')+'\n')
}
console.log('PASS '+names.length+' x 2 pools x 11000 kills: real gear, independent myth, lore, wisp, pity and hourly yields')
