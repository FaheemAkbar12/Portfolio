(() => {
  const $=s=>document.querySelector(s)
  const make=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const page=location.pathname.split('/').pop()||'index.html'
  document.querySelectorAll('.nav-link').forEach(a=>{
    if(a.getAttribute('href')===page)a.setAttribute('aria-current','page')
  })
  document.querySelectorAll('.reveal,.slide-in,.fade-in').forEach(el=>el.classList.add('visible'))
  const year=$('#current-year')
  if(year)year.textContent=new Date().getFullYear()
  const role=$('#typed-role')
  if(role && !reduced){
    const words=[role.textContent,'AI & Data Science Enthusiast','Cybersecurity Explorer']
    let i=0
    function type(){
      if(document.hidden){document.addEventListener('visibilitychange',type,{once:true});return}
      const word=words[++i%words.length]
      let j=0
      const timer=setInterval(()=>{
        role.textContent=word.slice(0,++j)
        if(j===word.length){clearInterval(timer);setTimeout(type,3500)}
      },52)
    }
    setTimeout(type,3500)
  }
  const term=$('#hacker-terminal')
  if(term){
    const form=make('form',''), log=make('div','Type help to explore my portfolio.'),input=make('input','')
    input.setAttribute('aria-label','Terminal command')
    input.autocomplete='off'
    input.spellcheck=false
    input.placeholder='help'
    log.setAttribute('role','log')
    form.append(make('span','$'),input,make('button','Run'))
    term.replaceChildren(log,form)
    const cmds={
      help:'whoami · projects · skills · education · github · resume · contact · clear',
      whoami:'Faheem Akbar — full-stack developer and computer science student at Sukkur IBA University.',
      projects:['SahulatAI, UstadAI, Legal AI and more','projects.html'],
      skills:['Python, Flutter, JavaScript, SQL and security','skills.html'],
      education:['Sukkur IBA University · View certificates','#education-achievements'],
      github:['Open GitHub','https://github.com/FaheemAkbar12'],
      resume:['Download my CV','assets/documents/Resume(CV).pdf'],
      contact:['Contact me','contact.html']
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const key=input.value.trim().toLowerCase()
      input.value=''
      input.focus()
      if(key==='clear'){log.replaceChildren();return}
      const result=Object.hasOwn(cmds,key)?cmds[key]:'Unknown command. Try help.'
      if(Array.isArray(result)){
        const a=make('a',result[0]+' ↗')
        a.href=key==='resume'?$('a[download]').href:result[1]
        if(key==='resume')a.download='Faheem-Akbar-Resume.pdf'
        log.replaceChildren(a)
      }else log.textContent=result
    }
  }
  const wrapper=$('.pitp-certificates-wrapper')
  if(wrapper){
    const groups=[wrapper,...document.querySelectorAll('.certificates-wrapper')]
    const filters=make('div','')
    filters.className='neon-filters'
    wrapper.before(filters)
    const modal=make('dialog','')
    modal.className='neon-modal'
    modal.setAttribute('aria-label','Certificate details')
    document.body.append(modal)
    ;['All','DigiSkills','Google & Coursera','DataCamp'].forEach((name,i)=>{
      const b=make('button',name)
      b.setAttribute('aria-pressed',i===0)
      filters.append(b)
      b.onclick=()=>{
        groups.forEach((g,j)=>g.hidden=i!==0 && j!==i-1)
        for(const child of filters.children)child.setAttribute('aria-pressed',child===b)
      }
    })
    document.querySelectorAll('.certificate-card,.pitp-certificate-card').forEach(card=>{
      const b=make('button','Details ↗')
      b.className='cert-details'
      const title=card.querySelector('h4')
      if(!title)return
      title.parentElement.append(b)
      b.onclick=()=>{
        const close=make('button','Close')
        close.onclick=()=>modal.close()
        modal.replaceChildren(make('h2',title.textContent))
        for(const p of card.querySelectorAll('p,.certificate-grade,.pitp-certificate-batch'))modal.append(make('p',p.textContent))
        const verify=card.querySelector('a[href]')
        if(verify)modal.append(verify.cloneNode(true))
        modal.append(close)
        modal.showModal()
      }
    })
  }
  if($('.hero')&&!reduced&&matchMedia('(min-width: 901px)').matches&&!navigator.connection?.saveData){
    const start=()=>{
      const lib=document.createElement('script')
      lib.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js'
      lib.onload=()=>{
        const cubes=document.createElement('script')
        cubes.src='https://cdn.jsdelivr.net/npm/vanta@0.5.24/dist/vanta.cubes.min.js'
        cubes.onload=()=>{
          if(!window.VANTA)return
          try{window.vantaEffect=VANTA.CUBES({el:$('.hero'),color:0x00eaff,backgroundColor:0x0a0f1f,scale:1.4,mouseControls:true})}catch{}
        }
        document.head.append(cubes)
      }
      document.head.append(lib)
    }
    window.addEventListener('load',()=>setTimeout(start,1400),{once:true})
  }
})()
