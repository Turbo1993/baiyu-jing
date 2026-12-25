/* Check real actor and contact buffers without WebGL or a player's saves. */
const assert=require('node:assert/strict');
const path=require('node:path');
const base=path.resolve(__dirname,'../dist');
const T=require(path.join(base,'vendor/three.min.js'));
global.window={};
for(const source of ['head-data','ambient-data','visage','wind-silk','lotus-robes','rider','gestures','immortals','hermit','sites'])
  require(path.join(base,source+'.js'));

function verify(g,key,channels=1){
  const N=g.getAttribute('position').count;
  assert.ok(g.index.count&&g.index.count%3===0);
  assert.ok(g.index.array.every(i=>i>=0&&i<N),key);
  for(const [label,attr] of Object.entries(g.attributes)){
    if(!attr.isInstancedBufferAttribute)assert.equal(attr.count,N,key+' '+label);
    assert.ok(attr.array.every(Number.isFinite),key+' '+label);
  }
  const raw=Buffer.from(window.BaiyuAmbient[key],'base64');
  assert.equal(raw.length,N*channels,key+' visibility bake out of date');
  assert.ok(raw.some(c=>c<167)&&raw.some(c=>c>238),key);
  if(g.attributes.contact)assert.ok(g.attributes.contact.normalized&&raw.equals(Buffer.from(g.attributes.contact.array)));
}
const start=performance.now();
for(const i of [0,1,2])window.createLotusVestments(T,{},{},{value:0},i);
window.prepareBaiyuSpirits(T);window.prepareSeaHermit(T);
const props=[];
for(const i of [0,1,2,4]){
  const g=window.prepareBaiyuRegalia(T,i),low=g.farMesh;
  assert.equal(low.attributes.position,g.attributes.position);
  assert.equal(low.attributes.normal,g.attributes.normal);
  assert.equal(low.attributes.color,g.attributes.color);
  verify(low,'tool'+i);
  assert.ok(low.index.count<g.index.count*.62);
  props.push([g.index.count/3,low.index.count/3]);
}
console.log('Regalia triangles near / far',props);
const hot=performance.now();
const mirror=window.createImmortalMirror(T),world=window.createImmortalMirror(T);
const [body,face,sage,prop]=mirror.root.children;
assert.equal(body.geometry.attributes.position,world.root.children[0].geometry.attributes.position);
assert.notEqual(body.geometry.attributes.atlasPose,world.root.children[0].geometry.attributes.atlasPose);
assert.notEqual(body.instanceMatrix,world.root.children[0].instanceMatrix);
assert.equal(sage.geometry,world.root.children[2].geometry);
verify(body.geometry,'coat',4);verify(face.geometry,'face',4);verify(sage.geometry,'sage3');
const peaks=[],original=sage.geometry;
sage.detail(false);
assert.equal(sage.geometry.attributes.position,original.attributes.position);
assert.ok(sage.geometry.index.count<original.index.count*.52);
sage.detail(true);
world.select(0);
const X=world.root.children[0].geometry.attributes.atlasPose.getX(0);
for(const id of [0,1,2,3,4]){
  mirror.select(id);
  const single=id===3;
  assert.equal(body.visible,!single);assert.equal(face.visible,!single);
  assert.equal(sage.visible,single);assert.equal(prop.visible,!single);
  assert.equal(body.count,single?0:1);assert.equal(face.count,body.count);
  assert.equal(X,world.root.children[0].geometry.attributes.atlasPose.getX(0));
  if(!single){
    verify(prop.geometry,'tool'+id);
    assert.equal(face.geometry.attributes.portrait.getX(0),body.geometry.attributes.atlasPose.getX(0));
    for(const [k,name] of ['sleeveLeft','sleeveRight'].entries()){
      const v=new T.Vector3().fromBufferAttribute(body.geometry.attributes[name],0);
      const dest=new T.Vector3(...window.baiyuSleeves[id][k]).multiplyScalar(.001);
      assert.ok(v.distanceTo(dest)<1e-6);
      const cloth=prop.geometry.attributes.position,p=new T.Vector3();
      let best=Infinity;
      for(let i=0;i<cloth.count;i++)best=Math.min(best,p.fromBufferAttribute(cloth,i).distanceTo(dest));
      assert.ok(best<.041,'open wrist '+id+' '+k);
    }
  }
  peaks.push(mirror.root.children.reduce((n,o)=>n+(o.visible?o.geometry.index.count/3:0),0));
}
const pool=(g,m,n)=>{const set=new T.InstancedMesh(g,m,n);set.count=0;return set;};
const crowd=window.createBaiyuSpirits(T,{value:0},pool);
const full=crowd.body.geometry.index.count+crowd.portrait.geometry.index.count;
crowd.detail(false);
const far=crowd.body.geometry.index.count+crowd.portrait.geometry.index.count;
assert.ok(far<full*.43);
assert.equal(body.geometry.index.count+face.geometry.index.count,full);
crowd.detail(true);
assert.equal(full,crowd.body.geometry.index.count+crowd.portrait.geometry.index.count);
const startHero=performance.now();
const hero=window.createSwordRider(T,{quality:0});
const other=window.createSwordRider(T,{quality:2,wardrobe:true});
const end=performance.now();
const cache=new Map([['归云 · 玉容','hero0'],['雪照 · 流云半束','hero1'],['霜华 · 镂银莲冠','hero2'],['月白 · 交领云纹与双股玉佩','hero6']]);
for(const [name,key] of cache){
  const a=hero.root.getObjectByName(name),b=other.root.getObjectByName(name);
  verify(a.geometry,key);
  assert.equal(a.geometry,b.geometry);
  assert.notEqual(a.material,b.material);
}
hero.detail({position:new T.Vector3(0,1,6)},new T.Vector3());
for(const name of cache.keys()){
  const a=hero.root.getObjectByName(name),b=other.root.getObjectByName(name);
  assert.notEqual(a.geometry,b.geometry);
  assert.equal(a.geometry.attributes.position,b.geometry.attributes.position);
}
console.log('Six characters, wrist contact, baked visibility, gallery isolation and shared LOD buffers OK.');
console.log('NPC near faces',peaks.join('/'),'common body+head',full/3,'->',far/3);
console.log('Idle prefill',Math.round(hot-start),'ms. Two warm rigs',Math.round(end-startHero),'ms.');
