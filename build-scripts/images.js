const sharp=require('sharp')
const fs=require('node:fs')
async function optimize(){
  for(const dir of ['profile','projects']){
    const folder='public/assets/images/'+dir+'/'
    for(const file of fs.readdirSync(folder)){
      if(!/\.(jpg|png)$/i.test(file))continue
      const size=dir==='projects'?900:file==='logo.png'?240:640
      await sharp(folder+file).rotate().resize({width:size,withoutEnlargement:true}).webp({quality:85}).toFile(folder+file.replace(/\.[^.]+$/,'.webp'))
    }
  }
}
optimize().catch(error=>{console.error(error);process.exitCode=1})
