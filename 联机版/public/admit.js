'use strict'
const field=document.querySelector('input'),form=document.querySelector('section form')
const output=form.querySelector('output'),submit=form.querySelector('button')
const invite=new URLSearchParams(location.hash.slice(1)).get('invite')
if(location.hash)history.replaceState(null,'',location.pathname+location.search)
document.querySelector('.help').addEventListener('click',()=>document.querySelector('dialog').showModal())
const guest=!!document.querySelector('[data-guest]')
if(guest){
 field.disabled=true
 field.closest('.bar').style.display='none'
 output.textContent='专属邀请 · 请用自己的常用浏览器激活，同一链接仅限一位朋友'
}else if(invite&&invite.length<=64){
 field.value=invite
 output.textContent='已收到邀请，点击进入'
}
form.addEventListener('submit',async e=>{
 e.preventDefault()
 if(submit.disabled)return
 submit.disabled=true
 output.className=''
 output.textContent='正在连接云津…'
 try{
  const response=await fetch('/api/admit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(guest?{guest:true}:{code:field.value.trim()})})
  const result=await response.json()
  if(!response.ok||!result.ok){
   output.textContent=result.error||'暂时无法进入，请稍后再试'
   output.className='error'
   return
  }
  field.value=''
  location.replace('/play')
 }catch{
  output.className='error'
  output.textContent='网络连接中断，请稍后重试'
 }finally{submit.disabled=false}
})
