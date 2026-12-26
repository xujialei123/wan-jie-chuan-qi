const {chromium}=require('playwright-core')
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),esbuild=require('esbuild')
const make=esbuild.buildSync({stdin:{contents:`
import {Store} from './tests/storage'
import {network} from './server/net'
import {Hub} from './server/hub'
export function create(){
 const db=new Store(':memory:'),hub=new Hub(db),server=network(hub,'127.0.0.1',0,'public')
 return {hub,db,server}
}
`,resolveDir:process.cwd()},bundle:true,format:'cjs',target:'node22',platform:'node',write:false,nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean)})
const test={exports:{}};new Function('exports','require','module',make.outputFiles[0].text)(test.exports,require,test)
const {hub,db,server}=test.exports.create()
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(v=>fs.existsSync(v))
const wait=ms=>new Promise(r=>setTimeout(r,ms))
let b,base
const errors=[]
async function until(cond,ms=5500){
 const t=Date.now()
 while(Date.now()-t<ms){if(await cond())return;await wait(40)}
 throw Error('timeout '+String(cond))
}
async function client(mobile=false){
 const v=mobile?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1280,height:720}}
 const ctx=await b.newContext(v),p=await ctx.newPage()
 p.on('pageerror',e=>{errors.push(e);console.error(e)})
 p.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url())})
 const controls=()=>p.evaluate(()=>JSON.parse(document.querySelector('canvas').dataset.controls||'[]'))
 const scene=()=>p.evaluate(()=>JSON.parse(document.querySelector('canvas').dataset.scene||'{}'))
 async function point(name){
  let row
  try{await until(async()=>!!(row=(await controls()).find(z=>z[0]===name)))}
  catch(e){console.error(name,'不可见',await scene(),(await controls()).map(z=>z[0]));throw e}
  return row.slice(1)
 }
 async function tap(name){
  const [x,y]=await point(name)
  if(mobile)await p.touchscreen.tap(x,y)
  else await p.mouse.click(x,y)
  // Canvas hit regions are rebuilt by the next render. Wait for that paint even on slower drivers.
  await Promise.all([wait(92),p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(true))))])
 }
 async function type(name,value){
  await tap(name)
  const field=p.locator('#field')
  await field.fill(String(value),{timeout:2200});await p.locator('[type=submit]').click({timeout:1800})
  await wait(110)
 }
 async function shot(name){
  await wait(220);await p.screenshot({path:'验证/'+name+'.jpg',quality:92,timeout:6000})
 }
 async function create(job,name){
  await tap(job);await type('角色名',name);await tap('创 建 角 色')
  await until(async()=>(await scene()).name===name)
  await wait(300)
  return (await scene()).id
 }
 await p.goto(base+'/?qa=1');await point('角色名')
 return {ctx,p,controls,scene,point,tap,type,shot,create}
}
async function run(){
 fs.mkdirSync('验证',{recursive:true})
 base=await server.start()
 b=await chromium.launch({executablePath:exe,headless:true,args:['--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']})
 const a=await client(),z=await client(true)
 const mode=process.argv[2]
 if(mode){
  assert.match(mode,/^[a-z0-9-]+$/)
  await require('./ui-'+mode+'.cjs')({a,z,db,hub,base,client,until,wait,assert,errors})
  assert.deepEqual(errors,[])
  return
 }
 await a.shot('01-剑修建角')
 await z.tap('灵医');await z.shot('02-灵医横屏')
 const x=await a.create('剑修','白云渡'),y=await z.create('灵医','花映雪')
 await until(async()=>(await a.scene()).players===2)
 assert.equal(db.profile(x).job,0);assert.equal(db.profile(y).job,3)
 await a.shot('03-桃溪村');await z.shot('04-桃溪横屏')
 const before=hub.online.get(x).x
 await a.p.mouse.click(876,482)
 await until(()=>hub.online.get(x).x>before+120)
 await a.p.reload()
 await a.point('进 入 万 界');await a.shot('05-角色重登')
 await a.tap('进 入 万 界');await until(async()=>(await a.scene()).id===x)
 assert.equal(hub.online.size,2)
 console.log('建角、触屏、同城移动、刷新重进通过')
 await a.tap('包裹');await a.tap('物品·月白草');await a.tap('＋')
 await a.shot('06-包裹叠放')
 await a.tap('存入仓库');await until(()=>db.profile(x).bank.herb===2)
 await a.tap('仓库');await a.tap('物品·月白草');await a.tap('＋');await a.tap('取回包裹')
 await until(()=>db.profile(x).bag.herb===6)
 await a.tap('包裹');await a.tap('物品·玄铁');await a.tap('上锁');await a.tap('解锁')
 await a.tap('关闭')
 await z.tap('包裹');await z.tap('身上·武器');await z.shot('07-对比装备')
 await z.tap('卸下');await z.tap('物品·折风刃');await z.tap('穿戴');await z.tap('关闭')
 assert.ok(db.profile(y).equipped[0]);assert.equal(db.profile(y).counts.equip,1)
 console.log('包裹、仓库、触屏穿脱通过')
 for(const client of [a,z]){await client.tap('任务');if(client===a)await client.shot('08-桃溪启程');await client.tap('领取奖励');await client.tap('关闭')}
 assert.equal(db.profile(x).gold,38)
 await a.tap('百草堂');await a.tap('买入  ·  5 灵石');await a.tap('关闭')
 assert.equal(db.profile(x).bag.pot,9)
 await a.tap('器坊');await a.tap('选择·回春丹');await a.shot('09-器坊');await a.tap('确认合成');await a.tap('关闭')
 assert.equal(db.profile(x).gold,30);assert.equal(db.profile(x).bag.pot,12)
 await a.tap('修炼');await a.shot('10-修炼');await a.tap('选择灵根');await a.tap('木灵根');await a.tap('关闭')
 assert.equal(db.profile(x).focus,2)
 console.log('任务领奖、购物、合成、灵根通过')
 await a.tap('聊天');await a.type('点此输入消息','一起去归羽台吗？');await z.tap('聊天')
 await z.point('玩家·白云渡');await z.tap('收到');await z.shot('11-聊天');await z.tap('关闭');await a.tap('关闭')
 await a.tap('组队');await a.tap('玩家·花映雪');await a.tap('添加好友');await z.tap('接受')
 await a.point('解除好友');await a.shot('12-在线好友');await a.tap('当面交易');await z.tap('接受')
 await a.type('放入·月白草',2);await z.type('放入·玄铁',2);await z.type('放入灵石',2)
 await until(()=>hub.online.get(x).deal?.rev===3)
 await a.tap('锁定报价');await z.tap('锁定报价');await z.shot('13-核对报价')
 for(const user of [z,a]){await user.tap('确认成交');await user.tap('确认成交')}
 await until(()=>!hub.online.get(x).deal)
 assert.equal(db.profile(x).bag.ore,5);assert.equal(db.profile(y).bag.herb,8);assert.equal(db.profile(x).gold,32)
 await a.tap('集市');await a.tap('我要寄售');await a.tap('摊位·玄铁')
 await a.type('填写整单价格',9);await a.tap('确认上架');await a.tap('上架')
 await z.tap('集市');await z.tap('摊位·玄铁');await z.shot('14-集市');await z.tap('购买整单');await z.tap('买下')
 await a.tap('关闭');await z.tap('关闭')
 await until(()=>db.profile(x).gold===41)
 assert.equal(db.profile(y).gold,27)
 await a.tap('包裹');await a.tap('明细');await a.shot('15-交易账簿');await a.tap('关闭')
 console.log('世界聊天、好友申请、双端确认交易、寄售与账簿通过')
 await a.tap('设置');await a.tap('自动拾取');await a.tap('高级起')
 await a.shot('16-拾取设置');assert.equal(db.profile(x).prefs.quality,2)
 await a.tap('一键拾取');await a.tap('我的角色');await a.tap('生成接入码');await a.tap('生成')
 const code=Array.from(hub.codes.keys())[0];assert.match(code,/^\d{8}$/)
 const third=await client();await third.type('接入码',code);await third.point('白云渡')
 assert.equal(hub.codes.size,0);await third.ctx.close();await a.tap('关闭')
 await a.tap('宗门');await a.type('创建宗门','长风盟');await a.point('招募门人')
 await z.tap('宗门');await z.tap('加入');await z.tap('加入宗门');await z.tap('关闭')
 await a.tap('门人');await a.shot('17-宗门');await a.tap('关闭')
 assert.equal(hub.online.get(x).guild.n,2)
 await z.tap('风云榜');await z.tap('宗门榜');await z.tap('关闭')
 await a.tap('组队');await a.tap('玩家·花映雪');await a.tap('邀请组队')
 await z.tap('接受');await a.tap('队伍秘境');await a.tap('悬潮宫');await a.shot('18-悬潮宫')
 await a.tap('归羽台');await z.tap('准备');await a.shot('19-同队试炼');await a.tap('带队启程')
 await until(async()=>(await z.scene()).room==='trial')
 assert.equal(hub.online.get(x).room,hub.online.get(y).room)
 console.log('跨设备接入、拾取设置、创建宗门、招募、准备、双人入场通过')
 const r=hub.online.get(x).room,hero=r.players.get(x),med=r.players.get(y)
 await a.shot('20-归羽同游');await z.shot('21-战斗横屏')
 await until(()=>r.countdown<=0)
 const pos=hero.x
 await a.p.keyboard.down('d');await wait(290);await a.p.keyboard.up('d')
 await until(()=>hero.x>pos+24)
 await a.tap('穿云');await z.tap('莲华')
 await until(()=>hero.shield>0)
 await a.shot('22-队伍护盾');await a.tap('断岳');await z.tap('莲针')
 await until(()=>r.kills>=1)
 assert.equal(hero.profile.counts.kills,med.profile.counts.kills)
 // Position the isolated test party for a stable chest and boss scene. No fixture API exists on the game server.
 r.mobs.forEach(m=>{m.x=600;m.y=1100;m.cd=100});Object.assign(hero,{x:1524,y:452});Object.assign(med,{x:1392,y:650})
 await a.tap('开匣');await wait(550);await a.shot('23-遗匣掉落')
 await a.tap('拾取·断岳戒');await until(()=>db.profile(x).bag['g.10.1.-1.0']===1)
 await a.tap('一键拾取');await until(()=>db.profile(x).gold>=56)
 await a.tap('包裹');await a.tap('物品·断岳戒');await a.shot('24-装备对比');await a.tap('关闭')
 r.phase=2;r.spawn();r.next=0
 const boss=r.mobs[0];Object.assign(boss,{x:447,y:790});Object.assign(hero,{x:928,y:790});Object.assign(med,{x:1100,y:838})
 await until(()=>boss.cast?.kind==='rush')
 await a.shot('25-冲锋预警')
 await until(()=>boss.breakTime>0);await z.shot('26-撞柱硬直')
 boss.hp=1
 // The pillar stops both charges and direct spells. Attack the exposed side.
 Object.assign(med,{x:619,y:1060})
 await z.tap('莲针')
 await until(()=>r.ended,10000)
 await a.shot('27-首领掉落')
 await a.point('收取战利品');await a.shot('28-同队结算')
 await a.tap('收取战利品');await until(()=>db.profile(x).bag.feather>=1)
 await a.tap('返回城镇');await z.tap('返回城镇')
 await until(()=>hub.rooms.size===0)
 assert.ok(db.profile(y).mail.feather>0)
 await z.tap('驿站');await z.shot('29-驿站');await z.tap('一键收取');await z.tap('关闭')
 assert.equal(db.profile(y).bag.feather,1)
 await a.tap('包裹');await a.tap('明细');await a.tap('关闭')
 console.log('真实双端移动、莲华护盾、击杀和拾取通过，定点宝匣、首领、结算和邮件场景通过')
 assert.deepEqual(errors,[])
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(b)await b.close();await server.close();db.close()})
