// Run on updated master artwork only. The desktop build and the game never require sharp.
const fs=require('node:fs'),path=require('node:path');
const sharp=require(process.env.BAIYU_SHARP || 'sharp');
const root=path.join(__dirname,'dist','art');
(async()=>{
  const names=fs.readdirSync(root).filter(n=>/\.(jpg|png)$/.test(n) && n!=='swordsman.jpg');
  let before=0,after=0;
  for(const name of names){
    const image=sharp(path.join(root,name)), meta=await image.metadata();
    const quality=/jade-capital|star-river|luna|pearl-hero|pearl-profile/.test(name)?88:86;
    const {data,info}=await image.webp({quality,effort:6,smartSubsample:true,alphaQuality:100}).toBuffer({resolveWithObject:true});
    if(info.width!==meta.width||info.height!==meta.height||meta.hasAlpha&&info.channels!==4)throw Error('Invalid WebP '+name);
    fs.writeFileSync(path.join(root,name.replace(/\.\w+$/,'.webp')),data);
    before+=fs.statSync(path.join(root,name)).size;after+=data.length;
  }
  console.log({images:names.length,before,after});
})().catch(e=>{console.error(e);process.exitCode=1});
