/* Restrained HDR light diffusion. No third-party postprocessing assets. */
(function () {
  // The repeated rafters of the five cities share batches. A normal batch
  // frustum test would draw all of them for a close-up of a single bracket.
  // Build this only after the independent reflected scene is captured.
  window.createCourtVisibility=function(T,scene){
    const groups=[],matrix=new T.Matrix4(),sphere=new T.Sphere(),size=new T.Vector3(),scale=new T.Vector3();
    scene.updateMatrixWorld(true);
    scene.traverse(mesh=>{
      if(!mesh.userData.fixedArchitecture||!mesh.isInstancedMesh||mesh.count<15||mesh.instanceColor)return;
      if(!mesh.boundingSphere)mesh.computeBoundingSphere();
      const all=mesh.instanceMatrix.array.slice(),bounds=new Float32Array(mesh.count*4);
      const ids=new Uint32Array(mesh.count),widths=new Float32Array(mesh.count*2);
      if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
      if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
      mesh.geometry.boundingBox.getSize(size);
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        matrix.premultiply(mesh.matrixWorld);
        sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(matrix);
        sphere.center.toArray(bounds,i*4);
        bounds[i*4+3]=sphere.radius+.06;
        const {x,y,z}=scale.setFromMatrixScale(matrix).multiply(size);
        widths[i*2]=Math.max(x,y,z);
        widths[i*2+1]=x+y+z-widths[i*2]-Math.min(x,y,z);
        ids[i]=i;
      }
      const near=mesh.geometry,far=near.userData.distant;
      groups.push({mesh,bounds,all,ids,near,far,widths,kept:new Uint8Array(ids.length)});
    });
    const frustum=new T.Frustum(),previous=new T.Matrix4();
    let complete=true,lastTier,lastPixels;
    return function update(camera,shadowPass){
      if(shadowPass&&complete)return;
      camera.updateMatrixWorld();
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      const tier=scene.userData.detailTier??2;
      const height=scene.userData.detailPixels||720;
      if(!shadowPass&&!complete&&tier===lastTier&&height===lastPixels&&matrix.equals(previous))return;
      previous.copy(matrix);complete=shadowPass;lastTier=tier;lastPixels=height;
      frustum.setFromProjectionMatrix(matrix);
      const focal=camera.projectionMatrix.elements[5]*(tier===0?T.MathUtils.clamp(height*.43,155,244):385);
      const minWidth=tier===0?1.74:.91,minSpan=tier===0?19:9;
      const thin=tier===0?.92:.36,long=tier===0?40:28;
      for(const {mesh,bounds,all,ids,near,far,widths,kept} of groups){
        let count=0,firstChange=ids.length,finest=shadowPass||!far;
        const cuts=!shadowPass&&tier<2&&mesh.userData.detailCuts;
        let pixels=0;
        const target=mesh.instanceMatrix.array;
        for(let i=0;i<ids.length;i++){
          if(!shadowPass){
            sphere.center.fromArray(bounds,i*4);sphere.radius=bounds[i*4+3];
            if(!frustum.intersectsSphere(sphere))continue;
            if(cuts){
              // Estimate the middle dimension as well as the full span.
              // A thin but long beam must still read against the sky.
              const k=focal/Math.max(.1,sphere.center.distanceTo(camera.position)-sphere.radius);
              const width=k*widths[i*2+1], span=k*widths[i*2];
              // A small dead band avoids repeated toggles as the sword bobs.
              const band=kept[i]?.94:1.06;
              if((width<minWidth*band&&span<minSpan*band)||(width<thin*band&&span<long*band)||span<(tier===0?2.64:1.65)*band){
                kept[i]=0;continue;
              }
              kept[i]=1;
              pixels=Math.max(pixels,width);
            }else if(!finest){
              const gap=(mesh.geometry===near?18:15)+sphere.radius;
              finest=sphere.center.distanceToSquared(camera.position)<gap*gap;
            }
          }
          if(ids[count]!==i){
            ids[count]=i;
            for(let j=0;j<16;j++)target[count*16+j]=all[i*16+j];
            if(firstChange>count)firstChange=count;
          }
          count++;
        }
        // Share the same placement, material and draw call for both cuts.
        // The shadow pass always restores the original, unabridged set.
        if(cuts){
          const high=(tier===0?72:25)*(mesh.geometry===near?.88:1);
          const medium=(tier===0?27:8)*(mesh.geometry===cuts[1]?1:.88);
          mesh.geometry=pixels>high?near:pixels>medium?cuts[0]:cuts[1];
        }else mesh.geometry=finest?near:far;
        mesh.count=count;
        if(firstChange<count){
          mesh.instanceMatrix.clearUpdateRanges();
          mesh.instanceMatrix.addUpdateRange(firstChange*16,(count-firstChange)*16);
          mesh.instanceMatrix.needsUpdate=true;
        }
      }
    };
  };

  window.createBaiyuEffects = function (THREE, renderer, sky, world) {
    const hdr = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
    const options = { type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true };
    const target = new THREE.WebGLRenderTarget(1, 1, options);
    const useDepth=renderer.capabilities.isWebGL2;
    if(useDepth) target.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
    // antialias on the canvas does not affect the offscreen HDR pass.
    // Resolve the thin gold wires before the bloom and depth-aware passes.
    // Query both attachments: not every GPU offers multisampled float colour.
    let samples=0;
    if(useDepth && !matchMedia('(pointer: coarse)').matches){
      const gl=renderer.getContext();
      const supported=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)||[];
      const color=supported(hdr?gl.RGBA16F:gl.RGBA8),depth=supported(gl.DEPTH_COMPONENT24);
      samples=[2,4].find(n=>color.includes(n)&&depth.includes(n))||0;
    }
    const bloomA = new THREE.WebGLRenderTarget(1, 1, { ...options, depthBuffer: false });
    const bloomB = bloomA.clone();
    if(useDepth){
      bloomA.texture.generateMipmaps=true;
      bloomA.texture.minFilter=THREE.LinearMipmapLinearFilter;
    }
    const passScene = new THREE.Scene(), passCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vertexShader = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const mist=useDepth?createCloudDepth(THREE,target.depthTexture,sky,vertexShader,world):null;
    const mirror=useDepth?createJadeMirror(THREE,world,sky):null;
    // The depth buffer contains the cliff behind the translucent falls.
    // Store spray coverage above the opaque rock ID (1) on float targets.
    // This keeps the cliff's contact shadows off the streaming water.
    if(hdr&&world.cascadeMaterial)world.cascadeMaterial.blendSrcAlpha=THREE.OneFactor;
    const updateCourt=window.createCourtVisibility(THREE,world.scene);
    const bright = new THREE.ShaderMaterial({ toneMapped: false, depthTest: false, depthWrite: false, defines:useDepth?{READ_DEPTH:1}:{},uniforms: { image: { value: target.texture },depthMap:{value:target.depthTexture},stepUV:{value:new THREE.Vector2()},clip:{value:new THREE.Vector2()} }, vertexShader,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D image,depthMap;
        uniform vec2 stepUV,clip;
        #ifdef READ_DEPTH
        float depthAt(vec2 p){
          return clip.x/(1.-texture2D(depthMap,p).x*clip.y);
        }
        // Bilateral contact shade at a third resolution. Opposite taps cancel broad slopes.
        float contact(){
          float z=depthAt(vUv);
          if(z>82.)return 0.;
          float w=clamp(166./z,3.5,24.);
          float darkness=0.;
          for(int i=0;i<4;++i){
            float a=float(i)*.785398;
            vec2 o=vec2(cos(a),sin(a))*w*stepUV;
            vec2 d=vec2(z-depthAt(vUv+o),z-depthAt(vUv-o));
            vec2 fade=1.-smoothstep(vec2(.2),vec2(1.65),abs(d));
            darkness+=clamp(dot(d,fade)*3.6-.061,0.,1.);
          }
          return darkness*.25*(1.-smoothstep(36.,82.,z));
        }
        #endif
        void main(){
          vec3 c=texture2D(image,vUv).rgb;
          // A degenerate specular sample must not poison the downsampled
          // bloom chain, including the broad halo used by the moonlight.
          if(!all(lessThan(abs(c),vec3(64000.))))c=vec3(0.);
          c=clamp(c,vec3(0.),vec3(24.));
          float l=max(c.r,max(c.g,c.b)),threshold=.98;
          float soft=clamp((l-threshold+.35)/.7,0.,1.);
          float contribution=max(l-threshold,soft*soft*.35)/max(l,.001);
          float shade=0.;
          #ifdef READ_DEPTH
          shade=contact();
          #endif
          gl_FragColor=vec4(c*contribution,shade);
        }` });
    const blur = new THREE.ShaderMaterial({ toneMapped: false, depthTest: false, depthWrite: false, uniforms: { image: { value: bloomA.texture }, direction: { value: new THREE.Vector2() } }, vertexShader,
      fragmentShader: 'varying vec2 vUv;uniform sampler2D image;uniform vec2 direction;void main(){vec4 c=texture2D(image,vUv)*.227027;c+=texture2D(image,vUv+direction*1.384615)*.316216;c+=texture2D(image,vUv-direction*1.384615)*.316216;c+=texture2D(image,vUv+direction*3.230769)*.070270;c+=texture2D(image,vUv-direction*3.230769)*.070270;gl_FragColor=c;}' });
    const composite = new THREE.ShaderMaterial({ toneMapped: false, depthTest: false, depthWrite: false, uniforms: { image: { value: target.texture }, glow: { value: bloomA.texture }, pixel:{value:new THREE.Vector2(1,1)}, strength: { value: .265 }, time: { value: 0 }, exposure: { value: .87 } }, vertexShader,
      fragmentShader: 'varying vec2 vUv;uniform sampler2D image;uniform sampler2D glow;uniform float strength;uniform float time;uniform float exposure;uniform vec2 pixel;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float luma(vec3 c){return dot(c,vec3(.24,.65,.11));}         vec3 resolve(){           vec3 center=texture2D(image,vUv).rgb;           float a=luma(texture2D(image,vUv+pixel*vec2(-.62,.62)).rgb);           float b=luma(texture2D(image,vUv+pixel*.62).rgb);           float c=luma(texture2D(image,vUv-pixel*.62).rgb);           float d=luma(texture2D(image,vUv+pixel*vec2(.62,-.62)).rgb);           float lo=min(min(a,b),min(c,d)),hi=max(max(a,b),max(c,d));           if(hi-lo<max(.015,hi*.13))return center;           vec2 grad=vec2(c+d-a-b,a+c-b-d);           vec2 stepUV=pixel*clamp(grad/(min(abs(grad.x),abs(grad.y))+.07*(a+b+c+d)+.008),-3.,3.);           vec3 inner=.5*(texture2D(image,vUv-.1667*stepUV).rgb+texture2D(image,vUv+.1667*stepUV).rgb);           vec3 wide=.5*inner+.25*(texture2D(image,vUv-.5*stepUV).rgb+texture2D(image,vUv+.5*stepUV).rgb);           if(luma(wide)<lo||luma(wide)>hi)return mix(center,inner,.77);           return mix(center,wide,.84);         }         void main(){vec4 blur=texture2D(glow,vUv);vec3 c=resolve()*(1.-.72*blur.a)+blur.rgb*strength;c=aces(c*exposure);c=c*vec3(1.0,.99,.995)+vec3(.002,.005,.012)*(1.-c);c=pow(c,vec3(1./2.2));vec2 p=vUv-.5;float v=1.-dot(p,p)*.42;c*=v;float grain=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5;c+=grain*.003;gl_FragColor=vec4(c,1.);}' });
    let lensTarget,lensPass,quick,heldView=null;
    const previous=new THREE.Matrix4(),toPrevious=new THREE.Matrix4();
    const riderScreen=new THREE.Vector3();
    if(mist){
      Object.assign(composite.uniforms,mist.compositeUniforms,mirror.uniforms,{
        viewer:mist.shader.uniforms.eye,lunarMix:sky.uNight,lunarAxis:sky.uMoon,
        pondRipples:{value:world.pondRipples},
        pondTouches:{value:world.pondTouches??=Array.from({length:4},()=>new THREE.Vector4(0,0,0,0))},
        worldRay:mist.shader.uniforms.toWorld,worldToClip:{value:new THREE.Matrix4()}
      });
      // Use the resolved image, including crevices, mist and reflected light.
      // A single material pass would leave sharp cutouts around distant trees.
      lensTarget=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
      lensPass=new THREE.ShaderMaterial({toneMapped:false,depthWrite:false,depthTest:false,vertexShader,
        uniforms:{photo:{value:lensTarget.texture},depthMap:{value:target.depthTexture},
          pixel:composite.uniforms.pixel,nearFar:mist.compositeUniforms.nearFar,
          toPrevious:{value:toPrevious},exposureTime:{value:0},riderScreen:{value:riderScreen},
          closeLens:{value:new THREE.Vector2()}},fragmentShader:`
        uniform sampler2D photo,depthMap;
        uniform vec2 nearFar,pixel,closeLens;
        uniform mat4 toPrevious;
        uniform float exposureTime;
        uniform vec3 riderScreen;
        varying vec2 vUv;
        // Reproject visible surfaces into the previous camera. Accumulate
        // only this frame's pixels, preserving the rider and centre of gaze.
        vec3 shutter(vec3 center){
          vec2 offset=vUv-riderScreen.xy;
          offset.x*=min(1.55,pixel.y/pixel.x);
          float outside=smoothstep(.21,.43,length(offset*vec2(1.46,.87)));
          if(outside<.02)return center;
          float z=texture2D(depthMap,vUv).x;
          vec4 past=toPrevious*vec4(2.*vUv-1.,2.*z-1.,1.);
          if(past.w<.01)return center;
          vec2 streak=(.5*(past.xy/past.w+1.)-vUv)*exposureTime*outside;
          float depth=nearFar.x/(1.-z*nearFar.y);
          float weight=1.-.83*smoothstep(22.,108.,depth);
          streak*=weight;
          float span=length(streak/pixel);
          if(span<.72)return center;
          streak*=min(1.,.014/(pixel.y*span));
          vec3 sum=1.7*center*center;
          for(int i=0;i<6;i++){
            vec3 color=texture2D(photo,vUv+streak*((float(i)-2.1)/5.)).rgb;
            sum+=color*color;
          }
          return sqrt(sum/7.7);
        }
        float diopter(vec2 p){
          return (1.-texture2D(depthMap,p).x*nearFar.y)/nearFar.x;
        }
        void main(){
          vec3 center=texture2D(photo,vUv).rgb;
          if(exposureTime>0.){gl_FragColor=vec4(shutter(center),1.);return;}
          float defocus=1./closeLens.x-1.26*diopter(vUv);
          float radius=min(.0047,.016*defocus)*closeLens.y/pixel.y;
          if(radius<.52){gl_FragColor=vec4(center,1.);return;}
          vec2 stepUV=pixel*radius;
          vec2 axis=vec2(.95,.3122);
          vec3 sum=center*center;
          float mass=1.;
          for(int i=0;i<13;i++){
            vec2 p=vUv+axis*stepUV*sqrt((float(i)+.45)/13.);
            vec3 tap=texture2D(photo,p).rgb;
            float accept=smoothstep(.0,.24,1.-1.18*closeLens.x*diopter(p));
            float weight=accept*(1.+.46*smoothstep(.77,.99,tap.g));
            sum+=tap*tap*weight;mass+=weight;
            axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
          }
          gl_FragColor=vec4(mix(center,sqrt(sum/mass),smoothstep(.52,1.62,radius)),1.);
        }
      `});
      const jadeResolve=`
        uniform float lunarMix;
        uniform vec3 lunarAxis;
        // Short-radius occlusion retains the groove between a petal and its
        // collar. Opposite elevation angles cancel on a smooth tilted surface.
        float crevice(float code){
          float z=atDepth(vUv);
          if(z>46.||code<.02||code>=1.56)return 1.;
          float radius=clamp((.095+.078*smoothstep(9.,32.,z))/(z*pixel.y),2.,13.);
          float occlusion=0.;
          for(int i=0;i<5;++i){
            float a=float(i)*1.885+.18;
            float r=radius*(.20+.2*float(i));
            vec2 offset=pixel*vec2(cos(a),sin(a))*r;
            float span=1.18*z*pixel.y*r;
            vec2 d=z-vec2(atDepth(vUv+offset),atDepth(vUv-offset));
            vec2 weight=1.-smoothstep(vec2(.118),vec2(.55),abs(d));
            vec2 horizon=d*inversesqrt(d*d+span*span);
            occlusion+=max(0.,dot(horizon,weight)-.065);
          }
          return 1.-min(.56,.164*occlusion)*(1.-smoothstep(20.,46.,z))*(1.-smoothstep(1.,1.56,code));
        }
        uniform mat4 worldRay,worldToClip;
        uniform mat4 mirrorVP;
        uniform sampler2D mirrorImage,mirrorDepth;
        uniform vec3 viewer;
        uniform vec4 pondRipples[2];
        uniform vec4 pondTouches[4];
        uniform float mirrorGain,mirrorPixels;
        // Separate the cold, shadowed threshold from the illuminated upper
        // galleries. Integrate a shallow bank of silver air on the lunar axis,
        // fading it out on approach so carving and silk retain their contrast.
        vec3 moonlitCourt(vec3 c){
          float z=atDepth(vUv);
          if(z>245.)return c;
          vec3 ray=(worldRay*vec4(vUv*2.-1.,1.,1.)).xyz;
          vec3 p=viewer+z*ray;
          // Backlit stone picks up skylight across the deeper gaps between
          // courts. Preserve the warm cores of the little windows, and leave
          // nearby cornices clear when flying through any of the high courts.
          float range=length(p.xz);
          float phase=pow(max(.0,dot(normalize(ray),lunarAxis)),5.);
          float back=smoothstep(38.,163.,z)*(1.-smoothstep(191.,245.,z))*
            smoothstep(29.,61.,range)*(1.-smoothstep(124.,159.,range));
          float heights=smoothstep(7.,27.,p.y);
          float band=1.-smoothstep(27.,54.,p.y);
          vec3 sky=mix(vec3(.63,.82,.94),vec3(.098,.213,.36)+phase*vec3(.21,.224,.25),lunarMix);
          float opacity=back*(.19+.19*heights+.14*band)*(.56+.44*lunarMix);
          c=mix(c,sky,opacity*(1.-.64*smoothstep(.39,1.14,luma(c))));
          if(lunarMix<.001||z>195.)return c;
          float court=1.-smoothstep(76.,122.,range);
          float far=smoothstep(8.,49.,z)*court;
          float shade=(1.-smoothstep(7.,25.,p.y))*.68+.28*smoothstep(12.,24.,p.z);
          float glass=smoothstep(10.,31.,p.y)*(1.-smoothstep(41.,59.,p.y));
          float hall=glass*(1.-smoothstep(8.,29.,length(p.xz-vec2(0.,-4.))));
          vec3 light=c*mix(vec3(1.),vec3(.47,.60,.77),shade);
          float v=dot(light,vec3(.213,.715,.072));
          light=mix(light,vec3(v),.12+.036*glass);
          light+=vec3(.018,.039,.068)*shade;
          light+=vec3(.029,.039,.053)*glass*(.27+phase);
          light+=vec3(.052,.048,.045)*hall*(.19+.82*phase);
          light*=1.+.16*hall;
          vec3 wide=textureLod(glow,vUv,3.45).rgb;
          light+=min(wide,vec3(.36))*vec3(.34,.32,.30)*(.35+glass);
          return mix(c,light,lunarMix*far);
        }
        // Separate pearl whites from the pale blue sky fill, with a long
        // soft shoulder for hot silk and warm reflections in the filigree.
        vec3 finishCourt(vec3 c){
          float z=atDepth(vUv);
          if(z>72.)return c;
          float nearWeight=(1.-smoothstep(9.,46.,z))*(.66+.34*lunarMix);
          float y=luma(c);
          float shade=1.-smoothstep(.047,.50,y);
          float high=smoothstep(.42,1.26,y);
          vec3 light=c*mix(vec3(1.055,1.032,1.021),vec3(.691,.763,.827),shade);
          light*=mix(vec3(1.),vec3(1.095,1.069,1.035),high);
          vec3 wide=min(textureLod(glow,vUv,2.25).rgb,vec3(.85));
          light+=wide*vec3(.131,.109,.094)*(.42+.58*high);
          // Slightly more air at the far side of a gallery. Leave grooves
          // and the skin of the stone clear at arm's length.
          light+=vec3(.0024,.004,.007)*smoothstep(4.,27.,z);
          return mix(c,light,nearWeight);
        }
        // Project the reflected ray into the wider virtual view. A flat floor
        // needs no correction. For steps and the arched causeway two depth taps
        // put off-axis reflections back on the local tangent plane.
        vec4 beyondFrame(vec3 origin,vec3 ray,float tilt,float z,bool water){
          if(mirrorGain<=.001)return vec4(0.);
          vec4 p=mirrorVP*vec4(origin,1.);
          vec4 d=mirrorVP*vec4(ray,0.);
          if(d.w<=.15)return vec4(0.);
          float span=water?mix(3.,7.,smoothstep(1.,8.,z)):4.;
          vec2 uv=vec2(0.);
          float confidence=1.;
          // A curved wave displaces the image continuously. Do not jump from
          // the branch to the building behind it on the next depth iteration.
          for(int i=0;i<3;++i){
            vec4 h=p+d*span;
            if(h.w<.08)return vec4(0.);
            uv=h.xy*(.5/h.w)+.5;
            if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return vec4(0.);
            if(water)break;
            float depth=nearFar.x/(1.-textureLod(mirrorDepth,uv,0.).r*nearFar.y);
            float dist=(depth-p.w)/d.w;
            if(i==2&&dist<40.){
              confidence*=1.-smoothstep(24.,42.,dist);
              confidence*=smoothstep(-.28,.11,dist);
              confidence*=1.-.7*smoothstep(.6,5.,abs(span-dist));
            }
            if(i<2)span=clamp(dist,.02,22.);
          }
          vec2 edge=min(uv,1.-uv);
          float lod=water?.12+.57*smoothstep(2.,11.,z):
            clamp(log2(max(1.,mirrorPixels*(.0044+.007*span/(z+span)+.005*abs(tilt)))),.4,3.7);
          vec4 c=mix(textureLod(mirrorImage,uv,lod),textureLod(mirrorImage,uv,lod+1.18),water?.18:.25);
          if(water){
            // Scatter a little of the warm reflected paper light across a
            // ripple without diffusing the dark separations between twigs.
            vec3 soft=textureLod(mirrorImage,uv,3.65).rgb;
            vec3 glow=textureLod(mirrorImage,uv,5.2).rgb;
            c.rgb=mix(c.rgb,soft,.28*smoothstep(.13,.55,c.r));
            c.rgb+=.24*max(soft-.065,vec3(0.))+.29*max(glow-.049,vec3(0.));
          }
          confidence*=smoothstep(.0,.048,min(edge.x,edge.y))*mirrorGain;
          return vec4(4.*c.rgb,c.a)*confidence;
        }
        vec3 polishedFloor(vec3 base,float slopeCode,float z){
          bool water=slopeCode>.101;
          if(z>27.)return base;
          // The eight-bit fallback also reserves the first tenth of alpha for
          // the longitudinal slope of arched paving. Paths across town are level.
          float tilt=water?0.:clamp((slopeCode-.054)/.088,-.5,.5);
          if(abs(tilt)<.024)tilt=0.;
          vec3 n=vec3(0.,sqrt(1.-tilt*tilt),tilt);
          vec3 path=(worldRay*vec4(vUv*2.-1.,1.,1.)).xyz;
          vec3 position=viewer+path*z;
          if(abs(position.x)>21.&&abs(position.z)<8.){
            n=normalize(vec3(tilt,n.y,tilt*(position.x>0.?-3./66.:-5./65.)));
          }else if(position.z< -22.&&abs(position.x)<8.){
            n=normalize(vec3(tilt*(5./67.),n.y,tilt));
          }
          if(water){
            vec2 p=position.xz;
            float t=time*.81;
            float wave=sin(2.34*p.y-1.72*p.x+t)+.61*sin(3.5*p.x+2.84*p.y-t*.66);
            float a=cos(dot(p,vec2(-3.73,7.8))+wave+t*1.17);
            float b=sin(dot(p,vec2(6.12,13.3))-.72*wave-t*1.64);
            float c=cos(dot(p,vec2(4.76,-25.64))+1.9*wave+t*2.26);
            vec2 bend=a*vec2(-.43,.91)+b*vec2(.27,.61)+c*vec2(.055,-.29);
            bend+=.14*vec2(cos(27.*p.x+12.*p.y+t),sin(54.*p.y-13.*p.x-t*2.81+wave));
            vec2 slope=bend*vec2(.0039,.0046);
            // Disturb the reflected direction, leaving the colours of the
            // crossing branch, lantern or sky to describe the capillary wave.
            for(int j=0;j<2;j++){
              vec4 pulse=pondRipples[j];
              if(pulse.w<=0.)continue;
              vec2 offset=p-pulse.xy;
              float r=length(offset);
              float delta=r-pulse.z;
              float packet=1.-smoothstep(.024,.17,abs(delta));
              slope+=offset/max(.062,r)*sin(delta*43.)*packet*pulse.w;
            }
            // A hand sends a wider train of waves across the pool than
            // a falling petal. The main crest outruns the trailing ripples.
            for(int j=0;j<4;j++){
              vec4 touch=pondTouches[j];
              if(touch.w<=0.)continue;
              vec2 offset=p-touch.xy;
              float r=length(offset);
              float delta=r-touch.z;
              float packet=smoothstep(-.72,-.10,delta)*(1.-smoothstep(.0,.17,delta));
              float slopeAtRing=sin(delta*(24.-delta*8.))*.042*packet;
              slope+=offset/max(.065,r)*slopeAtRing*touch.w;
            }
            n=normalize(vec3(slope.x,1.,slope.y));
          }
          vec3 reflected=reflect(normalize(path),n);
          float rise=dot(n,reflected);
          if(rise<.038)return base;
          vec4 distant=beyondFrame(position,reflected,tilt,z,water);
          // March the reflected segment in clip space, reprojecting into
          // linear eye depth. Bracket the first crossing, then bisect it.
          vec4 p=worldToClip*vec4(path*z+.025*n,0.);
          vec4 d=worldToClip*vec4(reflected,0.);
          float start=.01;
          vec2 hit=vec2(0.);
          float quality=0.,travel=0.;
          for(int i=1;i<=16;i++){
            float f=float(i);
            float t=.095*f+.078*f*f;
            vec4 probe=p+d*t;
            if(probe.w<.13)break;
            vec2 uv=.5+.5*probe.xy/probe.w;
            if(any(lessThan(uv,vec2(.001)))||any(greaterThan(uv,vec2(.999))))break;
            float delta=probe.w-atDepth(uv);
            if(delta>=.015){
              float left=start,right=t,error=100.;
              for(int j=0;j<5;j++){
                float mid=(left+right)*.5;
                vec4 q=p+d*mid;
                vec2 at=.5+.5*q.xy/q.w;
                float gap=q.w-atDepth(at);
                if(abs(gap)<error){error=abs(gap);hit=at;travel=mid;}
                if(gap<0.)left=mid;else right=mid;
              }
              quality=1.-smoothstep(.054,.23+.037*t,error);
              break;
            }
            start=t;
          }
          // The proxy is premultiplied. Prefer real surface colours when the main
          // view has a hit. Keep the same Fresnel response across the frame edge.
          vec3 reflectedColor=base*(1.-distant.a)+distant.rgb;
          if(quality>.01){
            vec2 borders=min(hit,1.-hit);
            float visible=smoothstep(.005,.126,min(borders.x,borders.y));
            vec2 blur=pixel*(water?min(1.36,.53+travel*.083):min(6.,1.45+travel*.39));
            vec3 lit=texture2D(image,hit).rgb*.24;
            lit+=(texture2D(image,hit+blur*vec2(.57,1.)).rgb+
                  texture2D(image,hit-blur*vec2(.57,1.)).rgb+
                  texture2D(image,hit+blur*vec2(-1.,.57)).rgb+
                  texture2D(image,hit-blur*vec2(-1.,.57)).rgb)*.19;
            float confidence=quality*visible*(1.-smoothstep(12.,22.,travel));
            // Prefer the reflected silhouette on the pond. A ray marched in
            // the main depth buffer frequently misses subpixel twigs.
            reflectedColor=mix(reflectedColor,lit,confidence*(1.-(water?.8:.23)*distant.a));
          }
          float fr=water?.49+.432*pow(1.-rise,2.):.158+.326*pow(1.-rise,3.);
          float power=fr*(1.-smoothstep(14.,26.,z))*smoothstep(.038,.135,rise);
          return mix(base,min(reflectedColor,vec3(2.65))*vec3(.99,1.,.98),power);
        }
        vec3 diffuseJade(vec3 center){
          float code=texture2D(image,vUv).a;
          float jade=1.-code;
          if(jade<.055||code<.02)return center;
          float z=atDepth(vUv);
          if(z>26.)return center;
          if(code<.107)return polishedFloor(center,code,z);
          vec2 radius=pixel*clamp(.026/(z*pixel.y),1.05,5.);
          vec3 incident=vec3(0.);
          float total=.001;
          for(int i=0;i<8;i++){
            float a=2.39996*float(i);
            float r=.3+float(i)*.1;
            vec2 p=vUv+radius*r*vec2(cos(a),sin(a));
            float w=(1.-smoothstep(.012,.089,abs(z-atDepth(p))))*(1.-r*.56);
            vec4 tap=texture2D(image,p);
            w*=.6+.4*max(0.,1.-tap.a);
            incident+=clamp(tap.rgb-center,vec3(-.41),vec3(.69))*w;
            total+=w;
          }
          return center+vec3(.34,.38,.265)*incident/total*jade*(1.-smoothstep(12.,26.,z));
        }
      `;
      composite.fragmentShader=composite.fragmentShader
        .replace('void main(){vec4 blur',jadeResolve+'void main(){vec4 blur')
        .replace('1.-.72*blur.a','1.-.655*blur.a*mix(.075,1.,smoothstep(.012,.031,code))*(1.-smoothstep(1.,1.56,code))')
        .replace('vec3 c=resolve()', 'float code=texture2D(image,vUv).a;vec3 c=diffuseJade(resolve())*crevice(code)');
      composite.fragmentShader=mist.resolve+composite.fragmentShader.replace("c=aces(c*exposure);","vec4 fog=cloudAt(vUv); c=moonlitCourt(finishCourt(c))*(1.-fog.a)+fog.rgb; c=aces(c*exposure);");
    }
    // Keep the same moonlit palette and jade shoulder on integrated GPUs.
    // Omit screen-space ray marching, depth-of-field and fine crevices.
    if(mist){
      const src=composite.fragmentShader;
      const lightweight=src.slice(0,src.indexOf('vec4 beyondFrame('))+`
        void main(){
          vec4 blur=textureLod(glow,vUv,1.32);
          vec4 screen=texture2D(image,vUv);
          float shade=.55*blur.a*smoothstep(.012,.031,screen.a)*(1.-smoothstep(1.,1.56,screen.a));
          vec3 c=resolve()*(1.-shade)+blur.rgb*strength;
          // A cheap sky reflection on wet jade and water. No secondary view
          // or screen-space ray marching is needed by integrated GPUs.
          if(screen.a>.012&&screen.a<.95){
            vec3 dir=normalize((worldRay*vec4(vUv*2.-1.,1.,1.)).xyz);
            float glint=pow(max(0.,dot(reflect(dir,vec3(0.,1.,0.)),lunarAxis)),20.);
            vec3 airy=mix(vec3(.47,.78,.91),vec3(.084,.19,.315),lunarMix);
            c=mix(c,airy+glint*vec3(.59,.66,.70),.083*pow(1.-abs(dir.y),2.));
          }
        `+src.slice(src.indexOf('vec4 fog=cloudAt(vUv);'));
      quick=new THREE.ShaderMaterial({toneMapped:false,depthWrite:false,depthTest:false,
        vertexShader,uniforms:composite.uniforms,fragmentShader:lightweight});
      // The low tier is upscaled once by the browser. Reuse the existing
      // diagonal coverage samples for restrained local contrast. No new
      // passes or texture fetches, and no sharpening on highlights.
      quick.fragmentShader=quick.fragmentShader.replace('vec2 grad=vec2(c+d-a-b,a+c-b-d);',`
        float mid=luma(center);
        float clarity=(mid-.25*(a+b+c+d))/(.076+mid);
        float soft=1.-smoothstep(.37,1.6,hi-lo);
        center*=1.+clamp(clarity*.344,-.161,.105)*soft;
        vec2 grad=vec2(c+d-a-b,a+c-b-d);
      `).replace('mix(center,inner,.77)','mix(center,inner,.60)')
        .replace('mix(center,wide,.84)','mix(center,wide,.663)');
    }
    for(const material of [composite,quick]){
      if(!material)continue;
      // Resolve moving fog behind the trial's bright filaments instead of
      // dissolving all three layers into one white sheet. Keep the main rider
      // and the near gallery clear, including in the inexpensive pass.
      material.uniforms.tempest=sky.uTempest;
      material.fragmentShader='uniform vec4 tempest;\n'+material.fragmentShader
        .replace('vec4 fog=cloudAt(vUv);','vec4 fog=cloudAt(vUv); fog*=.847-.404*tempest.x-.124*lunarMix*smoothstep(18.,47.,viewer.y)*(1.-tempest.x);')
        .replace('c=aces(c*exposure);',`
          c*=mix(vec3(1.0),vec3(.51,.56,.77),tempest.x);
          c+=max(vec3(0.),c-.53)*tempest.x*.42;
          c=aces(c*exposure);
          c=clamp((c-.172)*(1.054+.11*tempest.x)+.172,0.,1.);
          c=max(vec3(0.),mix(vec3(luma(c)),c,1.045+.023*tempest.x));
        `);
      material.fragmentShader=material.fragmentShader.replace('c=aces(c*exposure);',
        'if(!all(lessThan(abs(c),vec3(64000.))))c=vec3(.12,.19,.255);c=aces(max(vec3(0.),c*exposure));');
    }
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bright); passScene.add(quad);
    let width = 1, height = 1;
    function resize() {
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      const down=world.quality===0?4:3;
      width = Math.max(1, Math.floor(size.x / down)); height = Math.max(1, Math.floor(size.y / down));
      const ratio=renderer.getPixelRatio();
      const budget=size.x*size.y*Math.max(1,1.2/ratio)**2*samples;
      const coverage=(world.quality??2)===2&&budget<=6000000&&ratio>=1?samples:0;
      if(target.samples!==coverage){target.dispose();target.samples=coverage;}
      target.setSize(size.x, size.y);
      if(mist){mist.resize(size.x,size.y);if(world.quality!==0)mirror.resize(size.x,size.y);}
      composite.uniforms.pixel.value.set(1/size.x,1/size.y);
      bright.uniforms.stepUV.value.copy(composite.uniforms.pixel.value);
      bloomA.setSize(width, height); bloomB.setSize(width, height);
    }
    // Submit independent shader programs together. Using the same HDR target
    // as the draw pass is important here: a canvas variant is a different
    // program and would have to be compiled all over again on first contact.
    async function prepare(camera){
      if(!renderer.compileAsync||!renderer.extensions.has('KHR_parallel_shader_compile'))return;
      const jobs=[],previous=renderer.getRenderTarget(),material=quad.material;
      const visible=new THREE.Group();
      // Read-only compilation list. The live meshes keep their parents.
      world.scene.traverseVisible(o=>{if(o.material)visible.children.push(o);});
      try{
        renderer.setRenderTarget(target);
        jobs.push(renderer.compileAsync(visible,camera,world.scene));
        function submit(mat){
          quad.material=mat;
          jobs.push(renderer.compileAsync(passScene,passCamera));
        }
        if(mist){submit(mist.shader);submit(mist.kernel);}
        submit(bright);
        if(world.quality!==0)submit(blur);
        renderer.setRenderTarget(null);
        submit(quick&&world.quality===0?quick:composite);
      }finally{
        renderer.setRenderTarget(previous);quad.material=material;
        visible.children.length=0;
      }
      await Promise.all(jobs);
    }
    function render(scene, camera, time,flight,dt) {
      updateCourt(camera,renderer.shadowMap.needsUpdate);
      bright.uniforms.clip.value.set(camera.near,1-camera.near/camera.far);
      renderer.setRenderTarget(target); renderer.render(scene, camera);
      if(mist){
        if(world.quality!==0)mirror.render(renderer,camera);
        mist.update(camera,time);
        composite.uniforms.worldToClip.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        quad.material=mist.shader;renderer.setRenderTarget(mist.buffer);renderer.render(passScene,passCamera);
        mist.soften(renderer,passScene,passCamera,quad);
      }
      quad.material = bright; renderer.setRenderTarget(bloomA); renderer.render(passScene, passCamera);
      if(world.quality>0){
        quad.material = blur; blur.uniforms.image.value = bloomA.texture; blur.uniforms.direction.value.set(2 / width, 0); renderer.setRenderTarget(bloomB); renderer.render(passScene, passCamera);
        blur.uniforms.image.value = bloomB.texture; blur.uniforms.direction.value.set(0, 2 / height); renderer.setRenderTarget(bloomA); renderer.render(passScene, passCamera);
      }
      const lens=camera.userData.closeLens;
      let exposure=0;
      if(mist&&flight&&world.quality!==0){
        const {rush,dive,pull,turn}=flight.motion;
        const view=composite.uniforms.worldToClip.value;
        if(heldView===flight.near&&dt>0&&dt<.125){
          exposure=Math.min(1,.014/dt)*Math.min(1,.8*rush+.26*dive+.2*pull+.2*rush*Math.abs(turn));
          if(exposure<.034)exposure=0;
          if(exposure){
            toPrevious.multiplyMatrices(previous,camera.matrixWorld).multiply(camera.projectionMatrixInverse);
            riderScreen.copy(flight.position);riderScreen.y+=.88;
            if(flight.near)riderScreen.set(.5,.5,0);
            else riderScreen.project(camera).multiplyScalar(.5).addScalar(.5);
          }
        }
        previous.copy(view);heldView=flight.near;
      }else heldView=null;
      const focused=mist&&world.quality!==0&&(exposure>0||lens?.y>.01&&.016*lens.y*target.height>lens.x*.52);
      if(focused)lensTarget.setSize(target.width,target.height);
      quad.material = quick&&world.quality===0?quick:composite; composite.uniforms.time.value = time;
      renderer.setRenderTarget(focused?lensTarget:null);renderer.render(passScene,passCamera);
      if(focused){
        lensPass.uniforms.exposureTime.value=exposure;
        lensPass.uniforms.closeLens.value.copy(lens);
        quad.material=lensPass;renderer.setRenderTarget(null);renderer.render(passScene,passCamera);
      }
    }
    resize(); return { resize, render, prepare, setNight(value) { composite.uniforms.strength.value = value ? .246 : .228; composite.uniforms.exposure.value = value ? .798 : .795; } };
  };
})();
