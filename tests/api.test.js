const test=require('node:test')
const assert=require('node:assert/strict')
const api=require('../api/portfolio')
const origin='https://portfolio.test'
Object.assign(process.env,{SITE_ORIGIN:origin,SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'test',RATE_SECRET:'test',TURNSTILE_SECRET:'test',ADMIN_ID:'owner',VERCEL:''})
const body={name:'Sam',email:'sam@example.org',subject:'Hello',message:'Test message',challenge:'pass'}
async function call(data=body, action='contact', headers={}) {
 const req={method:data===null?'GET':'POST',query:{action},headers:{origin,'content-type':'application/json',...headers},body:data,socket:{remoteAddress:'127.0.0.1'}}
 const res={setHeader(){},status(code){this.code=code;return this},json(value){return [this.code,value]}}
 return api(req,res)
}
function mock(...values) {
 global.fetch=async()=>{const data=values.shift(); if(!data) throw Error(); return Response.json(data)}
}
test('cross-origin and invalid email rejected',async()=>{
 assert.equal((await call(body,'contact',{origin:'https://other.test'}))[0],403)
 assert.equal((await call({...body,email:'invalid'}))[0],400)
})
test('limits and spam checks',async()=>{
 global.fetch=async()=>Response.json(false)
 assert.equal((await call())[0],429)
 mock(true,{success:false})
 assert.equal((await call())[0],403)
})
test('only acknowledge a persisted message',async()=>{
 const check={success:true,hostname:'portfolio.test'}
 mock(true,check)
 assert.equal((await call())[0],503)
 mock(true,check,[{id:'saved'}])
 assert.deepEqual(await call(),[201,{saved:true}])
})
test('inbox requires verified owner and second factor',async()=>{
 assert.equal((await call(null,'admin'))[0],401)
 for(const [id,aal,code] of [['other','aal2',401],['owner','aal1',401],['owner','aal2',200]]){
   mock({id},[])
   const payload=Buffer.from(JSON.stringify({sub:id,aal,exp:Date.now()/1000+3600})).toString('base64url')
   assert.equal((await call(null,'admin',{authorization:'Bearer a.'+payload+'.b'}))[0],code)
 }
})
test('unauthenticated resume upload denied',async()=>{
 assert.equal((await call({pdf:'fake'},'resume'))[0],401)
})
