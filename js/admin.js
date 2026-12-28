'use strict'
const el = id => document.getElementById(id)
const login = el('login'), verify = el('verify'), edit = el('edit')
let config, token, factor, editing
async function get(url, body, headers={}) {
  const r = await fetch(url,{method:body?'POST':'GET',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)})
  if(!r.ok) throw Error()
  return r.json()
}
function auth(path,body) {
  return get(config.url+'/auth/v1/'+path,body,{apikey:config.key,...(token?{Authorization:'Bearer '+token}:{})})
}
function admin(body) {
  return get('/api/portfolio?action=admin',body,{Authorization:'Bearer '+token})
}
function run(fn) {
  return async e=>{
    e.preventDefault()
    el('status').textContent='Working…'
    try { await fn(); el('status').textContent='' }
    catch { el('status').textContent='Request failed. Check configuration, credentials and MFA enrollment, or reload to sign in again.' }
  }
}
login.onsubmit=run(async()=>{
  config=await get('/api/portfolio?action=config')
  token=null
  const session=await auth('token?grant_type=password',{email:login[0].value,password:login[1].value})
  login.reset()
  token=session.access_token
  factor=session.user.factors.find(f=>f.status==='verified' && f.factor_type==='totp').id
  login.hidden=true
  verify.hidden=false
  verify[0].focus()
})
verify.onsubmit=run(async()=>{
  const path='factors/'+factor
  const challenge=await auth(path+'/challenge',{})
  token=(await auth(path+'/verify',{challenge_id:challenge.id,code:verify[0].value})).access_token
  verify.reset()
  await refresh()
  verify.hidden=true
  el('panel').hidden=false
})
el('logout').onclick=async()=>{
  try {await fetch(config.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+token}})}
  finally {token=null; location.reload()}
}
edit.onreset=()=>{ editing=undefined }
edit.onsubmit=run(async()=>{
  await admin({id:editing,kind:edit[0].value,title:edit[1].value,detail:edit[2].value,url:edit[3].value})
  edit.reset()
  await refresh()
})
async function refresh(){
  const messages=await admin()
  el('inbox').replaceChildren(...messages.map(m=>{
    const card=document.createElement('article')
    card.textContent=[m.created_at,m.name,m.email,m.subject,m.message].join('\n')
    return card
  }))
  const items=await get('/api/portfolio?action=content')
  el('items').replaceChildren(...items.map(item=>{
    const row=document.createElement('article')
    row.textContent=item.kind+' · '+item.title+' '
    const update=document.createElement('button'), remove=document.createElement('button')
    update.textContent='Edit'
    update.onclick=()=>{
      editing=item.id
      ;['kind','title','detail','url'].forEach((k,i)=>edit[i].value=item[k])
      edit[1].focus()
    }
    remove.textContent='Delete'
    remove.onclick=run(async()=>{
      if(confirm('Delete '+item.title+'?')) {
        await admin({id:item.id,remove:true})
        edit.reset()
        await refresh()
      }
    })
    row.append(update,remove)
    return row
  }))
}
el('upload').onsubmit=run(async()=>{
  const file=el('upload')[0].files[0]
  if(file.size>2097152 || file.type!=='application/pdf'){
    alert('Choose a PDF no larger than 2 MiB.')
    return
  }
  const pdf=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onerror=reject
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.readAsDataURL(file)
  })
  await get('/api/portfolio?action=resume',{pdf},{Authorization:'Bearer '+token})
  el('upload').reset()
  await refresh()
})
