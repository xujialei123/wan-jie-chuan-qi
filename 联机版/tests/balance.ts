import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {names,bout,solo,rotation,db,aid} from './dojo.ts'
import {regalia} from '../shared/sets.ts'
const samples=Number(process.env.WJ_SAMPLE||120),write=!process.env.WJ_SAMPLE
assert.ok(samples>0&&Number.isInteger(samples))
const series=<T>(n:number,f:(n:number)=>T)=>Array.from({length:n},(_,i)=>f(i))
const sum=(n:number[])=>n.reduce((a,b)=>a+b,0),mean=(n:number[])=>sum(n)/n.length
const fixed=(n:number)=>n.toFixed(1),rate=(n:number)=>fixed(n*100)
function csv(file:string,rows:(number|string)[][]){
 if(write){mkdirSync('验证',{recursive:true});writeFileSync('验证/'+file+'.csv','\uFEFF'+rows.map(v=>v.join(',')).join('\n')+'\n')}
 console.log(file+'\n'+rows.map(v=>v.join(' ')).join('\n'))
}
function matrix(field:boolean){
 const m=names.map(()=>names.map(()=>0)),n=names.map(()=>0),time=n.slice()
 let k=0,miss=0
 for(let a=0;a<7;a++)for(let b=a+1;b<7;b++)for(let s=0;s<samples;s++){
  for(const [x,y] of [[a,b],[b,a]]){
   const f=bout(x,y,s,field)
   m[x][y]+=f.score;m[y][x]+=1-f.score;time[x]+=f.time;time[y]+=f.time
   n[x]++;n[y]++;k++;if(f.timeout)miss++
  }
 }
 csv('职业'+(field?'争夺':'切磋'),[['职业',...names,'均胜率%','均时秒','参战场次'],...m.map((v,i)=>[names[i],...v.map((q,j)=>i===j?'—':rate(q/2/samples)),rate(sum(v)/n[i]),fixed(time[i]/n[i]),n[i]])])
 console.log(k,'matches',miss,'timeouts')
 assert.equal(k,42*samples)
 if(write){
  assert.ok(miss<k*.03,'timeouts')
  m.forEach((v,i)=>{
   const overall=sum(v)/n[i]
   assert.ok(overall>=.41&&overall<=.59,names[i]+' aggregate dominance')
   for(let j=0;j<v.length;j++)if(i!==j)assert.ok(v[j]/(2*samples)>.14,names[i]+' hard counter '+names[j])
  })
 }
}
function pve(){
 const repeats=Math.min(24,samples)
 const results=names.map((name,j)=>{
  const dps=series(5,i=>mean(series(Math.min(10,samples),s=>rotation(j,i-1,s))))
  const tests=series(repeats,s=>solo(j,s))
  const won=tests.filter(x=>x.win),clears=won.length
  if(write){
   assert.ok(clears>=repeats/2,name+' initially blocked')
   assert.ok(dps.every(v=>Number.isFinite(v)&&v>55&&v<270),'boss damage')
   assert.ok(dps[2]>dps[0]*1.5&&dps[4]>dps[0]*1.45,name+' set viability')
  }
  return [name,...dps.map(fixed),clears+'/'+repeats,clears?fixed(mean(won.map(v=>v.time))):'—',fixed(mean(tests.map(v=>v.kills))),fixed(mean(tests.map(v=>v.doses))),fixed(mean(tests.map(v=>v.heal))),fixed(mean(tests.map(v=>v.guard)))]
 })
 csv('职业秘境',[['职业','无装秒伤',...regalia.map(v=>v.name+'秒伤'),'初装通关','通关平均秒','平均击败','使用回春丹','有效治疗含丹药及随从','平均吸收'],...results])
}
function party(){
 const rows=[['职业','穿着','治疗队友','替队友挡伤','牵制秒数','两人剩余气血']]
 for(const j of [3,4])for(let set=-1;set<4;set++){
  const tests=series(Math.min(12,samples),s=>aid(j,set,s))
  const value=(k:'heals'|'guards'|'seconds'|'left')=>fixed(mean(tests.map(v=>v[k])))
  rows.push([names[j],regalia[set]?.name||'无装',value('heals'),value('guards'),value('seconds'),value('left')])
  if(write){
   assert.ok(Number(value('guards'))>200,'guard allies')
   if(j===3)assert.ok(Number(value('heals'))>420&&Number(value('heals'))+Number(value('guards'))>1200)
   if(j===4)assert.ok(Number(value('seconds'))>14)
  }
 }
 csv('职业援护',rows)
}
try{
 if(!process.env.WJ_ONLY_PK){party();pve()}
 matrix(false);matrix(true)
}finally{db.close()}
