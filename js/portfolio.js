(() => {
  const main=document.querySelector('main')
  const page=location.pathname.split('/').pop().replace('.html','')||'index'
  function node(tag,text){
    const n=document.createElement(tag)
    if(text) n.textContent=text
    return n
  }
  function section(title){
    const s=node('section')
    s.className='deck'
    s.append(node('h2',title))
    const grid=node('div')
    grid.className='tiles'
    s.append(grid)
    main.append(s)
    return grid
  }
  function card(grid,title,detail,url){
    const article=node('article')
    article.append(node('strong',title),node('p',detail))
    if(url && /^https:\/\//i.test(url)){
      const link=node('a','View details ↗')
      link.href=url
      article.append(link)
    }
    grid.append(article)
  }
  fetch('/api/portfolio?action=content').then(r=>r.json()).then(items=>{
    const resume=items.find(i=>i.kind==='resume')
    if(resume && /^https:\/\//i.test(resume.url)) document.querySelectorAll('a[download]').forEach(a=>a.href=resume.url)
    const headline=items.find(i=>i.kind==='headline')
    if(headline && page==='index') document.querySelector('.hero-description').textContent=headline.title
    const kind={projects:'project',skills:'skill',journey:'certificate'}[page]
    const rows=items.filter(i=>i.kind===kind)
    if(rows.length){
      const grid=section({project:'More projects',skill:'Additional skills',certificate:'Credentials'}[kind])
      rows.forEach(i=>card(grid,i.title,i.detail,i.url))
    }
  }).catch(()=>{})
  if(page==='projects'){
    const grid=section('GitHub activity')
    const summary=node('p','Loading public repositories…')
    grid.before(summary)
    const profile=node('a','Open my GitHub profile ↗')
    profile.href='https://github.com/FaheemAkbar12'
    grid.after(profile)
    fetch('/api/github').then(r=>r.json()).then(data=>{
      if(!data.recent)throw Error()
      summary.textContent=data.total+' public repositories · '+data.stars+' stars · '+data.followers+' followers'
      grid.before(node('p','Primary languages by repository · '+data.languages.map(([lang,n])=>lang+' '+n).join(' / ')))
      if(Object.keys(data.activity).length){
        const chart=node('div')
        chart.className='activity'
        grid.before(node('p','Last 12 weeks · recent public events only (up to 100). Brighter squares indicate more activity.'),chart)
        for(let i=83;i>=0;i--){
          const date=new Date(Date.now()-i*86400000).toISOString().slice(0,10)
          const count=data.activity[date]||0
          const day=node('i')
          day.dataset.n=Math.min(count,2)
          day.title=date+' · '+count+' events'
          day.setAttribute('aria-label',day.title)
          chart.append(day)
        }
      }
      for(const push of data.pushes){
        const link=node('a',push.repo+' · '+push.hash.slice(0,7)+' · '+push.date+' ↗')
        link.href='https://github.com/'+push.repo+'/commit/'+push.hash
        grid.before(link,node('br'))
      }
      for(const repo of data.recent)card(grid,repo.name,(repo.language||'Repository')+' · '+repo.date,repo.url)
    }).catch(()=>{summary.textContent='Live statistics are temporarily unavailable.'})
  }
  if(page!=='index') return
  const guide=section('Ask about my work')
  const form=node('form'),input=node('input'),answer=node('p'),button=node('button','Ask')
  input.placeholder='What AI projects has Faheem built?'
  input.setAttribute('aria-label','Portfolio question')
  input.required=true
  input.maxLength=240
  answer.setAttribute('aria-live','polite')
  form.append(input,button,answer)
  guide.append(form)
  const facts=[
    'AI projects include SahulatAI for multilingual civic help, UstadAI for education and a legal research assistant. See Projects for source code.',
    'Faheem works on full-stack web applications, Flutter, Python, security and data science. See Skills for more.',
    'Contact Faheem at faheemakbar.cs@gmail.com. His resume is available from the navigation bar.'
  ]
  facts.push('Faheem studies Computer Science at Sukkur IBA University, where he is a SEEF Merit Scholar. His certificates cover Python, statistics, generative AI, IT and security.',
  'SahulatAI supports Urdu, Sindhi and English. UstadAI turns lectures into quizzes. The legal assistant uses Python, Flask and retrieval-augmented generation.',
  'RentItOut and TravelBuddy use React, Node.js, Socket.io and MongoDB. The SQL compiler illustrates seven stages of query processing.')
  const history=node('div')
  form.before(history)
  form.after(node('p','Uses an available on-device model or a local portfolio guide. Questions stay in this tab.'))
  const topics=[/projects?|built|apps?/i,/skills?|stack|language|experience/i,/contact|email|resume|hire|cv/i,/education|university|certificates?|study|degree/i,/sahulat|ustad|legal|\bai\b/i,/rent|travel|compiler|sql/i]
  let previous=''
  form.onsubmit=async e=>{
    e.preventDefault()
    const q=input.value.trim()
    if(!q)return
    if(answer.textContent)history.append(node('p',answer.textContent))
    history.append(node('strong',q))
    while(history.childElementCount>7)history.firstChild.remove()
    input.value=''
    button.disabled=true
    answer.textContent='Looking up portfolio details…'
    let session
    try {
      if(!window.LanguageModel || await LanguageModel.availability()!=='available') throw Error()
      session=await LanguageModel.create()
      answer.textContent='On-device AI · '+await session.prompt('Answer only from these portfolio facts. Say when unknown. '+facts.join(' ')+' Previous topic: '+previous+' Question: '+q)
    } catch {
      const matches=facts.filter((_,i)=>topics[i].test(q))
      answer.textContent=matches.join(' ')||(/more|also|which/i.test(q)&&previous?previous:'Ask about projects, education, skills or how to reach Faheem.')
    } finally {previous=answer.textContent.slice(0,450);session?.destroy();button.disabled=false}
  }
})()
