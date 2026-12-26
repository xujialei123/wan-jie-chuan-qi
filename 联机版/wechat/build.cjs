// Mini Game build. There is deliberately no Node or browser adapter in the client bundle.
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),esbuild=require('esbuild')
const base=path.resolve(__dirname,'..')
const standard=path.resolve(base,'../微信联机工程')
const groups={
 main:'bg main team faces icons treasure arts menu ascended title',
 village:'village citizens citizenFaces ready ascendMotion idle locals',
 traverse:'city fort port summit spring atlas witness',
 outside:'path snow shore ember brine wildprops',
 action:'atk casts hero steps units props map tide',
 elite:'sigils spells deep legacyCast legacyStep deities guardians',
 omen:'calamities deepfaces rivals brokenflag ferry duel war omens',
 sets:'basalt firebird moonlotus starstorm',
 sounds:''
}
const write=(file,obj)=>fs.writeFileSync(file,JSON.stringify(obj,null,2)+'\n')
async function build(out,{appid,origin,official=false,qa=false}){
 assert.ok(path.isAbsolute(out))
 assert.ok(/^wx[a-f0-9]{16}$/.test(appid)||appid==='touristappid','请在私有配置中填写微信小游戏 AppID')
 const url=new URL(origin)
 assert.ok(url.origin===origin&&!url.username&&!url.password,'服务地址只接受源地址')
 const lan=/^(127\.0\.0\.1$|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname)
 assert.ok(url.protocol==='http:'&&lan&&!official||url.protocol==='https:'&&/^[a-z0-9.-]+\.[a-z]{2,}$/.test(url.hostname),'联机地址需要 HTTPS 域名或测试用的局域网 HTTP 地址')
 assert.ok(!official||appid!=='touristappid')
 const main=path.join(out,'game.js')
 if(fs.existsSync(main)){
  assert.ok(fs.readFileSync(main,'utf8').startsWith('/* Wanjie Mini Game '),'不能覆盖已有的其他工程')
  const project=JSON.parse(fs.readFileSync(path.join(out,'project.config.json'),'utf8'))
  assert.equal(project.appid,appid,'项目 AppID 与目标不一致')
 }
 fs.mkdirSync(out,{recursive:true})
 const assets={},bytes={},members={},subs=[]
 const game=JSON.parse(fs.readFileSync(path.join(base,'package.json'),'utf8'))
 for(const name of Object.keys(groups)){bytes[name]=0;members[name]=0}
 function save(name,file,content){
  const filename=path.join(out,file)
  fs.mkdirSync(path.dirname(filename),{recursive:true})
  fs.writeFileSync(filename,content)
  bytes[name]+=Buffer.byteLength(content)
  members[name]++
 }
 for(const name of Object.keys(groups).slice(1)){
  const root='bundles/'+name+'/'
  subs.push({name,root})
  save(name,root+'game.js',"'use strict';\n")
 }
 for(const dir of ['art','audio']){
  for(const file of fs.readdirSync(path.join(base,'public',dir)).sort()){
   assert.match(file,/^[\w-]+\.(?:webp|mp3|wav|png|jpg)$/)
   const id=path.parse(file).name
   const pack=dir==='audio'?'sounds':Object.keys(groups).find(k=>groups[k].split(' ').includes(id))
   if(!pack)throw Error('请给新资源分组 '+file)
   const rel=(pack==='main'?'':'bundles/'+pack+'/')+dir+'/'+file
   assert.equal(assets[file],undefined);assets[file]=rel
   save(pack,rel,fs.readFileSync(path.join(base,'public',dir,file)))
  }
 }
 const result=await esbuild.build({
  absWorkingDir:base,entryPoints:['client/main.ts'],format:'iife',platform:'neutral',target:'es2019',bundle:true,
  write:false,minify:true,charset:'utf8',metafile:true,
  define:{WJ_ASSETS:JSON.stringify(assets),WJ_ORIGIN:JSON.stringify(origin),WJ_QA:String(!!qa),WJ_OFFICIAL:String(!!official)},
  plugins:[{name:'wx-ports',setup(builder){
   builder.onResolve({filter:/^\.\/platform\.ts$/},()=>({path:path.resolve(__dirname,'native.ts')}))
  }}]
 })
 const paths=Object.keys(result.metafile.inputs)
 assert(!paths.some(s=>s.startsWith('server/')||s.includes('node_modules')||s==='client/platform.ts'))
 assert(paths.includes('wechat/native.ts'))
 const js=result.outputFiles[0].text
 assert(!/\b(?:window|document|location|crypto|WebSocket|EventTarget|HTMLCanvasElement|fetch|matchMedia|navigator|localStorage)\s*(?:\(|\.)/.test(js),'不兼容的浏览器接口进入了游戏包')
 assert(!/WJ_WX_SECRET|WJ_INVITE_HASH|OPENAI_API_KEY|-----BEGIN .*PRIVATE KEY/.test(js))
 save('main','game.js','/* Wanjie Mini Game '+game.version+' */\n'+js)
 save('main','game.json',JSON.stringify({deviceOrientation:'landscape',desktopDeviceOrientation:'landscape',showStatusBar:false,networkTimeout:{request:10000,connectSocket:10000},subpackages:subs},null,2)+'\n')
 write(path.join(out,'project.config.json'),{description:'万界传奇 · 联机测试',compileType:'game',appid,projectname:'wanjie-online',
  setting:{urlCheck:true,es6:false,postcss:false,minified:false,uploadWithSourceMap:false,compileHotReLoad:false},
  packOptions:{ignore:[],include:[]}})
 const total=Object.values(bytes).reduce((a,b)=>a+b,0)
 assert.ok(bytes.main<4000000&&total<30000000,'超出微信小游戏包体预算')
 if(!qa){
  fs.mkdirSync(path.join(base,'验证'),{recursive:true})
  fs.writeFileSync(path.join(base,'验证','微信包体.csv'),'\uFEFF资源包,文件数,字节数\n'+Object.keys(bytes).map(k=>[k,members[k],bytes[k]].join(',')).join('\n')+'\n合计,'+Object.values(members).reduce((a,b)=>a+b,0)+','+total+'\n')
 }
 return {version:game.version,bytes,total,assets,js}
}
module.exports={build}
if(require.main===module){
 const cfg=process.env.WJ_WX_CONFIG?JSON.parse(fs.readFileSync(process.env.WJ_WX_CONFIG,'utf8').replace(/^\uFEFF/,'')):{}
 const appid=process.env.WJ_WX_APPID||cfg.appid||'touristappid'
 const origin=process.env.WJ_WX_ORIGIN||cfg.origin||'http://127.0.0.1:8080'
 const official=process.env.WJ_WX_LOGIN==='1'
 const out=process.env.WJ_WX_LAN==='1'?path.resolve(base,'../微信局域网工程'):standard
 build(out,{appid,origin,official}).then(({bytes,total,version})=>{
  console.log('Mini Game',version,'main',bytes.main,'total',total,'subpackages',Object.keys(bytes).length-1,official?'wx.login':'testing',appid==='touristappid'?'tourist':'AppID configured')
 }).catch(e=>{console.error(e.message);process.exitCode=1})
}
