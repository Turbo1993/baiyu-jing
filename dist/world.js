/* 白玉京 · procedural architecture, gardens and cloud sea. No remote assets. */
(function () {
  'use strict';
  window.createBaiyuWorld = function (THREE) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#d6e4e7');
    const random = (() => { let s = 1368; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    const m = {}, solids = [], ribbons = [], halos = [], eaveShelters=[];
    function grainTexture() {
      const data = new Uint8Array(128 * 128 * 4);
      for (let i = 0; i < 128 * 128; i++) { const v = 220 + random() * 30 + Math.sin((i % 128) * .11 + Math.sin(i / 128 * .05) * 4) * 4; data.set([v, v, v, 255], i * 4); }
      const t = new THREE.DataTexture(data, 128, 128); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.needsUpdate = true; return t;
    }
    const grain = grainTexture();
    const paperPixels = new Uint8Array(256 * 128 * 4);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
      const fibre = Math.sin(y * 3.14) * 4 + random() * 9, rib = Math.pow(Math.abs(Math.sin(x / 256 * Math.PI * 12)), 18) * 34;
      const value = 246 - fibre - rib; paperPixels.set([value, value - 5, value - 14, 255], (y * 256 + x) * 4);
    }
    const paperMap = new THREE.DataTexture(paperPixels, 256, 128); paperMap.generateMipmaps=true;paperMap.minFilter=THREE.LinearMipmapLinearFilter;paperMap.magFilter=THREE.LinearFilter;paperMap.wrapS = THREE.RepeatWrapping; paperMap.needsUpdate = true; paperMap.colorSpace = THREE.SRGBColorSpace;
    const standard = (key, color, extra = {}) => m[key] = new THREE.MeshStandardMaterial({ color, roughness: .84, ...extra });
    standard('ivory', '#f7f5e9', { bumpMap: grain, bumpScale: .009 });
    standard('stone', '#b1d6d6', { bumpMap: grain, bumpScale: .017 });
    standard('jade', '#779caa');
    standard('roof', '#90c5ce', { metalness: .22, roughness: .5 });
    standard('goldRoof', '#90c7c9', { metalness: .2 });
    standard('tile', '#a9d9de', { metalness: .16 });
    standard('gold', '#e4d6b4', { metalness: .48, roughness: .4 });
    m.gold.userData.inlay=true;
    standard('wood', '#2e5363');
    standard('nephrite', '#e5f4ef');
    standard('lantern', '#f3f6ed', { map: paperMap, emissive: '#ffe5bc', emissiveMap: paperMap, emissiveIntensity: .32, roughness: .9 });
    standard('bark', '#536252');
    standard('leaf', '#618a6d');
    standard('blossom', '#e3b9b0');
    standard('paleBlossom', '#e9d9b9');
    m.leaf.vertexColors = m.blossom.vertexColors = m.paleBlossom.vertexColors = true;
    standard('water', '#269795', { metalness: .42, roughness: .17 });
    standard('window', '#d5e4d5', { emissive: '#ffe6bb', emissiveIntensity: .12, roughness: .65 });
    standard('dark', '#667f79');
    for(const [key,amount] of Object.entries({ivory:1,nephrite:1,stone:.8,jade:.63,tile:.65,roof:.55,goldRoof:.6})) m[key].userData.jade=amount;
    // Slim muntins used to shimmer at a distance. The full-resolution fretwork now shares
    // the mipmapped silk screen used by the central palace.
    m.ivory.userData.jadeFloor=.72;
    const lattice=m.lattice=m.jade.clone();
    lattice.color.set('#8fb2b8');
    const nightMaterials = ['ivory', 'stone', 'jade', 'roof', 'goldRoof', 'gold', 'wood', 'bark', 'leaf', 'blossom', 'paleBlossom', 'water', 'dark'].map(key => ({ material: m[key], day: m[key].color.clone() }));
    const batches = new Map();
    const dummy = new THREE.Object3D();
    function add(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
      dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz, 'XYZ'); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(dummy.matrix);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (mat.vertexColors) {
        const colors = new Float32Array(g.attributes.position.count * 3), shade = .78 + random() * .3;
        for (let i = 0; i < g.attributes.position.count; i++) { const v = shade + Math.sin(g.attributes.position.getX(i) * 4 + g.attributes.position.getY(i) * 3) * .055; colors.set([v, v * (.95 + random() * .06), v * .94], i * 3); }
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      }
      if (!batches.has(mat)) batches.set(mat, []);
      batches.get(mat).push(g);
    }
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const cylinderGeo = new THREE.CylinderGeometry(1, 1, 1, 18);
    const sphereGeo = new THREE.IcosahedronGeometry(1, 1);
    function box(mat, x, y, z, w, h, d, ry = 0) { add(boxGeo, mat, x, y, z, w, h, d, 0, ry); }
    function column(mat, x, y, z, r, h) { add(cylinderGeo, mat, x, y, z, r, h, r); }
    function ball(mat, x, y, z, r, sy = 1, sz = 1) { add(sphereGeo, mat, x, y, z, r, r * sy, r * sz); }
    function line(mat, points, radius = .075, segments = 20, sides = 3) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
      const g = new THREE.TubeGeometry(curve, segments, radius, sides, false);
      add(g, mat); g.dispose();
    }
    function beam(mat, a, b, radius = .12) {
      const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b), dif = bv.clone().sub(av);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dif.clone().normalize());
      const g = cylinderGeo.clone(); g.scale(radius, dif.length(), radius); g.applyQuaternion(q); g.translate(...av.add(bv).multiplyScalar(.5).toArray()); add(g, mat); g.dispose();
    }
    function ring(mat, x, y, z, radius, tube = .12) { const g = new THREE.TorusGeometry(radius, tube, 6, 64); add(g, mat, x, y, z, 1, 1, 1, -Math.PI / 2); g.dispose(); }
    function flush() {
      for (const [material, geometries] of batches) {
        const count = geometries.reduce((sum, g) => sum + g.attributes.position.array.length, 0);
        const positions = new Float32Array(count), normals = new Float32Array(count), uvs = new Float32Array(count / 3 * 2), colors = material.vertexColors ? new Float32Array(count) : null;
        let offset = 0;
        for (const g of geometries) { positions.set(g.attributes.position.array, offset); normals.set(g.attributes.normal.array, offset); if (g.attributes.uv) uvs.set(g.attributes.uv.array, offset / 3 * 2); if (colors && g.attributes.color) colors.set(g.attributes.color.array, offset); offset += g.attributes.position.array.length; g.dispose(); }
        const merged = new THREE.BufferGeometry(); merged.setAttribute('position', new THREE.BufferAttribute(positions, 3)); merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3)); merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); merged.computeBoundingSphere();
        if (colors) merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const mesh = new THREE.Mesh(merged, material); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
      }
      batches.clear();
    }
    const hemi = new THREE.HemisphereLight('#d2e5ec', '#777381', 1.15); scene.add(hemi);
    const sunLight = new THREE.DirectionalLight('#ffe4b1', 3.2); sunLight.position.set(-70, 85, 65); sunLight.castShadow = true; sunLight.userData.sun = true;
    const res=innerWidth<820?2048:3072;sunLight.shadow.mapSize.set(res,res); Object.assign(sunLight.shadow.camera, { left: -105, right: 105, top: 105, bottom: -105, near: 1, far: 305 }); sunLight.shadow.bias = -.00021; sunLight.shadow.normalBias = .033; sunLight.shadow.radius = 2; scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight('#ffc194', 1.05); rimLight.position.set(90, 45, -110); scene.add(rimLight);
    // Follow the projected courts as the fill changes sides. Keep a common
    // depth interval so the physical penumbra size stays stable at dawn.
    rimLight.target.position.set(0,15,8);scene.add(rimLight.target);
    rimLight.castShadow=true;
    rimLight.shadow.mapSize.setScalar(innerWidth<820?2048:3072);
    rimLight.shadow.bias=-.000136;rimLight.shadow.normalBias=.028;

    const citySpecs = [
      { name: '白玉京', subtitle: '天阙居中 · 万象归一', x: 0, y: 8, z: 0, r: 28 },
      { name: '昆仑城', subtitle: '层楼接斗 · 云阶问道', x: -5, y: 12, z: -67, r: 20 },
      { name: '扶桑城', subtitle: '日出东方 · 玉阙生辉', x: 66, y: 6, z: -3, r: 19 },
      { name: '蓬莱城', subtitle: '碧水通天 · 一梦千年', x: 5, y: 3, z: 65, r: 20 },
      { name: '瑶台城', subtitle: '玉树花开 · 月落无声', x: -65, y: 7, z: 5, r: 19 }
    ];
    const cities = citySpecs.map(c => ({ name: c.name, subtitle: c.subtitle, floorY: c.y + .8, radius: c.r, position: new THREE.Vector3(c.x, c.y + 10, c.z), lookAt: new THREE.Vector3(c.x, c.y + 10, c.z) }));
    // The mountain surface is generated independently in karst.js.
    function avenues(c,ci) {
      if(ci===0){
        box(m.stone,c.x,c.y+.56,c.z,c.r*1.75,.22,5.2);
        box(m.stone,c.x,c.y+.57,c.z,5.2,.22,c.r*1.75);
        for(let i=-13;i<=13;i++){
          box(m.ivory,c.x+i*1.8,c.y+.73,c.z,1.74,.12,4.8);
          box(m.ivory,c.x,c.y+.74,c.z+i*1.8,4.8,.12,1.74);
        }
        return;
      }
      // Splay the garden paths towards the view, leaving the bridge landings clear.
      const routes=cities[ci].walks=[];
      for(let side=0;side<4;side++){
        const a=side*Math.PI*.5, dx=Math.cos(a),dz=Math.sin(a);
        const approach=side===[-1,1,2,3,0][ci];
        const curve=approach?0:1.24*Math.sin(1.84*side+ci*1.1);
        const reach=c.r*(approach?.875:.79)+curve*.36;
        function p(u,along=0){
          const off=curve*u*u*(1.8-.8*u);
          return [c.x+dx*reach*u-dz*(off+along),c.z+dz*reach*u+dx*(off+along)];
        }
        const positions=[];
        for(let j=0;j<14;j++){
          const u=j/14,v=(j+1)/14,w=(u+v)*.5;
          const [s,t]=p(u),[x,z]=p(w),[g,h]=p(v);
          const angle=Math.atan2(g-s,h-t),len=Math.hypot(g-s,h-t);
          const width=approach?4.15:3.97-1.1*w;
          const top=c.y+.76+side*.015;
          box(m.stone,x,top-.22,z,width+.17,.38,len+.068,angle);
          box(m.ivory,x,top,z,width,.13,len-.018,angle);
          for(const left of [-1,1]){
            const [rx,rz]=p(w,left*(width*.5-.14));
            box(m.jade,rx,top+.065,rz,.067,.016,len,angle);
          }
          positions.push({x,z,width,a});
        }
        if(!approach){
          const [x,z]=p(1);
          const r=2.47;
          column(m.stone,x,c.y+.43,z,r+.11,.78);
          column(m.ivory,x,c.y+.837,z,r,.195);
          ring(m.jade,x,c.y+.945,z,r*.75,.045);
          ring(m.gold,x,c.y+.943,z,r*.68,.029);
          const rim=[];
          for(let i=0;i<=8;i++){
            const f=a-1.93+i*.4825,rx=x+Math.cos(f)*2.32,rz=z+Math.sin(f)*2.32;
            column(m.ivory,rx,c.y+1.5,rz,.093,1.18);
            column(m.jade,rx,c.y+1.04,rz,.16,.22);
            ball(i%4?m.nephrite:m.lantern,rx,c.y+2.15,rz,.128);
            rim.push([rx,c.y+1.93,rz]);
          }
          line(m.stone,rim,.102,32,6);
          line(m.gold,rim.map(([rx,y,rz])=>[rx,y+.072,rz]),.038,32,4);
          line(m.ivory,rim.map(([rx,y,rz])=>[rx,y-.65,rz]),.086,32,5);
        }
        routes.push(positions);
      }
    }
    citySpecs.forEach(avenues);

    function roofGeometry(half, height) {
      const p=[],uv=[],indices=[],nx=18,ny=12;
      const yAt = (u, v) => height * Math.pow(1 - v, 1.6) + half * .09 * Math.pow(v, 5) * (1 + 1.35 * Math.pow(Math.abs(u), 3));
      for (let side = 0; side < 4; side++) {
        const offset = p.length / 3, angle = side * Math.PI / 2;
        for (let j = 0; j <= ny; j++) { const v = j / ny;
          for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1; uv.push(u*half*v*.97,v*half*.53);const x = u * half * v, z = half * v; p.push(x * Math.cos(angle) - z * Math.sin(angle), yAt(u, v), x * Math.sin(angle) + z * Math.cos(angle)); }
        }
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = offset + j * (nx + 1) + i; indices.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices); g.computeVertexNormals(); return { g, yAt };
    }
    const glowData = new Uint8Array(64 * 64 * 4);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const i = (y * 64 + x) * 4, r = Math.hypot(x - 31.5, y - 31.5) / 31.5; glowData.set([255, 255, 255, Math.max(0, 1 - r) ** 3 * 255], i); }
    const glowMap = new THREE.DataTexture(glowData, 64, 64); glowMap.needsUpdate = true;
    const glowMaterial = new THREE.SpriteMaterial({ map: glowMap, color: '#ffc076', transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending });
    function solid(x, y, z, w, h, d) { solids.push({ min: new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2), max: new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2) }); }

    // Reuse the same turning, beam or panel at all the outer courts. Besides reducing
    // draw calls this leaves the carved wood and stone at their full close-up resolution.
    const parts=new Map(), plane=new THREE.PlaneGeometry(1,1);
    const shaftGeo=new THREE.CylinderGeometry(.945,1,1,16,1,true);
    const spindle=new THREE.CylinderGeometry(1,1,1,8);
    const pearl=new THREE.SphereGeometry(1,8,5);
    function turning(profile,n=16){
      return new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),n);
    }
    const torusBase=turning([[0,0],[.355,0],[.355,.08],[.299,.137],[.277,.19],[.277,.215],[.338,.247],[.33,.301],[.26,.395],[.215,.426],[.208,.48],[.17,.511],[.161,.52],[0,.52]]);
    const bracketCap=turning([[0,0],[.167,0],[.183,.045],[.191,.123],[.264,.207],[.262,.259],[.299,.305],[.294,.322],[0,.322]]);
    const bell=turning([[0,0],[.162,0],[.168,.032],[.124,.108],[.097,.201],[.096,.256],[.061,.31],[0,.33]],8);
    const ribs=turning([[0,.01],[.36,.012],[.58,.13],[.776,.34],[.866,.63],[.872,.78],[.81,1],[.66,1.218],[.47,1.36],[.344,1.41],[0,1.42]],14);
    function put(g,mat,x,y,z,w,h=w,d=w,ry=0,rx=0,rz=0){
      let uses=parts.get(g);
      if(!uses){uses=new Map();parts.set(g,uses);}
      if(!uses.has(mat))uses.set(mat,[]);
      dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');
      dummy.scale.set(w,h,d);dummy.updateMatrix();
      uses.get(mat).push(dummy.matrix.clone());
    }
    function finishParts(){
      const court=new THREE.Group();court.name='十二楼 · 雕梁绣户';
      scene.add(court);
      for(const [g,byMaterial] of parts)for(const [mat,uses] of byMaterial){
        const o=new THREE.InstancedMesh(g,mat,uses.length);
        o.userData.fixedArchitecture=true;
        uses.forEach((v,i)=>o.setMatrixAt(i,v));
        o.receiveShadow=true;
        o.castShadow=g!==plane&&mat!==m.window&&mat!==m.lantern;
        court.add(o);
      }
      parts.clear();
    }
    const timber=(...a)=>put(boxGeo,...a);
    // Keep the box bounds used by the reflection pass. The two inner loops
    // describe the flat faces, the outer loops meet along the rounded arris.
    // Use a smaller relative radius on the long axis of a slender lintel.
    function honed(rx,ry,rz){
      const g=new THREE.BoxGeometry(1,1,1,3,3,3);
      const {position,normal}=g.attributes;
      const s=new THREE.Vector3(),n=new THREE.Vector3(),radii=new THREE.Vector3(rx,ry,rz);
      for(let i=0;i<position.count;i++){
        s.fromBufferAttribute(position,i);
        const step=x=>Math.abs(x)>.49?Math.sign(x):0;
        n.set(step(s.x),step(s.y),step(s.z)).normalize();
        const roll=(x,a,r)=>Math.sign(x)*(.5-r)+r*a;
        position.setXYZ(i,roll(s.x,n.x,rx),roll(s.y,n.y,ry),roll(s.z,n.z,rz));
        n.divide(radii).normalize();
        normal.setXYZ(i,n.x,n.y,n.z);
      }
      return g;
    }
    const plinth=honed(.013,.197,.013),coping=honed(.202,.236,.034);
    const post=(mat,x,y,z,r,h)=>put(spindle,mat,x,y,z,r,h,r);
    const bead=(mat,x,y,z,r,b=1)=>put(pearl,mat,x,y,z,r,r*b,r);
    function painted(w,h,base,paint,relief=.024){
      const canvas=typeof document==='undefined'?null:document.createElement('canvas');
      if(!canvas)return base.clone();
      canvas.width=w;canvas.height=h;
      const c=canvas.getContext('2d');
      if(!c?.bezierCurveTo||!c?.createLinearGradient||!c?.strokeRect)return base.clone();
      c.lineCap='round';c.lineJoin='round';
      const line=(color,weight,...pts)=>{
        c.strokeStyle=color;c.lineWidth=weight;c.beginPath();
        c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.stroke();
      };
      const circle=(r,col,weight)=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=weight;c.stroke();};
      const flower=(x,y,r,tone)=>{
        c.save();c.translate(x,y);c.scale(r,r);
        circle(.95,tone,.024);circle(.87,tone,.035);
        for(let k=0;k<12;k++){
          c.rotate(Math.PI/6);c.beginPath();c.moveTo(0,-.138);
          c.bezierCurveTo(-.235,-.46,-.138,-.62,0,-.825);c.bezierCurveTo(.138,-.62,.235,-.46,0,-.138);
          c.lineWidth=.025;c.strokeStyle=tone;c.stroke();
          line(tone,.024,[0,-.15],[0,-.554]);
        }
        circle(.116,tone,.043);c.restore();
      };
      paint(c,line,circle,flower);
      const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
      tex.anisotropy=4;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
      const mat=base.clone();mat.color.set(0xffffff);
      mat.map=tex;mat.bumpMap=tex;mat.bumpScale=relief;
      return mat;
    }
    const tileSurface=painted(512,512,m.roof,(c,line)=>{
      // Barrel tiles and broad channel tiles share a mipmapped relief.
      for(let i=0;i<4;i++)for(let j=0;j<6;j++){
        const x=i*128,y=j*512/6,g=c.createLinearGradient(x,0,x+128,0);
        for(const [pos,color] of [[0,'#5f95a0'],[.19,'#86bec6'],[.47,'#91cad0'],[.65,'#5b8d9b'],[.695,'#37657a'],[.76,'#a3d6db'],[.86,'#c4e8e4'],[.94,'#71a6b7'],[1,'#497080']])g.addColorStop(pos,color);
        c.fillStyle=g;c.fillRect(x,y,128,87);
        line('#345771',6,[x,y+2],[x+88,y+2]);line('#c5ece7',4,[x,y+6],[x+88,y+6]);
        line('#578499',5,[x+89,y+47],[x+128,y+47]);line('#e0f5ee',4,[x+92,y+42],[x+124,y+42]);
      }
    },.035);
    tileSurface.side=THREE.DoubleSide;
    tileSurface.userData.glaze=.78;
    tileSurface.userData.tileGrid=[4,6];
    const tablet=painted(512,112,m.wood,(c,line,circle,flower)=>{
      c.fillStyle='#346572';c.fillRect(0,0,512,112);
      for(const [q,tone] of [[3,'#94c3c4'],[10,'#ebce96']]){
        c.strokeStyle=tone;c.lineWidth=3;c.strokeRect(q,q,512-q*2,112-q*2);
      }
      flower(256,56,42,'#fff2bf');
      for(let k=0;k<2;k++){
        c.save();if(k){c.translate(512,112);c.rotate(Math.PI);}
        for(let n=0;n<2;n++){
          c.save();c.translate(n*91,0);
          c.strokeStyle='#b9dfd8';c.lineWidth=4;c.beginPath();c.moveTo(31,69);
          c.bezierCurveTo(40,37,105,34,92,65);c.bezierCurveTo(82,82,54,57,78,60);c.stroke();
          line('#e9ce95',3,[27,81],[56,81],[56,67],[42,67],[42,74]);
          line('#f7e6b8',3,[126,36],[106,36],[106,51],[116,51],[116,44]);c.restore();
        }
        c.restore();
      }
    });
    const lotusPanel=painted(768,768,m.nephrite,(c,line,circle,flower)=>{
      c.fillStyle='#e5f0e7';c.fillRect(0,0,768,768);
      for(let t=1;t<8;t++){
        const j=t*96;
        line('#a2c5c2',1.9,[0,j],[768,j]);line('#a2c5c2',1.9,[j,0],[j,768]);
      }
      for(const [n,color,w] of [[8,'#6b9d9f',12],[21,'#ccb386',3],[44,'#9ec7bd',4],[49,'#e0be93',2]]){
        c.strokeStyle=color;c.lineWidth=w;c.strokeRect(n,n,768-n*2,768-n*2);
      }
      c.translate(384,384);c.fillStyle='#e5f2ec';c.beginPath();c.arc(0,0,147,0,Math.PI*2);c.fill();
      circle(147,'#c7a875',4);flower(0,0,140,'#75a3a6');flower(0,0,53,'#d0ab70');
      for(let k=0;k<4;k++){
        c.rotate(Math.PI*.5);flower(290,290,35,'#80aaa7');
        for(let a=-320;a<320;a+=40)line('#afc8b9',3,[a,350],[a+10,339],[a+20,350],[a+30,339],[a+40,350]);
      }
    },.015);
    const well=painted(512,512,m.wood,(c,line,circle,flower)=>{
      c.fillStyle='#284f62';c.fillRect(0,0,512,512);c.translate(256,256);
      for(let k=0;k<4;k++){
        c.rotate(Math.PI/2);flower(173,173,55,'#a8dad0');
        for(let j=-6;j<6;j++){
          const x=j*40;line('#f1d59f',4,[x,248],[x,221],[x+24,221],[x+24,240],[x+12,240],[x+12,230]);
        }
      }
      circle(205,'#9cd6d0',9);circle(186,'#e6b97b',4);
      flower(0,0,174,'#f0d09d');flower(0,0,73,'#aeebe3');
    });
    // Pierced cloud fret. Thick strokes survive filtering at the other end of the bridge.
    const rail=painted(512,160,m.nephrite,(c,line,circle,flower)=>{
      for(const [tint,weight] of [['#699399',32],['#ecf5eb',24],['#d8c59d',4]]){
        for(let k=0;k<2;k++){
          c.save();if(k){c.translate(512,0);c.scale(-1,1);}
          line(tint,weight,[0,148],[55,148],[55,58],[121,58],[121,91],[91,91]);
          line(tint,weight,[129,145],[171,106],[171,25],[65,25]);
          line(tint,weight,[173,80],[204,80]);c.restore();
        }
        for(const y of [4,156])line(tint,weight,[0,y],[512,y]);
        c.save();c.translate(256,80);circle(57,tint,weight);c.restore();
      }
      c.fillStyle='#87b5b5';c.beginPath();c.arc(256,80,48,0,Math.PI*2);c.fill();
      flower(256,80,46,'#fff2cc');
    },.017);
    rail.alphaTest=.363;
    rail.side=THREE.DoubleSide;
    const shade=painted(256,256,m.wood,(c,line)=>{
      c.fillStyle='#48727a';c.fillRect(0,0,256,256);
      for(let i=0;i<256;i+=64){
        line('#22515f',21,[i+21,0],[i+21,256]);line('#d1e5d9',12,[i+27,0],[i+27,256]);
        line('#d4bd92',4,[i+35,0],[i+35,256]);
      }
    });
    function pillar(x,y,z,s,h,rotate=0,upper=false) {
      put(shaftGeo,m.nephrite,x,y+h*.5,z,s*.169,h,s*.169);
      timber(m.stone,x,y+.052*s,z,.648*s,.14*s,.648*s,rotate);
      put(upper?newelBase:torusBase,m.ivory,x,y+.11*s,z,s);
      post(m.gold,x,y+.34*s,z,.303*s,.047*s);
      post(m.jade,x,y+.613*s,z,.191*s,.132*s);
      post(m.gold,x,y+.694*s,z,.194*s,.038*s);
      put(upper?newelTop:bracketCap,m.stone,x,y+h-.71*s,z,s);
      post(m.gold,x,y+h-.684*s,z,.193*s,.085*s);
      post(m.jade,x,y+h-.43*s,z,.296*s,.087*s);
    }
    function joinery(x,y,z,s,a){
      const out=(u,h,d)=>[x+s*(u*Math.cos(a)-d*Math.sin(a)),y+s*h,z+s*(u*Math.sin(a)+d*Math.cos(a))];
      const block=(mat,u,h,d,w,b,t)=>timber(mat,...out(u,h,d),s*w,s*b,s*t,-a);
      block(m.ivory,0,-.393,0,.665,.195,.67);
      block(m.wood,0,-.197,0,.86,.177,.53);
      block(m.gold,0,-.107,0,.93,.05,.56);
      for(const sign of [-1,1]){
        put(boxGeo,m.nephrite,...out(.38*sign,-.164,.09),.69*s,.15*s,.26*s,-a,0,sign*.39);
        block(m.jade,.645*sign,.009,.038,.24,.17,.484);
        block(m.gold,.645*sign,.105,.038,.29,.054,.51);
      }
      block(m.nephrite,0,.13,.13,1.68,.132,.42);
      put(boxGeo,m.wood,...out(0,-.025,.32),.225*s,.206*s,1.35*s,-a,-.31);
      block(m.gold,0,.174,.92,.25,.127,.22);
    }
    function lantern(x,y,z,size=.5,glow=false){
      put(ribs,m.lantern,x,y-.81*size,z,.88*size,1.14*size,.88*size);
      for(const s of [-1,1]){
        post(m.jade,x,y+s*.79*size,z,.36*size,.16*size);
        post(m.gold,x,y+s*.9*size,z,.395*size,.066*size);
      }
      post(m.wood,x,y+size*1.68,z,.044*size,size*1.62);
      bead(m.gold,x,y-size,z,.145*size,1.65);
      bead(m.nephrite,x,y-size*1.27,z,.125*size,1.56);
      post(m.gold,x,y-1.65*size,z,.028*size,1.11*size);
      put(bell,m.jade,x,y-2.03*size,z,size*.65,size*2,size*.65);
      if(glow){const light=new THREE.Sprite(glowMaterial);light.position.set(x,y,z);light.scale.setScalar(size*6.4);scene.add(light);halos.push(light);}
    }

    // Octagonal stone lanterns, raised on carved feet rather than floating above the paving.
    const lanternCap=turning([[0,0],[.489,0],[.511,.054],[.371,.093],[.204,.204],[.129,.297],[0,.31]],8);
    function gardenLamp(x,y,z){
      post(m.stone,x,y+.1,z,.44,.98);
      put(torusBase,m.nephrite,x,y+.566,z,1.24);
      post(m.ivory,x,y+1.28,z,.251,.412);
      post(m.jade,x,y+1.48,z,.401,.143);
      post(m.gold,x,y+1.565,z,.42,.059);
      post(m.lantern,x,y+1.908,z,.318,.649);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        post(m.wood,x+Math.sin(a)*.315,y+1.91,z+Math.cos(a)*.315,.028,.691);
      }
      put(lanternCap,m.jade,x,y+2.21,z,1);
      post(m.gold,x,y+2.243,z,.519,.046);
      bead(m.nephrite,x,y+2.577,z,.116,1.48);
    }
    function ribbon(x, y, z, height) {
      const geo = new THREE.PlaneGeometry(.38, height, 1, 16), mat = new THREE.MeshStandardMaterial({ color: '#d2faf4', side: THREE.DoubleSide, transparent: true, opacity: .53 });
      const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y - height * .5, z); scene.add(mesh); ribbons.push({ mesh, positions: geo.attributes.position.array.slice(), phase: random() * 7, height });
    }
    const landmarks = [];

    shade.side=THREE.BackSide;
    // The sunlit paper is shared with the main hall; only the glow behind it varies.
    // Derive it once per opening so neighbouring lamps do not light every bay equally.
    m.window.userData.lightSpread=.69;
    m.window.onBeforeCompile=shader=>{
      const attrs='varying vec3 paperGlow; varying vec2 paperPos;\n';
      shader.vertexShader=attrs+shader.vertexShader.replace('#include <begin_vertex>',[
        '#include <begin_vertex>','paperPos=uv;','float leaf=0.;',
        '#ifdef USE_INSTANCING','leaf=dot(instanceMatrix[3].xyz,vec3(.69,1.5,.975));','#endif',
        'float lamp=.5+.5*sin(leaf*2.77+sin(leaf));',
        'paperGlow=mix(vec3(.21,.30,.39),vec3(1.42,1.15,.74),pow(lamp,.7));'
      ].join('\n'));
      shader.fragmentShader=attrs+shader.fragmentShader.replace('#include <emissivemap_fragment>',[
        '#include <emissivemap_fragment>',
        'vec2 q=paperPos-vec2(.38+.21*paperGlow.y,.45);',
        'totalEmissiveRadiance*=paperGlow*(.66+.84*exp(-8.*dot(q,q)));'
      ].join('\n'));
    };
    const newelBase=turning([[.36,0],[.36,.102],[.282,.157],[.318,.284],[.274,.384],[.193,.452],[.168,.52]],10);
    const newelTop=turning([[.16,0],[.195,.124],[.267,.214],[.289,.32],[0,.32]],10);
    // The roof bodies use the existing flight envelopes. Each entry gives the
    // finial, corner cut, ridge half-length, eave lift and glaze tint. Only thin
    // ornaments such as finials and bells extend beyond the structural volume.
    const crowns={
      '承露楼':['cup',.39,0,.172,'#abcad1'], '望仙楼':['ridge',0,.486,.23,'#9cbbd2'],
      '紫微楼':['stars',.407,0,.149,'#84a1c9'], '藏星楼':['stars',.26,0,.136,'#aabacf'],
      '问道楼':['ridge',0,.35,.208,'#8ba7c9'], '扶光楼':['sun',0,.42,.231,'#bcdfcb'],
      '朝霞楼':['sun',0,.48,.196,'#c7dfd7'], '听澜楼':['ridge',0,.551,.137,'#8fd9d0'],
      '归梦楼':['cup',.21,0,.147,'#9acccf'], '瑶华楼':['lotus',.39,0,.235,'#adbcbf'],
      '邀月楼':['moon',0,.403,.172,'#d1d4d9']
    };
    // Reading from the first balcony upward, each tower has its own sequence
    // of enclosed rooms and viewing galleries. The middle roofs of the drum
    // and star towers draw in, leaving a much stronger silhouette at the crown.
    const courts={
      '承露楼':{rooms:['silk','dew'],rims:[1,.893,.966],pitch:.91,stairs:7},
      '望仙楼':{rooms:['open','long'],rims:[.988,1,.988],pitch:.97,stairs:7,gable:.42},
      '紫微楼':{rooms:['archive','twins','orbit'],rims:[1,.918,.88,.96],pitch:1,stairs:9},
      '藏星楼':{rooms:['archive'],rims:[.954,.931],pitch:.95,stairs:8},
      '问道楼':{rooms:['open'],rims:[1,.988],pitch:.93,stairs:7,gable:.33},
      '扶光楼':{rooms:['long','open','sun'],rims:[1,.927,.993,.968],pitch:.93,stairs:8},
      '朝霞楼':{rooms:['twins'],rims:[.953,.99],pitch:.9,stairs:6,gable:.39},
      '听澜楼':{rooms:['bell','silk','long'],rims:[1,.98,.922,1],pitch:.78,stairs:6,gable:.54},
      '归梦楼':{rooms:['silk'],rims:[1,.93],pitch:.84,stairs:6},
      '瑶华楼':{rooms:['silk','flower','open'],rims:[1,.913,.96,.985],pitch:.97,stairs:8},
      '邀月楼':{rooms:['moon'],rims:[1,.991],pitch:.88,stairs:7,gable:.44}
    };
    const fired=tileSurface.clone();
    fired.vertexColors=true;fired.side=THREE.FrontSide;
    const drip=painted(512,128,m.wood,(c,line,circle,flower)=>{
      const g=c.createLinearGradient(0,0,0,128);
      for(const [t,v] of [[0,'#7ca5a8'],[.53,'#99bdbc'],[.60,'#badad1'],[1,'#456373']])g.addColorStop(t,v);
      c.fillStyle=g;c.fillRect(0,0,512,128);
      for(let i=0;i<4;i++){
        c.save();c.translate(64+i*128,51);
        c.fillStyle='#507f89';c.beginPath();c.arc(0,0,48,0,Math.PI*2);c.fill();
        circle(44,'#e9d3a6',7);flower(0,0,37,'#e7f4df');c.restore();
      }
      for(const y of [5,112,120])line('#d7c8a8',4,[0,y],[512,y]);
    });
    // One indexed mesh per finish for all eleven towers, including the curved hips.
    const sweeps=new Map();
    function skin(mat,nx,ny,at,repeat=1,depth=1,tint=null,closed=false){
      let g=sweeps.get(mat);
      if(!g)sweeps.set(mat,g={xyz:[],uv:[],index:[],rgb:[]});
      const start=g.xyz.length/3;
      for(let j=0;j<=ny-(closed?1:0);j++)for(let i=0;i<=nx;i++){
        const u=i/nx,v=j/ny,p=g.xyz.length/3,q=closed&&j===ny-1?start+i:p+nx+1;
        g.xyz.push(...at(u,v));g.uv.push(u*repeat,(1-v)*depth);
        if(tint){
          const light=.83+.19*Math.sin(v*2.5)+.04*Math.sin(u*18+v)+.18*v**6;
          g.rgb.push(tint.r*light,tint.g*light,tint.b*light);
        }
        if(i<nx&&j<ny)g.index.push(p,q,p+1,q,q+1,p+1);
      }
    }
    // A handful of decorative variants would each cost an extra draw call.
    // Fold those small sets into the roof of the same finish. Common supports
    // and lamps remain instances and retain their full-resolution profiles.
    function batchOrnaments(){
      const p=new THREE.Vector3();
      for(const geometry of [finial,cup,jewel,halo,pearl]){
        const uses=parts.get(geometry);
        if(!uses)continue;
        const pos=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
        for(const [mat,placements] of uses){
          const g=sweeps.get(mat);
          if(!g||placements.length>20)continue;
          for(const matrix of placements){
            const base=g.xyz.length/3;
            for(let i=0;i<pos.count;i++){
              p.fromBufferAttribute(pos,i).applyMatrix4(matrix);
              g.xyz.push(p.x,p.y,p.z);g.uv.push(uv.getX(i),uv.getY(i));
            }
            for(const i of geometry.index.array)g.index.push(i+base);
          }
          uses.delete(mat);
        }
      }
    }
    function joinSkins(){
      for(const [mat,data] of sweeps){
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(data.xyz,3));
        g.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));
        if(data.rgb.length)g.setAttribute('color',new THREE.Float32BufferAttribute(data.rgb,3));
        g.setIndex(data.index);g.computeVertexNormals();g.computeBoundingSphere();
        const obj=new THREE.Mesh(g,mat);
        if(mat===fired)obj.userData.roofMirror=true;
        if(mat===shade&&mat.map)obj.userData.soffitMirror=true;
        obj.name='琉璃重檐 · '+(mat===fired?'筒瓦':mat===drip?'瓦当':mat===shade?'椽底':'脊饰');
        obj.receiveShadow=true;obj.castShadow=mat!==shade;scene.add(obj);
      }
      sweeps.clear();
    }
    // A swept ridge has a round back and narrows near the point. Its fixed horizontal
    // lateral axis keeps the taper stable even where a rising tip turns nearly vertical.
    function ridge(mat,n,curve,radius,taper=1,sides=5){
      const a=curve(0),b=curve(1),theta=Math.atan2(b[2]-a[2],b[0]-a[0]);
      const ca=Math.cos(theta),sa=Math.sin(theta);
      const rings=[];
      for(let i=0;i<=n;i++){
        const u=i/n,c=curve(u),p=curve(Math.max(0,u-.005)),q=curve(Math.min(1,u+.005));
        const tilt=Math.atan2(q[1]-p[1],(q[0]-p[0])*ca+(q[2]-p[2])*sa);
        rings.push([c,Math.cos(tilt),Math.sin(tilt)]);
      }
      // Share the last loop with the first. A split seam here would run
      // along the whole specular highlight when flying above the eaves.
      skin(mat,n,sides,(u,v)=>{
        const [p,ct,st]=rings[Math.round(u*n)],r=radius*(1+(taper-1)*u);
        const h=r*Math.cos(2*Math.PI*v),d=r*Math.sin(2*Math.PI*v);
        return [p[0]-st*h*ca-d*sa,p[1]+ct*h,p[2]-st*h*sa+d*ca];
      },1,1,null,true);
    }
    const finial=turning([[0,0],[.51,0],[.537,.065],[.506,.144],[.423,.177],[.33,.232],[.27,.379],
      [.296,.445],[.376,.488],[.39,.547],[.362,.592],[.238,.623],[.148,.768],[.117,.998],
      [.142,1.25],[.165,1.32],[.134,1.387],[.103,1.401],[.085,1.692],[.151,1.786],
      [.15,1.861],[.105,1.92],[.067,2.045],[.008,2.478],[0,2.49]],20);
    const jewel=turning([[.01,.01],[.24,.073],[.31,.185],[.318,.31],[.21,.46],[.122,.548],[0,.772]],12);
    const halo=new THREE.TorusGeometry(1,.064,6,28);
    const cup=turning([[0,0],[.275,.08],[.505,.201],[.79,.455],[.86,.566],[.729,.527],[.422,.311],[0,.239]],16);
    function jewelCrown(x,y,z,r,style){
      const spike=style==='stars'?1.49:style==='lotus'?1.31:style==='ridge'?1.18:1;
      put(finial,m.gold,x,y,z,r,spike*r,r);
      put(jewel,m.nephrite,x,y+1.66*spike*r,z,.719*r,.543*spike*r,.719*r);
      if(style==='stars'){
        for(let i=0;i<5;i++){
          const w=(.63-i*.096)*r;
          put(cup,i%2===0?m.tile:m.gold,x,y+r*(.65+i*.38),z,w,w,w);
        }
        put(jewel,m.lantern,x,y+2.42*r,z,.78*r);
      }else if(style==='lotus'||style==='cup'){
        const count=style==='lotus'?10:6;
        put(cup,m.nephrite,x,y+.45*r,z,1.42*r,1.25*r,1.42*r);
        put(jewel,m.lantern,x,y+.91*r,z,1.45*r,1.67*r,1.45*r);
        for(let i=0;i<count;i++){
          const t=i*Math.PI*2/count;
          put(jewel,i%2?m.tile:m.gold,x+Math.sin(t)*r*.42,y+.67*r,z+Math.cos(t)*r*.42,.75*r,1.4*r,.42*r,t,.56);
        }
      }else if(style==='moon'||style==='sun'){
        put(halo,m.gold,x,y+1.36*r,z,1.055*r);
        put(halo,m.nephrite,x,y+1.36*r,z,.881*r);
        bead(m.lantern,x,y+1.36*r,z,.445*r);
        if(style==='sun')for(let i=0;i<10;i++){
          const t=i*Math.PI*.2;
          bead(m.gold,x+Math.sin(t)*1.053*r,y+(1.36+1.053*Math.cos(t))*r,z,.114*r);
        }
      }else{
        put(jewel,m.nephrite,x,y+.74*r,z,1.36*r);
        bead(m.gold,x,y+1.46*r,z,.184*r);
      }
    }
    function canopy(x,y,z,half,height,r,spec,level,tiers,cityIndex,court){
      const [style,cut,bar,sweep,glaze]=spec;
      const top=level===tiers-1;
      const twin=top&&(style==='sun'&&tiers===4||style==='lotus');
      const bevel=cut*(top?1:level?.74:.475);
      const frontRidge=top?bar:0;
      const rim=half*court.rims[level];
      const knee=top?(court.gable||0):0;
      const shortRun=Math.round(knee*10);
      const tint=new THREE.Color(glaze).lerp(new THREE.Color('#f6faf0'),top?.27:level?.145:.079);
      const rise=top?height*court.pitch:height*(level?.59:.535);
      const rimY=twin?.854:1;
      const skirt=top?0:.39*half;
      for(let side=0;side<4;side++){
        const a=side*Math.PI*.5,ca=Math.cos(a),sa=Math.sin(a);
        const local=(u,h,d)=>[x+u*ca-d*sa,y+h,z+u*sa+d*ca];
        for(let diagonal=0;diagonal<=(bevel?1:0);diagonal++){
          const nx=diagonal?6:top?18:16;
          const extent=diagonal?bevel*.707:1-bevel;
          const rows=Math.max(1,Math.round(rim*extent*1.478));
          const end=side%2===1;
          const shape=(s,v)=>{
            const f=s*2-1,dx=diagonal?1-bevel+s*bevel:(1-bevel)*f,dz=diagonal?1-s*bevel:1;
            const edge=Math.pow(Math.abs(f),4);
            const corner=(.056+sweep*(diagonal?.55+.45*edge:edge))*rim*rimY;
            const lx=top?(side%2?0:(diagonal?1:f)*frontRidge*rim):dx*skirt;
            const lz=top?(side%2?frontRidge*rim:0):dz*skirt;
            const bow=(1-.026*(1-edge)*(diagonal?0:1));
            // A hip-and-gable has a real triangular end wall. Continue the
            // long slopes to the ridge, but stop the end slopes at its sill.
            const spread=knee?Math.max(0,(v-knee)/(1-knee)):v;
            const vx=end?v:spread,vz=end?spread:v;
            return [lx*(1-vx)+dx*rim*vx*bow,dz*rim*vz*bow+lz*(1-vz),corner];
          };
          const point=(s,v,dy=0)=>{
            if(end)v=knee+(1-knee)*v;
            // Give the long face a vertex row on the exact gable sill.
            // Its last rows coincide with the hip down to the drip edge.
            else if(knee)v=10*v<shortRun?knee*10*v/shortRun:
              knee+(1-knee)*(10*v-shortRun)/(10-shortRun);
            const [u,d,curl]=shape(s,v);
            const ht=rise*Math.pow(1-v,top?1.52:1.34)+curl*Math.pow(v,3.72);
            return local(u,ht+dy,d);
          };
          skin(fired,nx,top?10-(end?shortRun:0):7,point,rows,top?2.1:1.34,tint);
          if(knee&&end){
            const span=frontRidge*rim;
            for(const sign of [-1,1]){
              const edge=t=>{
                const v=t*knee;
                return local(sign*v*rim,rise*(1-v)**1.52+(.056+sweep)*rim*v**3.72,span);
              };
              const base=t=>point(.5+t*.5*sign,0);
              skin(m.wood,9,1,(u,t)=>{
                const a=sign>0?1-u:u;
                return t?edge(a):base(a);
              });
              ridge(m.nephrite,9,edge,.105*r,.78);
              ridge(m.gold,9,base,.092*r,.86);
            }
            const low=point(.5,0)[1],gap=y+rise-low;
            const center=local(0,low-y+gap*.38,span+.009*r);
            put(halo,m.gold,...center,gap*.259,gap*.259,gap*.33,-a);
            bead(m.lantern,...center,.155*gap);
          }
          // A gently scooped soffit seals the gap from the painted beam to the drip edge.
          skin(shade,nx,4,(s,t)=>{
            const [u,d,curl]=shape(s,1);
            const inner=.562*half/rim;
            const scale=inner+(1-inner)*t;
            return local(u*scale,-.117*r+(.117*r+curl-.291*r)*t*t-.155*r*Math.sin(t*Math.PI),d*scale);
          },rows,1);
          skin(drip,nx,1,(s,v)=>point(s,1,-v*.295*r),rows);
          ridge(m.gold,nx,u=>point(u,1,.018*r),.059*r);
          ridge(m.nephrite,nx,u=>point(u,1,-.253*r),.092*r,1,top?6:5);
          ridge(top&&cityIndex===2?m.gold:m.tile,top?13:10,v=>point(1,v,.067*r),.14*r,.83,6);
          if(twin){
            // A separate small canopy over the upper roof, with its own undercut.
            const cap=(u,t,lift=0)=>{
              const [ux,dz,curl]=shape(u,t*.66);
              const topRise=rise+.13*r;
              return local(ux,topRise*(1.-.52*t)**1.91+.48*curl*t**3+.23*r*t+lift,dz);
            };
            skin(fired,nx,5,cap,Math.ceil(rows*.7),1.52,tint);
            skin(drip,nx,1,(u,v)=>cap(u,1,-.175*r*v),Math.ceil(rows*.7));
            skin(shade,nx,2,(u,v)=>cap(u,.51+.49*v,-.164*r),rows,1);
            ridge(m.gold,nx,u=>cap(u,1,.021*r),.057*r);
            ridge(m.tile,8,t=>cap(1,t,.033*r),.08*r,.59);
          }
          const [tx,ty,tz]=point(1,1),angle=Math.atan2(tz-z,tx-x);
          const lift=(.81+.28*top)*r*(diagonal?.84:1);
          const feather=(t,offset=0)=>{
            const reach=r*(.61*Math.sin(t*1.81)-.43*(1-t)*(1-t)-.15*t**5);
            return [tx+reach*Math.cos(angle),ty+lift*(.07+1.08*t*t-.23*(1-t))+offset,tz+reach*Math.sin(angle)];
          };
          ridge(m.gold,top?11:8,t=>feather(t),.169*r,.02,6);
          if(top||!level){
            ridge(m.nephrite,8,t=>feather(t,-r*(.21-.20*t)),.119*r,.04);
            for(const q of [.86,.935])bead(m.gold,...point(1,q,.184*r),.092*r,1.48);
          }
          if(top){
            // Inward curl at the base of the raised corner. Its root meets
            // the hip roll, leaving a small opening against the sky.
            ridge(m.nephrite,15,t=>{
              const q=5.45*t-1.33,c=(.322-.186*t)*Math.cos(q)-.084+.218*(1-t)**8;
              return [tx+r*c*Math.cos(angle),ty+lift*(.501+.303*Math.sin(q)+.098*t),tz+r*c*Math.sin(angle)];
            },.095*r,.12,6);
          }
          post(m.gold,tx,ty-.416*r,tz,.031*r,.38*r);
          put(bell,m.gold,tx,ty-.892*r,tz,r);
          bead(top?m.lantern:m.jade,tx,ty-.955*r,tz,.092*r,1.55);
          if(!level&&!diagonal&&cityIndex===0&&side<2)ribbon(tx,ty-1.02*r,tz,1.68*r);
        }
      }
      if(!top)return;
      const span=frontRidge*rim;
      if(span){
        ridge(m.nephrite,24,u=>[x+span*(2*u-1),y+rise+r*(.109+.215*(2*u-1)**6),z],.193*r,1,10);
        ridge(m.gold,24,u=>[x+span*(2*u-1),y+rise+r*(.29+.215*(2*u-1)**6),z],.066*r,1,8);
        for(const side of [-1,1]){
          const reach=Math.min(span*.93,1.41*r);
          ridge(m.gold,20,t=>[x+side*reach*(.108+.841*t),y+rise+r*(.59+.24*Math.cos(t*5.3)+.26*t**4),z],.092*r,.02,7);
        }
        for(const side of [-1,1]){
          for(let j=0;j<3;j++){
            const plume=t=>[x+side*(span+r*((.6+j*.29)*Math.sin(t*1.82)-.256*(1-t))),y+rise+r*(.238+.13*Math.sin(t*Math.PI)+(.68+j*.392)*t**2),z];
            ridge(j===1?m.nephrite:m.gold,15,plume,(.169-.014*j)*r,.024,7);
          }
          bead(m.tile,x+side*span,y+rise+.455*r,z,.248*r,1.41);
        }
      }
      jewelCrown(x,y+rise+(twin?.128:.01)*r,z,r,style);
    }
    // One bay in the unit tower's local frame. The fretwork is open on both
    // sides so the lamps and the sky show through when passing under the eave.
    const tracery=m.nephrite.clone();
    tracery.color.set(0xffffff);tracery.vertexColors=true;tracery.userData.thickness=.062;
    const carvedBays=new Map();
    function carvedBay(lobes){
      if(carvedBays.has(lobes))return carvedBays.get(lobes);
      const fine=lobes>0,pos=[],color=[],uv=[],index=[];
      const cream=new THREE.Color('#fff9e7'),green=new THREE.Color('#b0d7d1'),gilt=new THREE.Color('#ecce94');
      const narrow=[[1,0],[0,1],[-1,0],[0,-1]];
      const bevel=[[1,0],[.61,1],[-.61,1],[-1,0],[-.61,-1],[.61,-1]];
      const crown=[[1,0],[.68,.88],[0,1],[-.68,.88],[-1,0],[-.68,-.88],[0,-1],[.68,-.88]];
      // Vary the width along the spline, easing the rounded arris into each
      // tip. The profile closes around its back without a seam in the normals.
      function carve(x,z,a=0){
        const c=Math.cos(a),s=Math.sin(a);
        return (path,depth,count,tint=cream,loop=false)=>{
          const profile=!fine||depth<.03?narrow:depth<.085?bevel:crown;
          const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)),loop);
          const n=fine?count:Math.ceil(count*.32),k=profile.length;
          const samples=curve.getPoints(n);
          for(let i=0;i<(loop?n:n+1);i++){
            const p=samples[i],lo=samples[i?i-1:loop?n-1:0],hi=samples[Math.min(n,i+1)];
            const dx=hi.x-lo.x,dy=hi.y-lo.y,len=Math.hypot(dx,dy)||1,w=Math.max(.002,p.z);
            const base=pos.length/3;
            for(let j=0;j<k;j++){
              const [l,h]=profile[j],u=p.x-dy*w*l/len,v=p.y+dx*w*l/len,d=h*Math.min(depth,2*w);
              pos.push(x+u*c-d*s,v,z+u*s+d*c);
              const light=.79+.21*Math.abs(h);
              color.push(tint.r*light,tint.g*light,tint.b*light);uv.push(u,v);
              if(i<n){
                const b=base+j,q=base+(j+1)%k;
                const step=loop&&i===n-1?(1-n)*k:k;
                index.push(b,q,b+step,b+step,q,q+step);
              }
            }
            // Seal the tips even on the small curls visible from below.
            if(!loop&&(i===0||i===n))for(let j=1;j<k-1;j++){
              if(i)index.push(base,base+j,base+j+1);
              else index.push(base,base+j+1,base+j);
            }
          }
        };
      }
      const shaft=7.8*.34,beam=7.8*.47,railZ=7.8*.547,mid=(railZ+7.8*.228)*.5;
      for(const sign of [-1,1]){
        const mirror=path=>path.map(([u,y,w])=>[sign*u,y,w]);
        const arch=carve(0,beam);
        // The consoles curve around the hanging lanterns. Leave the middle
        // of the original opening clear for the walk-through camera.
        const scroll=mirror([[2.56,2.34,.075],[2.4,2.56,.093],[2.31,2.83,.055],
          [2.17,3.01,.064],[1.89,3.105,.079],[1.54,3.12,.06],[1.29,3.25,.084]]);
        arch(scroll,.109,20);
        arch(mirror([[2.22,2.97,.047],[2.41,3.026,.06],[2.501,3.2,.068],
          [2.4,3.338,.08],[2.233,3.297,.048],[2.214,3.18,.04],[2.286,3.149,.026],[2.32,3.211,.004]]),.083,20,green);
        arch(mirror([[.034,3.235,.066],[.14,3.104,.052],[.325,3.071,.048],
          [.472,3.166,.061],[.762,3.237,.056]]),.093,13);
        if(fine){
          // A fine relief line follows the leading edge on either face.
          for(const face of [-1,1])carve(0,beam+face*.105)(scroll.map(([u,v])=>[u,v,.013]),.013,18,gilt);
          arch(mirror([[2.407,2.599,.045],[2.298,2.548,.037],[2.24,2.624,.033],
            [2.261,2.737,.018],[2.327,2.796,.003]]),.057,10);
          arch(mirror([[1.62,3.128,.036],[1.471,3.048,.06],[1.308,3.062,.034],
            [1.242,3.164,.024],[1.106,3.219,.012]]),.063,11,green);
          arch(mirror([[.467,3.157,.038],[.635,3.092,.041],[.82,3.109,.03],[.979,3.218,.006]]),.071,9,green);
          // Raised lotus leaves meet the gold collar and die into the shaft.
          for(let j=0;j<8;j++){
            const a=j*Math.PI/4,h=j%2?.934:1.077;
            const leaf=carve(sign*shaft-.164*Math.sin(a),beam+.164*Math.cos(a),a);
            leaf([[0,.703,.048],[0,.764,.064],[0,h-.068,.036],[0,h,.002]],.036,4,j%2?green:cream);
          }
        }
        // The railing has a central flower and two opposed cloud scrolls.
        // Each arm meets a real rail or post, leaving the voids entirely open.
        const panel=carve(sign*mid,railZ);
        const flower=[];
        for(let j=0;j<32;j++){
          const a=j*Math.PI/16,r=.177+(fine?.017*Math.cos(lobes*a):0);
          flower.push([r*Math.cos(a),.4+r*Math.sin(a),.035]);
        }
        panel(flower,.049,32,cream,true);
        for(const dir of [-1,1]){
          const turn=path=>path.map(([u,y,w])=>[dir*u,y,w]);
          panel(turn([[.17,.388,.031],[.326,.263,.046],[.509,.272,.036],[.716,.484,.037],
            [.887,.537,.036],[1.095,.448,.046],[1.193,.41,.049]]),.052,19);
          panel(turn([[.267,.302,.034],[.303,.459,.034],[.405,.521,.046],[.519,.484,.034],
            [.516,.394,.021],[.461,.389,.003]]),.041,15,green);
          if(fine){
            panel(turn([[.688,.448,.029],[.736,.292,.039],[.861,.245,.041],[.963,.315,.036],
              [.932,.414,.025],[.86,.404,.003]]),.041,15);
            panel(turn([[.17,.41,.022],[.325,.573,.031],[.484,.568,.022],[.674,.49,.006]]),.032,10,gilt);
            panel(turn([[.958,.528,.032],[1.109,.558,.037],[1.19,.595,.041]]),.047,5,green);
          }
        }
      }
      if(fine){
        const centre=carve(0,beam);
        centre([[0,3.241,.075],[0,3.146,.118],[0,3.031,.086],[0,2.943,.004]],.125,10);
        for(const face of [-1,1])carve(0,beam+face*.117)([[0,3.194,.008],[0,3.128,.046],[0,3.05,.004]],.025,7,gilt);
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
      carvedBays.set(lobes,g);return g;
    }
    function groundFretwork(x,y,z,s,style){
      const count=style==='stars'?8:style==='lotus'||style==='sun'?6:4;
      const lod=new THREE.LOD();lod.name='楼下 · 卷云雀替与透花栏心';lod.position.set(x,y,z);
      for(const n of [count,0]){
        const mesh=new THREE.InstancedMesh(carvedBay(n),tracery,4);
        for(let j=0;j<4;j++)mesh.setMatrixAt(j,new THREE.Matrix4().makeRotationY(-j*Math.PI/2));
        mesh.scale.setScalar(s);mesh.receiveShadow=true;
        lod.addLevel(mesh,n?0:29*s,.1);
      }
      scene.add(lod);
    }
    const bud=turning([[.086,0],[.093,.051],[.071,.107],[.005,.161]],7);
    const moonPaper=new THREE.CircleGeometry(1,36);
    // Open upper chambers share the original balcony and central pedestal
    // footprint. A plinth or hanging frame takes the place of the panelled
    // core; looking from the valley the sky shows through the outer columns.
    function chamber(room,x,y,z,w,h,r){
      const top=y+h;
      put(plinth,m.nephrite,x,y+.061*r,z,w*.66,.136*r,w*.66);
      put(plane,well,x,top-.158*r,z,w*.83,w*.83,1,0,Math.PI/2);
      if(room==='bell'||room==='flower'){
        const span=room==='bell'?.84*r:.59*r;
        timber(m.jade,x,top-.215*r,z,w*.67,.258*r,.38*r);
        post(m.gold,x,top-.448*r,z,.085*r,.421*r);
        if(room==='bell'){
          const bottom=y+h*.34;
          put(bell,m.gold,x,bottom,z,span*5,(top-bottom-.57*r)/.33,span*5);
          post(m.wood,x,bottom+.226*r,z,.765*r,.126*r);
          bead(m.lantern,x,bottom-.14*r,z,.147*r,1.61);
        }else{
          lantern(x,top-1.88*r,z,.7*r);
          for(let j=0;j<8;j++){
            const a=j*Math.PI/4;
            put(jewel,j%2?m.tile:m.nephrite,x+.64*r*Math.cos(a),top-2.38*r,z+.64*r*Math.sin(a),.86*r,1.34*r,.55*r,Math.PI/2-a,.53);
          }
        }
        return;
      }
      const pedestal=y+.161*r;
      post(m.ivory,x,pedestal+.144*r,z,w*.282,.432*r);
      post(m.gold,x,pedestal+.382*r,z,w*.274,.07*r);
      if(room==='dew'){
        const foot=pedestal+.422*r;
        post(m.nephrite,x,foot+.413*r,z,.392*r,.932*r);
        put(cup,m.gold,x,foot+.8*r,z,w*.389,1.39*r,w*.389);
        put(jewel,m.lantern,x,foot+1.21*r,z,1.25*r,1.83*r,1.25*r);
      }else if(room==='orbit'||room==='sun'){
        const radius=Math.min(w*.295,(h-1.4*r)*.49),center=pedestal+.396*r+radius;
        for(const yaw of [0,Math.PI*.5])put(halo,m.gold,x,center,z,radius,radius,radius,yaw);
        put(halo,m.tile,x,center,z,radius*1.11,radius*1.11,radius,0,1.18);
        bead(m.lantern,x,center,z,(room==='sun'?.59:.299)*radius);
        post(m.gold,x,center-radius*.52,z,.047*r,radius);
      }else{
        post(m.jade,x,pedestal+.558*r,z,w*.148,.306*r);
        put(cup,m.gold,x,pedestal+.73*r,z,w*.253,.633*r,w*.253);
        put(jewel,m.lantern,x,pedestal+.782*r,z,r,1.39*r,r);
      }
    }
    function pagoda(x,y,z,size,tiers,name,cityIndex,description){
      const base=7.8*size,s=size;
      const court=courts[name];
      let floor=y+1.5;
      put(plinth,m.stone,x,y+.23,z,1.11*base,1.63,1.11*base);
      put(plinth,m.nephrite,x,y+1.03,z,1.09*base,.69,1.09*base);
      put(plinth,m.jade,x,y+.64,z,1.12*base,.17,1.12*base);
      for(let level=0;level<tiers;level++){
        const room=court.rooms[level-1];
        const gallery=level&&['dew','orbit','open','sun','bell','flower'].includes(room);
        const shrink=Math.pow(.84,level),w=base*shrink,h=(level===0?4.15:3.7)*size,half=w*.75;
        const top=floor+.24*s,ry=floor+h,rh=2.7*s*shrink,r=s*Math.sqrt(shrink);
        put(plinth,m.ivory,x,floor,z,w*1.14,.48*s,w*1.14);
        put(plinth,m.gold,x,floor-.14*s,z,w*1.144,.052*s,w*1.144);
        if(level>0){
          const neck=1.98*size*shrink;
          timber(m.nephrite,x,floor-neck*.48,z,w*.81,neck,w*.81);
          if(gallery)chamber(room,x,top,z,w,ry-top,r);
          else timber(lattice,x,floor+h*.48,z,w*.66,h*.93,w*.66);
          solid(x,floor+h*.48,z,w*.66,h*.93,w*.66);
        }else{
          groundFretwork(x,top,z,s,crowns[name][0]);
          put(plane,lotusPanel,x,top+.009,z,w*1.092,w*1.092,1,0,-Math.PI/2);
          put(plane,well,x,ry-.126*s,z,w*.52,w*.52,1,0,Math.PI/2);
        }
        timber(m.wood,x,ry-.03*s,z,w*.95,.16*s,w*.95);
        solid(x,ry-.1,z,w*.9,.3,w*.9);
        eaveShelters.push([x,ry,z,half,half,.3]);
        canopy(x,ry,z,half,rh,r,crowns[name],level,tiers,cityIndex,court);
        for(let side=0;side<4;side++){
          const a=side*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a);
          const P=(u,Y,d)=>[x+u*ca-d*sa,Y,z+u*sa+d*ca];
          const beamAt=(mat,u,Y,d,L,H,D)=>timber(mat,...P(u,Y,d),L,H,D,-a);
          if(!level){
            // Continuous closed risers meet the plinth even where the island falls away.
            const run=7*.312,n=court.stairs,step=run/n;
            const drop=(top-y)*n/(n+1),angle=Math.atan2(drop,run);
            for(let k=0;k<n;k++){
              const z0=w*.57+(.5+k)*step,t=top-drop*((k+1)/n),rise=t-y+.48;
              beamAt(m.ivory,0,t-rise*.5-.054,z0,base*.428,rise,step+.006);
              beamAt(m.nephrite,0,t-.036,z0+.029,base*.44,.072,step+.058);
              if(cityIndex===1||cityIndex===2&&side%2===1)
                beamAt(cityIndex===1?m.jade:m.gold,0,t+.004,z0,base*(cityIndex===1?.13:.184),.022,step-.021);
            }
            const length=Math.hypot(run,drop),mid=w*.57+run*.5,landing=w*.57+run+.083;
            beamAt(m.stone,0,y-.383,landing,base*.534,.73,.621);
            beamAt(m.nephrite,0,y-.021,landing,base*.55,.129,.663);
            for(const sign of [-1,1]){
              const edge=base*.237*sign;
              // Stone cheeks support an inlaid sloping rail and a carved end block.
              for(let k=0;k<n;k++){
                const lip=top-drop*((k+1)/n)+.121*s;
                beamAt(m.stone,edge,(lip+y-.382)*.5,w*.57+(.5+k)*step,.31*r,lip-y+.382,step+.01);
              }
              const center=top-drop*.5+.098*r;
              put(coping,m.nephrite,...P(edge,center,mid),.374*r,.413*r,length+.122*r,-a,angle);
              put(plane,tablet,...P(edge+sign*.19*r,center,mid),length-.118*r,.289*r,1,-a+sign*Math.PI*.5,0,sign*angle);
              put(boxGeo,m.gold,...P(edge,center+.247*r,mid),.409*r,.081*r,length+.095*r,-a,angle);
              put(coping,m.nephrite,...P(edge,center+.336*r,mid),.339*r,.119*r,length+.124*r,-a,angle);
              for(const k of [0,1]){
                const p=P(edge,top-k*drop,w*.57+k*run);
                post(m.jade,p[0],p[1]+.19*r,p[2],.232*r,.702*r);
                post(m.gold,p[0],p[1]+.536*r,p[2],.244*r,.069*r);
                bead(m.nephrite,p[0],p[1]+.66*r,p[2],.182*r,1.18);
              }
              const end=sign*base*.397;
              beamAt(m.jade,end,y+.666,base*.55,base*.258,1,.095*r);
              put(plane,tablet,...P(end,y+.591,base*.55+.056*r),base*.239,.531,1,-a);
              for(const offset of [-1,1])beamAt(m.nephrite,end,y+.663+offset*.482,base*.557,base*.259,.128,.111*r);
            }
            beamAt(m.nephrite,0,ry-.187*s,w*.262,w*.539,.16*s,.119*s);
            beamAt(m.gold,0,ry-.258*s,w*.262,w*.537,.045*s,.14*s);
            for(const sign of [-1,1]){
              beamAt(m.jade,sign*w*.354,ry-.168*s,w*.37,w*.214,.116*s,.12*s);
              const p=P(sign*w*.247,ry-1.26*s,w*.467);
              lantern(...p,.34*s,cityIndex===0);
            }
          }else{
            // Close the eave-to-balcony reveal with a continuous coved waist.
            // The last ring enters the storey below, even on the smallest tower.
            const shoulder=[[.564,.189],[.546,.281],[.546,.399],[.512,.47],[.439,.945],[.397,1.107]];
            skin(m.nephrite,1,shoulder.length-1,(u,v)=>{
              const [width,drop]=shoulder[Math.round(v*(shoulder.length-1))];
              return P((u*2-1)*width*w,floor-drop*r,width*w);
            });
            beamAt(m.jade,0,floor-.342*r,.545*w,1.096*w,.141*r,.068*r);
            beamAt(m.gold,0,floor-.406*r,.544*w,1.106*w,.044*r,.091*r);
            // Sloping corbels beneath the gallery, aligned to its column axes.
            const run=w*.155,drop=.551*r;
            for(const j of [-1,0,1]){
              const at=P(j*w*.34,floor-.624*r,.497*w);
              put(boxGeo,m.stone,...at,.186*r,.159*r,Math.hypot(run,drop),-a,-Math.atan2(drop,run));
              beamAt(m.gold,j*w*.34,floor-.426*r,.552*w,.24*r,.098*r,.133*r);
            }
            const narrowBays=room==='archive'||room==='silk';
            const pairedLeaves=room==='twins';
            const count=pairedLeaves?2:room==='archive'?5:room==='silk'||room==='long'&&side%2?4:3;
            const step=w*.636/count;
            if(gallery){
              // Scalloped spandrels hang from the beam, above the sightline.
              const sill=ry-.754*r;
              for(const sign of [-1,1]){
                const leaf=(t,dy)=>P(sign*w*(.35-.304*t),sill+dy-.818*r*(1-t)**3+.21*r*t,w*.47);
                ridge(m.nephrite,8,t=>leaf(t,0),.103*r,.68);
                ridge(m.gold,8,t=>leaf(t,-.073*r),.049*r,.72,4);
              }
            }else if(room==='moon'){
              const q=Math.min(.29*w,.361*h),d=.331*w+.047*r;
              put(plane,well,...P(0,floor+.49*h,d),q*2.17,q*2.17,1,-a);
              put(halo,m.nephrite,...P(0,floor+.49*h,d+.041*r),q,q,q,-a);
              put(halo,m.gold,...P(0,floor+.49*h,d+.056*r),q*.884,q*.884,q*.69,-a);
              put(moonPaper,m.window,...P(0,floor+.49*h,d+.058*r),q*.89,q*.89,1,-a);
              for(const sign of [-1,1])
                beamAt(m.wood,sign*q*.41,floor+.49*h,d+.076*r,.042*r,q*1.53,.044*r);
            }else for(let j=0;j<count;j++){
              const u=(j+.5-count*.5)*step;
              const high=h*(room==='archive'?.531:room==='silk'?.69:room==='long'?.735:.661);
              const zWall=w*.331+.018*r;
              const litY=floor+h*.509;
              const shutter=room==='archive'&&(j===0||j===count-1)||room==='silk'&&side%2&&j===0;
              if(shutter)put(plane,tablet,...P(u,litY,zWall),high,step*.954,1,-a,0,Math.PI/2);
              else put(plane,m.window,...P(u,litY,zWall),step*.958,high,1,-a);
              beamAt(m.wood,u-step*.5,litY,zWall+.034*r,.076*r,high+.084*r,.11*r);
              for(const k of [-1,1]){
                beamAt(m.gold,u,litY+high*.5*k,zWall+.041*r,step,.056*r,.125*r);
                beamAt(m.jade,u,litY+high*.31*k,zWall+.028*r,step,.062*r,.076*r);
              }
              if(pairedLeaves||(!narrowBays&&j===1)){
                beamAt(m.wood,u,litY,zWall+.032*r,.041*r,high,.073*r);
              }
            }
            if(!gallery&&room!=='moon')beamAt(m.wood,step*count*.5,floor+h*.509,w*.331+.055*r,.076*r,.72*h,.11*r);
            // Luminous pendants visually bridge the shadow between the lanterns inside
            // and the carved white balcony. Top-floor pendants hang from shallow chains.
            if(level===tiers-1||level===1&&tiers>3)for(const sign of [-1,1]){
              const u=sign*w*.258,d=w*.479;
              const p=P(u,ry-1.218*r,d);
              put(jewel,m.lantern,...p,.419*r,.653*r,.419*r);
              post(m.gold,p[0],p[1]+.501*r,p[2],.033*r,.33*r);
              post(m.wood,p[0],p[1]+.043*r,p[2],.12*r,.056*r);
              post(m.gold,p[0],p[1]-.128*r,p[2],.025*r,.279*r);
            }
          }
          for(const j of [-1,0,1]){
            if(!level&&!j)continue;
            const u=j*w*.34,d=w*.47;
            pillar(...P(u,top,d),r,ry-top,0,level>0);
            solid(...P(u,floor+h*.5,d),.35*size,h,.35*size);
            joinery(...P(u,ry-.022*r,d),r,a);
          }
          beamAt(m.jade,0,ry-.311*r,w*.47,w*1.01,.42*r,.31*r);
          beamAt(m.gold,0,ry-.532*r,w*.47,w*1.01,.057*r,.347*r);
          const spans=level?[-1,1]:[0];
          for(const j of spans){
            const width=w*(level ? .276 : .503),u=w*j*.17;
            beamAt(m.wood,u,ry-.462*r,w*.47,width,.484*r,.347*r);
            for(const sgn of [-1,1])put(plane,tablet,...P(u,ry-.462*r,w*.47+sgn*.185*r),width,.457*r,1,-a+(sgn<0?Math.PI:0));
          }
          // Deep-set panels between stepped curbs and broad rails.
          const d=w*.547,segments=level?6:2;
          // Each handrail runs continuously between the carved newels.
          // The entrance retains the same clear span as the stair landing.
          for(const sign of level?[0]:[-1,1]){
            const a=sign===0?-d:sign*w*.228,b=sign<0?-d:d;
            ridge(m.nephrite,1,t=>P(a+(b-a)*t,top+.699*r,d),.086*r,1,10);
            ridge(m.gold,1,t=>P(a+(b-a)*t,top+.611*r,d),.039*r,1,6);
          }
          for(let j=0;j<segments;j++){
            const len=level?d/3:d-w*.228,u=level?-d+len*(j+.5):(j?1:-1)*(d-len*.5);
            beamAt(m.stone,u,top+.115*r,d,len,.186*r,.162*r);
            if(level)put(plane,rail,...P(u,top+.399*r,d),len-.061*r,.431*r,1,-a);
            for(const p of (level||!j?[u+len*.5]:[u-len*.5,u+len*.5])){
              beamAt(m.ivory,p,top+.401*r,d,.145*r,.82*r,.145*r);
              beamAt(m.stone,p,top+.77*r,d,.192*r,.107*r,.192*r);
              if(level)put(bud,m.nephrite,...P(p,top+.819*r,d),r);
              else put(jewel,m.nephrite,...P(p,top+.806*r,d),.296*r,.279*r,.296*r);
            }
          }
        }
        floor+=h+rh*.68;
      }
      landmarks.push({ name, position: new THREE.Vector3(x, floor + 4 * size, z), basePosition: new THREE.Vector3(x, y + 1.75, z), entrance: new THREE.Vector3(x, y + 3.9, z + base * .78), visitPosition: new THREE.Vector3(x + base * 1.1, y + 4.7, z + base * 1.3), size, tiers, cityIndex, description });
    }
    landmarks.push({ name:'凌霄楼', cityIndex:0, size:1.55, tiers:3, position:new THREE.Vector3(0,41,-4), basePosition:new THREE.Vector3(0,10.5,-4), entrance:new THREE.Vector3(0,13,5), visitPosition:new THREE.Vector3(9,16,18), description:'抬头是莲纹藻井，穿过玉柱，北面的云桥直入昆仑。' });
    pagoda(-15, 9, 9, .72, 3, '承露楼', 0, '玉盘承接清露，檐铃随风轻响。');
    pagoda(15, 9, 9, .72, 3, '望仙楼', 0, '飞檐遥对天门，一道云桥通向仙境深处。');
    pagoda(-5, 13, -70, 1.02, 4, '紫微楼', 1, '仰望北辰之所，层层琉璃映照天穹。');
    pagoda(-16, 13, -62, .58, 2, '藏星楼', 1, '收拢星辉的安静小楼。');
    pagoda(6, 13, -62, .58, 2, '问道楼', 1, '石阶尽头，天地不言。');
    pagoda(64, 7, -7, 1.08, 4, '扶光楼', 2, '第一缕晨光抵达的地方，琉璃瓦浮出苍茫云海。');
    pagoda(71, 7, 6, .65, 2, '朝霞楼', 2, '四面开窗，将朝霞借入楼中。');
    pagoda(2, 4, 61, 1.02, 4, '听澜楼', 3, '玉池倒映重楼，水与天在这里相连。');
    pagoda(14, 4, 71, .62, 2, '归梦楼', 3, '云水间的一场悠长梦境。');
    pagoda(-67, 8, 1, 1.02, 4, '瑶华楼', 4, '花影流过白玉阶，远处仙鹤掠云而过。');
    pagoda(-56, 8, 12, .64, 2, '邀月楼', 4, '留一扇窗，等待月光入席。');

    // Three main stairs face the gardens rather than the axes of the
    // bridges. Carry their landings across to the nearest paved avenue.
    // Keep the footprint with the city so feet and plants use these edges.
    function forecourt(city,x0,z0,x1,z1){
      const c=cities[city],y=c.floorY+.238;
      const w=x1-x0,d=z1-z0,x=x0+w*.5,z=z0+d*.5;
      c.forecourt={x,y,z,w:w*.5,d:d*.5};
      box(m.stone,x,y-.483,z,w+.027,.824,d+.027);
      box(m.jade,x,y-.113,z,w+.079,.076,d+.079);
      const u=Math.ceil(w/1.38),v=Math.ceil(d/1.38);
      for(let i=0;i<u;i++)for(let j=0;j<v;j++){
        box(m.ivory,x0+(i+.5)*w/u,y-.042,z0+(j+.5)*d/v,w/u-.013,.084,d/v-.013);
      }
      for(const sign of [-1,1]){
        box(m.jade,x+sign*(w*.5-.14),y+.003,z,.063,.012,d-.22);
        box(m.jade,x,y+.003,z+sign*(d*.5-.14),w-.34,.012,.063);
        box(m.gold,x+sign*(w*.5-.19),y+.004,z,.018,.01,d-.37);
        box(m.gold,x,y+.004,z+sign*(d*.5-.19),w-.4,.01,.018);
      }
    }
    forecourt(2,52.81,-9.11,56.74,-4.91);
    forecourt(3,-.11,51.04,4.56,54.04);
    forecourt(4,-60.02,-1.07,-52.66,3.29);

    // Arched sky bridges: an ivory deck, evenly spaced balusters, gold rails.
    const skyBridges=[];
    function bridge(ca, cb) {
      const ax = ca.x, az = ca.z, bx = cb.x, bz = cb.z, dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz), ux = dx / length, uz = dz / length;
      const start = ca.r * .81, end = length - cb.r * .82, pieces = 44, width = 4.3;
      skyBridges.push({start,end,ux,uz,from:ca.y+1,to:cb.y+1});
      const curve = t => { const d = start + (end - start) * t; return [ax + ux * d, ca.y + 1 + (cb.y - ca.y) * t + Math.sin(Math.PI * t) * 4.5, az + uz * d]; };
      const angle = Math.atan2(dx, dz);
      for (let i = 0; i < pieces; i++) { const u=(i+.5)/pieces,p=curve(u),slope=((cb.y-ca.y)+Math.cos(u*Math.PI)*4.5*Math.PI)/(end-start);
        const g=boxGeo.clone();g.scale(width,.48,(end-start)/pieces*Math.sqrt(1+slope*slope)+.03);g.rotateX(-Math.atan(slope));add(g,m.ivory,...p,1,1,1,0,angle);g.dispose(); }
      for (const side of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 16; i++) { const p = curve(i / 16); p[0] += uz * width * .48 * side; p[2] -= ux * width * .48 * side; column(m.ivory, p[0], p[1] + .95, p[2], .12, 1.65); ball(m.gold, p[0], p[1] + 1.83, p[2], .16); pts.push([p[0], p[1] + 1.55, p[2]]); }
        line(m.nephrite,pts,.112,40,9);
        const below=dy=>pts.map(([x,y,z])=>[x,y-dy,z]);
        line(m.gold,below(.112),.046,40,6);
        line(m.stone,below(1.01),.089,40,7);
        line(m.stone,below(1.775),.236,40,8);
        line(m.gold,below(1.684),.224,40,8);
        for(let j=1;j<pts.length;j++){
          const [x,y,z]=pts[j-1],[X,Y,Z]=pts[j];
          const run=Math.hypot(X-x,Z-z),pitch=Math.atan2(Y-y,run);
          put(plane,rail,(x+X)*.5,(y+Y)*.5-.551,(z+Z)*.5,
            Math.hypot(run,Y-y)-.074,.916/Math.cos(pitch),1,angle-Math.PI*.5,0,pitch);
        }
      }
    }
    citySpecs.slice(1).filter(c => c.z < 50).forEach(c => bridge(citySpecs[0], c));

    // A separate material tag lets only the pool surface distort the reflection.
    // It is above the paving range even in eight-bit framebuffers.
    const poolTime={value:0};
    m.water.color.set('#23696d');m.water.metalness=.19;m.water.roughness=.23;
    m.water.onBeforeCompile=shader=>{
      shader.uniforms.poolTime=poolTime;
      shader.vertexShader='varying vec3 pond;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\npond=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 pond;uniform float poolTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 p=pond.xz;
        float t=poolTime*.64;
        float wave=sin(3.24*p.x+1.2*p.y+t)+cos(p.y*4.64-p.x*1.87-t*.73);
        float fine=sin(10.32*p.y+3.81*p.x+wave+t)+sin(6.36*p.x-5.18*p.y+wave*.66);
        float glow=pow(clamp(.5+.25*fine,0.,1.),5.);
        outgoingLight+=vec3(.019,.103,.118)*(.47+.135*wave+.75*glow);
        #include <opaque_fragment>
        if(inverseTransformDirection(normal,viewMatrix).y>.92)gl_FragColor.a=.104;
      `);
    };
    const pads=standard('pondJade','#ffffff',{side:THREE.DoubleSide,roughness:.5,vertexColors:true,emissive:'#407c6b',emissiveIntensity:.15});
    const lilies=standard('pondSilk','#ffffff',{side:THREE.DoubleSide,roughness:.48,vertexColors:true,
      emissive:'#ffaccc',emissiveIntensity:.12});
    function petalGrid(n,k,point){
      const p=[],c=[],idx=[];
      for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
        const [x,y,z,r,g,b]=point(i/n,j/k);
        const start=p.length/3,next=start+n+1;
        p.push(x,y,z);c.push(r,g,b);
        if(i<n&&j<k)idx.push(start,start+1,next,next,start+1,next+1);
      }
      const mesh=new THREE.BufferGeometry();
      mesh.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      mesh.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
      mesh.setIndex(idx);mesh.computeVertexNormals();
      return mesh;
    }
    // The ribs rise slightly from the pad and the petals cup towards the stamens.
    const pad=petalGrid(78,5,(u,v)=>{
      const a=.149+u*5.986;
      const r=.017+v*(.994+.044*Math.sin(a*5)+.033*Math.cos(a*9));
      const vein=Math.pow(Math.max(0,Math.cos(u*13*6.283185)),8);
      const y=r*r*(.073+.06*Math.cos(a*3)+.045*Math.sin(a*5.25))+.018*vein*r;
      const d=.65+.32*v+vein*.35+.13*Math.sin(31*a);
      return [r*Math.cos(a),y,r*Math.sin(a),.067*d,.295*d,.176*d];
    });
    const petal=petalGrid(9,11,(s,t)=>{
      const u=s*2-1,width=.009+.312*Math.pow(Math.sin(t*Math.PI),.81);
      const fold=.055*Math.sin(t*3.1)*Math.cos(u*4.71);
      const z=.08+t*.98-.095*u*u*width;
      const y=.016+.616*t*t+.52*u*u*width-.132*Math.pow(t,6)-fold;
      const glow=Math.pow(1-Math.abs(u),.42)*Math.sin(t*Math.PI);
      return [width*u,y,z,.76+.227*t,.81-.624*t*t+.21*glow,.667-.268*t*t+.249*glow];
    });
    lilies.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 petalPoint;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\npetalPoint=position;');
      shader.fragmentShader='varying vec3 petalPoint;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          float rib=sin(135.*petalPoint.x/(.69+petalPoint.z)+petalPoint.z*4.);
          float tip=smoothstep(.27,1.1,petalPoint.z);
          float rim=1.-abs(dot(normal,normalize(vViewPosition)));
          vec3 bloom=mix(vec3(1.,.78,.633),vec3(1.,.134,.29),tip);
          outgoingLight*=.78+.041*rib;
          outgoingLight+=bloom*(.154+.19*rim+.102*tip+.018*rib);
          #include <opaque_fragment>
        `);
    };
    const pollen=standard('pollen','#efbd4b',{emissive:'#ffb339',emissiveIntensity:.39});
    const basin=new THREE.CylinderGeometry(1,1,1,88),waterPlane=new THREE.CircleGeometry(3.816,96);
    function pondGarden(cx,y,cz,ci,S){
      add(basin,m.ivory,cx,y-.156,cz,4.3*S,.24,4.3*S);
      add(waterPlane,m.water,cx,y,cz,S,S,1,-Math.PI/2);
      ring(m.gold,cx,y+.03,cz,3.864*S,.067);
      ring(m.nephrite,cx,y-.008,cz,4.037*S,.124);
      ring(m.jade,cx,y-.062,cz,4.22*S,.058);
      for(let j=0;j<3;j++){
        const a=ci*1.71+[.56,2.84,4.46][j];
        const x=cx+Math.cos(a)*2.84*S,z=cz+Math.sin(a)*2.84*S;
        for(let i=0;i<5;i++){
          const d=(.53+i*.057)*S,phi=a+2.41*i+j*.58;
          const r=(.31+.117*Math.sin(phi*9))*S;
          put(pad,pads,x+d*Math.cos(phi),y+.026+.02*(i%3),z+d*Math.sin(phi),r,r,r*.96,phi);
          if(i===2||i===3)bead(m.nephrite,x+d*Math.cos(phi)+r*.29,y+.059+.02*(i%3),z+d*Math.sin(phi),.023,.82);
        }
        for(let k=0;k<(j===1?2:1);k++){
          const radius=k?.232:.391+.04*Math.sin(1.3*j+ci);
          const X=x-k*.81*Math.cos(a-.72),Z=z-k*.81*Math.sin(a-.72),Y=y+(k?.074:.097);
          post(m.leaf,X,y+.056,Z,.018,.131);
          for(let layer=0;layer<3;layer++){
            const count=9-layer*2;
            for(let i=0;i<count;i++){
              const turn=i*6.283185/count+layer*.38+j*.74;
              const s=radius*(1-.112*layer)*(.96+.085*Math.sin(turn*4.86));
              put(petal,lilies,X,Y,Z,s,s,s,turn,.095-.276*layer+.085*Math.sin(turn*3.21));
            }
          }
          bead(pollen,X,Y+radius*.368,Z,.158*radius,1.18);
          for(let j=0;j<12;j++){
            const b=j*6.283185/12;
            bead(pollen,X+.191*radius*Math.cos(b),Y+radius*(.426+.074*Math.sin(4.1*b)),Z+.191*radius*Math.sin(b),.028*radius,3.24);
          }
        }
      }
    }

    // Set each pool clear of the nearest stair landing, roots and paths.
    const poolCentres=[[-8.46,15.92],[-11.25,-54.5,.81],[59,5.25],[-1.75,74],[-72,11,.81]];
    for (let ci = 0; ci < citySpecs.length; ci++) {
      const c = citySpecs[ci];
      // Small pools are inset in circular marble terraces.
      const [px,pz,poolScale=1]=poolCentres[ci];
      cities[ci].pool=new THREE.Vector3(px,c.y+.905,pz);
      cities[ci].poolRadius=4.3*poolScale;
      pondGarden(px,c.y+.905,pz,ci,poolScale);
      // Gate: a circular moon opening encircled by stone and brass.
      const gx = c.x + c.r * .62, gz = ci ? c.z - c.r * .35 : -15;
      const gate = new THREE.TorusGeometry(2.35, .43, 8, 48); add(gate, m.ivory, gx, c.y + 3, gz); gate.dispose();
      const gateRim = new THREE.TorusGeometry(2.34, .07, 5, 48); add(gateRim, m.gold, gx, c.y + 3, gz + .41); gateRim.dispose();
      box(m.ivory, gx, c.y + .8, gz, 5.3, .35, 1.5);
      for (const side of [-1, 1]) { box(m.stone, gx + side * 3.3, c.y + 2.5, gz, 2, 3.5, .55); box(m.jade, gx + side * 3.3, c.y + 4.3, gz, 2.2, .3, .8); }
      // Walkway lanterns emit soft amber light after moonrise.
      for (let i = 0; i < 6; i++) { const a = (i + .5) * Math.PI * 2 / 6, r = c.r * .86, lx = c.x + Math.cos(a) * r, lz = c.z + Math.sin(a) * r; if(Math.abs(lx-c.x)<3.2)continue; gardenLamp(lx,c.y,lz); }
    }


    // A continuous ridgeline over the four bays keeps the sheathing seamless.
    {
      const x=20,z0=-5,y=14.61;
      timber(m.ivory,x,9.1,z0,5,.45,16.3);
      timber(m.wood,x,14.4,z0,4.34,.15,16.34);
      for(const side of [-1,1]){
        const px=x+side*2.1;
        timber(m.jade,px,14.182,z0,.27,.403,16.44);
        timber(m.gold,px,13.957,z0,.29,.064,16.47);
        timber(m.stone,px,9.346,z0,.26,.117,16.3);
        for(let j=0;j<=4;j++){
          const z=-13+4*j;
          pillar(px,9.324,z,.995,5.132);
          joinery(px,14.354,z,.918,-side*Math.PI/2);
          if(j<4){
            put(plane,tablet,px+side*.152,14.155,z+2,2.52,.392,1,side*Math.PI/2);
            put(plane,tablet,px-side*.152,14.155,z+2,2.52,.392,1,-side*Math.PI/2);
            lantern(px,13.08,z+2,.397,side>0);
          }
        }
      }
      for(let j=0;j<=4;j++){
        const z=-13+j*4;
        timber(m.nephrite,x,14.18,z,4.52,.26,.254);
        timber(m.gold,x,14.038,z,4.55,.063,.28);
        if(j===4)continue;
        put(plane,lotusPanel,x,9.334,z+2,3.89,3.89,1,0,-Math.PI/2);
        put(plane,well,x,14.309,z+2,3.78,3.78,1,0,Math.PI/2);
        for(const side of [-1,1])solid(x+side*2.1,11.8,z,.3,5,.3);
        solid(x,14.4,z+2,4.4,.2,4.3);
      }
      const pt=(u,v,b=0)=>[x+u*3.22,y+1.475*Math.pow(1-Math.abs(u),1.6)+Math.pow(u,4)*(.204+.641*Math.pow(v,8))+.365*Math.pow(v,8)+b,z0+v*9.224];
      const p=[],uv=[],ids=[],nx=32,ny=28;
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        const u=i/nx*2-1,v=j/ny*2-1,k=p.length/3;
        p.push(...pt(u,v));uv.push(v*8.59,Math.abs(u)*1.72);
        if(i<nx&&j<ny)ids.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.setIndex(ids);g.computeVertexNormals();
      add(g,tileSurface);add(g,shade,0,-.153,0);g.dispose();
      const span=Array.from({length:21},(_,i)=>i/10-1);
      line(m.gold,span.map(v=>pt(0,v,.12)),.173,32,8);
      for(const side of [-1,1]){
        line(m.jade,span.map(v=>pt(side,v,-.096)),.152,32,6);
        line(m.gold,span.map(v=>pt(side,v,.041)),.056,32,6);
        line(m.nephrite,span.map(u=>pt(u,side,-.078)),.198,32,6);
        line(m.gold,span.map(u=>pt(u,side,.109)),.082,32,6);
        for(const sign of [-1,1]){
          const [px,py,pz]=pt(sign,side);
          post(m.gold,px,py-.322,pz,.045,.51);
          put(bell,m.gold,px,py-.833,pz,1.2);
          bead(m.jade,px,py-.924,pz,.09,1.57);
        }
      }
    }
    // Northern paifang, viewed through the open ground hall.
    for (const side of [-1, 1]) { column(m.ivory, side * 3.5, 13, -19, .28, 8.4); solid(side * 3.5, 13, -19, .6, 8.4, .6); }
    box(m.jade, 0, 16.4, -19, 9, .65, .7); solid(0, 16.4, -19, 9, .65, .7);
    const gateRoof = roofGeometry(5, 1.8); add(gateRoof.g, tileSurface, 0, 16.8, -19); gateRoof.g.dispose();
    // Northern gateway faces the open hall. A pierced lintel leaves the mountain vista open.
    box(m.gold,0,16.02,-18.62,9.1,.08,.09);
    for(const s of [-1,1]){
      column(m.nephrite,3.5*s,12.7,-19,.309,7.2);
      for(const y of [9.35,9.52,15.5,15.8])column(m.gold,3.5*s,y,-19,.336,.09);
      joinery(3.5*s,16.14,-19,1,0);
      for(let j=0;j<=6;j++){
        const radius=2.45-.24*j;
        line(m.gold,[[3.5*s,16-radius,-18.96],[(3.5-radius*.27)*s,16-radius*.27,-18.96],[(3.5-radius)*s,16,-18.96]],.046,10,5);
      }
    }
    lantern(-3.2, 14.7, -18.4, .48, true); lantern(3.2, 14.7, -18.4, .48, true);

    batchOrnaments();
    finishParts();
    joinSkins();
    flush();
    boxGeo.dispose(); cylinderGeo.dispose(); sphereGeo.dispose();

    let night = false;
    function setNight(value) {
      night = !!value;
      // Align the key, the lunar disc, the polished stone and the participating mist.
      const dir=night?[-.637,.425,-1]:[-.91,.66,.58];
      sunLight.position.set(...dir).setLength(151);
      sunLight.shadow.needsUpdate=true;
      // Moonlight reflected by the cloud deck is a broad, nearly white fill.
      // Keep the rocks cool and let the warmer courtyard light rake the relief.
      hemi.color.set(night?'#c5deec':'#d0eaf9');
      hemi.groundColor.set(night?'#9098a6':'#4d718b');
      hemi.intensity=night?.84:1.06;
      sunLight.color.set(night?'#e0f4ff':'#ffe1ad');
      sunLight.intensity=night?3.32:3.04;
      rimLight.position.set(82,night?86:65,night?96:-104);
      const lightCamera=rimLight.shadow.camera;
      Object.assign(lightCamera,night?
        {left:-62,right:102,bottom:-45,top:108,near:63,far:237}:
        {left:-76,right:104,bottom:-44,top:58,near:38,far:212});
      lightCamera.updateProjectionMatrix();
      rimLight.color.set(night?'#fff4de':'#bddef0');
      rimLight.intensity=night?1.39:1.04;
      rimLight.shadow.needsUpdate=true;
      m.gold.emissive.set('#ffda9e');m.gold.emissiveIntensity=night?.21:0;
      m.wood.emissive.set('#a1bac3');m.wood.emissiveIntensity=night?.135:0;
      shade.emissive.set('#98b1bb');shade.emissiveIntensity=night?.15:0;
      m.window.emissiveIntensity = night ? 1.12 : .49; m.lantern.emissiveIntensity = night ? 2.6 : .32; glowMaterial.opacity = night ? .64 : .2;
      for (const entry of nightMaterials) entry.material.color.copy(entry.day).lerp(new THREE.Color('#b3d5dd'), night ? .065 : 0);
    }
    function update(time, delta) {
      for (const r of ribbons) { const attr = r.mesh.geometry.attributes.position; for (let i = 0; i < attr.count; i++) { const y = r.positions[i * 3 + 1], loose = .5 - y / r.height; attr.array[i * 3] = r.positions[i * 3] + Math.sin(time * 1.8 + loose * 4 + r.phase) * loose * .3; attr.array[i * 3 + 2] = Math.sin(time * 1.3 + loose * 5 + r.phase) * loose * .27; } attr.needsUpdate = true; r.mesh.geometry.computeVertexNormals(); }
      poolTime.value=time;
    }
    setNight(false);
    return { scene, cities, landmarks, solids, skyBridges, eaveShelters, update, setNight, sunLight, rimLight, windowSurface:m.window };
  };
})();
