const esbuild=require('esbuild'),fs=require('fs'),path=require('path')
const config={bundle:true,charset:'utf8',logLevel:'info',nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean)}
esbuild.buildSync({...config,platform:'node',target:'node22',format:'cjs',entryPoints:['server/main.ts'],outfile:'dist/serve.cjs'})
const worker=esbuild.buildSync({...config,platform:'node',target:'node22',format:'cjs',entryPoints:['server/pg-worker.ts'],outfile:'dist/pg.cjs',metafile:true})
const notices=new Map()
for(const file of Object.keys(worker.metafile.inputs)){
 const root=file.match(/^(.*node_modules\/[^/]+)\//)?.[1]
 if(!root)continue
 const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'))
 if(notices.has(pkg.name))continue
 const source=fs.readdirSync(root).find(f=>/^licen[cs]e(\.md|\.txt)?$/i.test(f))||'README.md'
 const body=fs.readFileSync(path.join(root,source),'utf8').replace(/\r/g,'')
 const license=source==='README.md'?body.split(/## license\s*\n/i).at(-1):body
 if(!license?.match(/permission/i))throw Error('Missing license for '+pkg.name)
 notices.set(pkg.name,[pkg.name+' '+pkg.version,pkg.license,license.trim().replace(/[ \t]+$/gm,'')].join('\n'))
}
fs.writeFileSync('dist/pg-LICENSES.txt',[...notices.values()].sort().join('\n\n')+'\n')
// Stable file revisions let a returning visitor reuse unchanged art across patches.
const revisions={}
for(const folder of ['art','audio']){
 const dir='public/'+folder
 if(fs.existsSync(dir))for(const id of fs.readdirSync(dir)){
  revisions[id]=require('node:crypto').createHash('sha256').update(fs.readFileSync(dir+'/'+id)).digest('hex').slice(0,16)
 }
}
if(fs.existsSync('client/main.ts'))esbuild.buildSync({...config,define:{WJ_REVISIONS:JSON.stringify(revisions)},platform:'browser',format:'iife',target:'es2020',minify:true,entryPoints:['client/main.ts'],outfile:'public/play.js'})
fs.copyFileSync(path.join(path.dirname(require.resolve('ws/package.json')),'LICENSE'),'dist/ws-LICENSE.txt')
