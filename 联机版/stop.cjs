const {existsSync,readFileSync,writeFileSync}=require('node:fs')
const {resolve,join}=require('node:path')
const root=resolve(process.env.WJ_DATA||join(__dirname,'data'))
const status=join(root,'status.json')
async function stop(){
 if(!existsSync(status)){console.log('此存档目录没有运行中的服务记录');return}
 const {channel,address}=JSON.parse(readFileSync(status,'utf8'))
 if(!/^[a-f0-9-]{36}$/.test(channel)||!/^http:\/\/(127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+):[0-9]+$/.test(address))throw Error('本地运行记录无效')
 const res=await fetch(address+'/health',{redirect:'error',signal:AbortSignal.timeout(2400)})
 if(!res.ok)throw Error('本地服务无法连接')
 const state=await res.json()
 if(state.active)throw Error('队伍或交易正在进行，请稍后再停服')
 writeFileSync(join(root,channel+'.stop'),'stop')
 for(let i=0;i<60;i++){
  await new Promise(r=>setTimeout(r,150))
  if(!existsSync(status)){console.log('联机版已停止');return}
 }
 throw Error('服务尚未停止，请查看运行窗口')
}
stop().catch(e=>{console.error(e.message);process.exitCode=1})
