// Public data only. Cache shared responses to limit upstream traffic.
module.exports=async function github(req,res){
  if(req.method!=='GET')return res.status(405).end()
  const root='https://api.github.com/users/FaheemAkbar12'
  async function read(path){
    const r=await fetch(root+path,{signal:AbortSignal.timeout(5500),headers:{'User-Agent':'Faheem-Portfolio'}})
    if(!r.ok)throw Error()
    return r.json()
  }
  try{
    const [profile,repos,events]=await Promise.all([read(''),read('/repos?sort=pushed&per_page=100'),read('/events/public?per_page=100').catch(()=>[])])
    const counts={},activity={}
    let stars=0
    for(const repo of repos){
      stars+=repo.stargazers_count
      if(repo.language)counts[repo.language]=(counts[repo.language]||0)+1
    }
    const pushes=[]
    for(const event of events){
      const date=event.created_at.slice(0,10)
      activity[date]=(activity[date]||0)+1
      if(event.type==='PushEvent' && event.payload?.head && pushes.length<3){
        pushes.push({repo:event.repo.name,date,hash:event.payload.head})
      }
    }
    res.setHeader('Cache-Control','public, s-maxage=1800, stale-while-revalidate=3600')
    return res.json({followers:profile.followers,total:profile.public_repos,stars,activity,pushes,
      languages:Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5),
      recent:repos.slice(0,6).map(r=>({name:r.name,url:r.html_url,language:r.language,date:r.pushed_at.slice(0,10)}))})
  }catch{return res.status(503).json({})}
}
