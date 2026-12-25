/* 凌云桥 · 如意穿花, generated with Blender. Vertex records in Y-up metres. */
(function(){
  'use strict';
  const pieces=/*MODEL*/[];
  window.carveBalustrades=function(T,group,materials,spans){
    pieces.forEach(([count,packed],slot)=>{
      const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0)), view=new DataView(bytes.buffer);
      const pos=new Float32Array(count*3),normal=new Float32Array(count*3);
      const idx=new Uint16Array((bytes.length-count*9)/2);
      for(let i=0;i<count;i++)for(let j=0;j<3;j++){
        pos[i*3+j]=view.getInt16(i*9+j*2,true)/24000;
        normal[i*3+j]=view.getInt8(i*9+6+j)/127;
      }
      for(let i=0;i<idx.length;i++)idx[i]=view.getUint16(count*9+2*i,true);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(pos,3));
      g.setAttribute('normal',new T.BufferAttribute(normal,3));
      g.setIndex(new T.BufferAttribute(idx,1));
      // The detail manager sorts individual bays, then issues one draw per distance.
      if(spans.length){
        const part=spans;
        const mesh=new T.InstancedMesh(g,materials[slot],part.length);
        mesh.name='如意穿花 · '+slot;
        mesh.castShadow=mesh.receiveShadow=true;
        part.forEach((m,i)=>mesh.setMatrixAt(i,m));
        mesh.computeBoundingSphere();group.add(mesh);
      }
    });
  };
})();
