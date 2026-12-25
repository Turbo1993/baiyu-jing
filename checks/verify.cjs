// Run with Node >= 18. Repack by default so tests exercise this exact source.
// The older artwork-generation scripts (including clouds.cjs) are not tests.
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const cases=['standalone','quality','cultivation','dao','estate','heaven','kinship','duel','portraits','world-game',
  'detail-stream','spirit-breath','pose','footing','path','scene'];
const files=cases.map(n=>'checks/'+n+'.cjs');
if(!process.argv.includes('--read-only'))files.unshift('make-standalone.cjs');
console.time('Full verification');
for(const file of files){
  console.log('\n=== '+file+' ===');
  const proc=spawnSync(process.execPath,[file],{cwd:root,stdio:'inherit'});
  if(proc.error)throw proc.error;
  if(proc.status!==0)process.exit(proc.status||1);
}
console.log(cases.length+' suites passed');
console.timeEnd('Full verification');
