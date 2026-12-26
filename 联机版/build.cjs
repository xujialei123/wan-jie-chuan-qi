const esbuild=require('esbuild'),fs=require('fs'),path=require('path')
const config={bundle:true,charset:'utf8',logLevel:'info',nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean)}
esbuild.buildSync({...config,platform:'node',target:'node22',format:'cjs',entryPoints:['server/main.ts'],outfile:'dist/serve.cjs'})
if(fs.existsSync('client/main.ts'))esbuild.buildSync({...config,platform:'browser',format:'iife',target:'es2020',minify:true,entryPoints:['client/main.ts'],outfile:'public/play.js'})
fs.copyFileSync(path.join(path.dirname(require.resolve('ws/package.json')),'LICENSE'),'dist/ws-LICENSE.txt')
