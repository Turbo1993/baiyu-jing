/* 一莲照月 · Original Blender sculpture. Rebuild with lotus.py.
   Mesh entries: label, palette slot, rotational repeats, phase, vertex count, packed payload.
   Each 10-byte vertex contains signed 16-bit XYZ, signed 8-bit normals, and thickness tint.
   Indices are little-endian unsigned shorts. Data is already transformed into Three's Y-up frame. */
(function () {
  'use strict';
  const carving = /*MODEL*/[];
  function procession() {
    const ease = t => (t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
    const spots = [];
    for (const side of [-1,1]) {
      spots.push([side*2.18,10.575,4.45]);
      for (const z of [32.875,40.125]) {
        const t = (z-22)/29;
        spots.push([side*3.36 + 4*ease((t-.35)/.65),9-5*ease(t)+3.05*Math.sin(Math.PI*t)-.025,z]);
      }
    }
    // One small lamp for each outlying city. Keep the centre of each road unobstructed.
    spots.push([-6.72,12.785,-58.8,.83],[64.25,6.785,5.4,.83],
               [3.22,3.785,72,.83],[-66.72,7.785,11.8,.83]);
    return spots;
  }
  const flameHeight=1.661;
  // Keep the Blender lamp stand and grow three staggered whorls from its cup.
  // The two sides of a lobe lie in its own polar sector. Its shoulders fold
  // inwards, so the lips stay free even where the petals appear to overlap.
  function openLily(T,g,row,count,spin,distant=false){
    const [r0,r1,r2,r3,h0,h1,h2,h3,bowl,thickness]=[
      [.213,.416,.554,.721,1.236,1.277,1.549,1.631,.063,.034],
      [.157,.353,.440,.524,1.284,1.371,1.650,1.785,.063,.030],
      [.092,.253,.273,.334,1.311,1.436,1.690,1.974,.040,.026]
    ][row];
    const tau=2*Math.PI,half=Math.PI/count,n=distant?6:12,steps=distant?8:19;
    const u=new T.Vector3(),v=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3();
    for(let k=0;k<count;k++){
      const first=g.p.length/3,phase=spin+k*2*half;
      const lean=.021*Math.cos(phase*3+row),height=.036*Math.sin(phase*2+row*2);
      const reach=.018*Math.sin(phase*4+.73);
      const surface=(t,a,out)=>{
        const s=1-t,f=Math.sin(t*Math.PI);
        const x=s*s*s*r0+3*t*s*s*r1+3*t*t*s*r2+t*t*t*(r3+reach);
        const y=s*s*s*h0+3*t*s*s*h1+3*t*t*s*h2+t*t*t*(h3+height);
        const dx=s*s*(r1-r0)+2*t*s*(r2-r1)+t*t*(r3+reach-r2);
        const dy=s*s*(h1-h0)+2*t*s*(h2-h1)+t*t*(h3+height-h2);
        const across=Math.cos(a),bulge=Math.pow(Math.max(0,f),.665);
        const off=(bowl*across*across*bulge+thickness*Math.sin(a))*bulge/Math.hypot(dx,dy);
        const radius=x-dy*off;
        const width=Math.pow(Math.max(0,f),.56)*(1.091-.244*t);
        const angle=phase+lean*t+half*across*width;
        return out.set(radius*Math.cos(angle),y+dx*off,-radius*Math.sin(angle));
      };
      for(let j=0;j<=steps;j++){
        const t=.5-.5*Math.cos(j*Math.PI/steps);
        const cap=j===0||j===steps;
        for(let i=0;i<(cap?1:n);i++){
          const a=tau*i/n;
          surface(t,a,p);g.p.push(p.x,p.y,p.z);
          if(cap){
            const d=j===0?-1:1;
            u.set(d*Math.cos(phase)*(j?r3+reach-r2:r1-r0),d*(j?h3+height-h2:h1-h0),
              -d*Math.sin(phase)*(j?r3+reach-r2:r1-r0)).normalize();
          }else{
            surface(t,a+.001,u).sub(surface(t,a-.001,q));
            surface(t+.001,a,v).sub(surface(t-.001,a,q));
            u.cross(v).normalize();
          }
          g.n.push(u.x,u.y,u.z);
          g.uv.push(t,cap?0:Math.cos(a),row*.5);
        }
      }
      const tip=first+1+n*(steps-1);
      for(let i=0;i<n;i++){
        const a=first+1+i,b=first+1+(i+1)%n;
        g.i.push(first,b,a);
        for(let j=0;j<steps-2;j++){
          const l=a+j*n,r=b+j*n;
          g.i.push(l,r,l+n,l+n,r,r+n);
        }
        g.i.push(a+(steps-2)*n,b+(steps-2)*n,tip);
      }
    }
  }
  // The original narrow wire is stored with three samples in every section.
  // Transport a frame along its centreline to avoid the kinks that appear
  // when decimated triangular sections are connected at arbitrary rotations.
  function chase(T,g,first,count){
    const path=[],controls=[0,.5,.5],radius=.0056;
    const p=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3();
    for(let j=0;j<count;j+=3){
      const centre=new T.Vector3();
      for(let i=0;i<3;i++)centre.addScaledVector(p.fromArray(g.p,(first+j+i)*3),controls[i]);
      path.push(centre);
    }
    u.fromArray(g.p,first*3).sub(path[0]);
    for(let j=0;j<path.length;j++){
      axis.subVectors(path[Math.min(j+1,path.length-1)],path[Math.max(j-1,0)]).normalize();
      v.crossVectors(axis,u).normalize();u.crossVectors(v,axis);
      const k=first+3*j;
      for(let i=0;i<3;i++){
        const a=i*2*Math.PI/3;
        p.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
        p.toArray(g.n,(k+i)*3);
        p.multiplyScalar(radius).add(path[j]).toArray(g.p,(k+i)*3);
        if(j){
          const l=k+i,r=k+(i+1)%3;
          g.i.push(l-3,r-3,l,l,r-3,r);
        }
      }
    }
  }
  // A milky, warm centre seen through three overlapping layers of jade.
  // The thickness and rim coordinates are carried with the sculpted lobes,
  // so that the colour, fine veins and moving glints also hold up from above.
  function petalLight(T){
    const m=new T.MeshStandardMaterial({color:0xf3f7f8,roughness:.256,metalness:.02});
    const dusk={value:0};
    m.onBeforeCompile=shader=>{
      shader.uniforms.lampDusk=dusk;
      const shared='varying vec3 lilyPos,lilyData;\n';
      shader.vertexShader=shared+'attribute vec3 lobe;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nlilyPos=position;lilyData=lobe;');
      shader.fragmentShader=shared+'uniform float lampDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eyeRay=normalize(vViewPosition);
        float incidence=clamp(dot(normal,eyeRay),0.,1.);
        float grazing=pow(1.-incidence,2.3);
        float rise=mix(.46,1.,lampDusk);
        if(lilyData.z<0.){
          float h=lilyData.x;
          float hot=pow(incidence,1.47)*(.61+.39*sin(h*3.141593));
          vec3 fire=mix(vec3(1.54,.57,.166),vec3(3.9,2.67,1.37),hot);
          outgoingLight=.16*outgoingLight+rise*fire;
        }else{
          vec3 lNormal=inverseTransformDirection(normal,viewMatrix);
          vec3 lView=inverseTransformDirection(eyeRay,viewMatrix);
          vec3 toHeart=vec3(.0,${flameHeight},.0)-lilyPos;
          float t=lilyData.x,side=lilyData.y,row=lilyData.z;
          float edge=abs(side);
          // Integrate the radiant heart along the viewing ray through
          // translucent jade. The cone of warm light stays inside the cup.
          float depth=max(0.,-dot(lView,toHeart));
          vec3 foot=toHeart+lView*depth;
          foot.y*=.87;
          float dist=dot(foot,foot);
          float milk=exp(-dist*11.);
          float seed=exp(-dist*42.);
          float facet=abs(dot(lNormal,normalize(toHeart)));
          float taper=1.-smoothstep(.3,.96,t);
          float vein=side*(10.+5.*t)+sin(t*7.+row+side*1.9)*.94;
          float strands=(sin(vein)+.4*cos(vein*2.13+t))*(1.-smoothstep(.5,2.1,fwidth(vein)))*(1.-milk);
          float clear=(.72+.28*facet)*(.83+.17*incidence)*(1.-.32*pow(edge,5.));
          float root=(.21+.79*taper)*(.55+.45*row);
          vec3 reflection=reflect(-lView,lNormal);
          float sky=exp(-38.*(reflection.y-.315)*(reflection.y-.315));
          float glint=pow(clamp(dot(reflection,normalize(toHeart)),0.,1.),26.);
          vec3 nacre=mix(vec3(.93,.77,.60),vec3(.61,.825,1.),smoothstep(.15,.88,t));
          outgoingLight*=nacre*(.29+.27*t+.042*strands);
          outgoingLight+=vec3(.73,.86,1.)*(.08+.19*sky+grazing*.34);
          vec3 sun=vec3(1.,.474,.148)*(.54*root+.75*milk);
          sun+=vec3(1.,.605,.231)*(seed*1.94+glint*.22);
          float shade=.77+.23*incidence;
          outgoingLight+=sun*rise*(.05+clear)*shade*(.98+.036*strands);
          outgoingLight+=vec3(1.,.74,.41)*rise*(.041+.176*pow(edge,4.))*(.55+.9*milk);
          // A narrow applied gold leaf follows the actual curled shoulder;
          // the line softens below a pixel, never detaches from the rim.
          float distanceToEdge=min(1.-edge,(1.-t)*2.);
          float aa=max(.003,fwidth(distanceToEdge)*.66);
          float gilt=1.-smoothstep(.035-aa,.035+aa,distanceToEdge);
          vec3 gold=vec3(1.,.614,.214)*(.66+sky*.86+glint+grazing*.59+.74*milk);
          outgoingLight=mix(outgoingLight,gold,gilt*.88*smoothstep(.08,.32,t));
        }
        #include <opaque_fragment>
        gl_FragColor.a=0.;
      `);
    };
    m.customProgramCacheKey=()=>'lotus-alabaster';
    return {material:m,dusk};
  }
  window.createJadeLotus = function (T,world,positions=procession()) {
    world.lotusBases=positions;
    for(const [x,y,z,s=1] of positions)(world.jadeLamps??=[]).push([x,y+flameHeight*s,z,.94*s]);
    const root=new T.Group();
    root.name='一莲照月';world.scene.add(root);
    const jade=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.255,metalness:.02,emissive:0x8bd4db});
    jade.userData.jade=1;
    const gold=new T.MeshStandardMaterial({color:0xffdc9a,roughness:.27,metalness:.46,emissive:0xffcd70});
    gold.userData.inlay=true;
    const {material:pearl,dusk}=petalLight(T);
    const materials=[jade,gold,pearl];
    const bundles=materials.map(()=>({p:[],n:[],c:[],i:[],uv:[]}));
    const shade=new T.Color(0x4b94a0),white=new T.Color(0xf6fff8),blue=new T.Color(0x478890);
    for(const [name,slot,copies,spin,count,payload] of carving){
      const row=['舒莲','映月','含露'].indexOf(name);
      if(row>=0){openLily(T,bundles[2],row,copies,spin);continue;}
      if(name==='瓣缘描金'||name==='叶脉')continue;
      const g=bundles[slot<2?0:slot-1];
      const str=atob(payload),bytes=new Uint8Array(str.length);
      for(let k=0;k<bytes.length;k++)bytes[k]=str.charCodeAt(k);
      const a=new DataView(bytes.buffer);
      for(let k=0;k<copies;k++){
        const phi=spin+k*2*Math.PI/copies,c=Math.cos(phi),s=Math.sin(phi);
        const first=g.p.length/3;
        for(let j=0;j<count;j++){
          const p=10*j;
          let x=a.getInt16(p,true)/12000,y=a.getInt16(p+2,true)/12000,z=a.getInt16(p+4,true)/12000;
          let nx=a.getInt8(p+6)/127,ny=a.getInt8(p+7)/127,nz=a.getInt8(p+8)/127;
          if(slot===3){
            // Narrow the upper pole into a seed, seated in the gilt cup.
            const t=(y-1.845)/.154,w=.84-.305*t;
            ny=(ny+.305*(x*nx+z*nz)/(.154*w))/1.72;
            x*=w;z*=w;y=flameHeight+.154*t*1.72;nx/=w;nz/=w;
            g.uv.push(.5+.5*t,0,-1);
          }
          g.p.push(c*x+s*z,y,-s*x+c*z);
          g.n.push(c*nx+s*nz,ny,-s*nx+c*nz);
          if(slot<2){
            const b=a.getUint8(p+9)/255;
            const rgb=slot===0?shade.clone().lerp(white,b*b):blue;
            g.c.push(rgb.r,rgb.g,rgb.b);
          }
        }
        if(name==='蕉叶金缕')chase(T,g,first,count);
        else if(slot===3){
          // At the two poles the packed positions round to the same point.
          // Collapse the two tiny cap fans to single points.
          const tip=first+count-16;
          for(const pole of [first,tip]){
            g.p[pole*3]=g.p[pole*3+2]=g.n[pole*3]=g.n[pole*3+2]=0;
            g.n[pole*3+1]=pole===first?-1:1;
          }
          for(let j=first;j<tip;j+=16)for(let i=0;i<16;i++){
            const a=j+i,b=j+(i+1)%16;
            if(j===first)g.i.push(first,b+16,a+16);
            else if(j===tip-16)g.i.push(a,b,tip);
            else g.i.push(a,b,a+16,a+16,b,b+16);
          }
        }
        else for(let j=count*10;j<a.byteLength;j+=2)g.i.push(first+a.getUint16(j,true));
      }
    }
    function instances(geo,material,label){
      const mesh=new T.InstancedMesh(geo,material,positions.length);
      mesh.name=label;
      const tr=new T.Matrix4();
      positions.forEach(([x,y,z,s=1],i)=>mesh.setMatrixAt(i,tr.makeScale(s,s,s).setPosition(x,y,z)));
      root.add(mesh);return mesh;
    }
    const [body,thread,lights]=bundles.map((g,i)=>{
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(g.p,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(g.n,3));
      if(g.c.length)geo.setAttribute('color',new T.Float32BufferAttribute(g.c,3));
      if(g.uv.length)geo.setAttribute('lobe',new T.Float32BufferAttribute(g.uv,3));
      geo.setIndex(g.i);geo.normalizeNormals();geo.computeBoundingSphere();
      return instances(geo,materials[i],['玉莲与青璧','缃金嵌线','悬月'][i]);
    });
    // Preserve the point and vein coordinates on far flowers. Clustering the
    // two sides of a thin petal together can otherwise tear the gold border.
    const bud={p:[],uv:[],n:[],i:[]};
    for(const [name,,copies,spin] of carving){
      const row=['舒莲','映月','含露'].indexOf(name);
      if(row>=0)openLily(T,bud,row,copies,spin,true);
    }
    const core=bundles[2],map=[];
    for(let k=0;k<core.uv.length;k+=3){
      if(core.uv[k+2]!==-1)continue;
      map[k/3]=bud.p.length/3;
      for(let j=k;j<k+3;j++){bud.p.push(core.p[j]);bud.n.push(core.n[j]);bud.uv.push(core.uv[j]);}
    }
    for(const k of core.i)if(map[k]!==undefined)bud.i.push(map[k]);
    const low=new T.BufferGeometry();
    low.setAttribute('position',new T.Float32BufferAttribute(bud.p,3));
    low.setAttribute('normal',new T.Float32BufferAttribute(bud.n,3));
    low.setAttribute('lobe',new T.Float32BufferAttribute(bud.uv,3));
    low.setIndex(bud.i);low.normalizeNormals();low.computeBoundingSphere();
    lights.geometry.userData.distant=low;
    body.castShadow=true;body.receiveShadow=true;
    lights.receiveShadow=true;
    const frame=new T.Frustum(),projection=new T.Matrix4(),bound=new T.Sphere();
    for(const mesh of [thread,lights]){
      mesh.computeBoundingSphere();
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    }
    // The HDR resolve blooms the transmitted light itself; no intersecting
    // billboard is necessary inside the flower.
    const matrix=new T.Matrix4();
    let night=false;
    function setNight(value){
      night=!!value;
      jade.emissiveIntensity=night?.13:.045;
      gold.emissiveIntensity=night?.36:.1;
      dusk.value=night?1:0;
    }
    root.userData.takeover=()=>{update(0);root.userData.managed=true;};
    function update(time,delta,camera){
      if(root.userData.managed)return;
      let visible=0;
      if(camera){
        camera.updateMatrixWorld();
        frame.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      }
      for(let i=0;i<positions.length;i++){
        const [x,y,z,s=1]=positions[i];
        bound.center.set(x,y+s,z);bound.radius=1.32*s;
        if(!camera||frame.intersectsSphere(bound)){
          matrix.makeScale(s,s,s).setPosition(x,y,z);
          thread.setMatrixAt(visible,matrix);lights.setMatrixAt(visible++,matrix);
        }
      }
      lights.count=thread.count=visible;
      lights.instanceMatrix.needsUpdate=thread.instanceMatrix.needsUpdate=true;
    }
    setNight(false);update(0);
    return {update,setNight};
  };
})();
