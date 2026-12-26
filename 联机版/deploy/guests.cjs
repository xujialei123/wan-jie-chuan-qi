// Offline invitation generator. No server, site name or player information is stored in this source.
const crypto=require('node:crypto'),assert=require('node:assert/strict')
function create(n=12){
 assert.ok(Number.isInteger(n)&&n>=1&&n<=64)
 return Array.from({length:n},(_,i)=>({number:i+1,path:'/j/'+crypto.randomBytes(24).toString('hex'),cookie:crypto.randomBytes(32).toString('base64url')}))
}
function render(seats){
 const rows=seats.filter(a=>!a.revoked)
 assert.ok(rows.length<=64)
 assert.equal(rows.length,new Set(rows.map(a=>a.cookie)).size)
 assert.equal(rows.length,new Set(rows.map(a=>a.path)).size)
 const lines=[]
 rows.forEach(({path,cookie},i)=>{
  assert.match(path,/^\/j\/[a-f0-9]{48}$/)
  assert.match(cookie,/^[A-Za-z0-9_-]{43}$/)
  lines.push('@join'+i+' {','    method GET','    host {$WJ_SITE}','    path '+path,'}',
   'route @join'+i+' {',
   '    header {',
   '        Set-Cookie "__Host-wj_friend='+cookie+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000"',
   '        Referrer-Policy no-referrer',
   '        Cache-Control no-store',
   '        X-Robots-Tag noindex',
   '    }',
   '    redir * /play 303','}')
 })
 if(rows.length)lines.push('@invited header_regexp guest Cookie "(?:^|; *)__Host-wj_friend=('+rows.map(a=>a.cookie).join('|')+')(?:;|$)"',
  'route @invited {','    request_header X-WJ-Seat {re.guest.1}','    vars approved yes','}')
 return lines.join('\n')+'\n'
}
module.exports={create,render}
