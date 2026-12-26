// Build an allowlisted server-only transfer from a tested revision.
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
process.chdir(root)
const version=JSON.parse(fs.readFileSync('package.json')).version
const file=process.argv[2]
assert.ok(file&&path.isAbsolute(file)&&file.endsWith('.tgz'),'Choose a new absolute destination outside the project')
assert.ok(!path.resolve(file).toLowerCase().startsWith(path.resolve('..').toLowerCase()+path.sep))
assert.ok(!fs.existsSync(file),'Destination already exists')
const allow=[
 'dist/serve.cjs','dist/pg.cjs','dist/pg-LICENSES.txt','dist/ws-LICENSE.txt',
 'public/play.js','public/index.html','public/admit.html','public/admit.js',
 'deploy/pg-backup.cjs','deploy/wanjie.service','deploy/wanjie-edge.service','deploy/Caddyfile','deploy/closed-http.conf','deploy/prepare.sh','deploy/activate.sh'
]
for(const sub of ['art','audio']){
 for(const entry of fs.readdirSync('public/'+sub).sort()){
  assert.match(entry,/^[a-zA-Z0-9_-]+\.(?:webp|wav|mp3|jpg|png)$/)
  allow.push('public/'+sub+'/'+entry)
 }
}
for(const filename of allow){
 const st=fs.lstatSync(filename)
 assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.size>0,filename)
 if(filename.endsWith('.cjs')||filename.endsWith('.js')||filename.endsWith('.html')){
  const text=fs.readFileSync(filename,'utf8')
  assert.ok(!/(-----BEGIN [^\n]*PRIVATE KEY|wx[0-9a-f]{16}\b|\bsk-[a-zA-Z0-9_-]{30,})/.test(text),'Private material blocked')
 }
}
for(const f of ['dist/serve.cjs','public/play.js'])assert.ok(fs.readFileSync(f,'utf8').includes(version),'Version mismatch: rebuild')
const options={windowsHide:true,encoding:'utf8'}
execFileSync('tar',['-czf',file,...allow],options)
const listing=execFileSync('tar',['-tzf',file],options).trim().split(/\r?\n/)
assert.deepEqual(listing,allow)
const sha=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
fs.writeFileSync(file+'.sha256',sha+'  '+path.basename(file)+'\n',{flag:'wx'})
console.log(version,listing.length,'files',fs.statSync(file).size,'bytes',sha)
