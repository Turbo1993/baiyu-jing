/* All data belongs to this process. Test windows, replay safety and the
   actual meshes used by the six projections without a WebGL context. */
const A=require('node:assert/strict');
global.window={};
for(const name of ['chronicle','dao','cultivation'])require('../dist/'+name+'.js');
const counts=[3,6,7,8,8,9];
function setup(level=0,style=''){
  const data=new Map(), storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const opts={storage,now:()=>700000,rng:()=>.75};
  const p=window.createCultivationSystem(opts),m=p.state,b=m.bag;
  const root=style==='star'?2:style==='elixir'?1:0;
  p.create(root,'天枢');p.play(true);
  Object.assign(m,{level,part:3,initiated:true,met:1,tablets:63,archive:63,summit:true,seals:31,bridge:true});
  if(style){
    m.books=127;m.blades=m.relics=31;
    m.main=[1,3,2][root];m.blade=[3,0,2][root];m.relic=root===1?1:-1;
  }
  b.brews=1;m.points=m.limit;p.commit();
  A.equal(m.stats.style,style);
  const events=[],storm=window.createTribulationSystem(p,(name,s)=>events.push([name,s.number,s.cutKind]));
  return {p,m,b,storm,s:storm.state,events,reload:()=>window.createCultivationSystem(opts)};
}
function until({storm,s},done,control=()=>{},fps=30){
  for(let i=0;!done(s)&&i<70*fps&&!s.exiting;i++){
    control(s);storm.update(1/fps);
  }
  A(done(s),'timeout at bolt '+s.number+'/'+s.count);
}
function pass({s,storm}){
  if(s.remaining<=s.window&&!s.seal&&!s.ended)A(storm.guard());
}
let trials=0;
for(const fps of [8,30,60])for(const quiet of [true,false])for(let i=0;i<6;i++){
  for(const plan of ['dodge','seal','counter']){
    const a=setup(),{m,b,storm,s,events}=a;
    m.points=10;b.elixirs[5]=b.elixirs[7]=b.lightning=b.substitute=3;
    b.ward=b.foundation=b.antidote=true;b.elixirs[2]=1;a.p.commit();
    A(!storm.prepare(false,quiet,-1));A(!storm.prepare(false,quiet,6));
    A(storm.prepare(false,quiet,i));A.equal(s.count,counts[i]);
    A(!storm.pill());A(!storm.pill(7));A(!storm.talisman());
    let dual=false,haunt=false,cinematic=false;
    until(a,q=>q.exiting,q=>{
      if(q.ended)return;
      if(q.dual&&q.locked){
        A.equal(q.aimB,0);A.equal(q.aim,-5.3*q.safe);dual=true;
      }
      if(q.illusion)haunt=true;
      if(q.cinematic>.5)cinematic=true;
      if(plan==='dodge'){if(q.locked)q.steer=q.safe;}
      else if(plan==='counter'&&(q.counter||q.phantoms))storm.strike();
      else pass(a);
    },fps);
    A(s.passed);A.equal(s.hearts,3);A.equal(s.number,s.count);
    A.equal(events.filter(e=>e[0]==='strike').length,s.count);
    A.equal(s.avoided+s.seals+s.breaks,s.count);
    A.equal(dual,i>=1);A.equal(haunt,i>=3);A.equal(cinematic,i===5&&!quiet);
    A.equal(b.practiceBest,s.count);A.equal(a.reload().state.bag.practiceBest,s.count);
    A.equal(m.level,0);A.equal(m.points,10);A.equal(m.stones,36);
    A.equal(b.elixirs[2],1);A.equal(b.elixirs[5],3);A.equal(b.elixirs[7],3);
    A.equal(b.substitute,3);A.equal(b.lightning,3);
    A(b.antidote&&b.ward&&b.foundation);A.equal(s.bonus,0);
    if(plan==='counter'&&i>=1)A(s.ripostes>=1);
    if(plan==='counter'&&i>=3)A.equal(s.slain,4);
    storm.close();trials++;
  }
}
console.log(trials,'practice trials. All 6 skies, 3 frame rates, 3 controls, both motion settings, no spent medicine.');
{
  const a=setup(3),{storm,s,m,p,reload}=a;
  A(storm.prepare(true));A(!storm.strike());
  until(a,q=>q.number===2,()=>pass(a));
  A(s.illusion&&s.counter&&s.phantoms===2);
  const first=s.window;
  s.paused=true;
  const frozen=s.remaining;
  storm.update(4);A.equal(s.remaining,frozen);A(!storm.strike());A(!storm.talisman());
  s.paused=false;
  A(storm.strike());A(s.window>first);A(!storm.strike());A.equal(s.phantoms,1);
  storm.update(.2);A(storm.strike());A.equal(s.window,s.fullWindow);
  storm.update(.2);A(storm.strike());A.equal(s.ripostes,1);A.equal(s.number,3);
  A.equal(m.points,m.limit);
  until(a,q=>q.exiting,()=>pass(a));
  A(s.passed);A.equal(m.level,4);A.equal(m.points,Math.ceil(20+.26*m.limit));
  A.equal(s.bonus,m.points);A.equal(reload().state.points,s.bonus);
  A(p.preview(JSON.stringify(p.snapshot())));
}
for(const style of ['sword','soul']){
  const a=setup(3,style==='sword'?'sword':''),{storm,s,b}=a;
  if(style==='soul')b.soul=42;
  A(storm.prepare(true));until(a,v=>v.phantoms===2,()=>pass(a));
  A(storm.strike());A.equal(s.phantoms,0);A.equal(s.slain,2);A.equal(s.window,s.fullWindow);
}
{
  const a=setup(5,'star'),{storm,s,b,events,m}=a;
  m.home[0]=5;m.bonds=[1,40,79,80,100];a.p.commit();
  A(storm.prepare(true));
  const normal=setup(5);A(normal.storm.prepare(true));
  A(s.window>normal.s.window+.22);
  until(a,v=>v.finale,()=>pass(a));
  A.deepEqual(s.allies,[3,4]);A.equal(s.grace,3);A.equal(s.armor,m.stats.shield+3);
  until(a,v=>v.exiting,()=>pass(a));
  A(s.passed&&m.complete);A.equal(s.stars,4);A.equal(s.seals,5);A.equal(b.caught,5);
  A.equal(events.filter(x=>x[0]==='cut'&&x[2]==='star').length,4);
  A(s.extraStones>0);A.equal(a.reload().state.level,6);
}
{
  const a=setup(3,'elixir'),{storm,s,m,b,p}=a;
  b.elixirs[2]=b.prime[2]=1;b.elixirs[7]=1;p.commit();
  A(storm.prepare(true));A(!storm.pill(7));
  const start=s.armor;
  until(a,()=>b.elixirs[2]===0);
  A.equal(b.prime[2],0);A.equal(b.boil,15);A.equal(s.hearts,3);A.equal(s.armor,1);A(s.guardPulse>0);
  until(a,v=>v.hearts===2);
  A(storm.pill(7));A.equal(s.hearts,3);A.equal(b.elixirs[7],0);A.equal(s.armor,start+1);A(!storm.pill(7));
  A.equal(a.reload().state.bag.elixirs[7],0);
  A.equal(a.reload().state.level,m.level);
}
{
  const a=setup(1),{s,b,p,storm}=a;
  b.substitute=1;b.lightning=1;p.commit();
  A(storm.prepare(true));A(!storm.talisman());
  until(a,q=>!q.launch);A(storm.talisman());A(!storm.talisman());
  A.equal(s.number,1);A.equal(s.breaks,1);A.equal(b.lightning,0);
  until(a,()=>!b.substitute);A.equal(s.hearts,1);A.equal(a.reload().state.bag.substitute,0);
  until(a,q=>q.exiting,()=>pass(a));A(s.passed);A.equal(s.bonus,0);
}
console.log('Counter merit, two-stage demon interruption, sword split, star return, elixir resonance, lamp restoration and both talismans verified.');
// CPU-side render verification. Bodies, clothing and regalia are genuine game assets.
const T=require('../dist/vendor/three.min.js');
for(const name of ['head-data','ambient-data','visage','wind-silk','lotus-robes','rider','gestures','immortals','hermit','sites','tempest','flight'])require('../dist/'+name+'.js');
global.document={createElement:()=>({getContext:()=>({translate(){},beginPath(){},arc(){},stroke(){},rotate(){},closePath(){},save(){},restore(){},fill(){},moveTo(){},lineTo(){},bezierCurveTo(){}})})};
const sky={uTempest:{value:new T.Vector4(0,0,0,0)}},world={scene:new T.Scene(),sunLight:new T.DirectionalLight(),rimLight:new T.DirectionalLight()};
Object.assign(world,{skyBridges:[],roadLevel:()=>4,landmarks:[],cities:[],terrainHeight:()=>1});
const camera=new T.PerspectiveCamera(50,1.77,.12,1300),keys=new Set();
camera.userData.closeLens=new T.Vector2();
const renderer=window.createTempest(T,world,sky,camera),root=world.scene.getObjectByName('九霄 · 引雷阵');
let actors,peak=0;
for(const aspect of [.43,1.77])for(const quiet of [false,true]){
  camera.aspect=aspect;camera.updateProjectionMatrix();
  const controller=window.createSwordFlight(T,world,camera,{obstacles:[],reducedMotion:quiet});
  const a=setup(5),{p,m,s,storm}=a;
  m.home[0]=5;m.bonds.fill(100);p.commit();A(storm.prepare(true,quiet));controller.enterStorm(s);
  let twin=false,ghost=false,blade=false,descent=false;
  until(a,v=>v.exiting,q=>{
    if(q.phantoms||q.counter)storm.strike();
    else pass(a);
    controller.update(1/24,keys);renderer.update(q,controller.state);
    if(q.dual&&q.locked){twin=true;A(root.getObjectByName('雷轨 · 夹击').visible);}
    if(q.phantoms){ghost=true;A(root.getObjectByName('心魔幻雷 · 双影').count>0);}
    if(q.cut&&!q.ended){blade=true;A(root.getObjectByName('北斗七星 · 破云剑').count>0);}
    if(q.finale&&q.charge>.45&&!q.ended&&!descent){
      descent=true;A.equal(q.allies.length,5);A.equal(q.grace,6);
      const family=root.getObjectByName('莫逆 · 五方来援');
      A(family.visible);if(actors)A.equal(family,actors);actors=family;
      A.equal(family.children[0].count,4);A.equal(family.children[1].count,4);
      root.updateMatrixWorld(true);
      for(const prop of family.children.slice(2)){
        A(prop.visible);const face=new T.Vector3(0,1.57,0).applyMatrix4(prop.matrixWorld).project(camera);
        A(Math.abs(face.x)<.96&&Math.abs(face.y)<.81&&face.z<1,'ally out of frame '+face.toArray());
      }
    }
    let count=0;
    root.traverseVisible(o=>{
      if(o.isInstancedMesh){A(o.count<=o.instanceMatrix.count);A(o.instanceMatrix.array.every(Number.isFinite));}
      if(o.isMesh||o.isPoints)count++;
    });
    peak=Math.max(peak,count);
  },24);
  A(twin&&ghost&&blade&&descent);A(m.complete);controller.leaveStorm();renderer.reset();
  A(!root.visible);A.equal(sky.uTempest.value.length(),0);
}
A(peak<=25);
console.log('Projection checked at portrait and landscape aspect ratios. All five allies visible, one shared apparition pool, peak trial meshes',peak);
