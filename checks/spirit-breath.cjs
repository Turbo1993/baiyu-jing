const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const source=path.resolve(__dirname,'../dist'),T=require(path.join(source,'vendor/three.min.js'));
const window={};
vm.runInNewContext(fs.readFileSync(path.join(source,'spirit-breath.js'),'utf8'),{window},{filename:'spirit-breath.js'});
let frames=0,peak=0;
for(const reducedMotion of [false,true]){
  const world={scene:new T.Scene(),quality:0},camera=new T.PerspectiveCamera(47,16/9,.12,1400);
  const renderer={domElement:{height:480}};
  const field=window.createSpiritBreath(T,world,{reducedMotion,renderer});
  const [root]=world.scene.children;
  const [lotus,bands,dust,petals]=root.children;
  const mirror=window.createSpiritBreath(T,{scene:new T.Group()},{portrait:true,reducedMotion});
  assert.equal(mirror.root.children.length,1);
  mirror.update(.04,6);
  const pad=mirror.root.children[0];
  assert.equal(pad.geometry.index.count,lotus.geometry.index.count);
  assert.equal(pad.material.blendSrcAlpha,T.OneFactor);
  assert.equal(pad.material.blendDstAlpha,T.OneMinusSrcAlphaFactor);
  assert.equal(pad.material.uniforms.tide.value.x,1);
  assert.equal(pad.material.uniforms.sky.value.x,reducedMotion?0:.04);
  const s={time:0,position:new T.Vector3(),groundNormal:new T.Vector3(),sit:0,near:false,burst:0};
  const up=new T.Vector3(0,1,0);
  assert(!root.visible);
  assert.equal(root.children.length,4);
  for(const {material:m,geometry:g} of root.children){
    assert(m.transparent&&m.depthTest&&!m.depthWrite);
    assert(m.forceSinglePass);
    assert.equal(m.blendSrcAlpha,T.ZeroFactor);assert.equal(m.blendDstAlpha,T.OneFactor);
    for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite));
    if(g.index){
      const indices=g.index.array;
      assert(indices.every(k=>k<g.attributes.position.count));
      // An incorrect column offset used to draw one opaque blue sector
      // 48 times and one strip of each petal six times.
      assert.equal(new Set(indices).size,g.attributes.position.count,'unreferenced grid columns');
      const cells=new Set();
      for(let k=0;k<indices.length;k+=3)cells.add(indices.slice(k,k+3).sort().join(','));
      assert.equal(cells.size,indices.length/3,'duplicate triangles');
    }
  }
  for(let i=0;i<800;i++){
    const dt=[1/60,1/120,.1,1/45][i%4];
    s.time+=dt;
    s.position.set(i*.021,5+.4*Math.cos(i*.012),i*-.02);
    s.groundNormal.set(.4*Math.sin(i*.043),1,.17*Math.cos(i*.035)).normalize();
    s.sit=T.MathUtils.clamp(Math.min((i-75)/54,(660-i)/42),0,1);
    s.level=Math.floor(i/127);s.energy=(i%129)/129;s.night=i>383;
    s.burst=i%129<64?1-i%129/64:0;s.breath=.5+.5*Math.sin(s.time*2);
    world.quality=i%3;s.near=i%67===0;
    camera.position.copy(s.position).addScaledVector(up,1.34);camera.position.z+=4;
    camera.lookAt(s.position);camera.updateMatrixWorld();
    field.update(dt,s,camera);world.scene.updateMatrixWorld(true);
    assert(root.visible&&root.position.equals(s.position)&&dust.visible);
    const show=T.MathUtils.smoothstep(s.sit,.05,.98)>.001;
    assert.equal(lotus.visible,show);
    assert.equal(bands.visible,show&&!s.near);
    assert(!petals.visible||(!reducedMotion&&s.sit>.05&&!s.near&&s.burst>0));
    if(lotus.visible)assert(up.clone().applyQuaternion(lotus.quaternion).distanceTo(s.groundNormal)<1e-5);
    const uniforms=lotus.material.uniforms;
    assert(uniforms.sky.value.toArray().every(Number.isFinite));
    assert(uniforms.tide.value.toArray().every(Number.isFinite));
    if(reducedMotion)assert.equal(uniforms.sky.value.x,0);
    let triangles=0;
    for(const {geometry:g,visible} of root.children){
      if(!visible)continue;
      const max=(g.index||g.attributes.position).count,count=g.drawRange.count;
      if(Number.isFinite(count))assert(count<=max);
      if(g.index)triangles+=Math.min(count,max)/3;
    }
    peak=Math.max(peak,triangles);
    if(i%109===0){field.reset();assert(!root.visible);}
    frames++;
  }
}
assert(peak<5600);
console.log('Verified lotus slopes, spirit flow, breakthrough, mixed tiers, reduced motion and resets over',frames,'frames. Peak',peak,'triangles.');
