/* 剑起澄波 · A low mirror between the five islands. */
(function(){
  'use strict';
  const lakeY=1.4,{sin,cos,hypot,PI}=Math;
  // Spread the wind energy over different wavelengths and headings. Reserve
  // alpha for a seamless, isotropic noise field shared with the broken foam.
  function waveMap(T){
    const n=256,a=new Uint8ClampedArray(n*n*4),tau=2*PI;
    const bands=[[2,4,.14],[-2,5,.12],[1,7,.136],[-5,8,.13],[3,9,.136],[6,11,.145],
      [-2,13,.126],[-8,14,.114],[4,16,.11],[-3,17,.11],[12,19,.108],[1,21,.108],
      [-11,24,.083],[7,26,.091],[-2,28,.096],[15,31,.083],[-12,34,.09],
      [-6,37,.075],[17,42,.064],[2,47,.064]];
    const row=Float32Array.from({length:n},(_,i)=>sin(tau*i/n));
    let seed=63214;
    const salt=Float32Array.from({length:n},()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/16777216));
    const blend=Float32Array.from({length:16},(_,i)=>i*i*(48-2*i)/4096);
    for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
      let du=0,dv=0,r=0;
      const wrinkle=6*row[(3*i-2*j)&255]+3*row[(6*i+j)&255]+row[(9*i-5*j)&255];
      for(let b=0;b<bands.length;b++){
        const band=bands[b],u=band[0],v=band[1],amp=band[2];
        const h=Math.round(i*u+j*v+wrinkle*((b%5)-2)*.82+b*b*11);
        const s=row[h&255],c=row[(h+64)&255]*amp*(1.+.32*s);
        du+=c*u/v;dv+=c;r+=s*amp;
      }
      a[k]=128+du*198;a[k+1]=128+dv*137;a[k+2]=128+r*130;
      const x=i>>4,X=(x+1)&15,y=j&240,Y=(y+16)&255,u=blend[i&15],v=blend[j&15];
      a[k+3]=(salt[x+y]*(1-u)+salt[X+y]*u)*(1-v)+(salt[x+Y]*(1-u)+salt[X+Y]*u)*v;
    }
    const map=new T.DataTexture(new Uint8Array(a.buffer),n,n,T.RGBAFormat);
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
    return map;
  }

  // Only the silhouettes of the eaves and islands survive in moving water.
  // Collapse neighbouring vertices into small cells and clip submerged rocks.
  function bankMirror(T,world,night,quality){
    const lite=quality===1;
    const scene=new T.Scene(),mirror=new T.PerspectiveCamera(),flip=new T.Matrix4().makeScale(1,-1,1);
    mirror.matrixAutoUpdate=mirror.matrixWorldAutoUpdate=false;
    const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    target.texture.name='天池 · 岸影';
    const vp=new T.Matrix4(),save=new T.Color(),size=new T.Vector2();
    const material=new T.ShaderMaterial({
      side:T.DoubleSide,toneMapped:false,vertexColors:true,uniforms:{night},
      vertexShader:`
        uniform float night;
        varying vec3 radiance;
        varying float height;
        void main(){
          vec4 p=vec4(position,1.);
          vec3 n=normal;
          vec3 c=color;
          #ifdef USE_INSTANCING
            p=instanceMatrix*p;
            n=normalize(mat3(instanceMatrix)*n);
            c=instanceColor;
          #endif
          float key=.63+.23*n.y+.22*dot(n,vec3(-.66,.4,-.42));
          radiance=key*c*mix(vec3(1.,.96,.91),vec3(.54,.75,1.1),night);
          if(c.r>1.1)radiance=c*mix(.56,1.,night);
          height=p.y;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        uniform float night;
        varying vec3 radiance;
        varying float height;
        void main(){
          if(height<1.375)discard;
          float d=1./gl_FragCoord.w;
          float haze=1.-exp(-.000067*d*d);
          vec3 c=mix(radiance,mix(vec3(.61,.81,.91),vec3(.12,.26,.39),night),haze);
          gl_FragColor=vec4(.5*c,1.)*(1.-smoothstep(121.,224.,d));
        }`
    });
    const p=new T.Vector3(),matrix=new T.Matrix4(),col=new T.Color(),scale=new T.Vector3();
    function silhouette(source,kind){
      const g=source.geometry;
      const rock=kind==='rock',figure=kind==='rider';
      if(!g.index)return figure?g:g.clone();
      const pos=g.attributes.position,idx=g.index.array;
      const voxel=figure?.023:(rock?.93:.63)*(lite?2.55:1),lookup=new Map(),map=new Int32Array(pos.count),pts=[],colors=[],tri=[];
      const transform=rock?source.matrixWorld:source.matrix;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i);
        if(!figure)p.applyMatrix4(transform);
        const cell=Math.round(p.x/voxel)+2048*(Math.round(p.y/voxel)+1024*Math.round(p.z/voxel));
        let k=lookup.get(cell);
        if(k===undefined){
          k=pts.length/3;lookup.set(cell,k);pts.push(p.x,p.y,p.z);
          if(rock){
            const m=g.attributes.mineral,s=.5+.83*m.getX(i);
            colors.push(.066*s,.109*s+.074*m.getY(i),.15*s);
          }else if(figure){
            col.fromBufferAttribute(g.attributes.color,i);
            colors.push(col.r,col.g,col.b);
          }else colors.push(.20,.454,.56);
        }
        map[i]=k;
      }
      for(let i=0;i<idx.length;i+=3){
        const a=map[idx[i]],b=map[idx[i+1]],c=map[idx[i+2]];
        if(a===b||a===c||b===c)continue;
        if(rock&&Math.max(pts[a*3+1],pts[b*3+1],pts[c*3+1])<lakeY)continue;
        tri.push(a,b,c);
      }
      const h=new T.BufferGeometry();
      h.setAttribute('position',new T.Float32BufferAttribute(pts,3));
      h.setAttribute('color',new T.Float32BufferAttribute(colors,3));h.setIndex(tri);
      if(!figure)h.computeVertexNormals();
      return h;
    }
    const rock=world.scene.getObjectByName('云根千叠');
    if(rock)for(const m of rock.children)if(m.geometry?.attributes.mineral)scene.add(new T.Mesh(silhouette(m,'rock'),material));
    const frames=world.mirrorArchitecture||[];
    const capacity=frames.reduce((n,m)=>n+(m.count||0),0);
    if(capacity){
      const box=new T.BoxGeometry(),parts=new T.InstancedMesh(box,material,capacity);
      // The instance colour supplies the tint; a white base attribute keeps
      // the same unlit shader for the rocks, soffits, balconies and lamps.
      const white=new Float32Array(box.attributes.position.count*3).fill(1);
      box.setAttribute('color',new T.BufferAttribute(white,3));
      let count=0;
      for(const m of frames){
        if(!m.isInstancedMesh){scene.add(new T.Mesh(silhouette(m,'roof'),material));continue;}
        if(!m.instanceColor)continue;
        for(let i=0;i<m.count;i++){
          m.getMatrixAt(i,matrix);scale.setFromMatrixScale(matrix);
          m.getColorAt(i,col);
          if(col.r<1.1&&scale.x*scale.y+scale.x*scale.z+scale.y*scale.z<(lite?13:2.6))continue;
          parts.setMatrixAt(count,matrix);parts.setColorAt(count++,col);
        }
      }
      if(count){parts.count=count;parts.computeBoundingSphere();scene.add(parts);}
    }
    const pieces=[];
    let actor=null;
    function cast(person){
      actor=person;
      if(!actor)return;
      actor.traverse(o=>{
        if(!o.isMesh||o.isInstancedMesh||o.material.blending===T.AdditiveBlending)return;
        const paint=o.material,coat=o.geometry.attributes.color;
        const m=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false,vertexColors:!!coat});
        if(paint.color)m.color.copy(paint.color);
        else m.color.setRGB(.4,.78,.95);
        m.color.multiplyScalar(.36);
        // Keep the original moving silk and hair. Embroidery smaller than a
        // ripple can share a vertex with the garment beneath it.
        const fixed=coat&&o.geometry.attributes.position.usage===T.StaticDrawUsage;
        const image=new T.Mesh(fixed?silhouette(o,'rider'):o.geometry,m);
        image.matrixAutoUpdate=false;image.frustumCulled=!!fixed;
        scene.add(image);pieces.push([o,image]);
      });
    }
    const origin=new T.Vector3(),facing=new T.Quaternion();
    let illumination=-1,zoom=0;
    function draw(renderer,camera,state,pixels){
      const h=camera.position.y;
      if(!renderer||h>58||h<lakeY)return false;
      // The balanced pass has no moving actor. Its overscanned projection
      // can be re-used while the camera travels a short distance. Keep the
      // old VP with its texture so the silhouette stays fixed in the world.
      if(lite){
        const nextZoom=camera.projectionMatrix.elements[5];
        if(size.equals(pixels)&&illumination===night.value&&Math.abs(nextZoom-zoom)<.06&&
          origin.distanceToSquared(camera.position)<.91&&Math.abs(origin.y-h)<.21&&
          Math.abs(facing.dot(camera.quaternion))>.9994)return true;
        origin.copy(camera.position);facing.copy(camera.quaternion);
        illumination=night.value;zoom=nextZoom;
      }
      if(!lite&&!actor&&state.rider)cast(state.rider);
      for(const [o,image] of pieces){
        image.visible=state.position.y<16&&o.visible&&actor.visible;
        image.matrix.copy(o.matrixWorld);
      }
      size.copy(pixels);
      const factor=Math.min(lite?.39:.55,Math.sqrt((lite?76000:174000)/Math.max(1,size.x*size.y)));
      target.setSize(Math.max(1,Math.round(size.x*factor)),Math.max(1,Math.round(size.y*factor)));
      mirror.matrixWorld.copy(flip).multiply(camera.matrixWorld).multiply(flip);
      mirror.matrixWorld.elements[13]+=2*lakeY;
      mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.projectionMatrix.elements[0]*=.86;mirror.projectionMatrix.elements[5]*=.84;
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
      vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      renderer.getClearColor(save);
      const clear=renderer.getClearAlpha(),prev=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
      renderer.shadowMap.enabled=false;
      try{
        renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.render(scene,mirror);
      }finally{
        renderer.setRenderTarget(prev);renderer.setClearColor(save,clear);renderer.shadowMap.enabled=shadows;
      }
      return true;
    }
    return {target,vp,draw,quality,dispose(){
      target.dispose();material.dispose();
      for(const part of scene.children)if(part.material===material){
        part.geometry.dispose();if(part.isInstancedMesh)part.dispose();
      }
      for(const [source,image] of pieces){
        if(image.geometry!==source.geometry)image.geometry.dispose();
        image.material.dispose();
      }
    }};
  }


  const surface=`
    varying vec3 site;
    uniform sampler2D waves,mirrorImage,moonMap,panorama;
    uniform vec3 lunar,keyDir;
    uniform mat4 mirrorVP;
    uniform float night,elapsed,mirrorGain,quality;
    uniform vec4 blade,impact;
    uniform vec2 course;

    // Reflect the same moon, halo, cloud engraving and rising sun as the dome.
    vec3 firmament(vec3 d){
      float y=max(0.,d.y);
      float az=atan(d.x,-d.z)/3.14159265+.51;
      vec3 clouds=texture2D(panorama,vec2(1.-abs(mod(az,2.)-1.),.47+y*.82),2.).rgb;
      vec3 sky=mix(vec3(.152,.272,.368),vec3(.007,.032,.072),smoothstep(-.07,.36,y));
      sky+=clouds*vec3(.16,.12,.10)*(1.-smoothstep(.18,.41,y));
      vec3 dawn=mix(vec3(1.09,.77,.58),vec3(.06,.25,.51),smoothstep(-.07,.57,y));
      dawn+=.29*clouds*(1.-smoothstep(.21,.88,y));
      float sun=length(d-keyDir);
      dawn+=vec3(1.,.72,.39)*(4.4*exp(-sun*sun*350.)+.77*exp(-sun*5.1));
      vec3 right=normalize(cross(lunar,vec3(0.,1.,0.)));
      vec2 uv=vec2(dot(d,right),dot(d,cross(right,lunar)));
      float r=length(d-lunar)/.174;
      float albedo=texture2D(moonMap,uv*2.68+vec2(.494,.508)).r;
      float air=max(0.,r-1.);
      sky+=vec3(.174,.214,.24)*exp(-air*5.5)+vec3(.061,.084,.127)*exp(-air*1.88);
      float rim=.54*pow(min(r,1.),10.);
      vec3 silver=mix(vec3(.51,.76,1.06),vec3(.99,1.,1.02),smoothstep(.37,.87,albedo));
      sky=mix(sky,silver*(.248+2.42*pow(albedo,1.57)+rim),1.-smoothstep(.92,1.036,r));
      return mix(dawn,sky,night);
    }
    void main(){
      vec3 ray=site-cameraPosition;
      float dist=length(ray);
      ray/=max(dist,.0001);
      vec2 p=site.xz;
      float t=elapsed;
      mat2 R=mat2(.72,.694,-.694,.72);
      vec4 swell=texture2D(waves,R*p*.021+vec2(.004,-.008)*t);
      vec2 drift=(swell.ba-.5)*.071;
      vec4 a=texture2D(waves,p*.095+vec2(.018,.043)*t+drift);
      vec4 b=quality>.5?texture2D(waves,R*p*.318+vec2(.015,-.087)*t-drift):a;
      vec4 c=quality>1.5?texture2D(waves,R*R*p*1.18+vec2(.084,.141)*t):vec4(.5);
      vec2 slope=(a.xy-.5)*.079+((b.xy-.5)*R)*.072+((c.xy-.5)*R*R)*.054;
      slope+=((swell.xy-.5)*R)*.024;
      vec2 delta=p-blade.xy;
      vec2 local=vec2(dot(delta,vec2(course.y,-course.x)),dot(delta,course));
      float rr=dot(local*vec2(1.,.45),local);
      float contact=blade.z*exp(-.83*rr);
      float fringe=0.;
      if(blade.z>0.){
        vec2 across=vec2(course.y,-course.x);
        float lip=abs(local.x)+local.y*.25-.34+.11*(a.a-.5);
        fringe=blade.w*exp(-lip*lip*26.-.32*local.y*local.y);
        slope+=across*sign(local.x)*(.19*fringe-.082*contact);
      }
      // A short radial packet stays at the actual entry or release point.
      if(impact.w>.001){
        vec2 offset=p-impact.xy;
        float d=length(offset),age=impact.z;
        float radius=d-.06-(3.9-1.25*age)*age+.112*(a.a-.5);
        float ring=impact.w*exp(-9.*radius*radius);
        slope+=offset/max(.05,d)*(.16*ring*sin(18.*radius));
        fringe+=ring*(.46+.43*b.b);
      }
      slope*=1.-.86*smoothstep(10.,65.,dist);
      vec3 n=normalize(vec3(slope.x,1.,slope.y));
      vec3 r=reflect(ray,n);
      vec3 sky=firmament(r);
      vec4 bank=vec4(0.);
      if(mirrorGain>0.){
        // Project a short way up the reflected ray. Camera rotation and
        // parallax remain locked to the bank, even directly below the sword.
        vec4 q=mirrorVP*vec4(site+r*min(28.,max(2.7,dist*1.38)),1.);
        vec2 uv=.5+.5*q.xy/max(q.w,.001);
        vec2 edge=abs(uv-.5);
        bank=texture2D(mirrorImage,uv,.14)*(mirrorGain*(1.-smoothstep(.44,.5,max(edge.x,edge.y))));
      }
      vec3 reflected=sky*(1.-bank.a)+2.*bank.rgb;
      float ripple=mix(.54*a.b+.28*b.b+.18*swell.a,.5,smoothstep(10.,40.,dist));
      float fade=smoothstep(105.,225.,dist);
      vec3 pool=mix(vec3(.022,.214,.24),vec3(.006,.081,.112),night);
      pool*=.73+.42*ripple+.18*(swell.a-.5);
      float facing=clamp(dot(-ray,n),0.,1.);
      float fresnel=.30+.55*pow(1.-facing,2.74);
      vec3 color=mix(pool,reflected,fresnel);
      // A broken lane of silver follows the light source. Fine glints resolve
      // near the observer and roll into the broader sheen at grazing angles.
      float keyAngle=length(keyDir-r);
      float sparkle=smoothstep(.697,.91,b.z+c.a*.21)*exp(-5.6*keyAngle);
      color+=mix(vec3(1.,.89,.63),vec3(.64,.86,1.),night)*sparkle*(1.-bank.a)*2.9;
      color*=1.-.32*contact;
      color+=vec3(.19,.45,.55)*fringe*(.28+.77*a.a);
      color+=vec3(.14,.63,.79)*blade.w*exp(-abs(local.x)*5.-.87*local.y*local.y)*(.23+.8*ripple);
      vec3 horizon=mix(vec3(.52,.75,.91),vec3(.098,.202,.313),night);
      gl_FragColor=vec4(mix(color,horizon,fade),1.);
    }`;

  // Each cross-section is born at the pressure point and then moves in the
  // local frame it had on contact. Banking cannot drag old foam round a bend.
  function spray(T,group,waves,night,elapsed,reduced,quality){
    const rows=78,cols=15,capacity=reduced?128:790,smooth=T.MathUtils.smoothstep;
    const style={transparent:true,depthWrite:false,toneMapped:false,blending:T.CustomBlending,
      blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
    function geometry(n){
      const g=new T.BufferGeometry();
      for(const name of ['position','flow']){
        g.setAttribute(name,new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
      }
      return g;
    }
    const ringStart=2*cols*rows,ringLimit=48;
    const web=geometry(ringStart+ringLimit*4),index=[];
    // Count back from the first strip. Ripples and the visible length of
    // both wakes always occupy a contiguous draw range.
    for(let i=ringLimit-1;i>=0;i--){
      const k=ringStart+i*4;index.push(k,k+1,k+2,k+2,k+1,k+3);
    }
    // Interleave the two banks so the unfinished tail needs no padding.
    for(let i=0;i<rows-1;i++)for(let s=0;s<2;s++)for(let j=0;j<cols-1;j++){
      const v=(s*rows+i)*cols+j;
      index.push(v,v+cols,v+1,v+1,v+cols,v+cols+1);
    }
    web.setIndex(index);
    const foam=new T.Mesh(web,new T.ShaderMaterial({...style,side:T.DoubleSide,uniforms:{waves,night,elapsed,quality},
      vertexShader:`
        attribute vec3 flow;
        varying vec3 edge;
        varying vec2 world;
        void main(){
          edge=flow;world=position.xz;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D waves;
        uniform float elapsed,night,quality;
        varying vec3 edge;
        varying vec2 world;
        void main(){
          if(edge.z<0.){
            float r=length(edge.xy);
            float wave=1.-smoothstep(.014,.155,abs(r-.77));
            float trough=1.-smoothstep(.0,.17,abs(r-.54));
            vec3 tint=mix(vec3(.05,.23,.31),vec3(.59,.88,.94),wave);
            gl_FragColor=vec4(tint,-edge.z*(wave+.42*trough));
            return;
          }
          vec2 p=world+elapsed*vec2(.052,.086);
          vec4 eddy=texture2D(waves,p*.19);
          vec4 cells=texture2D(waves,mat2(.64,.77,-.77,.64)*p*.61+eddy.rg*.043);
          float micro=quality>.5?texture2D(waves,p*2.23+cells.rg*.055+vec2(.072,-.11)*elapsed).a:cells.b;
          float noise=.36*eddy.a+.41*cells.a+.23*micro;
          float x=edge.x+.34*(eddy.a-.5)+.28*(cells.a-.5)+.15*(micro-.5);
          float crest=exp(-13.*x*x);
          float lace=exp(-35.*(x+.52)*(x+.52));
          float wake=1.-smoothstep(.1,.65,edge.z);
          float broken=smoothstep(.35,.73,noise+.095*crest+.10*lace-.09*edge.z);
          float rim=smoothstep(.26,.92,crest+.28*lace+.78*(noise-.45));
          float cover=(.46*crest+.16*lace+.26*broken+.16*wake)*(.13+.87*broken);
          float flecks=smoothstep(.35,.72,.56*micro+.44*cells.a);
          float alpha=edge.y*cover*(.72+.45*flecks)*(1.-smoothstep(.45,.99,abs(edge.x)));
          vec3 jade=mix(vec3(.066,.25,.34),vec3(.24,.58,.67),eddy.r);
          vec3 pearl=mix(vec3(.47,.79,.86),vec3(.94,1.12,1.16),micro);
          vec3 tint=mix(jade,pearl,.57*rim+.43*broken);
          gl_FragColor=vec4(tint*mix(1.07,.88,night),min(.81,alpha));
        }`}));
    foam.name='分波 · 银沫';foam.frustumCulled=false;foam.renderOrder=3;
    foam.material.forceSinglePass=true;group.add(foam);

    // A single point batch carries translucent spray and bright droplets.
    // Direction and foreshortening stay camera-relative.
    const height={value:850},drops=geometry(capacity);
    drops.setAttribute('velocity',new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage));
    const spray=new T.Points(drops,new T.ShaderMaterial({...style,uniforms:{height,waves,night},
      vertexShader:`
        attribute vec3 flow,velocity;
        uniform float height;
        varying vec3 tint;
        varying vec2 stretch;
        void main(){
          tint=flow;
          vec3 p=(viewMatrix*vec4(position,1.)).xyz;
          vec3 speed=mat3(viewMatrix)*velocity;
          vec2 shift=speed.xy-speed.z*p.xy/min(-.1,p.z);
          stretch=shift*vec2(1.,-1.)/(.05+length(shift));
          gl_Position=projectionMatrix*vec4(p,1.);
          gl_PointSize=clamp(abs(flow.x)*height*projectionMatrix[1].y/max(.62,-p.z),1.2,flow.x<0.?56.:17.);
        }`,
      fragmentShader:`
        uniform sampler2D waves;
        uniform float night;
        varying vec3 tint;
        varying vec2 stretch;
        void main(){
          vec2 uv=2.*gl_PointCoord-1.;
          float r=dot(uv,uv);
          vec3 col=vec3(.62,.91,1.04);
          float a=tint.y;
          if(tint.x<0.){
            float mist=texture2D(waves,uv*.105+tint.z).a;
            a*=(1.-smoothstep(.0,1.,r))*(.32+.96*mist);
          }else{
            uv+=vec2(-stretch.y,stretch.x)*dot(uv,vec2(-stretch.y,stretch.x))*(.76+tint.z*.81);
            float spec=max(0.,1.-5.*dot(uv+vec2(.08,.24),uv+vec2(.08,.24)));
            col=col*(.62+.53*tint.z)+vec3(.69,.79,.88)*spec;
            a*=1.-smoothstep(.12,.98,dot(uv,uv));
          }
          gl_FragColor=vec4(col*mix(1.07,.95,night),a);
        }`}));
    spray.name='分波 · 迸珠';spray.frustumCulled=false;spray.renderOrder=4;group.add(spray);

    const history=Array.from({length:rows},()=>({})),pearls=Array.from({length:capacity},()=>({on:false}));
    const head={},last={};
    const profile=new Float32Array(cols),lip=new Float32Array(cols);
    for(let i=0;i<cols;i++){
      const u=i*2/(cols-1)-1;
      profile[i]=Math.exp(-13*u*u)+.17*Math.exp(-23*(u+.46)*(u+.46));
      lip[i]=Math.exp(-25*(u-.037)*(u-.037));
    }
    let count=0,clock=0,indexDrop=0,seed=13807,idle=0;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    function deposit(f,lag,step,budget){
      const h=history.pop();history.unshift(h);count=Math.min(count+1,rows-1);
      h.x=head.x+(last.x-head.x)*f;h.z=head.z+(last.z-head.z)*f;h.y=head.y;
      const x=head.dx+(last.dx-head.dx)*f,z=head.dz+(last.dz-head.dz)*f;
      const mag=Math.sqrt(x*x+z*z)||1;
      h.dx=x/mag;h.dz=z/mag;h.v=head.v+(last.v-head.v)*f;
      h.force=head.force+(last.force-head.force)*f;
      h.curve=head.curve+(last.curve-head.curve)*f;
      h.kick=head.kick+(last.kick-head.kick)*f;
      h.pond=head.pond;h.age=lag;
      if(h.force<.058)return;
      for(let s=-1;s<=1;s+=2){
        // Positive yaw is a right turn. The left bank takes the load.
        const load=-s*h.curve;
        const number=Math.floor(budget*step*h.force*(1.+.48*load+.28*h.kick)+random());
        for(let i=0;i<number;i++){
          const d=pearls[indexDrop++%capacity],mist=random()<.115;
          const k=random(),a=random(),b=random(),speed=h.v*(mist?.48+.27*k:.27+.53*k);
          const side=s*(1.6+.166*h.v)*(.63+.9*a)*(1.+load*.34+.22*h.kick);
          const radius=s*(.068+random()*.16),lead=(random()-.5)*.43;
          d.x=h.x-h.dz*radius+lead*h.dx;d.z=h.z+h.dx*radius+lead*h.dz;
          d.vx=speed*h.dx-side*h.dz;d.vz=speed*h.dz+side*h.dx;
          d.vy=(1.1+.109*h.v+1.6*h.kick)*(.51+.82*b)*(.61+.39*h.force)*(1.+.21*load);
          d.gravity=mist?12.6:17.4;
          d.y=h.y;d.age=lag;d.on=true;d.pond=h.pond;
          d.radius=mist?-(.08+.093*random()):(.011+.029*random()**2);
          d.brightness=random();d.strength=h.force*(mist?.175:1.);
        }
      }
    }
    function reset(){
      foam.visible=spray.visible=false;
      count=clock=indexDrop=idle=0;last.y=undefined;
      for(const d of pearls)d.on=false;
    }
    function update(dt,s,pond,force,v,dx,dz,pixels){
      const q=quality.value,y=pond?pond.pool.y:lakeY;
      const x=s.position.x+dx*.96,z=s.position.z+dz*.96;
      if(last.y!==undefined&&hypot(last.x-x,last.z-z)>3.+dt*45)reset();
      const m=s.motion;
      head.x=x;head.y=y;head.z=z;head.dx=dx;head.dz=dz;head.v=v;
      head.pond=pond;head.age=0;head.force=force;
      head.curve=Math.max(-1,Math.min(1,m?.curve??-(s.bank||0)*1.6));
      head.kick=reduced?0:Math.min(1,(m?.impact||0)+.96*(m?.shed||0));
      if(last.y===undefined||last.y!==y)Object.assign(last,head);
      if(!count&&!force&&!last.force){last.y=undefined;return;}
      idle=force?0:idle+dt;
      if(idle>1.28){reset();return;}
      for(let i=0;i<count;i++)history[i].age+=dt;
      for(let i=0;i<capacity;i++)if(pearls[i].on)pearls[i].age+=dt;
      const step=(reduced||q===0) ? .033 : q===1 ? .023 : .0165;
      const budget=reduced?56:q===0?137:q===1?272:412;
      clock+=dt;
      while(clock>=step){
        clock-=step;
        const f=Math.min(1.,clock/Math.max(dt,.0001));
        deposit(f,clock,step,budget);
      }
      Object.assign(last,head);
      let used=0;
      if(count){
        for(let i=0;i<=count;i++){
          const h=i===0?head:history[i-1],age=h.age;
          const same=(i===0||h.y===(i===1?head:history[i-2]).y)&&(i===count||history[i].y===h.y);
          const life=(same?h.force:0)*(1.-smooth(age,.16,1.2))*smooth(age,0,.046);
          const lobe=Math.max(0.,sin(Math.min(age*8.4,PI)));
          const surge=(.44+.56*smooth(h.v,6,33))*(reduced?.5:1.);
          const spread=(1.74+.132*h.v)*age/(1.+.93*age)+.27*(1.-Math.exp(-8*age));
          const advect=.19*h.v*age/(1.+6*age);
          for(let s=-1;s<=1;s+=2){
            const load=-s*h.curve;
            const stir=.5+.29*sin(2.23*h.x+1.63*h.z+.91*s+age*3.)+.21*cos(1.11*h.x+3.64*h.z+2.31*s-age*4.1);
            const d=.094+spread*(1.+.36*load+.18*h.kick)+.27*lobe*(stir-.5);
            const width=(.21+(1.55+.077*h.v)*Math.min(.57,age))*(1.+.14*load+.14*h.kick);
            const lift=life*lobe*surge*(.47+.34*h.kick)*(.52+1.01*stir)*(1.+.39*load);
            const strength=life*(1.+.12*load+.22*h.kick);
            for(let j=0;j<cols;j++){
              const u=j*2/(cols-1)-1;
              const distance=s*(d+width*u+.44*lift*lip[j]);
              const along=advect+.17*lift*lip[j];
              const px=h.x-h.dz*distance+h.dx*along,pz=h.z+h.dx*distance+h.dz*along;
              const pool=h.pond?.pool;
              const alpha=pool?strength*(1.-smooth(hypot(px-pool.x,pz-pool.z),h.pond.poolRadius-.5,h.pond.poolRadius)):strength;
              const k=((s>0?rows:0)+i)*cols+j;
              web.attributes.position.setXYZ(k,px,h.y+.019+profile[j]*lift,pz);
              web.attributes.flow.setXYZ(k,u,alpha,age);
            }
          }
          used=i;
          if(age>1.21)break;
        }
      }
      let n=0,rings=0;
      const limit=q===0?18:q===1?32:ringLimit;
      for(let i=0;i<capacity;i++){
        const d=pearls[i];if(!d.on)continue;
        const t=d.age,up=.038+t*(d.vy-.5*d.gravity*t);
        const mist=d.radius<0;
        if(t>(mist?.49:1.04)){d.on=false;continue;}
        if(up<0){
          // Solve the crossing analytically. A long frame cannot push the
          // landing site past the surface, or make a ripple skate sideways.
          if(mist||d.brightness<.64||reduced){d.on=false;continue;}
          const hit=(d.vy+Math.sqrt(d.vy*d.vy+.076*d.gravity))/d.gravity;
          const age=t-hit;
          if(age>.29){d.on=false;continue;}
          if(rings>=limit)continue;
          const travel=hit/(1.+.84*hit);
          const x=d.x+travel*d.vx,z=d.z+travel*d.vz;
          const radius=.033+age*(.56+15.*d.radius),pool=d.pond?.pool;
          if(pool&&hypot(x-pool.x,z-pool.z)+radius>d.pond.poolRadius){d.on=false;continue;}
          const opacity=.39*d.strength*(1.-smooth(age,.012,.29));
          for(let j=0;j<4;j++){
            const u=j&1?1:-1,v=j&2?1:-1,k=ringStart+4*rings+j;
            web.attributes.position.setXYZ(k,x+radius*u,d.y+.017,z+radius*v);
            web.attributes.flow.setXYZ(k,u,v,-opacity);
          }
          rings++;continue;
        }
        const dist=t/(1.+.84*t),px=d.x+dist*d.vx,pz=d.z+dist*d.vz;
        const pond=d.pond;
        if(pond&&hypot(px-pond.pool.x,pz-pond.pool.z)>pond.poolRadius){d.on=false;continue;}
        const fade=mist?1.-smooth(t,.06,.49):1.-smooth(t,.37,1.04);
        const alpha=d.strength*(.49+.49*d.brightness)*fade*smooth(up,0,.13);
        drops.attributes.position.setXYZ(n,px,d.y+up,pz);
        drops.attributes.velocity.setXYZ(n,d.vx,d.vy-d.gravity*t,d.vz);
        drops.attributes.flow.setXYZ(n++,mist?d.radius*(1.+3*t):d.radius,alpha,d.brightness);
      }
      foam.visible=!!(used||rings);
      if(foam.visible){
        web.setDrawRange((ringLimit-rings)*6,used*12*(cols-1)+rings*6);
        web.attributes.position.needsUpdate=web.attributes.flow.needsUpdate=true;
      }
      spray.visible=n>0;
      if(n){
        height.value=pixels;drops.setDrawRange(0,n);
        drops.attributes.position.needsUpdate=drops.attributes.flow.needsUpdate=drops.attributes.velocity.needsUpdate=true;
      }
    }
    return {update,reset};
  }

  window.createSwordLake=function(T,world,{reducedMotion=false,renderer,sky}={}){
    const group=new T.Group(),smooth=T.MathUtils.smoothstep;
    group.name='瑶池 · 御剑';group.visible=false;world.scene.add(group);
    const waves={value:null},elapsed={value:0},night=sky?.uNight||{value:1};
    const lunar=sky?.uMoon||{value:new T.Vector3(-.637,.425,-1).normalize()};
    const uniforms={waves,elapsed,night,lunar,keyDir:sky?.keyDirection||lunar,
      moonMap:sky?.uLuna||{value:null},panorama:sky?.uPanorama||{value:null},
      mirrorImage:{value:null},mirrorVP:{value:new T.Matrix4()},mirrorGain:{value:0},
      blade:{value:new T.Vector4()},course:{value:new T.Vector2()},
      impact:{value:new T.Vector4(0,0,0,0)},quality:{value:2}};
    const pixels=new T.Vector2(1,780);
    let reflected=null,wake=null,skim=0,lastEntry=0,lastExit=0,energy=0;
    function build(){
      waves.value=waveMap(T);
      const lake=new T.Mesh(new T.PlaneGeometry(1240,1240),new T.ShaderMaterial({
        uniforms,toneMapped:false,fragmentShader:surface,
        vertexShader:`
          varying vec3 site;
          void main(){
            site=(modelMatrix*vec4(position,1.)).xyz;
            gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
          }`
      }));
      lake.name='瑶池 · 月涌';lake.rotation.x=-PI/2;lake.position.y=lakeY;
      group.add(lake);
      wake=spray(T,group,waves,night,elapsed,reducedMotion,uniforms.quality);
    }
    function reset(){
      group.visible=false;skim=lastEntry=lastExit=energy=uniforms.impact.value.w=0;wake?.reset();
    }
    function update(dt,state,camera){
      if(!wake)build();
      const p=state.position,velocity=state.velocity;
      const v=hypot(velocity.x,velocity.z);
      const dx=v>.05?velocity.x/v:0,dz=v>.05?velocity.z/v:-1;
      let pond;
      if(world.cities)for(let i=0;i<world.cities.length;i++){
        const c=world.cities[i];
        if(c.pool&&p.y>=c.pool.y&&hypot(p.x-c.pool.x,p.z-c.pool.z)<c.poolRadius){pond=c;break;}
      }
      const gap=p.y-(pond?pond.pool.y:lakeY);
      const contact=(1.-smooth(gap,.5,1.65))*smooth(gap,-.48,0);
      const m=state.motion;
      const quality=uniforms.quality.value=world.quality??2;
      const entry=reducedMotion||pond?0:m?.impact||0;
      const exit=reducedMotion||pond?0:m?.shed||0;
      const kick=Math.max(entry,exit);
      const force=m?.contact??contact*smooth(v,1,8);
      skim=Math.min(1,force+.47*kick)*(1.-smooth(gap,1.45,2.42))*smooth(gap,-.48,0);
      if(skim<.006)skim=0;
      dt=Math.max(0,Math.min(dt,.15));
      const ring=uniforms.impact.value;
      if(entry>lastEntry+.06||exit>lastExit+.06){
        ring.set(p.x+dx*.88,p.z+dz*.88,0,kick);
        energy=kick;
      }
      lastEntry=entry;lastExit=exit;
      ring.z+=dt;ring.w=energy*(1.-smooth(ring.z,.028,1.09));
      group.visible=true;
      elapsed.value=state.time??elapsed.value+dt;
      if(!sky?.uNight)night.value=state.night===false?0:1;
      uniforms.blade.value.set(p.x,p.z,pond?0:contact,pond?0:skim*(.54+.53*(state.boost||0)));
      uniforms.course.value.set(dx,dz);
      uniforms.mirrorGain.value=0;
      if(renderer)renderer.getDrawingBufferSize(pixels);
      if(reflected&&reflected.quality!==quality){
        reflected.dispose();reflected=null;uniforms.mirrorImage.value=null;
      }
      // Integrated graphics use just the reflected night sky, moon and sun.
      // Skip even the CPU silhouette pass when no bank texture is required.
      const ceiling=quality===1?29:58;
      if(quality&&renderer&&camera&&camera.position.y<ceiling&&camera.position.y>=lakeY){
        if(!reflected)reflected=bankMirror(T,world,night,quality);
        if(reflected.draw(renderer,camera,state,pixels)){
          uniforms.mirrorImage.value=reflected.target.texture;
          uniforms.mirrorVP.value.copy(reflected.vp);
          uniforms.mirrorGain.value=1.-smooth(camera.position.y,quality===1?18:31,ceiling);
        }
      }
      wake.update(dt,state,pond,skim,v,dx,dz,pixels.y);
      return skim;
    }
    return {update,reset,get skim(){return skim;}};
  };
})();
