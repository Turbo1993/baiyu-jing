// Exercise the shared flight / pedestrian rig without a DOM or WebGL context.
const assert=require('node:assert/strict');
const T=require('../dist/vendor/three.min.js');
global.window={};
require('../dist/wind-silk.js');
require('../dist/head-data.js');require('../dist/visage.js');require('../dist/lotus-robes.js');require('../dist/rider.js');

for(const quality of [0,2]){
const rig=window.createSwordRider(T,{quality});
const {root}=rig,torso=root.getObjectByName('交领云裳');
const shade=root.getObjectByName('足下凝影'),u=shade.material.uniforms;
const robe=root.getObjectByName('御剑仙人 · 绣纹').geometry.attributes.position;
const meshes=()=>{const all=[];root.traverse(o=>{if(o.isMesh&&o!==shade)all.push(o);});return all;};
const bodies=meshes(),initial=bodies.map(m=>m.geometry.attributes.position.array.slice());
const point=new T.Vector3();
let minGap=Infinity,frames=0;
function checkFloor({slope=0,crossSlope=0}){
  root.updateMatrixWorld();
  assert(shade.visible);
  assert.equal(u.grade.value.x,crossSlope);
  assert.equal(u.grade.value.y,slope);
  for(const mesh of bodies){
    const {position:p,normal:n}=mesh.geometry.attributes;
    let gap=Infinity;
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
      gap=Math.min(gap,point.y-point.x*crossSlope+point.z*slope);
      if(!Number.isFinite(n.getX(i)+n.getY(i)+n.getZ(i)))assert.fail(mesh.name+' normal');
    }
    assert(Number.isFinite(gap)&&gap>=-.0001,mesh.name+' ground clearance '+gap+' at '+frames);
    minGap=Math.min(minGap,gap);
  }
  frames++;
}
assert.equal(shade.visible,false);
require('./drape.cjs')(T,rig);
for(const altitude of [2,.85,.2,0]){
  rig.ground(1/90,{altitude});
  assert(Math.abs(shade.position.y+altitude)<1e-6);
  assert(Math.abs(u.pressure.value-(1-T.MathUtils.smoothstep(altitude,0,1.55)))<1e-6);
}
const stand=torso.position.y;
rig.ground(1/60,{land:1});
assert(torso.position.y<stand-.09);
checkFloor({});

// In the full-support part of a stride, the sole stays in world space.
for(const [speed,stride] of [[2.35,.835],[5.9,1.5]]){
  for(let i=0;i<16;i++)rig.ground(.1,{speed});
  const right=q=>{
    rig.ground(1/60,{speed,gait:q*2*Math.PI});
    assert(u.right.value.z>.999);
    return u.right.value.y-2*q*stride;
  };
  assert(Math.abs(right(.14)-right(.18))<.00001,'foot sliding');
  const lift=[];
  for(let i=0;i<30;i++){
    const s={speed,gait:2*Math.PI*i/30,turn:Math.sin(.21*i),slope:.28,crossSlope:-.35};
    rig.ground(1/30,s);
    lift.push(Math.max(u.left.value.z,u.right.value.z));
    if(i%3===0)checkFloor(s);
  }
  if(speed===2.35)assert(Math.min(...lift)>.9);
  else assert(Math.min(...lift)<.85);
}

// Grade limits, kneeling, breath, breakthrough, standing and getting airborne.
for(const slope of [-.6,0,.6]){
  const s={slope,crossSlope:-slope||0,sit:0,breath:0};
  for(let i=0;i<=24;i++){
    s.sit=i/24;rig.ground(1/30,s);checkFloor(s);
  }
  assert(Math.abs(torso.position.y-.26)<.002);
  assert.equal(u.sitting.value,1);
  const exhale=torso.position.y;
  rig.ground(.06,{...s,breath:1,night:true});
  assert(torso.position.y>exhale+.01);
  const version=robe.version;
  for(let i=0;i<60;i++)rig.ground(1/60,s);
  assert(robe.version-version<=(quality===0?24:42),'idle rig budget');
  for(let i=0;i<=20;i++){
    rig.ground(.12,{...s,burst:1-i/20,night:true});
    if(i%5===0)checkFloor(s);
  }
  for(let i=19;i>=0;i--){
    s.sit=i/20;rig.ground(i%2?.02:.055,s);
    if(i%3===0)checkFloor(s);
  }
  assert(Math.abs(torso.position.y-stand)<.02);
  rig.update(1/60,{speed:19,boost:1,turn:.9});
  assert(!shade.visible);
  rig.reset();
  assert(!shade.visible);
  meshes().forEach((mesh,i)=>{
    assert.equal(mesh,bodies[i]);
    assert.deepEqual(mesh.geometry.attributes.position.array,initial[i]);
  });
}
for(const airborne of [false,true]){
  const at=airborne?rig.update:rig.ground;
  at(.09,{speed:airborne?17:0});
  const y=torso.rotation.y;
  rig.cast();
  let twist=0;
  for(let i=0;i<21;i++){
    at(1/30,{speed:airborne?17:0,night:true});
    twist=Math.max(twist,torso.rotation.y-y);
    if(!airborne&&i%3===0)checkFloor({});
    for(const mesh of bodies)assert(mesh.geometry.attributes.position.array.every(Number.isFinite),mesh.name);
  }
  assert(twist>.25&&Math.abs(torso.rotation.y-y)<.01,'slash and release');
  rig.reset();
}
const quiet=window.createSwordRider(T,{quality:0},{reducedMotion:true});
quiet.ground(.01,{sit:1});
const quietBody=quiet.root.getObjectByName('交领云裳');
const pose=quietBody.position.clone();
quiet.ground(.12,{sit:1,burst:1,breath:1,night:true});
assert(quietBody.position.equals(pose));
console.log('Rig OK at tier',quality,'Full mesh floor checks',frames,'minimum gap (mm)',(1e3*minGap).toFixed(2));
}
