const esbuild=require('esbuild'),fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process')
const files=process.argv[2]?[process.argv[2]+'.ts']:fs.readdirSync('tests').filter(f=>f.endsWith('.spec.ts'))
const dir=fs.mkdtempSync(path.join(process.env.TEMP||os.tmpdir(),'wanjie-tests-'))
try{
for(const f of files){
 const out=path.join(dir,f+'.cjs')
 esbuild.buildSync({entryPoints:['tests/'+f],bundle:true,format:'cjs',platform:'node',target:'node22',outfile:out,charset:'utf8',nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean)})
 const rc=cp.spawnSync(process.execPath,['--no-warnings',out],{stdio:'inherit'})
 if(rc.status!==0)process.exitCode=1
 fs.unlinkSync(out)
}
}finally{fs.rmdirSync(dir)}
