import {Store} from '../server/store.ts'
import {Hub} from '../server/hub.ts'
import {guide,Scribe,question} from '../server/guide.ts'
import {residents,localLine,errand} from '../shared/residents.ts'
import assert from 'node:assert/strict'
async function test(){
 const db=new Store(':memory:'),h=new Hub(db),login=db.login('')
 try{
  const log:any[]=[]
  const l=h.open(login.aid,login.key,q=>log.push(q)),p=db.create(login.aid,'隐名小筑',1)
  h.enter(l,p.id)
  const u=l.member!
  assert.equal(residents.length,10)
  assert.throws(()=>question('  '));assert.throws(()=>question({}));assert.throws(()=>question('啊'.repeat(81)))
  assert.throws(()=>guide(h,u,{t:'errand',i:0,act:'accept'},'user:test_one'),/身旁/)
  assert.match(localLine(u.p,0),/桃溪/)
  assert.match(localLine(u.p,0,'hello','背包满了'),/负重/)
  assert.match(localLine(u.p,0,'hello','穷奇怎么躲'),/诱撞/)
  for(const [i,n] of residents.entries()){
   u.x=n.x;u.y=n.y
   const set=(what:string,fn:(v:typeof p)=>void)=>u.setProfile(db.mutate(p.id,'fixture_'+what+'_'+i,'准备',fn))
   const action=(act:string,k:string)=>guide(h,u,{t:'errand',act,i},'user:errand_'+k+'_'+i)
   set('area',v=>{v.counts.place=n.place;if(n.job.key)v.counts[n.job.key]=15})
   action('accept','first');assert.equal(errand(u.p,i).step,1)
   assert.throws(()=>action('accept','other'),/已经接下/)
   if(n.job.key){
    assert.equal(errand(u.p,i).progress,0)
    assert.throws(()=>action('deliver','early'),/达成/)
    set('counter',v=>v.counts[n.job.key]+=n.job.n)
   }else{
    set('items',v=>{Object.assign(v.bag,n.job.pay);v.locked=Object.keys(n.job.pay)})
    assert.throws(()=>action('deliver','locked'))
    set('free',v=>{v.locked=[]})
   }
   assert(errand(u.p,i).ready)
   const xp=u.p.xp
   action('deliver','ok')
   assert.equal(u.p.xp,xp+n.job.xp);assert.equal(errand(u.p,i).step,2)
   assert.equal(localLine(u.p,i),n.job.done)
   assert.throws(()=>action('deliver','again'));assert.equal(u.p.xp,xp+n.job.xp)
  }
  guide(h,u,{t:'askNpc',i:9,text:'你是谁',turn:17},'')
  assert.equal(log.at(-1).text,residents[9].story)
  assert.equal(db.profile(u.id).counts.errands,10)
  let calls=0,body=''
  const fake=new Scribe('dummy-local-test','fixture',async(_,init)=>{
   calls++;body=String(init?.body)
   return Response.json({output:[{type:'reasoning'},{type:'message',content:[{type:'output_text',text:'桃雨又落了。'}]}]})
  })
  const raw='你喜欢桃花吗'
  assert(!(await fake.answer(1,p,0,'接入码给你')).live);assert.equal(calls,0)
  assert((await fake.answer(1,p,0,raw)).live)
  assert(!body.includes(p.name)&&!body.includes('dummy-local-test')&&!body.includes(login.key))
  assert(!JSON.parse(body).store&&JSON.parse(body).input===raw)
  assert(!(await fake.answer(1,p,0,raw)).live);assert.equal(calls,1)
  const fail=new Scribe('dummy-local-test','fixture',async()=>{throw Error('offline')})
  assert(!(await fail.answer(1,p,0,raw)).live)
  const unsafe=new Scribe('dummy-local-test','fixture',async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:'赠物请转账'}]}]}))
  assert(!(await unsafe.answer(1,p,0,raw)).live)
  console.log('PASS 10 NPC commissions: proximity, progress after acceptance, locked items, once, dialogue memory, optional AI stub limits and fallback')
 }finally{db.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
