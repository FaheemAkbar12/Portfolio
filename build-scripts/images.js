const sharp=require('sharp')

async function optimize(){
  for(const dir of ['profile','projects']){
    const folder='public/assets/images/'+dir+'/'
    for(const file of (dir==='profile'?['logo.png','profile_img.jpg']:['RentItOut.png','E-Commerse.png','Internships.png'])){
      if(!/\.(jpg|png)$/i.test(file))continue
      const size=dir==='projects'?900:file==='logo.png'?240:640
      await sharp(folder+file).rotate().resize({width:size,withoutEnlargement:true}).webp({quality:85}).toFile(folder+file.replace(/\.[^.]+$/,'.webp'))
    }
  }
}
optimize().catch(error=>{console.error(error);process.exitCode=1})
