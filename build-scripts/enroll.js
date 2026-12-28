// Run locally once with the admin's credentials. Never deploy this script.
const {SUPABASE_URL,SUPABASE_ANON_KEY,ADMIN_ID,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env
const readline=require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout})
let token
async function post(path,data){
  const r=await fetch(SUPABASE_URL+'/auth/v1/'+path,{method:'POST',
    headers:{apikey:SUPABASE_ANON_KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify(data)})
  if(!r.ok) throw Error('Supabase rejected enrollment')
  return r.json()
}
async function main(){
  if(!ADMIN_ID || !ADMIN_EMAIL || !ADMIN_PASSWORD || !SUPABASE_URL.startsWith('https://')) throw Error()
  const session=await post('token?grant_type=password',{email:ADMIN_EMAIL,password:ADMIN_PASSWORD})
  if(session.user.id!==ADMIN_ID || session.user.factors?.some(f=>f.status==='verified')) throw Error()
  token=session.access_token
  const factor=await post('factors',{factor_type:'totp',friendly_name:'Portfolio '+Date.now()})
  console.log('Enter this private setup key in your authenticator app:',factor.totp.secret)
  const path='factors/'+factor.id
  const code=await readline.question('Six-digit code: ')
  const challenge=await post(path+'/challenge',{})
  await post(path+'/verify',{challenge_id:challenge.id,code:code.trim()})
  console.log('Authenticator verified. Clear the terminal history and close this shell.')
}
main().catch(()=>{console.error('Enrollment failed. Check account, existing factors and configuration.');process.exitCode=1}).finally(()=>readline.close())
