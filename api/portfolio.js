const {createHmac} = require('node:crypto')
const env = process.env
const sections = ['project','skill','certificate','resume','headline']
const send = (res,status,data) => res.status(status).json(data)
async function request(url,options={}) {
  const response = await fetch(url,{...options,signal:AbortSignal.timeout(6000)})
  if(!response.ok) throw Error('Service unavailable')
  return response.status===204 ? null : response.json()
}
function db(path,method='GET',body) {
  return request(env.SUPABASE_URL+'/rest/v1/'+path,{
    method,headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type':'application/json',Prefer:'return=representation'},
    body:JSON.stringify(body)
  })
}
async function authorized(header) {
  if(!env.ADMIN_ID || !/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(header||'')) return false
  try {
    const user = await request(env.SUPABASE_URL+'/auth/v1/user',{
      headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:header}
    })
    const claims = JSON.parse(Buffer.from(header.split('.')[1],'base64url'))
    return user.id===env.ADMIN_ID && claims.sub===user.id && claims.aal==='aal2' && claims.exp>Date.now()/1000
  } catch { return false }
}
function valid({name,email,subject,message}) {
  return [[name,2,50],[email,3,254],[subject,3,100],[message,10,1000]].every(
    ([v,min,max])=>typeof v==='string' && v.trim().length>=min && v.length<=max
  ) && !/[\r\n\0]/.test(name+email+subject) && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)
}
async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  const {action} = req.query
  const post = req.method==='POST'
  const b = req.body || {}
  if(!post && req.method!=='GET') return send(res,405,{})
  if(post && (!env.SITE_ORIGIN || req.headers.origin!==env.SITE_ORIGIN ||
      !/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))) return send(res,403,{})
  if(!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return send(res,503,{})
  try {
    if(!post && action==='config') return send(res,200,{
      url:env.SUPABASE_URL,key:env.SUPABASE_ANON_KEY,sitekey:env.TURNSTILE_SITE_KEY
    })
    if(!post && action==='content') return send(res,200,await db('portfolio_items?order=updated_at.desc'))
    if(post && action==='contact') {
      if(!valid(b)) return send(res,400,{})
      if(!env.RATE_SECRET || !env.TURNSTILE_SECRET) return send(res,503,{})
      const ip = env.VERCEL ? req.headers['x-vercel-forwarded-for'] : req.socket.remoteAddress
      if(!ip) return send(res,503,{})
      const fingerprint = createHmac('sha256',env.RATE_SECRET).update(ip).digest('hex')
      if(!await db('rpc/portfolio_limit','POST',{fingerprint})) return send(res,429,{})
      if(typeof b.challenge!=='string' || !b.challenge || b.challenge.length>2048) return send(res,403,{})
      const check = await request('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
        method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:b.challenge})
      })
      if(!check.success || check.hostname!==new URL(env.SITE_ORIGIN).hostname) return send(res,403,{})
      const {name,email,subject,message} = b
      const [saved] = await db('portfolio_messages','POST',{name,email,subject,message})
      if(!saved.id) throw Error()
      if(env.RESEND_API_KEY && env.MAIL_FROM && env.MAIL_TO) {
        try {
          await request('https://api.resend.com/emails',{method:'POST',
            headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
            body:JSON.stringify({from:env.MAIL_FROM,to:[env.MAIL_TO],subject:'Portfolio: '+subject,
              text:name+' <'+email+'>\n\n'+message})})
        } catch { console.warn('Notification failed for message',saved.id) }
      }
      return send(res,201,{saved:true})
    }
    if(action!=='admin' && action!=='resume') return send(res,404,{})
    if(!await authorized(req.headers.authorization)) return send(res,401,{})
    if(action==='resume'){
      if(!post || typeof b.pdf!=='string' || b.pdf.length>2800000) return send(res,400,{})
      const pdf=Buffer.from(b.pdf,'base64')
      if(pdf.length>2097152 || pdf.subarray(0,5).toString()!=='%PDF-') return send(res,400,{})
      const path='portfolio-resumes/'+require('node:crypto').randomUUID()+'.pdf'
      await request(env.SUPABASE_URL+'/storage/v1/object/'+path,{
        method:'POST',body:pdf,headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/pdf'}
      })
      return send(res,201,await db('portfolio_items','POST',{kind:'resume',title:'Resume',detail:'',
        url:env.SUPABASE_URL+'/storage/v1/object/public/'+path}))
    }
    if(!post) return send(res,200,await db('portfolio_messages?order=created_at.desc&limit=100'))
    const {id,kind,title,detail,url} = b
    if(id!==undefined && !/^[0-9a-f-]{36}$/.test(id)) return send(res,400,{})
    const target='portfolio_items'+(id?'?id=eq.'+id:'')
    if(b.remove && id) return send(res,200,await db(target,'DELETE'))
    if(!sections.includes(kind) || typeof title!=='string' || !title.trim() || title.length>120 ||
      typeof detail!=='string' || detail.length>3000 || typeof url!=='string' || url.length>1000 ||
      ((url || kind==='resume') && !/^https:\/\/[a-z0-9]/i.test(url))) return send(res,400,{})
    return send(res,200,await db(target,id?'PATCH':'POST',{kind,title,detail,url,updated_at:new Date()}))
  } catch { return send(res,503,{}) }
}
module.exports=handler
