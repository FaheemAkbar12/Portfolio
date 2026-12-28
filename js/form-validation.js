(() => {
  const form=document.getElementById('contactForm')
  const button=document.getElementById('submitBtn')
  const status=document.getElementById('formMessage')
  const endpoint='/api/portfolio?action='
  function show(text) {
    status.textContent=text
    status.style.display='block'
    status.style.opacity='1'
  }
  let useEmail=false
  function unavailable(){
    useEmail=true
    button.disabled=false
    button.textContent='Open email app ↗'
    show('Review and send your draft in your email app, or email faheemakbar.cs@gmail.com directly.')
  }
  let challenge='',widget,busy=false
  fetch(endpoint+'config').then(r=>r.json()).then(({sitekey})=>{
    if(!sitekey) throw Error()
    const script=document.createElement('script')
    script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.onerror=unavailable
    script.onload=()=>{
      widget=turnstile.render('#challenge',{sitekey,callback:value=>{
        challenge=value
        button.disabled=busy
      },'expired-callback':()=>{challenge='';button.disabled=!useEmail},'error-callback':unavailable})
    }
    document.head.append(script)
  }).catch(unavailable)
  form.addEventListener('submit',async e=>{
    e.preventDefault()
    if(useEmail && !busy){
      const data=new FormData(form)
      const body=data.get('message')+'\n\n'+data.get('name')+'\n'+data.get('email')
      location.href='mailto:faheemakbar.cs@gmail.com?subject='+encodeURIComponent(data.get('subject'))+'&body='+encodeURIComponent(body)
      return
    }
    if(busy || !challenge || !form.reportValidity()) return
    busy=button.disabled=true
    show('Sending…')
    try {
      const r=await fetch(endpoint+'contact',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...Object.fromEntries(new FormData(form)),challenge})})
      if(r.status===429) return show('Too many requests. Try again in an hour or use email.')
      if(r.status===400) return show('Please check your email address and message length.')
      if(r.status!==201 || !(await r.json()).saved) throw Error()
      form.reset()
      show('Thank you! Your message was saved in my inbox.')
    } catch { unavailable() }
    finally { busy=false; challenge=''; if(!useEmail) turnstile.reset(widget) }
  })
})()
