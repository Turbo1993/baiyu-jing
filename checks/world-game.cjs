const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const THREE=require(path.join(root,'dist/vendor/three.min.js'));
global.window={};global.innerWidth=1280;global.innerHeight=800;
const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},clearRect(){},beginPath(){},arc(){},fill(){}};
global.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
for(const file of ['world','nephrite','imperial','yubi','gate','karst','garden','lotus','navigation','footing','flight']){
  vm.runInThisContext(fs.readFileSync(path.join(root,'dist',file+'.js'),'utf8'),{filename:file+'.js'});
}
const world=window.createBaiyuWorld(THREE);
for(const layer of ['createSkyGate','createImperialCourt','createKarst','createCelestialGarden','createJadeLotus'])window[layer](THREE,world);
const camera=new THREE.PerspectiveCamera(55,1.6,.12,1400);
const nav=window.createBaiyuNavigation(THREE,camera,world,()=>{},false);

for(const file of ['chronicle','dao','cultivation','quests','head-data','visage','gestures','immortals','hermit','sites','trials','blade','combat','ascension']){
  vm.runInThisContext(fs.readFileSync(path.join(root,'dist',file+'.js'),'utf8'),{filename:file+'.js'});
}
const p=window.createCultivationSystem({storage:null,rng:()=>.38});p.create(1,'归云');p.play(true);
const q=window.createNpcAndQuests(p),m=p.state;
nav.land(0);const sites=window.createWorldInteractables(THREE,world,camera,nav,p,q,false),s=nav.airspace();

const keys=new Set();
let frames=0;
require('../dist/herbarium.js');
const herbs=window.createHerbarium(THREE,world,nav.footing,window.BaiyuDao.apothecary(p,()=>70000),false);
const forward=new Set(['w']);
// The F prompt must pick the 3D nearest live item, even on a pinned route.
// Exercise overlapping pickup radii in every city, with and without a herb.
let priorities=0;
for(let city=0;city<5;city++){
  const pos=nav.land(city).position.clone(),npc=sites.locate('npc',city);
  sites.select(npc);
  const bed=herbs.points[city],offset=new THREE.Vector3();
  for(let i=0;i<=20;i++){
    const here=offset.lerpVectors(bed,npc.p,i/20);
    const db=here.distanceToSquared(bed),dn=here.distanceToSquared(npc.p);
    const hit=sites.closest(here,herbs.points,city);
    if(Math.abs(db-dn)>.0001){
      assert.equal(hit?.kind,db<dn?'plant':'npc','pin should not win on city '+city+' step '+i);
      priorities++;
    }
  }
  assert.equal(sites.closest(pos,null,-1),npc);
  if(city===0)assert.equal(sites.closest(pos,herbs.points,0)?.kind,'plant');
  for(const q of sites.all.filter(q=>q.c===city&&['box','tablet'].includes(q.kind))){
    assert.equal(sites.closest(q.p),q,'wrong F at '+q.name);priorities++;
  }
  const high=pos.clone();high.y+=150;
  const herb=high.clone();herb.y+=3.799;
  assert.equal(sites.closest(high,[herb],0)?.kind,'plant');
  herb.y+=.002;
  assert.equal(sites.closest(high,[herb],0),null);
}
sites.select(null);
console.log('F proximity:',priorities,'nearest candidates, five pinned NPCs and vertical range.');
// Check the actual walk, with the uncollected stones and NPCs blocking it.
for(let city=0;city<5;city++){
  const player=nav.land(city),floor=nav.footing.surface;
  const beds=[0,5,10].map(i=>herbs.points[i+city]);
  const first=beds[0].clone().sub(player.position);
  assert.ok(first.length()<2.45&&first.x*Math.sin(player.yaw)-first.z*Math.cos(player.yaw)>1,
    'first herb should be visible and in reach on arrival at '+city);
  for(const bed of beds){
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6,h=floor(bed.x+.4*Math.sin(a),bed.z+.4*Math.cos(a));
      assert.ok(Math.abs(h+.027-bed.y)<.12,'unsupported roots at '+bed.toArray());
    }
    for(const other of sites.all)if(!other.air)assert.ok(bed.distanceTo(other.p)>1.1,'plant at '+other.name);
  }
  const nearest=beds.map(()=>Infinity);
  for(let j=0;j<320;j++){
    nav.update(1/60,j/60,forward);
    beds.forEach((b,n)=>{nearest[n]=Math.min(nearest[n],player.position.distanceTo(b));});
  }
  assert.ok(nearest.every(d=>d<2.65),'blocked herb path in '+city+': '+nearest);
}
herbs.hide();
console.log('15 supported herb beds, including 5 in view and within reach at arrival, with NPC collision.');
assert.equal(sites.all.length,46);
assert.equal(new Set(sites.all.map(a=>a.key)).size,46);
for(const item of sites.all){
  sites.select(item);
  const {p:v,air,c,id,name,kind}=item;
  if(kind==='summit'){m.level=5;m.initiated=true;p.commit();}
  if(air){
    nav.land(c);assert(nav.mountSword(true));
    assert(s.seekSpot(v,name),'missing route '+name);
    let n=0;
    while(s.state.route&&n++<1500){
      s.update(1/30,keys);
      assert(s.clear(s.state.position),'obstruction in '+name);
      assert(Number.isFinite(camera.position.y));
      frames++;
    }
    assert(n<1500,'stuck on '+name);
    sites.update(.25,s.state.position,true);
    assert(s.state.position.distanceTo(v)<.01,'inaccurate '+name);
  }else{
    const ground=kind==='tablet'?nav.land(null,id):nav.land(c);
    if(kind==='echo')nav.footing.land(v,0);
    sites.update(.3,ground.position,false);
  }
  assert.equal(sites.nearest?.key,item.key,'unreachable '+name);
  if(kind==='npc'||kind==='tablet'){
    const r=kind==='npc'?.47:.27;
    assert.equal(nav.footing.surface(v.x,v.z),v.y,'buried at '+name);
    for(let j=0;j<12;j++){
      const a=Math.PI*j/6;
      const h=nav.footing.surface(v.x+r*Math.sin(a),v.z+r*Math.cos(a));
      assert(Math.abs(h-v.y)<.15,'missing level footing for '+name);
    }
    const landing=nav.footing.land(v,0);
    assert(landing.moved>r&&landing.moved<2.1,'overlapping '+name);
  }
  if(kind==='npc'){
    const glow=world.scene.getObjectByName('五方仙灵 · 月背与衣影');
    assert.ok(glow.visible&&glow.count>=1&&glow.count<=5);
    assert.ok(glow.geometry.attributes.grade.array.every(Number.isFinite));
    const model=world.scene.getObjectByName(id===3?'听澜散人 · 沧海钓叟':name);
    assert(model.visible);
    const {index,drawRange}=model.geometry;
    assert(drawRange.count>0&&drawRange.count<index.count&&drawRange.start+drawRange.count<=index.count);
    assert(Math.abs(model.position.y-v.y)<.018,'foot clearance '+name);
  }
  if(kind==='npc'&&id===3){
    const sage=world.scene.getObjectByName('听澜散人 · 沧海钓叟');
    assert(sage?.visible&&sage.geometry.getAttribute('handwork'));
    for(const a of Object.values(sage.geometry.attributes))assert(a.array.every(Number.isFinite),'sea hermit '+a.name);
  }else if(kind==='npc'){
    for(const sheet of ['五方仙灵 · 锦袍','五方仙灵 · 面容']){
      const layer=world.scene.getObjectByName(sheet);
      assert(layer.visible&&layer.count>=1,sheet+' missing in '+name);
      for(const key of ['position','normal'])assert(layer.geometry.getAttribute(key).array.every(Number.isFinite),sheet+' '+key);
      assert(layer.instanceMatrix.array.every(Number.isFinite),sheet+' transform');
    }
    const face=world.scene.getObjectByName('五方仙灵 · 面容').geometry.getAttribute('portrait');
    assert.equal(Math.floor(face.getX(0)/420),id,'incorrect face atlas slot');
  }
}
console.log('Reached 12 tablets, 24 chests, 5 NPCs, 4 encounters and the final summit. Guided frames:',frames);
m.heart=0;m.met=1;m.level=2;m.initiated=true;m.main=-1;m.aux=-1;p.commit();sites.hide();
const race=window.createSwordTrials(THREE,world,nav,p);
const combat=window.createJadeCombat(THREE,world,camera,nav,p,q,race);
const body=new THREE.Group();const aura=window.createImmortalAura(THREE,body);
const windowAura=window.createImmortalAura(THREE,new THREE.Group(),false,true);
for(const a of [aura,windowAura]){
  const glass=a.group.getObjectByName('莲华背光').material;
  assert.equal(glass.blending,THREE.CustomBlending);
  assert.equal(glass.blendSrcAlpha,a===aura?THREE.ZeroFactor:THREE.OneFactor);
  assert.ok(!glass.fragmentShader.includes('filigree,1.)'));
}
const signs=window.createHeavenSigns(THREE,world,p);
for(let i=0;i<7;i++){
  aura.update(1/30,i,s.state);
  assert.equal(aura.group.visible,i>0);
  if(i>=3)assert(aura.group.getObjectByName('元婴法相').visible);
}
p.bus.emit('advance');signs.update(.1,null,()=>{});
assert(world.scene.getObjectByName('天光 · 万灯').children[0].visible);signs.hide();
const blade=window.createJadeBlade(THREE,world);
const bladeColors=[];
for(const id of [0,1,2,3,4,0]){
  blade.equip(id,m.level);blade.root.updateMatrixWorld();
  blade.update(1/30,s.state,camera);
  const col=blade.root.getObjectByName('金错云纹剑').geometry.attributes.color;
  assert(col.array.every(Number.isFinite));
  bladeColors.push(Math.round(col.array.reduce((a,b)=>a+b,0)*100));
}
assert.equal(bladeColors[5],bladeColors[0]);assert.equal(new Set(bladeColors).size,5);
console.log('Five distinct persistent blade colours, mortal and ascended auras verified.');
nav.land(0);const ground=nav.footing.state;
for(let t=0;t<175;t++)nav.update(1/30,t/30,keys);
const attack=dt=>combat.update(dt,ground.position,ground);
function cutsUntil(limit){
  let count=0;
  for(let t=0;t<limit;t++){attack(1/30);if(combat.strike())count++;}
  return count;
}
attack(.04);
assert(combat.targets[0].active);
assert(combat.strike());assert(!combat.strike(),'cooldown bypass');
assert(!m.kills,'missiles must travel before rewards');
assert(cutsUntil(180)>=4);assert(m.kills>0,'no kill');assert(m.points>0);
m.demon=true;m.level=0;m.wound=31;p.commit();combat.reset();
cutsUntil(200);assert(!m.demon);assert.equal(m.wound,0);assert(!m.canCast);
m.level=3;p.commit();combat.reset();
console.log('Real 3D sword hits:',m.kills,'including purifying a pre-golden-core demon.');
let runs=0;
for(const instance of [race,window.createSwordTrials(THREE,world,nav,p,{reducedMotion:true})]){
  for(let index=0;index<3;index++){
    const route=instance.build(index);
    for(const point of route.table)assert(s.clear(point),'unsafe centreline '+route.name+' '+point.toArray());
    for(const hz of [8,30,60]){
      const r=instance.state,step=1/hz;
      assert(instance.start(index));
      let total=0,collisions=0;
      while(!r.finished&&total<10000){
        const ring=instance.ring;keys.clear();
        if(ring.lane)keys.add(ring.lane<0?'a':'d');
        if(ring.height)keys.add('w');
        keys.add('shift');s.update(step,keys);instance.update(step);total++;
        if(instance===race){
          combat.update(step,s.state.position,s.state);
          if(r.distance>ring.distance-16)combat.strike();
        }
        if(!s.clear(s.state.position))collisions++;
        assert(camera.matrixWorld.elements.every(Number.isFinite));
        frames++;
      }
      assert.equal(r.current,route.n);assert.equal(r.hits,route.n);assert.equal(r.rank,4);
      assert.equal(collisions,0);assert(r.points>0);
      if(instance===race)assert(r.cut>0,'did not cut any crystal on '+index+' at '+hz+'hz');
      runs++;instance.leave();
    }
  }
}
assert.equal(m.wins,18);assert.deepEqual(m.best,[4,4,4]);assert(m.books&64&&m.blades&6&&m.relics&8);
keys.clear();const best=m.wins;
assert(race.start(1));race.state.pause=true;
const time=race.state.time;
s.update(.1,keys);race.update(.1);assert.equal(time,race.state.time);race.state.pause=false;
for(let i=0;i<1200&&!race.state.finished;i++){s.update(.05,keys);race.update(.05);}
assert(race.state.finished);assert.equal(race.state.rank,0);assert.equal(m.wins,best);
race.leave();
console.log(runs,'perfect race runs plus idle failure, pause, scores, unlocks and no reward duplication verified.',frames,'frames.');
vm.runInThisContext(fs.readFileSync(path.join(root,'dist/game-ui.js'),'utf8'),{filename:'game-ui.js'});
for(const hz of [8,30,60,90]){
  const pass=window.createCloudEncounter(),flight={position:{y:56},speed:14,route:'云海凌霄'};
  function track(seconds,invited=true){
    let count=0;
    for(let i=0;i<seconds*hz;i++)if(pass.cross(1/hz,flight,invited))count++;
    return count;
  }
  assert.equal(track(8,false),0);
  flight.route='御剑寻宝';assert.equal(track(8),0);
  flight.route='云海凌霄';assert.equal(track(1),0);assert.equal(track(2),1);
  flight.speed=0;assert.equal(track(5),0);
  flight.route='';flight.speed=17;assert.equal(track(20),0);
  flight.position.y=38;assert.equal(track(1),0);
  flight.position.y=65;assert.equal(track(14),0);
  flight.position.y=25;assert.equal(track(1),0);
  flight.position.y=52;assert.equal(track(8),1);
  pass.cross(.04,null,true);pass.mark();assert.equal(track(10),0);
}
console.log('One cloud choice per ascent at 8, 30, 60 and 90 Hz. Reopening requires descent or manual interaction.');
