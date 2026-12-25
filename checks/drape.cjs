// Occlusion test for the crossed-leg pose. Project the live meshes through a
// small depth buffer so this can run with Node, without WebGL or a GPU.
const assert=require('node:assert/strict');

module.exports=function checkDrape(T,rig){
  rig.ground(.12,{sit:1,breath:0});
  const root=rig.root,coat=root.getObjectByName('御剑仙人 · 绣纹');
  root.updateMatrixWorld();
  // Before the first waist ring, the mesh contains boots and trousers.
  const end=coat.geometry.attributes.crease.array.findIndex(x=>x!==0);
  assert.ok(end>500 && end<3000,'waist seam present');
  const xyz=[],triangles=[],pt=new T.Vector3();
  function append(mesh){
    const geom=mesh.geometry,attr=geom.attributes.position,base=xyz.length/3;
    for(let i=0;i<attr.count;i++){
      pt.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld);
      xyz.push(pt.x,pt.y,pt.z);
    }
    for(const i of geom.index.array)triangles.push(base+i);
  }
  append(coat);
  root.traverseVisible(m=>{
    if(m!==coat&&m.isMesh&&m.geometry.index&&m.name!=='足下凝影')append(m);
  });
  const width=420,depth=new Float32Array(width**2),label=new Int32Array(depth.length);
  const proj=new Float32Array(xyz.length);
  function exposed(yaw,pitch){
    depth.fill(-Infinity);label.fill(-1);
    const d=Math.sin(yaw),e=Math.cos(yaw),f=Math.cos(pitch),h=Math.sin(pitch);
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i],y=xyz[i+1],z=xyz[i+2],forward=d*x-e*z;
      proj[i]=210+300*(e*x+d*z);
      proj[i+1]=210+300*(y*f-forward*h);
      proj[i+2]=y*h+forward*f;
    }
    for(let i=0;i<triangles.length;i+=3){
      const a=triangles[i]*3,b=triangles[i+1]*3,c=triangles[i+2]*3;
      const x0=proj[a],y0=proj[a+1],x1=proj[b],y1=proj[b+1],x2=proj[c],y2=proj[c+1];
      const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0,det=dx*ey-dy*ex;
      if(Math.abs(det)<.00001)continue;
      const loX=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),hiX=Math.min(width-1,Math.max(x0,x1,x2));
      const loY=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),hiY=Math.min(width-1,Math.max(y0,y1,y2));
      for(let x=loX;x<=hiX;x++)for(let y=loY;y<=hiY;y++){
        const u=((x-x0)*ey-(y-y0)*ex)/det,v=((y-y0)*dx-(x-x0)*dy)/det;
        if(u<0||v<0||u+v>1)continue;
        const z=proj[a+2]*(1-u-v)+proj[b+2]*u+proj[c+2]*v,j=y*width+x;
        if(z>depth[j]){depth[j]=z;label[j]=triangles[i];}
      }
    }
    // The soles are allowed to peek out beneath the final 26 mm of silk.
    let count=0,visible=0;
    for(const i of label)if(i>=0){
      visible++;
      if(i<end&&xyz[i*3+1]>.026)count++;
    }
    assert.ok(visible>20000,'crop must contain the seated figure');
    return count;
  }
  let worst=0;
  for(const pitch of [0,.33,.56])for(let step=0;step<8;step++){
    const count=exposed(step*Math.PI/4,pitch);
    assert.ok(count<=5,'trouser clipping at view '+step+' / '+pitch+' rad, '+count+' pixels');
    worst=Math.max(worst,count);
  }
  rig.reset();
  console.log('24 seated views, maximum exposed trouser pixels',worst);
};
