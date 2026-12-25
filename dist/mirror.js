/* 玉镜 · a small second view for things that left the screen. No recursive rendering. */
(function(){
  'use strict';
  // The reflecting pool resolves the palace screens behind the fine branches.
  // Share those silhouettes, while grouping the larger structural shapes.
  function reflectors(T,world,night){
    const scene=new T.Scene(), bins=new Map(),faces=[],roofs=[];
    const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,10);
    const silk=new T.LatheGeometry([[.001,-.5],[.36,-.5],[.46,-.39],[.5,0],
      [.46,.39],[.36,.5],[.001,.5]].map(([r,y])=>new T.Vector2(r,y)),16);
    const temp=new T.Matrix4(),basis=new T.Matrix4(),size=new T.Vector3(),centre=new T.Vector3(),scale=new T.Vector3();
    const paint=new T.Color();
    let objects=0;
    const group=(shape,matrix,color)=>{
      const e=matrix.elements;
      const cell=shape.id+':'+Math.floor((e[12]+14)/28)+':'+Math.floor((e[14]+14)/28);
      if(!bins.has(cell))bins.set(cell,{shape,matrices:[],colors:[]});
      const bin=bins.get(cell);
      bin.matrices.push(matrix.clone());bin.colors.push(color.clone());objects++;
    };
    world.scene.updateMatrixWorld(true);
    world.scene.traverse(o=>{
      if(o.userData.roofMirror||o.userData.soffitMirror)roofs.push(o);
      const m=o.material;
      if(!o.isInstancedMesh||!m?.isMeshStandardMaterial||m.transparent)return;
      if(m.userData.mirrorPainting){faces.push(o);return;}
      const g=o.geometry;
      if(g.userData.mirrorLattice){
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,temp);
          group(g,temp.premultiply(o.matrixWorld),m.color);
        }
        return;
      }
      if(!g.boundingBox)g.computeBoundingBox();
      const bb=g.boundingBox;bb.getSize(size);bb.getCenter(centre);
      const cylinder=g.type==='LatheGeometry'||g.type==='CylinderGeometry';
      const pane=g.type==='PlaneGeometry';
      if(!cylinder&&!pane&&g.type!=='BoxGeometry')return;
      if(m.userData.jadeFloor&&g.type==='BoxGeometry'&&m.userData.jadeFloor===1)return;
      const lit=m.emissiveIntensity>.25&&m.emissive.r>.6&&m.emissive.g>.29;
      if(pane)size.z=.024;
      basis.makeScale(size.x,size.y,size.z).setPosition(centre);
      paint.copy(m.color);
      if(lit)paint.setRGB(1.61,1.05,.51);
      else if(m.map)paint.multiplyScalar(pane?.38:.68);
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,temp);temp.premultiply(o.matrixWorld).multiply(basis);
        if(g.userData.lampStand)temp.scale(scale.set(.335,1,.335));
        const e=temp.elements;
        if(e[13]<2||e[13]>65)continue;
        scale.setFromMatrixScale(temp);
        const thin=Math.min(scale.x,scale.y,scale.z),long=Math.max(scale.x,scale.y,scale.z);
        const mid=scale.x+scale.y+scale.z-long-thin;
        if((mid<.235||long<.5)&&!(mid>.11&&long>2.25))continue;
        if(m.userData.jadeFloor&&Math.abs(e[5])<.54)continue;
        if((!pane&&thin<.027)||(pane&&Math.abs(e[9])>.016))continue;
        group(cylinder?(lit?silk:round):box,temp,paint);
      }
    });
    // Every actual hanging lantern, post lamp and luminous lotus has a warm core.
    for(const [x,y,z,strength] of world.jadeLamps||[]){
      const s=Math.min(1.32,Math.max(.64,strength));
      temp.makeScale(.61*s,.87*s,.61*s).setPosition(x,y,z);
      group(silk,temp,paint.setRGB(3.68,2.16,.933));
    }
    const material=new T.ShaderMaterial({
      uniforms:{night,cut:{value:0}},toneMapped:false,
      vertexShader:`
        varying vec3 radiance;
        varying float level;
        uniform float night;
        void main(){
          vec4 p=instanceMatrix*vec4(position,1.);
          vec3 n=normalize(mat3(instanceMatrix)*normal);
          float diffuse=.52+.24*n.y+.18*dot(n,vec3(-.73,.23,.45));
          vec3 light=mix(vec3(.93,.95,.92),vec3(.46,.66,.92),night);
          radiance=instanceColor*diffuse*light;
          if(instanceColor.r>1.4){
            float paper=1.-.64*smoothstep(.17,.5,abs(position.y));
            float edge=abs(dot(n,normalize(cameraPosition-p.xyz)));
            radiance=instanceColor*mix(.49,1.,night)*paper*(.52+.55*edge);
          }
          level=p.y;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 radiance;
        varying float level;
        uniform float cut;
        void main(){
          if(level<cut)discard;
          float amount=1.-smoothstep(22.,44.,gl_FragCoord.w>0.?1./gl_FragCoord.w:44.);
          gl_FragColor=vec4(radiance*.25,1.)*amount;
        }`
    });
    // Keep the painted faces in the second view. Treating a painted blue
    // landscape as plain silk would cast an amber rectangle across the nave.
    const painted=new Map();
    function paintedSurface(o,m){
      let surface=painted.get(m);
      if(!surface){
        surface=new T.ShaderMaterial({
          side:T.DoubleSide,toneMapped:false,uniforms:{
            art:{value:m.map},night,cut:material.uniforms.cut,
            radiance:{value:m.emissive.clone().multiplyScalar(m.userData.mirrorPainting)}
          },
          vertexShader:`
            varying vec2 coord;
            varying float level;
            void main(){
              vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
              level=p.y;coord=uv;
              gl_Position=projectionMatrix*viewMatrix*p;
            }`,
          fragmentShader:`
            varying vec2 coord;
            varying float level;
            uniform float cut,night;
            uniform sampler2D art;
            uniform vec3 radiance;
            void main(){
              if(level<cut)discard;
              vec3 c=texture2D(art,coord).rgb*mix(vec3(.44)+.5*radiance,radiance,night);
              gl_FragColor=vec4(c*.25,1.)*(1.-smoothstep(22.,44.,1./gl_FragCoord.w));
            }`
        });
        painted.set(m,surface);
      }
      const plate=new T.InstancedMesh(o.geometry,surface,o.count);
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,temp);plate.setMatrixAt(i,temp.premultiply(o.matrixWorld));
      }
      objects+=o.count;plate.computeBoundingSphere();scene.add(plate);
    }
    for(const o of faces)paintedSurface(o,o.material);
    // Re-use the swept tile meshes for the long, distinctive roof silhouettes
    // reflected in the pools. The mirror never asks for a second shadow map.
    function glaze(o){
      const under=o.userData.soffitMirror;
      return new T.ShaderMaterial({
      side:T.DoubleSide,toneMapped:false,
      defines:o.material.map?{PAINTED:1}:{},
      uniforms:{night,cut:material.uniforms.cut,under:{value:under?1:0},ink:{value:o.material.map}},
      vertexShader:`
        varying vec2 coord;
        varying float level;
        varying float shade;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          level=p.y;
          coord=uv;
          shade=.28+.45*max(0.,normal.y);
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 coord;
        varying float level;
        varying float shade;
        uniform float night,cut,under;
        uniform sampler2D ink;
        void main(){
          if(level<cut)discard;
          vec3 c=mix(vec3(.12,.24,.29),vec3(.18,.36,.43),night)*shade;
          #ifdef PAINTED
            vec3 pigment=texture2D(ink,coord).rgb;
            if(under>.5){
              // The eye below the pool sees the painted soffit and the gap
              // between the rafters before it sees the tiled upper slope.
              c=vec3(.019,.034,.051)+pigment*vec3(.39,.46,.51)*(.93-.54*coord.y);
            }else{
              c*=.43+1.3*pigment;
              c+=vec3(.10,.14,.14)*(1.-smoothstep(.0,.27,coord.y));
            }
          #endif
          gl_FragColor=vec4(.25*c,1.)*(1.-smoothstep(22.,44.,1./gl_FragCoord.w));
        }`
      });
    }
    for(const mesh of roofs){
      const tiles=new T.Mesh(mesh.geometry,glaze(mesh));
      tiles.matrixAutoUpdate=false;tiles.matrix.copy(mesh.matrixWorld);
      if(!tiles.geometry.boundingSphere)tiles.geometry.computeBoundingSphere();
      tiles.boundingSphere=tiles.geometry.boundingSphere.clone().applyMatrix4(tiles.matrix);
      scene.add(tiles);
    }
    for(const {shape,matrices,colors} of bins.values()){
      const part=new T.InstancedMesh(shape,material,matrices.length);
      matrices.forEach((m,i)=>{part.setMatrixAt(i,m);part.setColorAt(i,colors[i]);});
      part.computeBoundingSphere();scene.add(part);
    }
    return {scene,cut:material.uniforms.cut,objects};
  }

  // The virtual eye can see the back of a tree that is completely out of shot.
  // Retain the actual forks, including each tapered twig. Share vertex buffers
  // with the bank and bin only triangle indices for reflected-frustum culling.
  function gardenView(T,source,night,cut){
    const group=new T.Group(),eye={value:new T.Vector3()},footprint={value:0};
    const {bark,leaves,clock,bladeMotion,detailGroups}=source;
    const cells=[],sprigs=[];
    let triangles=0;
    function shade(kind,map=null){
      return new T.ShaderMaterial({
        toneMapped:false,side:T.DoubleSide,vertexColors:true,
        defines:{[kind]:1},
        uniforms:{cut,night,gardenClock:clock,flowerPulse:source.flowerPulse,visitor:eye,footprint,atlas:{value:map}},
        vertexShader:`
          uniform float gardenClock,night,footprint;
          uniform vec3 visitor;
          varying vec3 radiance;
          varying float level;
          #ifndef BUD
            attribute vec4 wood;
          #endif
          #ifdef SPRAY
            varying vec2 coord;
            varying float cover;
          #endif
          ${bladeMotion}
          void main(){
            vec3 p=position;
            vec3 n=normal;
            #ifdef BUD
              p=(instanceMatrix*vec4(position,1.)).xyz;
              n=normalize(mat3(instanceMatrix)*normal);
              float key;
              p=droop(p,instanceMatrix,uv.x,key);
              p+=gardenWind(p,uv.x,uv.y);
            #endif
            #ifdef SPRAY
              coord=uv;
              p=leafPose(position,wood,visitor,fract(2.*uv.y),cover);
            #endif
            p+=boughSway(p);
            level=p.y;
            vec3 light=mix(vec3(.99,.96,.92),vec3(.63,.78,.99),night);
            vec3 keyLight=normalize(mix(vec3(-.91,.66,.58),vec3(-.637,.425,-1.),night));
            float sun=.64+.27*max(0.,dot(n,keyLight))+.19*n.y;
            radiance=light*color*sun;
            #ifdef BARK
              radiance*=.71;
              // A subpixel twig needs a minimum raster footprint. Limit the
              // expansion to the thinnest wood so limbs stay in registration.
              float px=max(.0,-(modelViewMatrix*vec4(p,1.)).z)*footprint;
              p+=n*min(.011,max(.0,.52*px-wood.w));
            #endif
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader:`
          uniform float cut;
          varying vec3 radiance;
          varying float level;
          #ifdef SPRAY
            uniform sampler2D atlas;
            varying vec2 coord;
            varying float cover;
          #endif
          void main(){
            if(level<cut)discard;
            vec3 c=radiance;
            #ifdef SPRAY
              vec4 ink=texture2D(atlas,coord);
              vec2 edge=.5-abs(fract(2.*coord)-.5);
              float mask=smoothstep(.009,.068,min(edge.x,edge.y))*ink.a;
              if(mask*mix(.1,1.,sqrt(max(.0,cover)))<.255)discard;
              c*=ink.rgb/max(.058,ink.a);
            #endif
            gl_FragColor=vec4(.25*c,1.)*(1.-smoothstep(19.,34.,1./gl_FragCoord.w));
          }`
      });
    }
    function partition(obj,mat){
      const src=obj.geometry,idx=src.index.array,xyz=src.attributes.position.array;
      const buckets=new Map(),point=new T.Vector3();
      for(let t=0;t<idx.length;t+=3){
        const i=idx[t]*3;
        const id=Math.floor(xyz[i]/12)+1024*Math.floor(xyz[i+2]/12);
        let cell=buckets.get(id);
        if(!cell){cell={indices:[],box:new T.Box3()};buckets.set(id,cell);}
        for(let j=t;j<t+3;j++){
          cell.indices.push(idx[j]);
          cell.box.expandByPoint(point.fromArray(xyz,idx[j]*3));
        }
      }
      for(const {indices,box} of buckets.values()){
        const geo=new T.BufferGeometry();
        for(const key of ['position','normal','uv','wood','color'])geo.setAttribute(key,src.attributes[key]);
        geo.setIndex(indices);
        geo.boundingSphere=box.getBoundingSphere(new T.Sphere());
        geo.boundingSphere.radius+=.18;
        const part=new T.Mesh(geo,mat);
        part.name=obj.name;part.matrixAutoUpdate=false;part.frustumCulled=false;
        cells.push(part);group.add(part);
        triangles+=indices.length/3;
      }
    }
    partition(bark,shade('BARK'));
    for(const leaf of leaves)partition(leaf,shade('SPRAY',leaf.material.map));
    const fine=shade('BUD');
    for(const {mesh,patches} of detailGroups){
      const copy=new T.InstancedMesh(mesh.geometry,fine,mesh.instanceMatrix.count);
      copy.name=mesh.name;copy.count=0;copy.frustumCulled=false;
      copy.instanceMatrix.setUsage(T.DynamicDrawUsage);
      sprigs.push({mesh:copy,patches});group.add(copy);
    }
    const frustum=new T.Frustum();
    function update(pos,vp,precision,texel){
      frustum.setFromProjectionMatrix(vp);
      eye.value.copy(pos);footprint.value=texel;
      for(const part of cells){
        const b=part.geometry.boundingSphere;
        part.visible=b.center.y+b.radius>cut.value&&b.center.distanceToSquared(pos)<(b.radius+34)**2&&frustum.intersectsSphere(b);
      }
      // Do not copy the main camera's visible instances. Re-evaluate the same
      // branch transforms at the visitor distance, culled by the reflected eye.
      if(precision)source.placeSprigs(sprigs,pos,frustum,cut.value);
      else for(const {mesh} of sprigs){mesh.visible=false;mesh.count=0;}
    }
    return {group,triangles,update};
  }

  // The first pass stores material identifiers in alpha. Keep additive glows,
  // veils and sprites from erasing them while retaining the original RGB blend.
  function preserveCoverage(T,world){
    world.scene.traverse(o=>{
      const m=o.material;
      if(!m?.transparent||m.depthWrite||m.premultipliedAlpha)return;
      if(m.blending!==T.NormalBlending&&m.blending!==T.AdditiveBlending)return;
      m.blendDst=m.blending===T.NormalBlending?T.OneMinusSrcAlphaFactor:T.OneFactor;
      m.blendSrc=T.SrcAlphaFactor;
      m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor;
      m.blendEquationAlpha=T.AddEquation;m.blending=T.CustomBlending;
    });
  }

  window.createJadeMirror=function(T,world,sky){
    preserveCoverage(T,world);
    const field=reflectors(T,world,sky.uNight);
    const trees=gardenView(T,world.mirrorGarden,sky.uNight,field.cut);
    const structures=field.scene.children.slice();
    // The low lake uses the same registered roof lines and reduced bays.
    // Only their geometry is shared; each reflected camera has its own cut.
    world.mirrorArchitecture=structures;
    field.scene.add(trees.group);
    const mirror=new T.PerspectiveCamera(),flip=new T.Matrix4().makeScale(1,-1,1);
    mirror.matrixAutoUpdate=mirror.matrixWorldAutoUpdate=false;
    const buffer=new T.WebGLRenderTarget(1,1,{
      depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
      depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
    });
    buffer.texture.name='玉镜 · 檐影';
    // Select one target per frame. No change to the cost of the full-screen
    // composite or to the far view when flying above the islands.
    const pond=new T.WebGLRenderTarget(1,1,{
      depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
      depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
    });
    pond.texture.name='水镜 · 疏枝';
    const uniforms={mirrorImage:{value:buffer.texture},mirrorDepth:{value:buffer.depthTexture},
      mirrorVP:{value:new T.Matrix4()},mirrorGain:{value:0},mirrorPixels:{value:1}};
    const saved=new T.Color(),forward=new T.Vector3(),previous=new T.Matrix4(),proj=new T.Matrix4();
    let dirty=true,mode=-1,active=buffer,lastWind=-1;
    const sight=new T.Frustum(),clip=new T.Matrix4(),bounds=new T.Sphere();
    function resize(w,h){
      const factor=world.quality===1?.5:Math.min(.52,Math.sqrt(242000/(w*h)));
      buffer.setSize(Math.max(1,Math.round(w*factor)),Math.max(1,Math.round(h*factor)));
      const fine=world.quality===1?.5:Math.min(1.12,Math.sqrt(1048000/(w*h)));
      pond.setSize(Math.max(1,Math.round(w*fine)),Math.max(1,Math.round(h*fine)));
      dirty=true;
    }
    function floorAt(x,z){

      for(const [cx,y,cz,w,d] of world.terraces){
        if(Math.abs(x-cx)<w*.5+1&&Math.abs(z-cz)<d*.5+1)return y;
      }
      let best=Infinity,height=9;
      for(const c of world.cities){
        const r=(x-c.position.x)**2+(z-c.position.z)**2;
        if(r<best){best=r;height=c.floorY+.04;}
      }
      for(const {pool,poolRadius} of world.cities){
        if(pool&&Math.hypot(x-pool.x,z-pool.z)<=poolRadius+.15)return pool.y;
      }
      const smooth=T.MathUtils.smoothstep;
      // The three outer paths curve up between islands with different levels.
      // Use their original centreline and crown instead of the closest courtyard.
      for(const b of world.skyBridges){
        const d=x*b.ux+z*b.uz,side=x*b.uz-z*b.ux;
        if(Math.abs(side)>6||d<b.start-2||d>b.end+2)continue;
        const t=T.MathUtils.clamp((d-b.start)/(b.end-b.start),0,1);
        const surface=b.from+(b.to-b.from)*t+4.5*Math.sin(Math.PI*t)+.24;
        return T.MathUtils.lerp(surface,height,smooth(2.2,6,Math.abs(side)));
      }
      const width=6.2+7.6*(1-smooth(z,2,9));
      const local=(1-smooth(Math.abs(x),width,width+5))*smooth(z,-15,-10)*(1-smooth(z,48,53));
      return T.MathUtils.lerp(height,world.roadLevel(z),local);
    }
    function update(camera){
      const pos=camera.position;
      camera.getWorldDirection(forward);
      let y=floorAt(pos.x+forward.x*1.7,pos.z+forward.z*1.7);
      const now=world.mirrorGarden.clock.value;
      sight.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      let precision=false;
      for(const {pool,poolRadius} of world.cities){
        if(!pool||pos.y<=pool.y||pool.distanceToSquared(pos)>(active===pond?121:90))continue;
        bounds.set(pool,poolRadius+.12);
        if(!sight.intersectsSphere(bounds))continue;
        // Project onto the water plane itself, even when the visitor stands
        // on the slightly higher stone lip or the adjoining sloped causeway.
        precision=true;y=pool.y;break;
      }
      const above=pos.y-y;
      const weight=(1-T.MathUtils.smoothstep(above,11,23))*T.MathUtils.smoothstep(above,-.2,.65);
      uniforms.mirrorGain.value=weight;
      if(!weight)return false;
      const target=precision?pond:buffer;
      if(!dirty&&target===active&&mode===sky.uNight.value&&previous.equals(camera.matrixWorld)&&
         proj.equals(camera.projectionMatrix)&&(!precision||Math.abs(now-lastWind)<1/24))return false;
      mode=sky.uNight.value;dirty=false;active=target;lastWind=now;
      uniforms.mirrorImage.value=active.texture;uniforms.mirrorDepth.value=active.depthTexture;
      uniforms.mirrorPixels.value=active.height;
      previous.copy(camera.matrixWorld);proj.copy(camera.projectionMatrix);
      // Reflect the eye AND its local up axis. Double inversion keeps winding
      // correct. Wider framing covers arched slabs even at steep viewing angles.
      mirror.matrixWorld.copy(flip).multiply(camera.matrixWorld).multiply(flip);
      mirror.matrixWorld.elements[13]+=2*y;
      mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
      mirror.projectionMatrix.copy(proj);
      mirror.projectionMatrix.elements[0]*=precision?.92:.74;
      mirror.projectionMatrix.elements[5]*=precision?.89:.70;
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      uniforms.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      field.cut.value=y-.09;
      for(const part of structures){
        const b=part.boundingSphere;
        part.visible=b.center.distanceToSquared(pos)<(b.radius+40)**2;
      }
      trees.update(pos,uniforms.mirrorVP.value,precision,2/(active.height*mirror.projectionMatrix.elements[5]));
      return true;
    }
    function render(renderer,camera){
      if(!update(camera))return;
      renderer.getClearColor(saved);
      const alpha=renderer.getClearAlpha();
      renderer.setRenderTarget(active);renderer.setClearColor(0,0);
      renderer.render(field.scene,mirror);
      renderer.setClearColor(saved,alpha);
    }
    return {resize,render,update,uniforms,objects:field.objects,view:mirror,trees,get buffer(){return active;}};
  };
})();
