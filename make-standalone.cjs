// All game code and media travel inside one HTML document. The loader uses
// browser-native gzip decompression; it never fetches a URL, even on file://.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const source=path.join(__dirname,'dist');
const file=p=>fs.readFileSync(path.join(source,p)),read=p=>file(p).toString('utf8');
const mime={webp:'image/webp',mp3:'audio/mpeg',svg:'image/svg+xml',ttf:'font/ttf',wav:'audio/wav'};
const resource=p=>'data:'+mime[p.split('.').at(-1)]+';base64,'+file(p).toString('base64');
const graphics=/\bart\/[\w./-]+\.(?:webp|ttf|mp3|wav)\b/g;
function bundle(){
  let html=read('index.html');
  const js=[],urls={};
  html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,p)=>'<style>'+read(p)+'</style>');
  html=html.replace('href="favicon.svg"',()=>'href="'+resource('favicon.svg')+'"');
  html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,p)=>{
    const src=read(p);
    for(const [url] of src.matchAll(graphics))urls[url]??=resource(url);
    js.push([p,src]);return '';
  });
  html=html.replace(graphics,p=>resource(p));
  const gzip=zlib.gzipSync(JSON.stringify(js),{level:9}).toString('base64');
  const legal='<!-- Three.js license\n'+read('vendor/THREE-LICENSE.txt')+'\nMa Shan Zheng\n'+read('art/OFL.txt')+'\n-->';
  const packed='<script type="application/octet-stream" id="baiyu-gzip">'+gzip+'</script>\n'+
    '<script type="application/json" id="baiyu-media">'+JSON.stringify(urls)+'</script>\n'+
    '<script>('+bootstrap.toString()+')();</script>';
  html=html.replace('<head>',()=>'<head>\n'+legal).replace('</body>',()=>packed+'\n</body>');
  if(Buffer.byteLength(html)>8_000_000)throw Error('File too large: '+Buffer.byteLength(html));
  return html;
}
async function bootstrap(){
  const byId=k=>document.getElementById(k), archive=byId('baiyu-gzip'), bank=byId('baiyu-media');
  try{
    const binary=atob(archive.textContent);
    const buffer=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)buffer[i]=binary.charCodeAt(i);
    const queue=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
    const assets=JSON.parse(bank.textContent);
    archive.remove();bank.remove();
    const scripts=await new Response(queue).json();
    for(const [name,code] of scripts){
      const tag=document.createElement('script');
      tag.textContent=code.replace(/\bart\/[\w./-]+\.(?:webp|ttf|mp3|wav)\b/g,key=>assets[key])+'\n//# sourceURL='+name;
      document.body.appendChild(tag);
      tag.remove();
    }
  }catch(error){
    const note=byId('fallback');
    note.querySelector('p').textContent='离线卷册未能展开。请使用支持 WebGL 和压缩流的新版 Edge 或 Chrome，或重新复制完整文件。';
    document.body.classList.remove('awakening');note.hidden=false;
    console.error(error);
  }
}
module.exports={bundle};
if(require.main===module){
  const html=bundle();
  // Pages serves index.html at the project root. Keep the named download identical.
  for(const name of ['index.html','白玉京.html']){
    fs.writeFileSync(path.join(__dirname,name),html);
    console.log(name,Buffer.byteLength(html),'bytes');
  }
}
