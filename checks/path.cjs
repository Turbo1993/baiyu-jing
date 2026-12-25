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
for(const file of ['chronicle','dao','herbarium','cultivation','wind-silk','head-data','visage','lotus-robes','rider','detail-budget','effects','tempest']){
  vm.runInThisContext(fs.readFileSync(path.join(root,'dist',file+'.js'),'utf8'),{filename:file+'.js'});
}
const assertFinite=(v,msg)=>assert(v.toArray().every(Number.isFinite),msg);
const first=nav.land(),game=window.createCultivation({storage:null});
game.create(0,'归云');game.play(true);
const shop=window.BaiyuDao.apothecary(game,()=>70000);
const flowers=window.createHerbarium(THREE,world,nav.footing,shop,false);
const forward=new Set(['w']),keys=new Set();
for(let i=0;i<5;i++){
  const p=nav.land(i).position;
  assert(p.distanceTo(flowers.points[i])<2.68);
  const nearest=[Infinity,Infinity,Infinity];
  for(let frame=0;frame<320;frame++){
    nav.update(1/60,frame/60,forward);
    for(let j=0;j<3;j++){
      const a=flowers.points[i+j*5];
      assert(Math.abs(a.y-.027-nav.footing.surface(a.x,a.z))<1e-6);
      const distance=p.distanceTo(a);
      if(distance<2.65&&!shop.regrowth(i+j*5)){
        assert(shop.pick(i+j*5));flowers.scatter(i+j*5);
      }
      nearest[j]=Math.min(nearest[j],distance);
    }
    flowers.update(1/60);
  }
  assert(nearest.every(d=>d<2.65),'unreachable herb in '+world.cities[i].name+' '+nearest);
}
assert.equal(game.state.bag.harvests,15);
const plants=world.scene.getObjectByName('五城灵植');
plants.traverse(o=>{
  if(!o.geometry)return;
  for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite));
});
flowers.hide();assert(!plants.visible);
const rig=window.createSwordRider(THREE,world);
const pose=rig.root.getObjectByName('交领云裳');
const plain=pose.rotation.x;
for(const side of [-1,1]){
  for(let i=0;i<41;i++){
    const harvest=1-i/40;
    rig.ground(.022,{speed:0,harvest,pickSide:side});
    if(i===20){
      assert(pose.rotation.x<plain-.32);
      assert(Math.sign(pose.rotation.y)===-side);
      rig.root.traverse(o=>{
        if(!o.geometry)return;
        assert(o.geometry.attributes.position.array.every(Number.isFinite));
      });
    }
  }
}
console.log('Walked to all 15 herb beds from the five city arrivals. Both hand poses and mesh data OK.');
const pt=new THREE.Vector3();
let trials=0,frames=0,edge=0;
const check=(q,c)=>{
  const s=c.state;
  assert(c.clear(s.position),'obstruction on lane '+q.lane+' at '+q.time);
  assert(c.clear(camera.position),'chase camera blocked at '+q.time+' lane '+q.lane+' '+camera.position.toArray());
  assertFinite(camera.position);assertFinite(s.position);
  assert(camera.matrixWorld.elements.every(Number.isFinite));
  assert(!s.near);
  pt.copy(s.position);pt.y+=.86;pt.project(camera);
  edge=Math.max(edge,Math.abs(pt.x));
  assert(Math.abs(pt.x)<.84&&Math.abs(pt.y)<.67&&pt.z<1,'rider outside view '+pt.toArray()+' at '+q.time);
  frames++;
};
for(const aspect of [.435,1.78]){
  camera.aspect=aspect;camera.updateProjectionMatrix();
  for(let index=-5;index<=5;index++){
    const q={flightTime:0,lane:index*1.06,quiet:false,steer:0,shield:0,glow:0,hurt:0,time:0,charge:0};
    assert(nav.mountSword(false,q));
    const c=nav.sword;
    for(let i=0;i<=30*26;i++){
      q.time=q.flightTime=i/30;q.charge=(i%117)/117;
      c.update(1/30,keys);check(q,c);
    }
    c.leaveStorm();assert.equal(c.state.trial,null);trials++;
  }
}
const canvas={...context,translate(){},moveTo(){},lineTo(){},stroke(){},bezierCurveTo(){},closePath(){},save(){},restore(){},rotate(){}};
document.createElement=()=>({width:0,height:0,getContext:()=>canvas});
const sky={uTempest:{value:new THREE.Vector4()}};
const tempest=window.createTempest(THREE,world,sky),sun=world.sunLight.intensity,rim=world.rimLight.intensity;
for(const quiet of [true,false])for(const fps of [8,30,60])for(const aspect of [.43,1.77]){
  const practice=window.createCultivation({storage:{getItem(k){return k==='baiyujing.practice.v1'?'{"level":5,"points":560,"seals":31}':null;},setItem(){}}});
  practice.create(0,'归云');practice.play(true);practice.state.tablets=63;practice.state.summit=true;practice.state.relics=4;practice.commit();
  const storm=window.BaiyuDao.trial(practice);
  const q=storm.state;
  camera.aspect=aspect;camera.updateProjectionMatrix();
  assert(storm.prepare(true,quiet));
  nav.mountSword(false,q);const controller=nav.sword;
  for(let i=0;i<fps*55&&!q.exiting;i++){
    const dt=1/fps;
    if(!q.ended&&q.locked){
      if(q.number%2)q.steer=q.aim>0?-1:1;
      else if(q.remaining<=q.window*.85)storm.guard();
    }else q.steer=0;
    storm.update(dt);controller.update(dt,keys);tempest.update(q,controller.state);
    check(q,controller);
    assert(sky.uTempest.value.toArray().every(Number.isFinite));
  }
  assert(q.passed&&q.exiting);assert.equal(q.seals,5);assert.equal(q.avoided,4);assert(practice.state.complete);
  controller.leaveStorm();tempest.reset();storm.close();
  controller.update(1/fps,keys);assert(!controller.state.route);
  assert.equal(world.sunLight.intensity,sun);assert.equal(world.rimLight.intensity,rim);
  assert.equal(sky.uTempest.value.length(),0);
  assert(!world.scene.getObjectByName('九霄 · 引雷阵').visible);
  trials++;
}
console.log('Verified',trials,'flight paths and',frames,'collision-free rider/camera frames. Max projected |x|',edge.toFixed(3));
let speeds=[];
for(const elixir of [false,true]){
  nav.mountSword(false);const f=nav.sword,s=f.state;
  f.handoff(true);s.elixir=elixir;s.position.y=80;
  for(let i=0;i<120;i++)f.update(1/60,forward);
  speeds.push(s.speed);
}
assert(Math.abs(speeds[1]/speeds[0]-1.25)<.005);
console.log('Free flight speeds',speeds.map(x=>x.toFixed(2)),'m/s');
const capture=()=>{
  const effects=[];
  world.scene.traverse(o=>{
    if(o.isInstancedMesh&&/如意穿花|玉莲与青璧|缃金嵌线|悬月/.test(o.name)&&!o.name.includes('远景'))
      effects.push([o,o.count,o.instanceMatrix.array.slice(),o.geometry]);
  });return effects;
};
const full=capture(),budget=window.createDetailBudget(THREE,world);
nav.land(0);
for(let j=0;j<15;j++){
  nav.update(.05,j/20,forward);budget.update(camera,0,false);
  budget.update(camera,0,true);
  for(const [obj,count,matrices,g] of full){
    assert(obj.visible);assert.equal(obj.count,count);
    assert.deepEqual(obj.instanceMatrix.array,matrices);assert.equal(obj.geometry,g);
  }
  budget.update(camera,1);budget.update(camera,2);
  for(const [o,n,data] of full){assert.equal(o.count,n);assert.deepEqual(o.instanceMatrix.array,data);}
}
console.log('Verified full bridge and lamp restoration after quality changes and during shadows.');
