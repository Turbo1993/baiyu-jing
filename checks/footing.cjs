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
const s=nav.land(),foot=nav.footing,p=s.position;
let frames=0,time=0;
function grounded(){
  assert(Number.isFinite(p.y));
  assert.equal(foot.surface(p.x,p.z),p.y);
  assert(Math.abs(s.groundNormal.length()-1)<1e-5);
  assert(camera.matrixWorld.elements.every(Number.isFinite));
  assert(Number.isFinite(camera.fov));
}
function walk(seconds,buttons='',fps=60){
  const keys=new Set(buttons.split(' '));
  for(let i=0;i<seconds*fps;i++){
    nav.update(1/fps,time+=1/fps,keys);
    grounded();
    frames++;
  }
}
function launchAndReturn(){
  assert(nav.mountSword(true));
  assert(nav.riding()&&!nav.walking());
  const pos=nav.sword.state.position;
  assert(nav.sword.clear(pos));
  assert(pos.y>foot.surface(pos.x,pos.z));
  nav.land();
  assert(nav.walking()&&!nav.sword.state.active);
  assert(!s.sitting&&s.sit===0&&s.moved<.01&&s.descent>0);
  grounded();
}

assert.equal(s.place,'凌云桥');
walk(1,'w');
assert(s.speed>2&&s.speed<2.36&&s.gait>0);
const rest=p.clone();
assert(foot.sit());
walk(.3);assert(s.sit>0&&s.sit<1);
walk(.6);assert.equal(s.sit,1);
nav.drag(46,26);nav.zoom(-320);
walk(.8);assert(p.equals(rest)&&s.speed===0);
walk(.15,'arrowup');assert(!s.sitting&&p.equals(rest));
walk(1,'arrowup');assert(p.distanceTo(rest)>1);
s.throttle=1;s.helm=.2;s.strafe=.3;foot.stop();
assert(!s.speed&&!s.throttle&&!s.helm&&!s.strafe&&!s.velocity.length());
const eye=camera.position.clone();
assert.equal(foot.takeoff(()=>false),false);
assert(camera.position.equals(eye)&&nav.walking());

const halls=['凌霄楼','紫微楼','扶光楼','听澜楼','瑶华楼'];
assert.equal(world.cities.length,5);
for(const [i,city] of world.cities.entries()){
  nav.land(i);
  assert.equal(s.location,city.name);
  assert(!s.near&&s.moved===0);
  walk(i===0?13:4.5,'w');
  assert.equal(s.place,halls[i]);
  const hall=world.landmarks.find(t=>t.name===halls[i]),base=hall.basePosition;
  if(i){
    assert(Math.abs(p.y-(base.y-.25+.24*hall.size+.009))<.018,'stopped below the landing of '+halls[i]);
    assert(Math.max(Math.abs(p.x-base.x),Math.abs(p.z-base.z))<4.4*hall.size,'outside '+halls[i]);
  }
  foot.sit();walk(1);launchAndReturn();
  assert.equal(foot.surface(city.pool.x,city.pool.z),-Infinity);
  foot.land(city.pool);
  assert(s.moved>city.poolRadius);
  grounded();
}
assert.equal(world.landmarks.length,12);
for(let i=0;i<world.landmarks.length;i++){
  nav.land(null,i);
  walk(2,'w shift');
  launchAndReturn();
}

// Follow the entire avenue, including the gate, the great hall and skewed
// north bridge. Repeat with coarse frames to exercise collision substeps.
for(const fps of [60,12,8]){
  nav.land(0);walk(16,'w shift',fps);
  assert.equal(s.cityIndex,1);
  assert(p.z< -60);
  nav.land(0);walk(5,'s shift',fps);
  assert.equal(s.cityIndex,3);
  assert(p.z>56);
}
assert.equal(world.skyBridges.length,3);
for(const b of world.skyBridges){
  const heading=Math.atan2(b.ux,-b.uz);
  const at=u=>({x:b.ux*u,z:b.uz*u});
  const along=()=>p.x*b.ux+p.z*b.uz;
  foot.land(at(b.start-.5),heading);
  walk(5.4,'w shift');
  assert(along()>b.end+1&&s.cityIndex!==0);
  foot.land(at(b.end+1),heading+Math.PI);
  walk(5.4,'w shift');
  assert(along()<b.start&&s.cityIndex===0);
  foot.land(at((b.start+b.end)/2),heading);
  walk(1,'d shift',12);
  const lateral=Math.abs(p.x*b.uz-p.z*b.ux);
  assert(lateral>1.4&&lateral<=1.59);
}
foot.land({x:160,z:160});
assert(s.moved>100);grounded();
nav.land(0);foot.sit(true);walk(1);
assert.equal(world.lotusBases.length,10);
for(let i=0;i<180;i++){
  foot.look(2*Math.PI/.005/180,0);walk(1/30,'',30);
  for(const [x,y,z,k=1] of world.lotusBases){
    const eye=camera.position;
    if(eye.y>y+.79*k&&eye.y<y+2.12*k)
      assert(Math.hypot(eye.x-x,eye.z-z)>.92*k,'The lens intersected a lotus lamp');
  }
  for(const x of [-3.36,3.36]){
    const eye=camera.position;
    if(eye.y<world.roadLevel(29.25)+1.5)
      assert(Math.hypot(eye.x-x,eye.z-29.25)>.42,'The lens intersected a carved rail post');
  }
}
const portrait=window.createBaiyuNavigation(THREE,new THREE.PerspectiveCamera(55,.65,.12,1400),world,()=>{},true);
const still=portrait.land();
portrait.footing.sit();
assert.equal(still.sit,1);
portrait.footing.sit(false);
assert.equal(still.sit,0);
console.log('Ground navigation OK:',frames,'frames, 5 cities, 12 towers, 4 bridges, meditation and sword transitions');
