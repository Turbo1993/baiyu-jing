/* 白玉京 · layered sky, drifting cloud banks and distant sacred peaks. */
(function () {
  'use strict';
  window.createBaiyuAtmosphere = function (THREE, scene, volumetric = false) {
    const random = (() => { let seed = 68231; return () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; }; })();
    const dayFog = new THREE.Color('#96b9ce'), nightFog = new THREE.Color('#254568');
    scene.background = null;
    scene.fog = new THREE.FogExp2(dayFog, .0069);
    let night = true, nightMix = 1;

    const skyUniforms = {
      uMoon: {value:new THREE.Vector3(-.637,.425,-1).normalize()},
      // Three's Vector4 defaults w to 1. Only a won trial may turn on the golden dawn.
      uTempest:{value:new THREE.Vector4(0,0,0,0)},
      keyDirection:{value:new THREE.Vector3(-.637,.425,-1).normalize()},
      uLuna:{value:null}, uNight: {value:0}, uPanorama:{value:null}, uGrain:{value:null}
    };
    if(typeof Image!=='undefined'){
      const panorama = new THREE.TextureLoader().load('art/star-river.webp');
      panorama.colorSpace=THREE.SRGBColorSpace;
      skyUniforms.uPanorama.value=panorama;
      skyUniforms.uLuna.value=new THREE.TextureLoader().load('art/luna.webp');
    }
    const sky = new THREE.Mesh(new THREE.SphereGeometry(820, 48, 28), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite:false, uniforms:skyUniforms,
      vertexShader: 'varying vec3 vDirection; void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `
        varying vec3 vDirection;
        uniform sampler2D uPanorama, uGrain, uLuna;
        uniform vec3 uMoon,keyDirection;
        uniform vec4 uTempest;
        uniform float uNight;
        void main(){
          vec3 d=normalize(vDirection);
          float phi=asin(clamp(d.y,-1.,1.));
          float longitude=atan(d.x,-d.z)/3.14159265+.51;
          vec2 uv=vec2(1.-abs(mod(longitude,2.)-1.),.47+phi*.82);
          vec3 cloudArt=texture2D(uPanorama,uv,2.5).rgb;
          // In the frontispiece the river of stars crosses the upper lunar
          // limb. Lock the same diagonal into the sphere, independent of eye.
          // Sample along and across the arc separately. This keeps the
          // fine star grains round even in a tall field of view.
          float az=1.-abs(mod(longitude+.198,2.)-1.);
          float delta=.72*phi-.036-.631*az;
          vec2 stars;
          stars.x=az+.052*sin(6.28318*(az-.527));
          stars.y=.29+.955*stars.x+1.74*delta;
          vec3 art=texture2D(uPanorama,stars,-.19).rgb;
          vec3 soft=texture2D(uPanorama,stars,2.8).rgb;
          float light=dot(art,vec3(.25,.55,.20));
          float arc=delta/.045;
          float river=exp(-arc*arc)*smoothstep(.053,.285,light);
          // Separate the stellar pinpoints and banks of silver dust from
          // the much bluer, daylight background of the source panorama.
          vec3 dust=river*(art*vec3(.641,.47,.36)+light*vec3(.059,.142,.192));
          vec3 sparks=max(art-soft*1.12,vec3(0.));
          float sky=smoothstep(.576,.728,stars.y)*(1.-smoothstep(.947,1.,stars.y));
          sky*=smoothstep(.21,.38,stars.x)*(1.-smoothstep(.778,.927,stars.x));
          vec3 col=mix(vec3(.0004,.015,.037),vec3(.001,.031,.071),1.-smoothstep(.23,.83,phi));
          col+=vec3(.03,.071,.106)*(1.-smoothstep(-.09,.26,phi));
          col+=(dust+sparks*vec3(.83,1.,1.23)*(.65+1.1*river)+.056*art)*sky;
          col+=cloudArt*vec3(.155,.116,.097)*(1.-smoothstep(.18,.34,phi));
          col=mix(col,vec3(.016,.035,.07),smoothstep(.34,.568,-phi));
          float altitude=smoothstep(-.17,.67,d.y);
          vec3 dawn=mix(vec3(1.18,.69,.437),vec3(.14,.41,.68),smoothstep(-.135,.34,d.y));
          dawn=mix(dawn,vec3(.033,.18,.405),smoothstep(.25,.97,d.y));
          float streak=texture2D(uGrain,vec2(longitude*.29,phi*.86)+cloudArt.rb*.088).r;
          dawn+=mix(vec3(.91,.53,.28),vec3(.59,.72,.76),altitude)*
            (smoothstep(.43,.73,streak)*.24+.27*cloudArt.r)*(1.-smoothstep(.12,.82,d.y));
          col=mix(dawn,col,uNight);
          // The source lunar map is monochrome reflectance. Keep the seas
          // cooler than the highlands, with a pearl rim and a broad aureole.
          float r=length(d-uMoon)/.174;
          vec3 x=normalize(cross(uMoon,vec3(0.,1.,0.)));
          vec2 local=vec2(dot(d,x),dot(d,cross(x,uMoon)));
          vec2 face=local*2.68+vec2(.494,.508);
          float rock=texture2D(uLuna,face,-.13).r;
          float disc=1.-smoothstep(.992,1.007,r);
          float air=max(0.,r-1.);
          col+=uNight*(vec3(.177,.217,.241)*exp(-air*5.5)+vec3(.051,.084,.127)*exp(-air*1.88));
          vec3 silver=mix(vec3(.516,.765,1.055),vec3(.995,1.,1.02),smoothstep(.37,.87,rock));
          float lunar=.248+2.42*pow(rock,1.57);
          float rim=pow(min(r,1.),10.)*(.43-1.39*local.x+1.04*local.y);
          col=mix(col,silver*lunar+vec3(1.,.97,.862)*rim,disc*uNight);
          float sun=length(d-keyDirection);
          col+=vec3(1.,.72,.39)*(1.-uNight)*(4.*exp(-sun*sun*350.)+.74*exp(-sun*5.1));
          if(uTempest.x>0.001){
            // Two sliding strata share the same density texture as the cloud sea.
            float t=uTempest.y;
            vec2 wind=vec2(t*.006,-.002*t);
            vec2 pos=d.xz/(max(.015,d.y)+.68)*.256;
            vec2 bend=texture2D(uGrain,pos*.64-wind).gb-.5;
            vec3 thick=texture2D(uGrain,pos+wind+.027*bend).rgb;
            vec3 curl=texture2D(uGrain,pos*2.7+wind*1.6+.033*thick.rg).rgb;
            float cloud=smoothstep(.21,.79,dot(thick.rg,vec2(.56,.18))+.26*curl.g);
            float lining=smoothstep(.36,.91,thick.g)*smoothstep(.17,.58,cloud)*(1.-smoothstep(.43,.75,cloud));
            vec3 dusk=mix(vec3(.079,.126,.203),vec3(.002,.012,.038),cloud);
            dusk+=vec3(.189,.162,.369)*lining*(.19+uTempest.z);
            dusk+=vec3(.202,.319,.606)*uTempest.z*(.32+curl.b*(1.-cloud));
            vec3 storm=mix(col*vec3(.64,.78,.89),dusk,.79*smoothstep(-.17,.13,d.y));
            storm+=vec3(.077,.082,.163)*(1.-smoothstep(.0,.27,abs(d.y)));
            col=mix(col,storm,uTempest.x);
          }
          if(uTempest.w>0.)col+=vec3(.69,.37,.13)*uTempest.w*exp(-abs(d.y-.17)*4.);
          gl_FragColor=vec4(col,1.);
        }`
    }));
    sky.frustumCulled=false; sky.renderOrder=-100; scene.add(sky);
    // A tileable, coherent density texture supplies inexpensive multi-scale cloud noise.
    const gridSize = 64, grid = new Float32Array(gridSize * gridSize);
    for (let i = 0; i < grid.length; i++) grid[i] = random();
    const smooth = t => t * t * (3 - 2 * t);
    function noise(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy);
      const sample = (a, b) => grid[((b % gridSize + gridSize) % gridSize) * gridSize + ((a % gridSize + gridSize) % gridSize)];
      return (sample(ix, iy) * (1 - fx) + sample(ix + 1, iy) * fx) * (1 - fy) + (sample(ix, iy + 1) * (1 - fx) + sample(ix + 1, iy + 1) * fx) * fy;
    }
    function fbm(x, y) { return noise(x, y) * .55 + noise(x * 2, y * 2) * .28 + noise(x * 4, y * 4) * .12 + noise(x * 8, y * 8) * .05; }
    const noiseSize = 256, densityData = new Uint8Array(noiseSize * noiseSize * 4);
    for (let y = 0; y < noiseSize; y++) for (let x = 0; x < noiseSize; x++) {
      const i = (y * noiseSize + x) * 4;
      densityData[i] = Math.round(fbm(x / 4, y / 4) * 255);
      densityData[i + 1] = Math.round(fbm(x / 4 + 27, y / 4 + 11) * 255);
      densityData[i + 2] = Math.round(noise(x / 4, y / 4) * 255); densityData[i + 3] = 255;
    }
    const densityMap = new THREE.DataTexture(densityData, noiseSize, noiseSize, THREE.RGBAFormat);
    densityMap.wrapS = densityMap.wrapT = THREE.RepeatWrapping;
    densityMap.minFilter = densityMap.magFilter = THREE.LinearFilter; densityMap.needsUpdate = true;
    skyUniforms.uGrain.value=densityMap;
    const seaUniforms = {
      uNoise: { value: densityMap }, uTime: { value: 0 }, uNight: { value: 0 },
      uLight: { value: new THREE.Color('#f7ead7') }, uShadow: { value: new THREE.Color('#789eae') },
      uFog: { value: dayFog.clone() }, uDensity: { value: .0069 }
    };
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.ShaderMaterial({
      uniforms: seaUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vWorld; void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `
        varying vec3 vWorld; uniform sampler2D uNoise; uniform float uTime,uNight,uDensity; uniform vec3 uLight,uShadow,uFog;
        void main(){
          vec3 ray=normalize(vWorld-cameraPosition); float rayY=abs(ray.y)+.065;
          vec2 drift=vec2(uTime*.00024,uTime*.00010);
          float accumulated=0.; float illumination=0.;
          for(int i=0;i<6;i++){
            float level=float(i)/5.; vec2 p=vWorld.xz+ray.xz*(level*27./rayY);
            vec2 uv=p*.0025+drift;
            vec3 n=texture2D(uNoise,uv).rgb; float detail=texture2D(uNoise,uv*2.03+vec2(.11,-.07)).g;
            float field=n.r*.7+detail*.3;
            float thickness=smoothstep(.29,.68,field)*(.33+.67*sin(level*2.8+.25));
            float amount=(1.-accumulated)*thickness*.44;
            illumination+=amount*(.42+.58*(1.-level))*(.7+n.b*.4);
            accumulated+=amount;
          }
          float distanceToEye=length(vWorld-cameraPosition);
          float haze=1.-exp(-uDensity*uDensity*distanceToEye*distanceToEye);
          vec3 col=mix(uShadow,uLight,clamp(illumination/max(accumulated,.001),0.,1.));
          col=mix(col,uFog,haze*.55);
          float alpha=accumulated*.85*(1.-smoothstep(60.,260.,distanceToEye));
          gl_FragColor=vec4(col,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -5.8; sea.renderOrder = -6; sea.frustumCulled = false; if(!volumetric)scene.add(sea);

    // These two textures store light and optical depth integrated through a volume.
    const puffMap = typeof Image==='undefined' ? null : new THREE.TextureLoader().load('art/clouds.webp');
    const puffs = [];
    // Deep sea, middle banks, a far horizon wall, and only a few near wisps.
    for (let i = 0; i < 55; i++) {
      const angle = i * 2.399963, radius = 12 + Math.sqrt(i / 55) * 370;
      puffs.push({ x: Math.sin(angle) * radius, y: -12 + random() * 9, z: Math.cos(angle) * radius, w: 76 + random() * 83, h: 30 + random() * 23, opacity: .64 + random() * .21, phase: random() * 6, speed: .7 });
    }
    for (let i = 0; i < 30; i++) {
      const angle = i * 2.399963 + .7, radius = 70 + Math.sqrt(i / 30) * 150;
      puffs.push({ x: Math.sin(angle) * radius, y: -3 + random() * 8, z: Math.cos(angle) * radius, w: 64 + random() * 70, h: 24 + random() * 23, opacity: .46 + random() * .18, phase: random() * 6, speed: .45 });
    }
    for (let i = 0; i < 18; i++) {
      const angle = i / 18 * Math.PI * 2, radius = 290 + random() * 40;
      puffs.push({ x: Math.sin(angle) * radius, y: 3 + random() * 17, z: Math.cos(angle) * radius, w: 120 + random() * 90, h: 43 + random() * 25, opacity: .16, phase: random() * 6, speed: .23 });
    }
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2 + .2, radius = 43 + random() * 32;
      puffs.push({ x: Math.sin(angle) * radius, y: 10 + random() * 8, z: Math.cos(angle) * radius, w: 39 + random() * 20, h: 5 + random() * 5, opacity: .14 + random() * .08, phase: random() * 6, speed: .6 });
    }
    // Break up the base of the distant crags, with thin banks drifting across the bridges.
    for(let i=0;i<30;i++){
      const a=i*2.4, r=28+random()*48;
      puffs.push({x:Math.sin(a)*r,y:random()*8-2,z:Math.cos(a)*r,w:26+random()*31,h:12+random()*17,opacity:.44+random()*.43,phase:random()*6,speed:.45});
    }
    for(const [x,y,z,w,h] of [[-27,16,-44,51,23],[29,21,-47,62,32],[12,32,-100,83,38],[-36,38,-107,86,30],[55,18,-88,62,26],[-52,17,-45,77,31],[-23,9,25,39,13],[29,8,29,44,17],[-24,8,-29,58,15],[37,14,6,30,12]]){
      puffs.push({x,y,z,w,h,opacity:.46,phase:random()*6,speed:.39});
    }
    // The bridge sits above the cloud deck. These banks catch in the gaps along the nearer slopes.
    for(const [x,y,z,w,h,o] of [[-14,9.3,32,23,5,.48],[15,9.7,29,26,6,.57],[-8,9.6,18,14,2,.25],[7,10,12,16,3.4,.26],[1,10,8,21,1.5,.21],[-5,10,-12,15,2.4,.23],[-12,13,-18,32,7,.37],[23,15,-12,35,9,.38],[-23,19,-23,29,13,.53],[47,28,-28,64,21,.65],[-58,22,-39,57,14,.62],[15,13,-56,38,14,.61]]){
      puffs.push({x,y,z,w,h,opacity:o,phase:random()*6,speed:.65});
    }
    // In WebGL 2 the banks and valley fog occupy a continuous 3D density field.
    // Keep only the far silhouettes and thin, high cirrus behind the scene.
    if(volumetric){
      for(let i=puffs.length-1;i>=0;i--){
        const puff=puffs[i], distance=Math.hypot(puff.x,puff.z);
        if(distance<126 && puff.y<17){puffs.splice(i,1);continue;}
        puff.opacity*=distance<126?.4:.57;
      }
    }
    const puffBase = new THREE.PlaneGeometry(1, 1);
    const puffGeo = new THREE.InstancedBufferGeometry(); puffGeo.index = puffBase.index; puffGeo.attributes = puffBase.attributes;
    puffGeo.instanceCount = puffs.length;
    const centers = new Float32Array(puffs.length * 3), sizes = new Float32Array(puffs.length * 2), params = new Float32Array(puffs.length * 4);
    puffs.forEach((p, i) => { centers.set([p.x, p.y, p.z], i * 3); sizes.set([p.w, p.h], i * 2); params.set([p.opacity, p.phase, p.speed, (random() - .5) * .12], i * 4); });
    puffGeo.setAttribute('aCenter', new THREE.InstancedBufferAttribute(centers, 3)); puffGeo.setAttribute('aSize', new THREE.InstancedBufferAttribute(sizes, 2)); puffGeo.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 4));
    const puffUniforms = { uMap: { value: puffMap }, uTime: { value: 0 }, uRight: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uLight: { value: new THREE.Color('#fff0da') }, uShadow: { value: new THREE.Color('#90adbc') }, uFog: { value: dayFog.clone() }, uDensity: { value: .0069 } };
    const puffMesh = new THREE.Mesh(puffGeo, new THREE.ShaderMaterial({
      uniforms: puffUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `
        attribute vec3 aCenter; attribute vec2 aSize; attribute vec4 aParams; uniform float uTime; uniform vec3 uRight,uUp;
        varying vec2 vUv; varying float vOpacity,vDistance;
        void main(){
          vUv=vec2(aParams.y>3.?1.-uv.x:uv.x,uv.y*.5+step(1.5,mod(aParams.y,3.))*.5);vOpacity=aParams.x;
          vec3 center=aCenter+vec3(sin(uTime*.015+aParams.y)*7.,sin(uTime*.021+aParams.y)*.65,cos(uTime*.012+aParams.y)*4.)*aParams.z;
          vOpacity*=smoothstep(2.,12.,length(center-cameraPosition));float a=aParams.w;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*(position.xy*aSize);
          vec3 world=center+uRight*q.x+uUp*q.y; vDistance=length(world-cameraPosition);
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader: `
        uniform sampler2D uMap;uniform vec3 uLight,uShadow,uFog;uniform float uDensity;varying vec2 vUv;varying float vOpacity,vDistance;
        void main(){
          vec4 p=texture2D(uMap,vUv);float alpha=p.a*vOpacity; if(alpha<.005)discard;
          vec3 col=mix(uShadow,uLight,pow(p.r,1.65));float fog=1.-exp(-uDensity*uDensity*vDistance*vDistance);col=mix(col,uFog,fog*.31);
          gl_FragColor=vec4(col,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    puffMesh.frustumCulled = false; puffMesh.renderOrder = -2; scene.add(puffMesh);

    const scattered=900,starCount=scattered+426;
    const starPositions = new Float32Array(starCount * 3), starSizes = new Float32Array(starCount);
    for (let i = 0; i < scattered; i++) {
      const a = random() * Math.PI * 2, h = .05 + random() * .95, r = Math.sqrt(1 - h * h);
      starPositions.set([Math.cos(a) * r * 700, h * 700, Math.sin(a) * r * 700], i * 3); starSizes[i] = .7 + random() * 1.3;
    }
    // Resolve individual starlights against the painted band. The independent
    // seed leaves every moving light and cloud on its original trajectory.
    let dustSeed=73471;
    const dust=()=>((dustSeed=Math.imul(dustSeed,1664525)+1013904223>>>0)/4294967296);
    for(let i=scattered;i<starCount;i++){
      const u=.304+.41*dust(),angle=(u-.708)*Math.PI;
      const phi=(.036+.631*u+.061*(dust()+dust()+dust()-1.5))/.72;
      const r=700*Math.cos(phi);
      starPositions.set([r*Math.sin(angle),700*Math.sin(phi),-r*Math.cos(angle)],i*3);
      starSizes[i]=.71+dust()*.82+Math.pow(dust(),19)*1.62;
    }
    const starGeometry = new THREE.BufferGeometry(); starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3)); starGeometry.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    const starUniforms = { uTime: { value: 0 }, uOpacity: { value: 0 }, uMoon:skyUniforms.uMoon };
    const stars = new THREE.Points(starGeometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: starUniforms,
      vertexShader: `
        attribute float aSize;
        uniform float uTime;
        uniform vec3 uMoon;
        varying float vLight;
        void main(){
          float visible=smoothstep(.175,.309,length(normalize(position)-uMoon));
          vLight=visible*(.71+.24*sin(uTime*.62+position.x));
          gl_PointSize=2.06*aSize+2.13*smoothstep(1.96,2.87,aSize);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform float uOpacity;
        varying float vLight;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float d=dot(p,p);
          float a=exp(-d*64.)+.12*exp(-d*16.);
          gl_FragColor=vec4(.71,.85,1.,a*vLight*uOpacity);
        }`
    })); stars.frustumCulled = false; scene.add(stars);
    const rayWidth = 64, rayHeight = 128, rayData = new Uint8Array(rayWidth * rayHeight * 4);
    for (let y = 0; y < rayHeight; y++) for (let x = 0; x < rayWidth; x++) {
      const u = (x / rayWidth - .5) * 2, v = y / rayHeight;
      const width = .2 + (1 - v) * .7;
      const alpha = Math.pow(Math.max(0, 1 - Math.abs(u) / width), 3) * Math.pow(Math.sin(v * Math.PI), 1.4);
      const i = (y * rayWidth + x) * 4; rayData[i] = rayData[i + 1] = rayData[i + 2] = 255; rayData[i + 3] = Math.round(alpha * 255);
    }
    const rayMap = new THREE.DataTexture(rayData, rayWidth, rayHeight, THREE.RGBAFormat); rayMap.minFilter = rayMap.magFilter = THREE.LinearFilter; rayMap.needsUpdate = true;
    const shafts = [];
    for (let i = 0; i < 5; i++) {
      const material = new THREE.SpriteMaterial({ map: rayMap, color: '#ffe3a9', transparent: true, opacity: .035 + i % 2 * .018, depthWrite: false, blending: THREE.AdditiveBlending, rotation: -.37, fog: true });
      const shaft = new THREE.Sprite(material); shaft.visible=!volumetric; shaft.position.set(-78 + i * 23, 74 - i * 3, -112 + i * 9); shaft.scale.set(18 + i * 6, 200, 1); scene.add(shaft); shafts.push(shaft);
    }
    const moteCount = 310, motePositions = new Float32Array(moteCount * 3), moteBases = [];
    for (let i = 0; i < moteCount; i++) { const p = [(random() - .5) * 180, 9 + random() * 38, (random() - .5) * 180, random() * 6]; moteBases.push(p); motePositions.set(p.slice(0, 3), i * 3); }
    const moteGeometry = new THREE.BufferGeometry(); moteGeometry.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMaterial = new THREE.PointsMaterial({ color: '#f9ffff', size: .15, transparent: true, opacity: .65, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    // A soft, vanishing halo even when a single mote passes close to the camera.
    const speck=new Uint8Array(32*32*4);
    for(let i=0;i<1024;i++){
      const d=Math.hypot(i%32-15.5,Math.floor(i/32)-15.5)/16;
      speck.set([255,255,255,255*Math.max(0,Math.exp(-d*d*18)*.72+Math.exp(-d*d*4.8)*.28-.003)],4*i);
    }
    moteMaterial.map=new THREE.DataTexture(speck,32,32,THREE.RGBAFormat);
    moteMaterial.map.magFilter=THREE.LinearFilter;moteMaterial.map.needsUpdate=true;moteMaterial.size=.24;
    const motes = new THREE.Points(moteGeometry, moteMaterial); scene.add(motes);
    const colors = {
      light: [new THREE.Color('#fff3de').multiplyScalar(1.21), new THREE.Color('#87a9ca')],
      shadow: [new THREE.Color('#477095'), new THREE.Color('#203e56')]
    };
    function applyColors() {
      skyUniforms.uNight.value = nightMix; seaUniforms.uNight.value = nightMix;
      scene.fog.color.copy(dayFog).lerp(nightFog, nightMix);
      scene.fog.density = .0078 - nightMix * .001;
      for (const uniforms of [puffUniforms, seaUniforms]) {
        uniforms.uLight.value.copy(colors.light[0]).lerp(colors.light[1], nightMix);
        uniforms.uShadow.value.copy(colors.shadow[0]).lerp(colors.shadow[1], nightMix);
        uniforms.uFog.value.copy(scene.fog.color); uniforms.uDensity.value = scene.fog.density;
      }
      starUniforms.uOpacity.value = nightMix * .93;
      shafts.forEach((shaft, i) => { shaft.material.opacity = (.035 + i % 2 * .018) * (1 - nightMix * .45); shaft.material.color.set(nightMix > .5 ? '#91c4ff' : '#ffe3a9'); });
      moteMaterial.opacity = .45 + nightMix * .4;
    }
    function setNight(value) { night = !!value; skyUniforms.keyDirection.value.set(...(night?[-.637,.425,-1]:[-.91,.66,.58])).normalize(); }
    function update(time, delta, camera) {
      const destination = night ? 1 : 0;
      if (Math.abs(nightMix - destination) > .001) { nightMix += (destination - nightMix) * Math.min(1, Math.max(.01, delta || .016) * 2.5); applyColors(); }
      seaUniforms.uTime.value = time; puffUniforms.uTime.value = time; starUniforms.uTime.value = time;
      if (camera) {
        // Thin out above the inversion layer so the high view can see all five ridges.
        const upper=THREE.MathUtils.smoothstep(camera.position.y,24,96);
        const distance=Math.hypot(camera.position.x,camera.position.z);
        const outlook=THREE.MathUtils.smoothstep(distance,94,220);
        scene.fog.density=THREE.MathUtils.lerp(.0075-nightMix*.001,.00195+nightMix*.00045,Math.max(upper,outlook));
        camera.updateMatrixWorld();
        sky.position.copy(camera.position); stars.position.copy(camera.position);
        puffUniforms.uRight.value.setFromMatrixColumn(camera.matrixWorld, 0); puffUniforms.uUp.value.setFromMatrixColumn(camera.matrixWorld, 1);
      }
      for (let i = 0; i < moteCount; i++) { const p = moteBases[i]; motePositions[i * 3] = p[0] + Math.sin(time * .09 + p[3]) * 4; motePositions[i * 3 + 1] = p[1] + Math.sin(time * .13 + p[3]) * 2; motePositions[i * 3 + 2] = p[2] + Math.cos(time * .07 + p[3]) * 3; }
      moteGeometry.attributes.position.needsUpdate = true;
    }
    applyColors();
    return { update, setNight, cloudUniforms: puffUniforms, seaUniforms, skyUniforms };
  };
})();
