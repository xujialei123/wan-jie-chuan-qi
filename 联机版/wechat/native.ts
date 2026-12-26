/// <reference types="minigame-api-typings" />
import {Practice} from '../shared/combat/practice.ts'
import type {Runtime,GameSocket,Hand} from '../client/ports.ts'
declare const WJ_ASSETS:Record<string,string>
declare const WJ_ORIGIN:string
declare const WJ_OFFICIAL:boolean
declare const WJ_QA:boolean

// A Mini Game provides no DOM, browser cookie store, EventTarget or WebSocket constructor.
if(!Object.hasOwn)Object.defineProperty(Object,'hasOwn',{value:(q:object,k:string)=>Object.prototype.hasOwnProperty.call(q,k)})
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function<T>(this:T[],i:number){return this[i<0?this.length+i:i]}})
const canvas=wx.createCanvas() as unknown as HTMLCanvasElement
const c=canvas.getContext('2d')!
if(!c.ellipse)c.ellipse=function(x,y,a,b,r,u,v,ccw){
 this.save();this.translate(x,y);this.rotate(r);this.scale(a,b);this.arc(0,0,1,u,v,ccw);this.restore()
}
const mode=WJ_OFFICIAL?'wechat':'test'
const storage='wj:'+mode+':'+WJ_ORIGIN
const bundled=new Map<string,Promise<void>>()
const pending:Array<()=>void>=[]
let requests=0
function next(){
 while(requests<2&&pending.length){requests++;pending.shift()!()}
}
function group(name:string){
 let task=bundled.get(name)
 if(!task){
  task=new Promise<void>((resolve,reject)=>{
   pending.push(()=>{
    const done=()=>{requests--;next()}
    try{wx.loadSubpackage({name,success:()=>resolve(),fail:()=>reject(Error('资源包加载失败')),complete:done})}
    catch(e){done();reject(e)}
   })
   next()
  }).catch(e=>{bundled.delete(name);throw e})
  bundled.set(name,task)
 }
 return task
}
async function resolveAsset(name:string){
 const key=WJ_ASSETS[name]
 if(!key)throw Error('资源未收录 '+name)
 if(key.startsWith('bundles/'))await group(key.split('/')[1])
 return key
}
async function image(id:string){
 const file=await resolveAsset(id+'.webp')
 return new Promise<HTMLImageElement>((resolve,reject)=>{
  const im=wx.createImage()
  im.onload=()=>resolve(im as unknown as HTMLImageElement);im.onerror=reject;im.src=file
 })
}
async function clip(ctx:AudioContext,name:string){
 const filePath=await resolveAsset(name)
 return new Promise<AudioBuffer>((resolve,reject)=>{
  wx.getFileSystemManager().readFile({filePath,success:({data})=>{
   if(typeof data==='string'){reject(Error('声音资源格式错误'));return}
   // WeChat's decoder uses callbacks. Its return value need not be a Promise.
   try{void ctx.decodeAudioData(data,resolve,reject)}catch(e){reject(e)}
  },fail:reject})
 })
}
let editing=0,turn=0
function prompt(title:string,initial:string,max:number,numeric=false){
 const id=editing=++turn
 return new Promise<string|undefined>(resolve=>{
  wx.showModal({title:title.slice(0,30),content:initial,editable:true,
   placeholderText:numeric?'请输入数字':title,confirmColor:'#167c71',
   success:r=>{
    if(editing!==id){resolve(undefined);return}
    editing=0
    const input=String(r.content||'').trim()
    if(r.confirm&&input.length>max){wx.showToast({title:'最多 '+max+' 个字',icon:'none'});resolve(undefined);return}
    resolve(r.confirm?input:undefined)
   },
   fail:()=>{if(editing===id)editing=0;resolve(undefined)}
  })
 })
}
const access=/^https:\/\//.test(WJ_ORIGIN)
const ticket=()=>new Promise<string>((resolve,reject)=>wx.login({timeout:8000,success:r=>resolve(r.code),fail:()=>reject(new Error('微信登录失败，请重新连接'))}))
type Reply={key?:string,error?:string}
function request(key:string,invite:string,code:string){
 return new Promise<Reply>((resolve,reject)=>wx.request<Reply>({
  url:WJ_ORIGIN+'/api/wx/session',method:'POST',data:{mode,invite,code},timeout:9000,
  header:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
  success:r=>{
   if(r.data&&typeof r.data==='object'&&(r.data.key||r.data.error))resolve(r.data)
   else reject(new Error('云津测试服暂未开放'))
  },
  fail:()=>reject(new Error(access?'无法连接测试服，请检查网络及微信合法域名':'未连接到局域网，请检查 Wi-Fi 和服务版本'))
 }))
}
let offered=false,memoryKey=''
async function signIn(){
 let saved=memoryKey
 if(!saved)try{saved=wx.getStorageSync(storage)||''}catch{}
 if(!/^[a-zA-Z0-9_-]{43}$/.test(saved))saved=''
 let invite=''
 if(access&&!saved&&!WJ_OFFICIAL){
  if(!offered){offered=true;throw Error('仅限受邀道友进入，首次连接需输入测试邀请码')}
  invite=(await prompt('输入测试邀请码','',64))||''
  if(!invite)throw Error('尚未输入测试邀请码')
 }
 let reply=await request(saved,invite,WJ_OFFICIAL&&!saved?await ticket():'')
 if(reply.error&&WJ_OFFICIAL&&saved&&/凭据无效/.test(reply.error))reply=await request('','',await ticket())
 if(reply.error&&WJ_OFFICIAL&&/邀请码/.test(reply.error)){
  invite=(await prompt('输入测试邀请码','',64))||''
  if(!invite)throw Error('尚未输入测试邀请码')
  reply=await request('',invite,await ticket())
 }
 if(!reply.key||!/^[a-zA-Z0-9_-]{43}$/.test(reply.key)){
  if(saved&&/邀请码|设备已失效/.test(reply.error||'')){
   memoryKey='';try{wx.removeStorageSync(storage)}catch{}
  }
  throw Error(reply.error||'未能验证测试资格')
 }
 memoryKey=reply.key
 try{wx.setStorageSync(storage,memoryKey)}catch{
  wx.showToast({title:'本机空间不足，离开前请在设置中完成换机绑定',icon:'none',duration:4500})
 }
 return memoryKey
}
function connect(){
 let task:WechatMinigame.SocketTask|undefined,done=false
 const stop=(why?:string)=>{
  if(done)return
  done=true;ws.readyState=3
  try{task?.close({})}catch{}
  ws.onclose?.(why)
 }
 const ws:GameSocket={readyState:0,send(data){
  if(ws.readyState===1)task?.send({data,fail:()=>stop()})
 }}
 void signIn().then(key=>{
  task=wx.connectSocket({url:WJ_ORIGIN.replace(/^http/,'ws')+'/wx-game',header:{Authorization:'Bearer '+key},timeout:10000,
   fail:()=>stop('连接失败，请核对游戏服务及微信 socket 域名'),complete:()=>{}})
  task.onOpen(()=>{if(!done)ws.readyState=1})
  task.onMessage(r=>{if(!done&&typeof r.data==='string')ws.onmessage?.({data:r.data})})
  task.onError(()=>stop(ws.readyState===0?'联机通道不可用，请检查网络连接':undefined))
  task.onClose(()=>stop())
 }).catch(e=>stop(e instanceof Error?e.message:'测试服暂不可用'))
 return ws
}
type FingerEvent={changedTouches:WechatMinigame.Touch[]}
const each=(cb:(t:Hand)=>void)=>(e:FingerEvent)=>{
 for(const t of e.changedTouches)cb({id:t.identifier,x:t.clientX,y:t.clientY})
}
const start=Date.now()
let hidden=false
wx.onShow(()=>{hidden=false})
wx.onHide(()=>{hidden=true})
export const runtime:Runtime={
 canvas,mobile:true,qa:WJ_QA,practice:(job,zone,prefs)=>new Practice(job,zone,prefs),accountLabel:WJ_OFFICIAL?'微信账号':access?'云端测试':'局域网访客',
 size(){
  const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync()
  const {windowWidth:w,windowHeight:h,pixelRatio:dpr}=info
  const safe=info.safeArea,menu=wx.getMenuButtonBoundingClientRect?.()
  const x=Math.ceil(Math.max(safe?.left||0,w-(safe?.right||w),0)),y=Math.max(0,h-(safe?.bottom||h),safe?.top||0)
  const cut=menu&&menu.left>w*.6&&menu.left<w?Math.ceil(w-menu.left+4):0
  // Use the larger of two safe 16:9 spaces, beside the capsule or underneath.
  const pad=Math.max(cut,x)
  const cap=menu&&cut?Math.max(y,menu.bottom+3):y
  const beside=Math.min((w-2*pad)/1280,(h-y*2)/720)
  const below=Math.min((w-2*x)/1280,(h-y-cap)/720)
  if(beside>=below)return {w,h,dpr,x:pad,y,width:w-pad*2,height:h-2*y}
  return {w,h,dpr,x,y:cap,width:w-2*x,height:h-y-cap}
 },
 image,audio:()=>wx.createWebAudioContext?.() as unknown as AudioContext,clip,
 edit(title,initial,max,go,numeric){void prompt(title,initial,max,numeric).then(v=>{if(v!==undefined)go(v)})},
 cancel:()=>{editing=0},typing:()=>editing!==0,
 keyHints:()=>false,
 now:()=>Date.now()-start,hidden:()=>hidden,
 // Only disambiguates operations within an authenticated connection. Never used for a credential.
 nonce:()=>Math.random().toString(36).slice(2,13)+'_'+Math.random().toString(36).slice(2,11),
 down:cb=>wx.onTouchStart(each(cb)),move:cb=>wx.onTouchMove(each(cb)),cursor:()=>{},
 up(cb){wx.onTouchEnd(each(cb));wx.onTouchCancel(each(cb))},
 keys:()=>{},blur:()=>{},visibility(cb){wx.onShow(cb);wx.onHide(cb)},
 resize(cb){
  wx.onWindowResize(cb)
  wx.onDeviceOrientationChange?.(()=>setTimeout(cb,60))
  const {w,h}=runtime.size()
  if(h>w)wx.setDeviceOrientation?.({value:'landscape',success:()=>setTimeout(cb,90),fail:()=>{}})
 },frame:cb=>requestAnimationFrame(cb),
 memory:cb=>wx.onMemoryWarning?.(cb),reload(){
  const failed=()=>wx.showToast({title:'请退出小游戏后重新打开',icon:'none'})
  if(wx.restartMiniProgram)wx.restartMiniProgram({fail:failed})
  else failed()
 },
 connect
}
