// Compare the actual stored bytecode inputs, media and DOM to the authoring files.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f));
const offline=read('白玉京.html');
assert(read('index.html').equals(offline),'The Pages entry differs from the download. Run node make-standalone.cjs.');
const page=offline.toString('utf8');
assert(Buffer.byteLength(page)<8_000_000);
assert(!/<script[^>]+src=|rel="stylesheet"|art\/[\w./-]+\.(png|ttf|wav|jpg|webp|mp3)/.test(page.replace(/<script type="application\/json" id="baiyu-media">[\s\S]+?<\/script>/,'')));
assert(!page.includes('qa-problems')&&!page.includes('127.0.0.1:')&&!page.includes('localhost:'));
assert(page.includes('SIL OPEN FONT LICENSE')&&page.includes('Three.js license'));
const ids=[...page.matchAll(/\sid="([\w-]+)"/g)].map(match=>match[1]);assert.equal(ids.length,new Set(ids).size);
const source=read('dist/index.html').toString('utf8');
const modules=[...source.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
const block=id=>page.split('id="'+id+'">')[1].split('<'+'/script>')[0];
const bytes=block('baiyu-gzip'),bank=block('baiyu-media'),urls=JSON.parse(bank);
const scripts=JSON.parse(zlib.gunzipSync(Buffer.from(bytes,'base64')));
assert.deepEqual(scripts.map(s=>s[0]),modules);
for(const [name,code] of scripts){
  assert.equal(code,read('dist/'+name).toString('utf8'),name);
  new vm.Script(code,{filename:name});
  for(const [url] of code.matchAll(/\bart\/[\w./-]+\.(?:webp|ttf|mp3|wav)\b/g)){
    assert(urls[url],url);assert(Buffer.from(urls[url].split(',')[1],'base64').equals(read('dist/'+url)),url);
  }
}
for(const ext of ['webp','mp3','ttf']){
  const dir=ext==='mp3'?'dist/art/sound/':'dist/art/';
  for(const file of fs.readdirSync(path.join(root,dir)).filter(f=>f.endsWith('.'+ext))){
    const content=read(dir+file);
    assert.equal(page.split(content.toString('base64')).length,2,file);
    if(ext==='webp')assert.equal(content.subarray(8,12).toString(),'WEBP');
  }
}
assert.equal(modules.at(-1),'experience.js');
for(const mod of ['chronicle','dao','cultivation','estate','quests','omen','duel','combat','looking-glass','scrolls','journal','game-ui','experience'])assert(modules.includes(mod+'.js'));
const joined=scripts.map(pair=>pair[1]).join('\n');
for(const phrase of ['五城仙谱','观照身形','踏入仙途','云游观景','baiyujing.cultivation.v2','baiyujing.cultivation.v4','太清丹鼎','灵台清明','心魔侵袭','残月剑魂','九转神霄丹','沉海七日'])assert((source+joined).includes(phrase),phrase);
for(const [file,code] of scripts){
  if(!['experience.js','sword-ui.js','quality.js','walk-ui.js','game-ui.js','journal.js'].includes(file))continue;
  for(const [,id] of code.matchAll(/\$\('([\w-]+)'\)/g))assert(ids.includes(id),file+' '+id);
}
assert(require('../make-standalone.cjs').bundle()===page,'standalone is stale');
const main=page.match(/<script>(\(async function bootstrap[\s\S]*?)<\/script>/)[1];
const fired=[],test={document:{getElementById:id=>({textContent:id==='baiyu-gzip'?bytes:bank,remove(){}}),
  createElement:()=>({remove(){}}),body:{appendChild(t){fired.push(t.textContent)}}},
  atob,Blob,Uint8Array,DecompressionStream,Response};
(async()=>{
  await vm.runInNewContext(main,test);
  assert.equal(fired.length,scripts.length);
  for(let i=0;i<fired.length;i++){
    assert(!fired[i].match(/\bart\/[\w./-]+\.(?:webp|ttf|mp3|wav)\b/));
    assert(fired[i].endsWith('sourceURL='+scripts[i][0]));
    new vm.Script(fired[i],{filename:scripts[i][0]});
  }
  console.log('Verified Pages entry, offline bootstrap, exact script order, controls, embedded resources, byte parity and licenses.',modules.length,'scripts,',Buffer.byteLength(page),'bytes');
})().catch(e=>{console.error(e.message);process.exitCode=1});
