const fs=require('node:fs')
fs.mkdirSync('public',{recursive:true})
for (const file of ['assets','css','js','index.html','admin.html','contact.html','skills.html','projects.html','journey.html','flag.html','robots.txt','sitemap.xml','manifest.json','.well-known']) {
  fs.cpSync(file,'public/'+file,{recursive:true,filter:path=>!path.endsWith('.md')})
}
