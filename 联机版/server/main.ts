import { networkInterfaces } from 'node:os'
import {mkdirSync,writeFileSync,existsSync,unlinkSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {network,localIp} from './net.ts'
import {Store} from './store.ts'
import {Access} from './access.ts'
import {localTarget} from './postgres.ts'
import {DatabaseSync} from 'node:sqlite'
import {Hub} from './hub.ts'
import {version} from '../shared/protocol.ts'

import {randomUUID} from 'node:crypto'

const ips=Object.entries(networkInterfaces()).flatMap(([name,arr])=>(arr||[]).filter(n=>n.family==='IPv4'&&localIp(n.address)).map(n=>({...n,name})))
const pick=ips.find(i=>i.address===process.env.WJ_HOST)||ips.find(i=>/wlan|wi-?fi|无线/i.test(i.name))||ips.find(i=>!i.internal&&!/virtual|docker|wsl|hyper|vethernet/i.test(i.name))||ips.find(i=>i.internal)
if(!pick||process.env.WJ_HOST&&pick.address!==process.env.WJ_HOST)throw Error('指定的局域网 IP 不在本机')
const base=resolve(__dirname,'..')
const root=resolve(process.env.WJ_DATA||join(base,'data'))
const port=Number(process.env.WJ_PORT||8080)
const host=pick.address
const access=process.env.WJ_PUBLIC_ORIGIN?new Access(process.env.WJ_PUBLIC_ORIGIN,process.env.WJ_INVITE_HASH||'',Number(process.env.WJ_INVITE_LIMIT||64)):undefined
if(access&&(process.env.WJ_DB!=='postgres'||host!=='127.0.0.1'))throw Error('公网模式必须使用本机反向代理和专用 PostgreSQL')
mkdirSync(root,{recursive:true})
// Hold an OS-backed SQLite lock for the entire process. Another launch cannot
// mistake live floor drops for leftovers, even if it uses a different port.
const lease=new DatabaseSync(join(root,'service.lock'))
try{lease.exec("BEGIN EXCLUSIVE")}catch{lease.close();throw Error("该存档目录已有联机服务运行")}
if(process.env.WJ_DB&&!['sqlite','postgres'].includes(process.env.WJ_DB))throw Error('不支持的数据库')
const db=new Store(process.env.WJ_DB==='postgres'?localTarget('wanjie',join(base,'dist/pg.cjs')):join(root,'wanjie.sqlite'))
const hub=new Hub(db)
const server=network(hub,host,port,join(base,'public'),pick.netmask,access)
async function launch(){
 const address=await server.start()
 const channel=randomUUID(),signal=join(root,channel+'.stop')
 writeFileSync(join(root,'status.json'),JSON.stringify({address,pid:process.pid,version,channel}))
 console.log('万界传奇  v'+version+'   '+address+'/')
 console.log(access?'独立测试入口已启用。':'局域网联机版 · 请在同一网络打开以上地址。按 Ctrl+C 正常关闭。')
 let closing=false
 const stop=async()=>{
  if(closing)return;closing=true
  clearInterval(control)
  await server.close();if(db.available)db.rescue();db.close()
  if(existsSync(join(root,'status.json')))unlinkSync(join(root,'status.json'))
  lease.close()
  console.log('已安全停止。')
 }
 const control=setInterval(()=>{
  if(!db.available){console.error('存档连接中断，停止游戏服务');process.exit(1)}
  if(!existsSync(signal))return
  unlinkSync(signal)
  if(!hub.occupied)void stop()
  else console.log('仍有未结交易或房间，继续运行')
 },550)
 process.on('SIGINT',stop);process.on('SIGTERM',stop)
}
launch().catch(e=>{console.error(e.message);db.close();lease.close();process.exitCode=1})
