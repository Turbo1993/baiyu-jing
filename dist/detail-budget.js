/* Screen-space geometry budget. Keep original meshes and material bindings so
   the mirror, shadows and high-detail mode can still use the authored scene. */
(function () {
  window.createDetailBudget = function (T, world) {
    const scene=world.scene, batches=[], singles=[], cache=new WeakMap();
    const matrix=new T.Matrix4(), previous=new T.Matrix4(), frustum=new T.Frustum();
    const center=new T.Vector3(), sphere=new T.Sphere(), bounds=new T.Box3();

    // Only the index stream changes. UVs, hand-painted vertex colours, shader
    // inputs and normals still come from the original sampled vertices.
    function indexed(g,indices) {
      const out=new T.BufferGeometry();
      for(const attr in g.attributes)out.setAttribute(attr,g.attributes[attr]);
      out.setIndex(new T.BufferAttribute(indices,1));
      out.boundingBox=g.boundingBox;out.boundingSphere=g.boundingSphere;
      return out;
    }
    function sourceIndex(g) {
      if(g.index)return g.index.array;
      const n=g.attributes.position.count;
      const a=n>65535?new Uint32Array(n):new Uint16Array(n);
      for(let i=0;i<n;i++)a[i]=i;
      return a;
    }
    // Cluster vertices in object space. Use a small linear-probe table instead
    // of allocating strings or a Vector3 for each sample during page load.
    function simplify(g,src,step,parts,level,profile) {
      const p=g.attributes.position.array,n=p.length/3,inv=1/step;
      const dst=new src.constructor(src.length), remap=new Uint32Array(n);
      const size=1<<Math.ceil(Math.log2(n*1.6)),mask=size-1;
      const keys=new Float64Array(size), slots=new Uint32Array(size);
      for(let i=0;i<n;i++){
        // Do not weld pine billboards or pagoda trim to the cliff behind
        // them. The sign of this attribute selects the atlas in the shader.
        if(g.attributes.strata&&g.attributes.strata.getZ(i)!==0){remap[i]=i;continue;}
        const x=Math.round(p[3*i]*inv),y=Math.round(p[3*i+1]*inv),z=Math.round(p[3*i+2]*inv);
        const key=(x*65536+y)*65536+z;
        let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&mask;
        while(slots[h]&&keys[h]!==key)h=(h+1)&mask;
        if(!slots[h]){slots[h]=i+1;keys[h]=key;}
        remap[i]=slots[h]-1;
      }
      // Re-sample the original parametric surfaces where row boundaries
      // are known. Always retain both eaves and all four roof corners.
      if(profile==='roof'||profile==='wood'){
        const closed=profile==='wood', distant=level===2;
        for(let j=0;j<src.length;){
          const k=src[j], pitch=closed?src[j+4]-k:Math.max(src[j+1],src[j+2])-k;
          const nu=closed?pitch:pitch-1,row=nu*6;
          if(pitch<2||pitch>1024||Math.min(src[j+1],src[j+2])!==k+1||src[j+row-6]!==k+nu-1){
            j+=3;continue;
          }
          let nv=1;
          while(src[j+row*nv]===k+pitch*nv&&src[j+row*(nv+1)-6]===k+pitch*nv+nu-1&&
                src[j+row*nv+1]===src[j+1]+nv*pitch&&src[j+row*nv+2]===src[j+2]+nv*pitch)nv++;
          j+=row*nv;
          if(closed&&distant&&g.attributes.wood.getW(k)<.019)continue;
          const stride=distant?4:2;
          // A ridge with a duplicated UV seam still needs three sides.
          const a=3*k,b=3*(k+nu);
          const seam=closed||(nu>=3&&Math.abs(p[a]-p[b])+Math.abs(p[a+1]-p[b+1])+Math.abs(p[a+2]-p[b+2])<.001);
          const w=Math.min(nu,Math.max(seam?3:2,Math.round(nu/stride)));
          const h=Math.min(nv,Math.max(closed?1:2,Math.round(nv/stride)));
          for(let v=0;v<=nv;v++){
            const offset=k+Math.round(Math.round(v*h/nv)*nv/h)*pitch;
            for(let u=0;u<pitch;u++){
              const x=Math.round(Math.round(u*w/nu)*nu/w);
              remap[k+v*pitch+u]=offset+(closed&&x===pitch?0:x);
            }
          }
        }
      }
      let written=0;
      for(const part of parts){
        const start=written;
        for(let j=part.from;j<part.to;j+=3){
          const a=remap[src[j]],b=remap[src[j+1]],c=remap[src[j+2]];
          if(a===b||b===c||c===a)continue;
          dst[written++]=a;dst[written++]=b;dst[written++]=c;
        }
        part.cuts[level]=dst.subarray(start,written);
      }
      return dst.subarray(0,written);
    }

    // Preserve the four corners of every foliage card. Only the extra bending
    // samples disappear in the distance, so there are no holes in a crown.
    function canopy(src,parts,p){
      const dst=new src.constructor(src.length/2);
      const sparse=new src.constructor(dst.length);
      let written=0,kept=0;
      for(const part of parts){
        const start=written,track=kept;
        for(let j=part.from;j<part.to;){
          const k=src[j], flat=src[j+2]===k+4&&src[j+3]===k+1;
          dst[written++]=k;dst[written++]=k+(flat?1:2);dst[written++]=k+(flat?2:8);
          dst[written++]=k;dst[written++]=k+(flat?2:8);dst[written++]=k+(flat?3:6);
          // Only a sufficiently distant cluster can use this fourth cut.
          // Preserve every large spray and the entire 3x3 silhouette cards.
          const a=k*3,b=a+6;
          const size=(p[b]-p[a])**2+(p[b+1]-p[a+1])**2+(p[b+2]-p[a+2])**2;
          if(!flat||size>.193**2){
            for(let i=written-6;i<written;i++)sparse[kept++]=dst[i];
          }
          j+=flat?12:24;
        }
        part.cuts[1]=part.cuts[2]=dst.subarray(start,written);
        part.cuts[3]=sparse.subarray(track,kept);
      }
    }

    // Split only between independent components in the merged architecture.
    // Neighbouring triangles that share an edge always change level together.
    function batch(mesh,step,reach,profile) {
      const leaves=profile==='leaves';
      const g=mesh.geometry,src=sourceIndex(g),p=g.attributes.position.array;
      // Eroded rocks have their extra vertices appended after all original
      // islands. Numeric index order cannot tell us which rocks are connected.
      // Find the last use of each vertex so that no shared edge is ever split.
      const lastUse=new Uint32Array(p.length/3);
      for(let i=0;i<src.length;i++)lastUse[src[i]]=i;
      const parts=[];
      let from=0,high=-1;
      const box=new T.Box3(),v=new T.Vector3();
      for(let j=0;j<src.length;){
        high=Math.max(high,lastUse[src[j]],lastUse[src[j+1]],lastUse[src[j+2]]);j+=3;
        if(j<src.length&&(j-from<(leaves?252:606)||j<=high))continue;
        box.makeEmpty();
        for(let i=from;i<j;i++)box.expandByPoint(v.fromArray(p,3*src[i]));
        const bounds=box.applyMatrix4(mesh.matrixWorld).expandByScalar(leaves?1:.35).clone();
        parts.push({bounds,from,to:j,cuts:[src.subarray(from,j)],level:-2});
        from=j;
      }
      if(leaves)canopy(src,parts,p);
      else{
        simplify(g,src,step,parts,1,profile);
        simplify(g,src,step*3,parts,2,profile);
        if(profile==='wood'){
          // Keep connected branches, including the leading section, until
          // the entire twig is narrower than a pixel. Shadow and mirror
          // composition still use the original surface.
          const radii=g.attributes.wood;
          const sparse=new src.constructor(src.length);
          let written=0;
          for(const part of parts){
            const first=written,a=part.cuts[2];
            for(let i=0;i<a.length;i+=3){
              if(Math.max(radii.getW(a[i]),radii.getW(a[i+1]),radii.getW(a[i+2]))<.019)continue;
              sparse[written++]=a[i];sparse[written++]=a[i+1];sparse[written++]=a[i+2];
            }
            part.cuts[3]=sparse.subarray(first,written);
          }
        }
      }
      const lod=indexed(g,new src.constructor(src.length));
      lod.index.setUsage(T.DynamicDrawUsage);
      const offset=mesh.parent.name==='云外千嶂'?mesh.parent.position:null;
      if(offset)mesh.userData.originalArc=g;
      batches.push({mesh,g,lod,parts,reach,offset});
    }

    function cuts(g) {
      if(cache.has(g))return cache.get(g);
      if(!g.boundingSphere)g.computeBoundingSphere();
      const r=g.boundingSphere.radius, p=g.parameters;
      function reduced(far){
        if(g.type==='BoxGeometry')return p.widthSegments>1?new T.BoxGeometry(p.width,p.height,p.depth):g;
        if(g.type==='CylinderGeometry'){
          const count=far?5:8;
          if(p.radialSegments<=count&&p.heightSegments===1)return g;
          const cylinder=new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,count,1,p.openEnded);
          // Horizontal coping is authored as a rotated cylinder.
          if(g.attributes.position.getX(0)<-.49)cylinder.rotateZ(Math.PI/2);
          return cylinder;
        }
        if(g.type==='SphereGeometry')return new T.SphereGeometry(p.radius,far?5:7,far?3:4);
        if(g.type==='TorusGeometry')return new T.TorusGeometry(p.radius,p.tube,3,far?8:14,p.arc);
        if(g.type==='LatheGeometry'){
          const a=p.points, pts=[a[0]];
          const end=a.length-1,segments=far?2:4;
          for(let i=1;i<segments;i++)pts.push(a[Math.round(i*end/segments)]);
          pts.push(a[end]);
          return new T.LatheGeometry(pts,far?5:8);
        }
        if(far&&g.userData.horizon)return g.userData.horizon;
        if(g.userData.distant)return g.userData.distant;
        if((g.index||g.attributes.position).count<180||!r)return g;
        const src=sourceIndex(g);
        const ids=simplify(g,src,r*(far?.18:.059),[{from:0,to:src.length,cuts:[]}],0);
        if(ids.length<12&&far)return reduced(false);
        return ids.length>=12&&ids.length<src.length*.92?indexed(g,ids):g;
      }
      const pair=[reduced(false),reduced(true)];
      cache.set(g,pair);return pair;
    }

    // A close post should not pull the entire procession into its finest
    // mesh. Partition static ornament matrices by projected size. All pieces
    // of a lamp are culled together; all authored instances return for shadows.
    const ornamentSources=[],ornaments=[],model=new T.Matrix4();
    function organise(mesh){
      const count=mesh.count,src=mesh.instanceMatrix.array.slice(),g=mesh.geometry;
      const near=mesh.name.startsWith('如意穿花')?4.35:6.3;
      const cutsPair=cuts(g);
      const levels=[mesh];
      for(const geometry of cutsPair){
        const level=new T.InstancedMesh(geometry,mesh.material,count);
        level.receiveShadow=mesh.receiveShadow;
        level.name=mesh.name+' · 远景';level.frustumCulled=false;level.count=0;
        level.instanceMatrix.setUsage(T.DynamicDrawUsage);
        levels.push(level);mesh.parent.add(level);
      }
      const orbs=[];
      for(let i=0;i<count;i++){
        model.fromArray(src,i*16).premultiply(mesh.matrixWorld);
        const orb=g.boundingSphere.clone().applyMatrix4(model);
        if(mesh.parent.name==='一莲照月'){
          orb.center.set(0,1,0).applyMatrix4(model);orb.radius=1.34*model.getMaxScaleOnAxis();
        }else orb.radius+=.05;
        orbs.push(orb);
      }
      const prev=new Int8Array(count).fill(-1),next=new Int8Array(count);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      ornaments.push({levels,orbs,src,prev,next,near,count});
    }
    function ornamentDetail(camera,factor,complete){
      for(const {levels,orbs,src,prev,next,near,count} of ornaments){
        let changed=false;
        for(let i=0;i<count;i++){
          const s=orbs[i];let lod=0;
          if(!complete){
            if(!frustum.intersectsSphere(s))lod=-1;
            else{
              const d=s.center.distanceToSquared(camera.position)/(factor*near)**2;
              lod=d<(prev[i]===0?1.21:1)?0:d<(prev[i]===2?9:11.56)?1:2;
            }
          }
          next[i]=lod;if(prev[i]!==lod)changed=true;
        }
        if(!changed)continue;
        prev.set(next);
        for(const item of levels)item.count=0;
        for(let i=0;i<count;i++){
          if(next[i]<0)continue;
          const m=levels[next[i]];
          m.instanceMatrix.array.set(src.subarray(i*16,i*16+16),16*m.count++);
        }
        for(const item of levels){
          item.visible=item.count>0;
          if(item.visible)item.instanceMatrix.needsUpdate=true;
        }
      }
    }
    scene.updateMatrixWorld(true);
    scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const g=mesh.geometry,parent=mesh.parent.name,name=mesh.name;
      if(mesh.isInstancedMesh&&!mesh.instanceColor&&(name.startsWith('如意穿花')||parent==='一莲照月')){
        if(parent==='一莲照月'&&!mesh.parent.userData.managed)mesh.parent.userData.takeover?.();
        ornamentSources.push(mesh);return;
      }
      if(mesh.userData.fixedArchitecture&&mesh.isInstancedMesh&&mesh.count>=15&&!mesh.instanceColor){
        // The court manager owns instance counts and all matrix compaction.
        mesh.userData.detailCuts=cuts(g);return;
      }
      const tri=(g.index||g.attributes.position).count/3;
      if(!mesh.isInstancedMesh&&tri>1000){
        if(parent==='松风花雨'){
          if(['云松翠盖','海棠花枝','兰草花径'].includes(name))return batch(mesh,0,8,'leaves');
          if(name==='松枝虬虬')return batch(mesh,.065,7,'wood');
          if(name==='云中飞瀑')return batch(mesh,.48,13);
        }
        if(parent==='云根千叠')return batch(mesh,1,10);
        if(parent==='云外千嶂')return batch(mesh,2.15,45);
        if(parent.startsWith('南天门')||parent.startsWith('凌霄楼')||
            (mesh.parent===scene&&(name.startsWith('琉璃重檐')||(!name&&!g.index))))
          return batch(mesh,.11,7,g.index?'roof':'');
      }
      if((mesh.isInstancedMesh&&(name.startsWith('宫灯')||
          parent.startsWith('楼下')||parent==='松风花雨'))||parent==='云钟 · 悬环'||
          name==='丹顶鹤'||parent==='丹顶鹤'||mesh.parent.parent?.name==='丹顶鹤'){
        if(tri>=120)singles.push({mesh,g,pair:cuts(g),scale:parent==='松风花雨'?4:1});
      }
    });

    ornamentSources.forEach(organise);
    let lastTier=-1,lastShadow,lastFactor;
    function update(camera,tier,shadowPass=false){
      scene.userData.detailTier=tier;
      if(tier===2){
        if(lastTier<2){
          ornamentDetail(camera,1,true);
          for(const b of batches)b.mesh.geometry=b.g;
          for(const s of singles)s.mesh.geometry=s.g;
        }
        lastTier=tier;return;
      }
      camera.updateMatrixWorld();
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(matrix);
      // Measure the actual render target, including automatic downscaling.
      // UI dimensions alone can overestimate the size of a flower by 2-3x.
      const h=scene.userData.detailPixels||720;
      const factor=(tier===0?T.MathUtils.clamp(h/720,.57,1):1.88)*camera.projectionMatrix.elements[5]/1.732;
      if(tier!==lastTier||shadowPass!==lastShadow||lastFactor!==factor||!matrix.equals(previous)){
        lastTier=tier;lastShadow=shadowPass;lastFactor=factor;previous.copy(matrix);
        ornamentDetail(camera,factor,shadowPass);
        for(const {mesh,lod,parts,reach,offset} of batches){
          mesh.geometry=lod;
          const keep=shadowPass&&mesh.castShadow;
          // A camera step often changes only a few trailing tiles. Preserve
          // the packed prefix, including its GPU buffer, until the first edit.
          let first=-1,n=0;
          const radius2=(factor*reach)**2,eye=camera.position;
          const horizon=tier===0&&!shadowPass&&parts[0]?.cuts[3]?(factor*43)**2:Infinity;
          let ordinal=0;
          for(const part of parts){
            let level=-1;
            const box=offset?bounds.copy(part.bounds).translate(offset):part.bounds;
            if(keep||frustum.intersectsBox(box)){
              const lo=box.min,hi=box.max;
              const x=Math.max(0,lo.x-eye.x,eye.x-hi.x),y=Math.max(0,lo.y-eye.y,eye.y-hi.y),z=Math.max(0,lo.z-eye.z,eye.z-hi.z);
              const d2=x*x+y*y+z*z;
              level=d2<radius2*(part.level===0?1.21:.8836)?0:d2<radius2*(part.level>=2?6.76:9)?1:
                d2>horizon*(part.level===3?.81:1)?3:2;
            }
            if(level!==part.level){
              part.level=level;
              if(first<0)first=ordinal;
            }else if(first<0&&level>=0)n+=part.cuts[level].length;
            ordinal++;
          }
          if(first<0)continue;
          const index=lod.index,start=n;
          for(let i=first;i<parts.length;i++){
            const part=parts[i];
            if(part.level<0)continue;
            const a=part.cuts[part.level];
            index.array.set(a,n);n+=a.length;
          }
          lod.setDrawRange(0,n);
          if(n>start){
            // Culled or hidden meshes may still have an unsent range.
            const from=index.updateRanges.length?Math.min(index.updateRanges[0].start,start):start;
            index.clearUpdateRanges();index.addUpdateRange(from,n-from);
            index.needsUpdate=true;
          }
        }
      }
      for(const {mesh,g,pair,scale} of singles){
        let d=Infinity;
        if(mesh.isInstancedMesh){
          const array=mesh.instanceMatrix.array;
          for(let i=0;i<mesh.count;i++){
            center.fromArray(array,i*16+12).applyMatrix4(mesh.matrixWorld);
            d=Math.min(d,center.distanceToSquared(camera.position));
            if(d===0)break;
          }
          d=Math.sqrt(d);
        }else{
          sphere.copy(g.boundingSphere).applyMatrix4(mesh.matrixWorld);
          d=sphere.distanceToPoint(camera.position);
        }
        d=d*scale/factor;
        mesh.geometry=d<(mesh.geometry===g?8:7)?g:d<(mesh.geometry===pair[1]?22:25)?pair[0]:pair[1];
      }
    }
    return {update};
  };
})();
