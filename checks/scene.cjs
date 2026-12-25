const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const THREE=require(path.join(root,'dist/vendor/three.min.js'));
global.window={};global.innerWidth=1280;global.innerHeight=800;
const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},clearRect(){},beginPath(){},arc(){},fill(){}};
global.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
for(const file of ['world.js','spirit.js','nephrite.js','veil.js','lotus.js','atmosphere.js','imperial.js','yubi.js','gate.js','karst.js','garden.js','ranges.js','mist.js','mirror.js','navigation.js'])vm.runInThisContext(fs.readFileSync(path.join(root,'dist',file),'utf8'),{filename:file});
vm.runInThisContext(fs.readFileSync(path.join(root,'dist/effects.js'),'utf8'),{filename:'effects.js'});
const world=window.createBaiyuWorld(THREE);
const air=window.createBaiyuAtmosphere(THREE,world.scene,true);
assert.deepEqual(air.skyUniforms.uTempest.value.toArray(),[0,0,0,0],'unlit storm and dawn overlay on startup');
const layers=[window.createSkyGate(THREE,world),window.createImperialCourt(THREE,world),window.createKarst(THREE,world)];
const gardenLayer=window.createCelestialGarden(THREE,world);
layers.push(gardenLayer,window.createSkySpirits(THREE,world),window.createJadeLotus(THREE,world),
  window.createCelestialSilk(THREE,world),air,window.createInkRanges(THREE,world.scene,air.skyUniforms));
assert.equal(world.scene.getObjectByName('风过玉阶').count,104);
assert.equal(world.terraces.length,10);
assert.equal(world.falls.flat().length,8);
assert(world.ledges.length>25);
assert(world.beds.length>12);
for(const ledge of world.ledges){
  const height=world.terrainHeight(ledge.x,ledge.z);
  assert(Math.abs(ledge.y-height)<.01,'An exposed ledge has no supporting rock');
}
for(const city of world.cities){
  const p=city.position;
  assert(Math.abs(world.terrainHeight(p.x,p.z)-city.floorY)<.5);
  for(let i=0;i<144;i++){
    const edge=city.edge(i*Math.PI/72);
    assert([edge.x,edge.y,edge.z].every(Number.isFinite));
  }
}
const jade=window.createNephrite(THREE,world,air);
assert(jade.materialCount>=22);assert(jade.lampCount>20);
assert(jade.inlayCount>=5);
assert(jade.screenCount>450&&world.eaveShelters.length>=55);
// Both sky-fill projections must cover the belfry, gallery and observatory.
for(const night of [true,false]){
  world.setNight(night);world.scene.updateMatrixWorld();
  const light=world.rimLight;
  light.shadow.updateMatrices(light);
  const view=light.shadow.camera;
  assert.equal(view.far-view.near,174);
  for(const i of [2,4,6]){
    const [x,y,z]=world.terraces[i];
    const ndc=new THREE.Vector3(x,y+6,z).project(view);
    assert(ndc.toArray().every(a=>Math.abs(a)<1),'A pavilion is outside the fill shadow at '+i);
  }
}
assert(world.rimLight.castShadow&&world.rimLight.shadow.camera.right<world.sunLight.shadow.camera.right);
const lampBody=world.scene.getObjectByName('玉莲与青璧'),lampCrown=world.scene.getObjectByName('悬月');
assert.equal(lampBody.count,10);
assert.equal(lampCrown.geometry.getAttribute('lobe').count,lampCrown.geometry.getAttribute('position').count);
assert(lampCrown.geometry.index.count>18000);
const lampShader={...THREE.ShaderLib.standard,uniforms:{}};
lampCrown.material.onBeforeCompile(lampShader);
assert(/gl_FragColor\.a\s*=\s*0\./.test(lampShader.fragmentShader));
let baysLOD=0;
const grids=new Set(),silk=new Set(),seen=new Set();
world.scene.traverse(o=>{
  if(o.isLOD&&o.name==='楼下 · 卷云雀替与透花栏心'){
    assert.equal(o.levels.length,2);
    const [near,far]=o.levels;
    assert.equal(near.object.count,4);
    assert(near.object.geometry.index.count>far.object.geometry.index.count);
    baysLOD++;
  }
  const m=o.material;
  if(!m?.isMeshStandardMaterial||(!m.userData.jade&&!m.userData.inlay)||seen.has(m))return;
  seen.add(m);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(shader);
  assert(shader.fragmentShader.includes('float jadeEdge=')&&shader.vertexShader.includes('vTileUV=uv;'));
  assert(shader.fragmentShader.includes('jAperture=skyAperture('));
  assert(shader.fragmentShader.includes('jDirect=receiveShadow'));
  const court=shader.uniforms.jCourt.value.image;
  assert(court.width===1536&&court.height===1664);
  const probe=(x,y,z)=>4*(x+96+(y-5)%8*192+(z+118+((y-5)>>3)*208)*1536);
  assert(court.data[probe(-45,29,-37)]>30,'Library windows should cast light into the gallery');
  assert(court.data[probe(-71,27,-31)+3]>180,'Missing overhead shade at the belfry');
  assert.equal(court.data[probe(0,14,36)+3],0,'The exposed bridge should see the sky');
  assert.equal(shader.uniforms.jTime,air.cloudUniforms.uTime);
  assert(shader.fragmentShader.includes(m.userData.inlay?'float wash=':'float mineral='));
  if(m.userData.tileGrid)grids.add(shader.uniforms.jGrid.value.toArray().join(','));
  silk.add(shader.uniforms.jSilk.value);
});
assert.equal(baysLOD,11);assert(grids.has('1,7')&&grids.has('4,6')&&grids.has('8,8'));
const firstRoof=[...seen].find(m=>m.userData.barrel);
assert(firstRoof?.userData.glaze===1);
assert.equal(silk.size,1);assert([...silk][0].generateMipmaps);
let bays=0;
world.scene.traverse(o=>{if(o.name==='如意穿花 · 0')bays+=o.count;});
assert.equal(bays,32,'Missing openwork at the bridge');
assert.equal(world.cities.length,5);assert.equal(world.landmarks.length,12);
world.scene.traverse(object=>{const values=object.geometry?.attributes?.position?.array;if(values)for(const value of values)assert(Number.isFinite(value));});
world.update(15,1/60);
for(const layer of [world,...layers]){layer.setNight(true);layer.setNight(false);}
const camera=new THREE.PerspectiveCamera(58,1.6,.12,1400);
for(const layer of layers)layer.update(7,1/60,camera);
const haze=window.createCloudDepth(THREE,new THREE.DepthTexture(1,1),air.skyUniforms,'',world);
assert.equal(haze.shader.uniforms.courts.value.length,5);
assert(haze.shader.uniforms.lanterns.value.isDataTexture);
assert(haze.shader.fragmentShader.includes('skyOpening(portico+t*along)'));
world.setNight(true);assert(world.sunLight.position.clone().normalize().dot(air.skyUniforms.uMoon.value)>.999);
world.setNight(false);assert(world.sunLight.position.z>0);
const floors=new Set();world.scene.traverse(o=>{if(o.material?.userData?.jadeFloor)floors.add(o.material);});
assert(floors.size>=5);
assert(haze.shader.uniforms.clouds.value.isData3DTexture);
for(const [tier,steps,max] of [[0,10,53000],[1,19,322000],[2,32,322000]]){
  world.quality=tier;haze.resize(1920,1080);
  assert.equal(haze.shader.uniforms.samples.value,steps);
  assert(haze.buffer.width*haze.buffer.height<max);
}
delete world.quality;
for(const [w,h] of [[390,844],[1280,720],[3840,2160]]){
  haze.resize(w,h);
  assert(haze.buffer.width*haze.buffer.height<=322000);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  camera.position.set(4,19,42);camera.lookAt(0,18,0);camera.updateMatrixWorld();
  haze.update(camera,9);
  const u=haze.shader.uniforms;
  const axis=new THREE.Vector3(0,0,-1).transformDirection(camera.matrixWorld);
  const ray=new THREE.Vector4(0,0,1,1).applyMatrix4(u.toWorld.value);
  assert(new THREE.Vector3(ray.x,ray.y,ray.z).normalize().distanceTo(axis)<1e-6);
  assert(u.eye.value.equals(camera.position));
}
// The virtual eye must stay symmetric to the jade deck. A light behind
// the top frame edge still projects inside the widened reflection frustum.
const reflection=window.createJadeMirror(THREE,world,air.skyUniforms);
const observation=new THREE.PerspectiveCamera(62,16/9,.12,1400);
const level=world.roadLevel(21.2);
observation.position.set(0,11.69,21.2);observation.lookAt(0,7,16.8);observation.updateMatrixWorld();
reflection.resize(1920,1080);
assert(reflection.buffer.width*reflection.buffer.height<243000);
assert(reflection.buffer.depthTexture?.isDepthTexture);
assert(reflection.update(observation));
assert(!reflection.update(observation),'Static views should re-use the mirror');
const mirroredEye=new THREE.Vector3().setFromMatrixPosition(reflection.view.matrixWorld);
assert(Math.abs(mirroredEye.y+observation.position.y-2*level)<.002);
const lantern=new THREE.Vector3(2.84,11.77,15.25);
assert(lantern.clone().project(observation).y>1,'The example lamp must be above the frame');
const mirroredLight=lantern.clone().project(reflection.view);
assert(Math.abs(mirroredLight.x)<1&&Math.abs(mirroredLight.y)<1);
const intercept=mirroredEye.clone().lerp(lantern,(level-mirroredEye.y)/(lantern.y-mirroredEye.y));
const projected=intercept.project(observation);
assert(Math.abs(projected.x*.74-mirroredLight.x)<.00001&&Math.abs(projected.y*.70+mirroredLight.y)<.00001);
observation.position.y=94;observation.updateMatrixWorld();
assert(!reflection.update(observation)&&reflection.uniforms.mirrorGain.value===0);
// No proxy crowns. Every branch triangle must be represented in a cell
// with the same geometry and map as the tree on the bank.
const forest=world.mirrorGarden,parts=reflection.trees.group.children;
assert.equal(world.mirrorBoughs.length,211);
assert.equal(world.springs.length,5);
for(const {x,y,z} of world.springs){
  const cover=world.terrainHeight(x,z)-y;
  assert(cover>=0&&cover<4,'Spring must start just inside a cliff at '+x+', '+z);
}
for(const src of [forest.bark,...forest.leaves]){
  const pieces=parts.filter(m=>m.name===src.name);
  assert(pieces.length>1);
  assert.equal(pieces.reduce((sum,m)=>sum+m.geometry.index.count,0),src.geometry.index.count);
  for(const mesh of pieces){
    assert.strictEqual(mesh.geometry.attributes.position,src.geometry.attributes.position);
    if(src.material.map)assert.strictEqual(mesh.material.uniforms.atlas.value,src.material.map);
    assert.strictEqual(mesh.material.uniforms.gardenClock,forest.clock);
  }
}
const floats=world.scene.getObjectByName('落英点水');
assert.equal(floats.count,5);
for(const {pool} of world.cities){
  observation.position.copy(pool).add(new THREE.Vector3(-.81,2.025,3.95));
  observation.lookAt(pool);observation.updateMatrixWorld();
  gardenLayer.update(0,1/60,observation);
  assert(floats.visible);
  assert(world.pondRipples.some(r=>r.w>0&&Math.hypot(r.x-pool.x,r.y-pool.z)<2.1));
  assert(reflection.update(observation));
  assert(reflection.buffer.width*reflection.buffer.height<=1050000);
  assert(reflection.buffer.width>1000);
  assert(Math.abs(reflection.view.matrixWorld.elements[13]+observation.position.y-2*pool.y)<1e-5);
  assert(!reflection.update(observation));
  gardenLayer.update(.1,1/60,observation);
  assert(reflection.update(observation),'Wind must move reflected buds even if the visitor stands still');
}
observation.position.set(-9.27,10.93,19.87);
observation.lookAt(-7.5,7.7,16);observation.updateMatrixWorld();
gardenLayer.update(2,1/60,observation);reflection.update(observation);
const reflectedFlowers=parts.find(o=>o.name==='花蕊凝露');
assert(reflectedFlowers.count>0&&reflectedFlowers.visible);
assert(reflectedFlowers.count>world.scene.getObjectByName('花蕊凝露').count,'Looking down should still reflect offscreen blossoms');
assert(reflectedFlowers.geometry===world.scene.getObjectByName('花蕊凝露').geometry);
assert(parts.some(o=>o.visible&&o.name===forest.bark.name));
assert(parts.some(o=>!o.visible&&o.name===forest.bark.name));
const ridges=world.scene.getObjectByName('云外千嶂');
assert(ridges.children.length>3);
const spires=[];
for(const arc of ridges.children){
  const {position,strata}=arc.geometry.attributes;
  let top=null;
  for(let i=0;i<=position.count;i++){
    if(i<position.count&&strata.getZ(i)<0){
      if(!top||position.getY(i)>top.y)top=new THREE.Vector3().fromBufferAttribute(position,i);
    }else if(top){
      assert(top.y>53&&Math.hypot(top.x,top.z)>175);
      spires.push(top);top=null;
    }
  }
}
assert.equal(spires.length,8);
for(const [x,y,z] of world.bridgeFeet)assert(world.terrainHeight(x,z)>=y,'A jade arch has no abutment');
// Both entry points frame the lunar limb above the roofs. Check the
// settled field of view too, after the initial camera easing has finished.
const moon=air.skyUniforms.uMoon.value.clone();
const north=new THREE.Vector3(0,1,0).addScaledVector(moon,-moon.y).normalize();
for(const [w,h] of [[390,844],[692,909],[1280,720],[1920,1080]]){
  global.innerWidth=w;global.innerHeight=h;
  const eye=new THREE.PerspectiveCamera(58,w/h,.12,1400);
  const entry=window.createBaiyuNavigation(THREE,eye,world,()=>{},false);
  const keys=new Set();
  const project=dir=>dir.clone().multiplyScalar(550).add(eye.position).project(eye);
  for(const method of ['visitCity','startTour']){
    entry.home();entry[method](0);
    for(let frame=0;frame<90;frame++)entry.update(1/60,frame/60,keys);
    eye.updateMatrixWorld();
    const mid=project(moon);
    const top=project(moon.clone().addScaledVector(north,Math.tan(.175)));
    assert(mid.x<0&&mid.x>-.42&&mid.y>.35&&top.y<.998,'Moon out of frame '+[w,h,method,mid.x,mid.y,top.y]);
  }
  entry.home();entry.fly();entry.visitDetail(0);
  eye.updateMatrixWorld();
  const lotus=new THREE.Vector3(0,19.31,23.23).project(eye);
  assert(!entry.isBlocked(eye.position)&&Math.hypot(lotus.x,lotus.y)<.20&&lotus.z<1);
  entry.visitDetail(4);entry.update(1/60,0,keys);eye.updateMatrixWorld();
  const lamp=new THREE.Vector3(-3.34,11.95,32.875).project(eye);
  assert(!entry.isBlocked(eye.position)&&Math.abs(lamp.x)<.66&&Math.abs(lamp.y)<.5&&lamp.z<1);
  assert(eye.userData.closeLens.x>2&&eye.userData.closeLens.y>.98);
  entry.drag(437,0);
  for(let frame=0;frame<60;frame++)entry.update(1/60,frame/60,keys);
  assert.equal(eye.userData.closeLens.y,0,'Turning away must release focus');
  entry.visitDetail(6);
  for(let f=0;f<90;f++)entry.update(1/60,f/60,keys);
  eye.updateMatrixWorld();
  const centre=project(moon);
  const border=project(moon.clone().addScaledVector(new THREE.Vector3().crossVectors(moon,new THREE.Vector3(0,1,0)).normalize(),Math.tan(.175)));
  const crown=spires.find(p=>p.x<0&&p.z<0&&p.y>110).clone().project(eye);
  assert(centre.x>0&&border.x<1&&crown.x>-.98&&crown.x<0&&crown.y<1,'The ridge and moon need separate space '+[w,h]);
  entry.visitDetail(7);entry.update(1/60,0,keys);eye.updateMatrixWorld();
  const screen=new THREE.Vector3(-9.95,23.12,.81).project(eye);
  assert(Math.abs(screen.x)<.7&&Math.abs(screen.y)<.52&&!entry.isBlocked(eye.position));
  assert(entry.isBlocked(new THREE.Vector3(-9.95,23.12,.81)),'Flight through the gallery railing');
  entry.visitDetail(8);
  for(let f=0;f<90;f++)entry.update(1/60,f/60,keys);
  eye.updateMatrixWorld();
  const bell=new THREE.Vector3(-71.5,25.3,-31.1).project(eye);
  const spring=world.springs[0];
  const stream=new THREE.Vector3(spring.x,spring.y-2,spring.z+spring.lip).project(eye);
  assert(!entry.isBlocked(eye.position)&&Math.abs(bell.x)<.8&&Math.abs(bell.y)<.66);
  assert(stream.x>-.92&&stream.x<bell.x&&stream.y<bell.y&&stream.y>-.84,'The cascade must stay in frame '+[w,h]);
  entry.visitDetail(9);
  for(let f=0;f<90;f++)entry.update(1/60,f/60,keys);
  eye.updateMatrixWorld();
  const rootPoint=new THREE.Vector3(-75.43,18.8,-26.63).project(eye);
  const crest=new THREE.Vector3(-76.92,17.68,-24.1).project(eye);
  assert(!entry.isBlocked(eye.position)&&rootPoint.x<.99&&rootPoint.x>0&&Math.abs(rootPoint.y)<.8);
  assert(crest.x>-.85&&crest.x<rootPoint.x&&crest.y<rootPoint.y&&crest.y>-.94,'Missing pine or cascade '+[w,h]);
}
global.innerWidth=1280;global.innerHeight=800;
assert.equal(world.skyBridges.length,3);
for(const c of world.cities){
  assert(c.pool?.isVector3&&c.poolRadius>3);
  for(const [path] of world.mirrorBoughs){
    const p=path[0];
    assert(Math.hypot(p.x-c.pool.x,p.z-c.pool.z)>c.poolRadius+.26,'A trunk meets the pool rim at '+c.name);
  }
}
camera.aspect=1.6;camera.updateProjectionMatrix();
const nav=window.createBaiyuNavigation(THREE,camera,world,()=>{},false);
const collisions=[],keys=new Set(),p=camera.position;
let minClearance=Infinity,frames=0,stepName='tour',maxTurn=0;
function tick(){
  const before=camera.quaternion.clone();
  nav.update(1/60,++frames/60,keys);
  const state=nav.getState();
  assert(p.toArray().every(Number.isFinite)&&camera.quaternion.toArray().every(Number.isFinite));
  maxTurn=Math.max(maxTurn,before.angleTo(camera.quaternion)*180/Math.PI);
  minClearance=Math.min(minClearance,p.y-world.terrainHeight(p.x,p.z));
  if(nav.isBlocked(p)){
    const name=stepName+' '+state.cityIndex+(state.transitioning?' transfer':' path');
    if(collisions.at(-1)?.name!==name)collisions.push({name,position:p.toArray().map(n=>+n.toFixed(2))});
  }
  return state;
}
function settle(){
  let n=0;
  while(tick().transitioning)assert(++n<600,'Transition did not finish');
}
nav.startTour(0);
for(let city=0;city<5;city++){
  let count=0;
  while(tick().cityIndex===city)assert(++count<4000,'Tour did not advance');
}
settle();
for(let i=0;i<5;i++){
  stepName='visit '+i;nav.visitCity(i);settle();
  for(let j=0;j<5;j++){nav.visitCity(j);settle();nav.visitCity(i);settle();}
}
for(let i=0;i<12;i++){stepName='tower '+i;nav.visitLandmark(i);settle();}
nav.overview();settle();
nav.home();nav.fly();
const fixed=[];
world.scene.traverse(o=>{
  if(o.userData.fixedArchitecture&&o.count>=15)fixed.push([o,o.count,o.instanceMatrix.array.slice(),o.geometry]);
});
const cull=window.createCourtVisibility(THREE,world.scene);
const cost=()=>fixed.reduce((total,[o])=>total+o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0);
const baseline=cost();
const firstView=nav.nextView(),start=p.clone();
const closeViews=['近观莲雕','玉檐流光','廊下观云','仰观藻井','莲灯照玉','檐下拾光','千峰望月','玉栏临风','云涧观瀑','松下听泉','移步花间','移步檐下','灯下望阙','移步殿前','入殿观玉','临池照影','移步玉栏','回到桥头'];
for(const [i,label] of closeViews.entries()){
  assert.equal(nav.nextView(),label);
  nav.visitDetail();
  assert(!nav.isBlocked(p),'Close view intersects a wall or the ground: '+i+' '+p.toArray());
  const pos=p.clone();
  nav.update(1/60,0,keys);
  assert(pos.distanceTo(p)<1e-5,'Drift after close visit '+i+' '+pos.toArray()+' to '+p.toArray());
  for(const layer of layers)layer.update(7,1/60,camera);
  cull(camera,false);
  assert(cost()<baseline);
  if(label==='千峰望月')assert(fixed.some(([o,,,g])=>g.userData.distant===o.geometry));
  if(label==='玉栏临风')assert(fixed.some(([o,,,g])=>o.count>0&&g.userData.distant&&g===o.geometry));
  const versions=fixed.map(([o])=>o.instanceMatrix.version);
  cull(camera,false);
  assert.deepEqual(fixed.map(([o])=>o.instanceMatrix.version),versions);
  if(i===0)console.log('Fixed architecture triangles at lotus view',cost(),'of',baseline);
  if(label==='移步花间')assert(world.scene.getObjectByName('花蕊凝露').count>0);
  if(label==='松下听泉')assert(camera.userData.closeLens.x>3&&camera.userData.closeLens.y>.99);
  if(label==='莲灯照玉')assert(lampCrown.count>0&&lampCrown.count<lampBody.count);
  if(label==='临池照影'||label==='回到桥头')assert.equal(camera.userData.closeLens.y,0);
  if(label==='千峰望月'||label==='云涧观瀑')assert.equal(camera.userData.closeLens.y,0);
  if(label==='玉栏临风')assert(camera.userData.closeLens.x>1&&camera.userData.closeLens.y>.99);
  if(label==='灯下望阙'){
    stepName='approach the hall';
    keys.add('w');
    for(let k=0;k<60;k++)tick();
    assert(pos.distanceTo(p)>1.5&&pos.distanceTo(p)<2.2,'Inspecting the jade path should use the slower pace');
    keys.clear();nav.zoom(-100);
    const atScroll=p.clone();tick();
    assert(p.distanceTo(atScroll)<.2,'Scroll motion should ease in');
  }
}
cull(camera,true);
vm.runInThisContext(fs.readFileSync(path.join(root,'dist','detail-budget.js'),'utf8'));
const budget=window.createDetailBudget(THREE,world);
for(const tier of [0,1,2,0,2]){
  budget.update(camera,tier,false);cull(camera,false);
  assert(cost()<baseline);
  world.scene.traverse(o=>{
    if(o.userData.originalArc&&o.visible){
      assert(o.geometry.drawRange.count>0);
      assert.equal(o.geometry===o.userData.originalArc,tier===2);
      if(tier<2)assert.equal(o.geometry.drawRange.start,0);
    }
  });
  budget.update(camera,tier,true);cull(camera,true);
  for(const [o,n] of fixed)assert.equal(o.count,n);
}
for(const [o,n,matrices,geometry] of fixed){
  assert(o.geometry===geometry,'Shadow pass did not restore the full geometry');
  assert.equal(o.count,n);assert.deepEqual(o.instanceMatrix.array,matrices);
}
assert.equal(nav.nextView(),firstView);assert(p.distanceTo(start)<.001);
keys.add('w');tick();
assert(p.z<start.z,'Free flight should begin on the first keypress');
for(let i=0;i<670;i++)tick();
assert(p.z<-19,'W should take a visitor through the main hall');
keys.clear();nav.home();nav.startTour(0);
for(let i=0;i<180;i++)tick();
nav.visitCity(4);for(let i=0;i<60;i++)tick();
const beforeInterrupt=p.clone();nav.drag(1,0);tick();
assert(p.distanceTo(beforeInterrupt)<2,'Interrupting a transition teleported the visitor');
console.log(JSON.stringify({closeViews:closeViews.length-1,trees:world.mirrorBoughs.length,reflectedSprigs:reflectedFlowers.count,mirrorInstances:reflection.objects,jadeMaterials:jade.materialCount,lamps:jade.lampCount,bays,cities:world.cities.length,towers:world.landmarks.length,ledges:world.ledges.length,beds:world.beds.length,terrainClearance:+minClearance.toFixed(2),solids:nav.obstacleCount,frames,maxTurn,collisions},null,2));
assert.equal(collisions.length,0,'A guided path or transfer intersects a solid');
assert(minClearance>.42,'Insufficient ground clearance');
assert(maxTurn<1.5,'Camera should turn smoothly at 60 fps');

for(const file of ['encounters.js','resonance.js','pond.js','blossoms.js','flight.js'])
  vm.runInThisContext(fs.readFileSync(path.join(root,'dist',file),'utf8'),{filename:file});
const bell=window.createResonance(THREE,world);
const pond=window.createPondPlay(THREE,world);
const flowers=window.createBlossomPlay(THREE,world);
const wake=window.createCloudWake(THREE,world,{reducedMotion:false});
const centerRay=new THREE.Raycaster();
keys.clear();camera.aspect=1.6;
for(const interaction of [bell,pond,flowers]){
  nav.visitEncounter(interaction.view);
  for(let i=0;i<12;i++)nav.update(1/60,0,keys);
  assert(!nav.isBlocked(p)&&p.distanceTo(interaction.view.eye)<.001);
  camera.updateMatrixWorld();centerRay.setFromCamera(new THREE.Vector2(0,0),camera);
  const hit=interaction.hit(centerRay.ray);
  assert(hit,'Center tap missed '+interaction.anchor.toArray());
  interaction.trigger(hit);
  for(let i=0;i<10;i++)interaction.update(1/60,camera);
  if(interaction===bell){
    assert(Math.abs(world.bell.pivot.rotation.z)>.05&&world.bell.wave.value.w>0);
    flowers.startle(bell.anchor);flowers.update(.1,camera);flowers.reset();
  }
  if(interaction===pond){
    assert(world.pondTouches.some(w=>w.w>0&&Math.abs(w.x-hit.x)<.001&&Math.abs(w.y-hit.z)<.001));
    assert(world.scene.getObjectByName('溅玉').count>0);
  }
  if(interaction===flowers){
    const shower=world.scene.getObjectByName('春风拂花');
    const firstPetals=shower.count;
    for(let i=0;i<60;i++)interaction.update(1/60,camera);
    assert(firstPetals>0&&firstPetals<shower.count&&shower.count>100,'Petals should unfurl in stages');
  }
  for(let i=0;i<160;i++)interaction.update(.1,camera);
  interaction.reset();
}
assert.equal(world.bell.pivot.rotation.z,0);
assert(world.pondTouches.every(w=>w.w===0));
assert.equal(world.scene.getObjectByName('春风拂花').count,0);
for(const city of world.cities){
  const above=city.pool.clone();above.y+=3;
  const ray=new THREE.Ray(above,new THREE.Vector3(0,-1,0));
  assert(pond.hit(ray).distanceTo(city.pool)<.001);
  above.x+=city.poolRadius+1;
  assert.equal(pond.hit(ray),null);
}
nav.visitEncounter(null);
let rideFrames=0,topSpeed=0;
while(nav.riding()){
  nav.update(1/60,0,keys);wake.update(1/60,camera,true);
  topSpeed=Math.max(world.slipstream.w,topSpeed);
  assert(!nav.isBlocked(p),'Obstruction on cloud flight '+p.toArray());
  assert(++rideFrames<500);
}
assert(rideFrames>450&&topSpeed>.95);
const endOfRide=p.clone();
nav.update(1/60,0,keys);
assert(p.distanceTo(endOfRide)<.001);
nav.visitEncounter(null);nav.update(.1,0,keys);const handoff=p.clone();
nav.drag(11,3);nav.update(.016,0,keys);
assert(!nav.riding()&&p.distanceTo(handoff)<.01);
const stationary=window.createBaiyuNavigation(THREE,camera,world,()=>{},true);
stationary.visitEncounter(null);assert(!stationary.riding()&&p.distanceTo(endOfRide)<.001);

// Feed real gesture handlers a tap with finger tremor, drag, cancelled tap
// and two contacts. None of the latter should send a second interaction.
const listeners={},fingers=new Map(),taps=[],drags=[],pinches=[];
const pad={addEventListener:(type,fn)=>listeners[type]=fn,setPointerCapture(){},classList:{add(){},remove(){}}};
window.bindWorldGestures(pad,fingers,{tap:(...p)=>taps.push(p),leave(){},hover(){}},
  {zoom:d=>pinches.push(d),drag:(...p)=>drags.push(p)},()=>{});
const event=(type,id,x)=>listeners[type]({type,pointerId:id,pointerType:'touch',button:0,clientX:x,clientY:205});
event('pointerdown',1,139);event('pointermove',1,140);event('pointerup',1,142);event('lostpointercapture',1,142);
event('pointerdown',1,100);event('pointermove',1,124);event('pointerup',1,100);
event('pointerdown',1,100);event('pointercancel',1,100);event('pointerup',1,100);
event('pointerdown',1,100);event('pointerdown',2,200);event('pointermove',2,240);event('pointerup',2,200);event('pointerup',1,100);
assert.deepEqual(taps,[[142,205]]);assert.deepEqual(drags,[[24,0]]);assert.deepEqual(pinches,[-120]);assert(!fingers.size);
console.log('Verified three interaction views, five ponds, cloud flight ('+rideFrames+' frames), reduced motion and gesture routing.');

function testSwordFlight(reducedMotion){
  const cam=new THREE.PerspectiveCamera(58,1.6,.12,1400);
  const nav=window.createBaiyuNavigation(THREE,cam,world,()=>{},reducedMotion);
  nav.mountSword();
  const f=nav.sword,s=f.state,p=s.position,keys=new Set(),before=p.clone();
  const intervals=[1/90,1/60,1/24,1/30,1/50,.09];
  let elapsed=0,frames=0;
  function step(){
    const dt=intervals[frames++%intervals.length];
    before.copy(p);elapsed+=dt;nav.update(dt,elapsed,keys);
    assert(s.active&&f.clear(p),'Unsafe flight '+s.route+' '+p.toArray());
    assert(!nav.isBlocked(cam.position),'Camera obstruction on '+s.route+' '+cam.position.toArray());
    assert(cam.matrixWorld.elements.every(Number.isFinite)&&cam.projectionMatrix.elements.every(Number.isFinite));
    assert(p.distanceTo(before)<42*dt+.001,'Sword teleported on '+s.route);
    return dt;
  }
  function fly(seconds,...held){
    const end=elapsed+seconds;
    held.forEach(k=>keys.add(k));
    while(elapsed<end)step();
    keys.clear();
  }
  const launch=p.clone();
  fly(.9);
  if(reducedMotion){
    assert(!s.route&&p.equals(launch)&&!s.speed,'Reduced motion should start hovering');
    fly(.6,'w');assert(s.speed>8);
    return;
  }
  assert(s.route&&s.speed>9);
  const heading=s.yaw;
  fly(.35,'w','d');assert(!s.route&&s.yaw>heading+.25&&s.bank<0);
  fly(.8,'w','shift');assert(s.speed>29&&s.boost>.5);
  f.cruise();fly(.72);assert(!s.cruise&&s.speed<.1);
  f.cruise();fly(.6);assert(s.cruise&&s.speed>9);
  f.cruise();fly(.6);assert(!s.cruise&&s.speed<.1);
  fly(.7,'e');assert(p.y>s.water+4);
  fly(1.25,'q');assert(p.y>s.water&&p.y<s.water+.55);
  f.cockpit();step();assert(s.first&&s.near&&cam.position.distanceTo(p)<2);
  f.cockpit();step();assert(!s.first&&!s.near&&cam.position.distanceTo(p)>4);
  nav.leaveSword();assert(!s.active&&!nav.riding()&&nav.getState().mode==='fly');

  // Complete the opening and all 19 connections without resetting between destinations.
  nav.mountSword();
  function arrive(){
    const end=elapsed+35,label=s.route;
    let skim=0,peak=0,gate=false;
    assert(label);
    while(s.route){
      const dt=step();
      assert(!s.stopped&&elapsed<end,'Stalled on '+label);
      if(p.y-s.water<.7&&s.speed>8)skim+=dt;
      if(skim>1&&Math.abs(p.z-22)<1&&Math.abs(p.x)<2&&p.y<15)gate=true;
      peak=Math.max(peak,p.y);
    }
    assert(s.remaining<.01&&s.velocity.length()<.01,'Did not arrive at '+label);
    return {skim,peak,gate};
  }
  const entry=arrive();
  assert(entry.skim>1&&entry.gate&&p.z<18,'Opening must skim the water and pass through the south gate');
  for(const [kind,targets] of [['city',world.cities],['tower',world.landmarks]]){
    for(const [i,target] of targets.entries()){
      assert(f.guideTo(kind,i),'No route to '+target.name);
      assert.equal(s.route,target.name);
      arrive();
      const at=target.basePosition||target.lookAt,dx=at.x-p.x,dz=at.z-p.z;
      assert(Math.hypot(dx,dz)<(target.radius?target.radius+13:24)&&
        Math.cos(s.yaw-Math.atan2(dx,-dz))>.99,'Wrong destination or heading at '+target.name);
    }
  }
  assert(f.guideTo('lake')&&arrive().skim>2);
  assert(f.guideTo('cloud')&&arrive().peak>48&&p.y>32);
  // The showcase must actually dive, flare and skim, in that order.
  assert(f.guideTo('dive'));
  const peaks={contact:0,impact:0,curve:0,shed:0};
  let maxFov=0,maxSpeed=0,steep=false,flare=false,wet=false,banked=false;
  const timeout=elapsed+34;
  while(s.route){
    step();
    assert(elapsed<timeout&&Object.values(s.motion).every(Number.isFinite));
    for(const key in peaks){
      const v=Math.abs(s.motion[key]);assert(v<=1.0001);
      peaks[key]=Math.max(peaks[key],v);
    }
    maxFov=Math.max(maxFov,cam.fov);maxSpeed=Math.max(maxSpeed,s.speed);
    if(p.y>10&&s.motion.dive>.7&&s.pitch<-.58)steep=true;
    if(steep&&s.motion.pull>.37)flare=true;
    if(flare&&p.y-s.water<.65&&s.speed>22)wet=true;
    if(wet&&Math.abs(s.bank)>.36)banked=true;
  }
  assert(peaks.contact>.8&&peaks.impact>.4&&peaks.curve>.5&&peaks.shed>.15,JSON.stringify(peaks));
  assert(steep&&flare&&wet&&banked&&maxSpeed>36&&maxFov>67&&p.z<18);
  nav.mountSword();fly(.3,'q');fly(2.8,'e','shift');
  const crest=p.y;
  assert(crest>42);fly(1.1,'shift','q');
  assert(s.speed>34&&s.motion.dive>.8&&s.pitch<-.57&&p.y<crest-19);
  fly(1.25,'shift','q');
  assert(p.y>=s.water+.4&&p.y<s.water+.67&&s.speed>26);
  f.cruise();fly(1.4);
  assert(cam.fov<57&&s.motion.rush<.01);
  nav.mountSword();
  assert(!s.motion.rush&&!s.motion.dive&&!s.motion.pull);
  console.log('Verified sword controls, gate, five cities, twelve towers, lake and clouds in '+frames+' mixed-duration frames.');
}
testSwordFlight(false);
testSwordFlight(true);

for(const file of ['wind-silk.js','head-data.js','visage.js','lotus-robes.js','rider.js','blade.js'])
  vm.runInThisContext(fs.readFileSync(path.join(root,'dist',file),'utf8'),{filename:file});
{
  const cam=new THREE.PerspectiveCamera(58,1.78,.12,1400);
  const nav=window.createBaiyuNavigation(THREE,cam,world,()=>{},false);
  const rig=window.createSwordRider(THREE,world),blade=window.createJadeBlade(THREE,world);
  const deck=new THREE.Group(),keys=new Set();
  deck.add(rig.root,blade.root);nav.mountSword();
  const f=nav.sword,s=f.state;
  const locks=rig.root.getObjectByName('墨发'),silk=rig.root.getObjectByName('云绦');
  assert(locks&&silk);
  const rest=locks.geometry.attributes.position.array.slice();
  assert(f.guideTo('dive'));
  let frames=0,dipped=false;
  while(s.route&&frames<720){
    const dt=[1/60,.08,.05,.11][frames%4];
    nav.update(dt,s.time,keys);deck.position.copy(s.position);
    deck.rotation.set(s.pitch,-s.yaw,s.bank,'YXZ');
    rig.update(dt,s);deck.updateMatrixWorld(true);blade.update(dt,s,cam);
    if(s.motion.dive>.85){
      dipped=true;
      assert(locks.geometry.attributes.position.array.some((v,i)=>Math.abs(v-rest[i])>.27));
    }
    if(frames++%16===0)deck.traverse(o=>{
      if(!o.isMesh)return;
      for(const attr of ['position','normal'])assert(o.geometry.attributes[attr].array.every(Number.isFinite));
      if(o.name.includes('绣纹')&&o.geometry.attributes.position.usage===THREE.DynamicDrawUsage){
        const copy=o.geometry.clone();copy.computeVertexNormals();
        const actual=o.geometry.attributes.normal.array;
        assert(copy.attributes.normal.array.every((v,i)=>Math.abs(v-actual[i])<.001),'Inconsistent cloth normals');
        copy.dispose();
      }
    });
  }
  assert(!s.route&&dipped);
  rig.reset();blade.reset();
  assert(locks.geometry.attributes.position.array.every((v,i)=>Math.abs(v-rest[i])<.0001));
  console.log('Verified animated figure, moving cloth normals, loose hair, blade and reset over '+frames+' additional frames.');
}
