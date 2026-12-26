// Private client certificates for a closed beta. No key or invitation is packaged by deploy/package.cjs.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const exe=process.env.OPENSSL||(process.platform==='win32'?'C:/Program Files/Git/usr/bin/openssl.exe':'openssl')
function ssl(args,env,cwd){
 execFileSync(exe,args,{cwd,env:{...process.env,...env},windowsHide:true,stdio:'ignore'})
}
function save(file,content){fs.writeFileSync(file,content,{mode:0o600,flag:'wx'})}
function ensure(folder){
 assert(path.isAbsolute(folder),'Choose an absolute private folder')
 const repo=path.resolve(__dirname,'../..').toLowerCase()
 assert(!(path.resolve(folder).toLowerCase()+path.sep).startsWith(repo+path.sep),'Keep the issuing key outside the source tree')
 fs.mkdirSync(folder,{mode:0o700,recursive:true})
 return folder
}
function init(folder){
 ensure(folder)
 assert.equal(fs.readdirSync(folder).length,0,'Use a new folder for the private beta issuer')
 const password=crypto.randomBytes(28).toString('base64url')
 save(path.join(folder,'issuer.pass'),password)
 ssl(['req','-new','-newkey','rsa:3072','-x509','-days','180','-sha256','-subj','/CN=Wanjie Private Test Client CA',
  '-addext','basicConstraints=critical,CA:TRUE,pathlen:0','-addext','keyUsage=critical,keyCertSign,cRLSign',
  '-passout','env:WJ_ROOT_PASS','-keyout','issuer.key','-out','clients.pem'],{WJ_ROOT_PASS:password},folder)
 fs.chmodSync(path.join(folder,'issuer.key'),0o600)
}
function issue(folder,label,days=30){
 ensure(folder)
 assert.match(label,/^seat-[a-zA-Z0-9_-]{1,28}$/)
 assert.ok(Number.isInteger(days)&&days>0&&days<=90)
 const work=path.join(folder,label)
 fs.mkdirSync(work,{mode:0o700})
 const pass=crypto.randomBytes(18).toString('base64url')
 const opts={WJ_CLIENT_PASS:pass,WJ_ROOT_PASS:fs.readFileSync(path.join(folder,'issuer.pass'),'utf8')}
 save(path.join(work,'credential.pass'),pass)
 save(path.join(work,'extensions'),'basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=clientAuth\n')
 ssl(['req','-new','-newkey','rsa:2048','-sha256','-subj','/CN=Wanjie '+label,
  '-passout','env:WJ_CLIENT_PASS','-keyout','credential.key','-out','client.csr'],opts,work)
 ssl(['x509','-req','-in','client.csr','-CA','../clients.pem','-CAkey','../issuer.key','-passin','env:WJ_ROOT_PASS',
  '-sha256','-extfile','extensions','-set_serial','0x'+crypto.randomBytes(18).toString('hex'),'-days',String(days),'-out','client.crt'],opts,work)
 ssl(['verify','-purpose','sslclient','-CAfile','../clients.pem','client.crt'],{},work)
 // Deliver only the leaf certificate. Clients should never import the private issuing CA.
 ssl(['pkcs12','-export','-in','client.crt','-inkey','credential.key','-name','Wanjie '+label,'-out',label+'.p12',
  '-passin','env:WJ_CLIENT_PASS','-passout','env:WJ_CLIENT_PASS'],opts,work)
 for(const name of ['credential.key',label+'.p12'])fs.chmodSync(path.join(work,name),0o600)
 return {pfxPath:path.join(work,label+'.p12'),passphrase:pass}
}
module.exports={init,issue}
if(require.main===module){
 const [action,folder,label]=process.argv.slice(2)
 if(action==='init')init(folder)
 else if(action==='issue')issue(folder,label)
 else throw Error('Use init <private-folder> or issue <private-folder> seat-01')
 console.log('Private test material created. Do not copy the issuer key to a server or a device.')
}
