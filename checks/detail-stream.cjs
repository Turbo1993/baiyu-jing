// Compare incremental index uploads to a full buffer on each draw.
// Deliberately skip some draws just as a frustum-culled GPU mesh would.
const assert=require('node:assert/strict');
const T=require('../dist/vendor/three.min.js');
global.window={};
require('../dist/detail-budget.js');
const scene=new T.Scene();
const geo=new T.BufferGeometry(),positions=[];
for(let k=0;k<40;k++){
  const x=(k%8-4)*5,z=Math.floor(k/8)*6;
  const panel=new T.PlaneGeometry(3,3,16,12).translate(x,0,z).toNonIndexed();
  positions.push(...panel.attributes.position.array);
}
geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
const mesh=new T.Mesh(geo,new T.MeshBasicMaterial());mesh.castShadow=true;
scene.add(mesh);
const budget=window.createDetailBudget(T,{scene});
const cam=new T.PerspectiveCamera(55,1.65,.1,140);
let index,upload,draws=0,fullBytes=0,sentBytes=0;
for(let i=0;i<480;i++){
  cam.position.set(12*Math.sin(i*.043),1,33-36*Math.sin(i*.019));
  cam.lookAt(13*Math.sin(i*.041),0,6);
  budget.update(cam,i%76<6?2:i%52<10?1:0,i%73===0);
  if(mesh.geometry===geo||i%6<2)continue;
  index=mesh.geometry.index;
  if(!upload)upload=new index.array.constructor(index.array.length);
  for(const r of index.updateRanges){
    upload.set(index.array.subarray(r.start,r.start+r.count),r.start);
    sentBytes+=r.count*upload.BYTES_PER_ELEMENT;
  }
  if(index.updateRanges.length)fullBytes+=mesh.geometry.drawRange.count*upload.BYTES_PER_ELEMENT;
  index.clearUpdateRanges();
  const end=mesh.geometry.drawRange.count;
  assert.deepEqual(upload.subarray(0,end),index.array.subarray(0,end));
  draws++;
}
assert(draws>200&&sentBytes>0&&sentBytes<fullBytes);
console.log('Verified',draws,'streaming draws, including skipped frames. Synthetic buffer bytes:',sentBytes,'vs',fullBytes);

// Two separate rocks, each with an extra vertex appended at the end of
// the common buffer. No face of the rock behind the eye should survive,
// and the visible rock must keep every face when seen up close.
const field=new T.Scene(),rocks=new T.Group(),stone=new T.BufferGeometry();
rocks.name='云根千叠';field.add(rocks);
const a=new T.PlaneGeometry(4,4,20,20),b=a.clone().translate(0,0,40);
const verts=[...a.attributes.position.array,...b.attributes.position.array];
const n=a.attributes.position.count;
const faces=[...a.index.array].map(k=>k===0?2*n:k);
const next=[...b.index.array].map(k=>k===0?2*n+1:k+n);
verts.push(...verts.slice(0,3),...verts.slice(3*n,3*n+3));
stone.setAttribute('position',new T.Float32BufferAttribute(verts,3));
stone.setIndex(faces.concat(next));
const island=new T.Mesh(stone,new T.MeshBasicMaterial());rocks.add(island);
const terrain=window.createDetailBudget(T,{scene:field});
for(const [z,sz,indices] of [[7,0,faces],[33,40,next],[7,0,faces]]){
  cam.position.set(0,0,z);cam.lookAt(0,0,sz);
  terrain.update(cam,0);
  assert.equal(island.geometry.drawRange.count,indices.length);
  assert.deepEqual(Array.from(island.geometry.index.array.slice(0,indices.length)),indices);
}
console.log('Verified shared rock edges, appended vertices and both camera directions.');
