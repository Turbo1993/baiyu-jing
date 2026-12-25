/* 南天门 · Pearl gates, jade reliefs and the vaulted bridge. */
(function () {
  'use strict';
  window.createSkyGate = function (T, world) {
    const scene = world.scene, PI = Math.PI, twoPI = PI * 2, V = (x, y, z) => new T.Vector3(x, y, z);
    const group = new T.Group(); group.name = '南天门 · 凌云玉桥'; scene.add(group);
    const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness:.66, ...extra });
    // White nephrite, celadon and the deep cut of the fretwork have separate optical depths.
    const gem=(color,amount=1,extra={})=>{
      const m=mat(color,{roughness:.31,metalness:.03,...extra});m.userData.jade=amount;return m;
    };
    const gilt=mat('#e9d6ae',{metalness:.45,roughness:.27,emissive:'#c09c5b',emissiveIntensity:.22});
    const silver=mat('#dbe6e4',{metalness:.4,roughness:.26,emissive:'#7dcabe',emissiveIntensity:.15});
    gilt.userData.inlay=silver.userData.inlay=true;
    const recess=gem('#538791',.55,{roughness:.34});
    const blue=gem('#85b8c0',.55,{roughness:.28});
    const gateTiles=blue.clone();gateTiles.userData.glaze=.53;gateTiles.userData.tileGrid=[1,7];
    const mineral=gem('#b3dbd9',.55,{roughness:.23});
    const nightBlue=mat('#39627a',{roughness:.4,emissive:'#438194',emissiveIntensity:.155});
    const ivory=gem('#e3e9de',1,{roughness:.29});
    const limestone=gem('#b5d0cc',.83,{roughness:.54});
    const alabaster=gem('#e0eee9');
    const paper=mat('#fff9df',{emissive:'#ffe5ab',emissiveIntensity:1.34,roughness:.25});
    const pearl=mat('#d8fff9',{emissive:'#b7f4f6',emissiveIntensity:.82,roughness:.23});
    const silk=mat('#95dae0',{side:T.DoubleSide,roughness:.61,emissive:'#84b3c6',emissiveIntensity:.1});
    function painted(w,h,draw) {
      if(typeof document==='undefined')return null;
      const canvas = document.createElement('canvas'); canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');if(!ctx || !ctx.bezierCurveTo || !ctx.fillText)return null;
      draw(ctx,w,h);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
    }
    // Water-cloud motifs, lotus medallions and gold fretwork in local canvas space.
    function rosette(c,x,y,r) {
      c.save();c.translate(x,y);
      c.beginPath();c.arc(0,0,r*.92,0,twoPI);c.stroke();
      c.lineWidth=r*.038;
      for(let i=0;i<12;i++){
        c.rotate(PI/6);c.beginPath();c.moveTo(0,-r*.15);
        c.bezierCurveTo(r*.25,-r*.4,r*.11,-r*.67,0,-r*.82);
        c.bezierCurveTo(-r*.11,-r*.67,-r*.25,-r*.4,0,-r*.15);c.stroke();
      }
      c.beginPath();c.arc(0,0,r*.13,0,twoPI);c.fill();c.restore();
    }
    function border(c,w,h) {
      c.strokeStyle='#edd7a8';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12);
      c.lineWidth=1.75;c.strokeRect(15,15,w-30,h-30);
      for (let x=0;x<2;x++)for(let y=0;y<2;y++){
        c.save();c.translate(x*w,y*h);c.scale(x?-1:1,y?-1:1);
        c.beginPath();for(const [a,b] of [[15,67],[27,67],[27,28],[68,28],[68,42],[40,42],[40,56],[56,56],[56,67],[86,67],[86,15]])c.lineTo(a,b);c.stroke();c.restore();
      }
    }
    function scrollwork(c,x,y,s) {
      c.save();c.translate(x,y);c.scale(s,s);c.lineWidth=3.1;c.strokeStyle='#f4deb0';
      for(const dir of [-1,1]) {
        c.save();c.scale(dir,1);c.beginPath(); c.moveTo(5,0);
        c.bezierCurveTo(43,-34,58,29,94,0);c.bezierCurveTo(118,-24,132,0,120,8);
        c.bezierCurveTo(106,17,96,-4,113,-5);c.stroke();
        c.beginPath();c.moveTo(25,-9);c.bezierCurveTo(49,-35,89,-32,80,-10);c.bezierCurveTo(72,7,53,-24,73,-18);c.stroke();
        c.beginPath();c.moveTo(31,-3);c.bezierCurveTo(47,13,41,28,57,25);c.bezierCurveTo(87,21,68,7,63,15);c.stroke();
        c.beginPath();c.moveTo(78,-2);c.bezierCurveTo(103,1,107,25,92,24);c.bezierCurveTo(79,22,84,9,91,14);c.stroke();c.restore();
      }c.restore();
    }
    const plaqueMap=painted(1024,352,(c,w,h)=>{
      const enamel=c.createLinearGradient(0,0,0,h);enamel.addColorStop(0,'#142d46');enamel.addColorStop(.5,'#205469');enamel.addColorStop(1,'#142f46');c.fillStyle=enamel;c.fillRect(0,0,w,h);border(c,w,h);
      c.strokeStyle='#b4e8df';c.fillStyle='#fbebcc';rosette(c,105,h/2,51);rosette(c,w-105,h/2,51);
      c.font='bold 219px "STKaiti","KaiTi","Kaiti SC","Noto Serif CJK SC","Songti SC","SimSun",serif';c.textBaseline='middle';c.textAlign='center';
      const grad=c.createLinearGradient(0,70,0,h-72);grad.addColorStop(0,'#e0fff4');grad.addColorStop(.5,'#ffffff');grad.addColorStop(1,'#a6dedf');
      c.fillStyle=grad;c.shadowColor='#102233';c.shadowOffsetY=7;c.shadowBlur=4;[...'南天门'].forEach((ch,i)=>c.fillText(ch,w*.5+(i-1)*231,183));
    });
    const friezeMap=painted(1024,160,(c,w,h)=>{
      const band=c.createLinearGradient(0,0,0,h);band.addColorStop(0,'#63828e');band.addColorStop(.47,'#95b4b5');band.addColorStop(1,'#466679');c.fillStyle=band;c.fillRect(0,0,w,h);border(c,w,h);
      c.strokeStyle='#e5f6ed';c.fillStyle='#e5f6ed';c.lineWidth=3;
      rosette(c,w/2,h/2,62);
      for(const s of [-1,1]){
        scrollwork(c,w/2+s*242,h/2,1.32);
        c.beginPath();c.arc(w/2+s*242,h/2,10,0,twoPI);c.fill();
        for(const dx of [-112,112]){c.beginPath();c.arc(w/2+s*242+dx,h/2,4,0,twoPI);c.fill();}
      }
    });
    function ornament(map, fallback) {
      return map?mat('#ffffff',{map,emissive:'#c3f5ff',emissiveMap:map,emissiveIntensity:.18,roughness:.34,side:T.DoubleSide}):fallback;
    }
    const plaqueMat=ornament(plaqueMap,nightBlue),friezeMat=ornament(friezeMap,blue);
    const stoneMap=painted(512,512,(c,w,h)=>{
      const image=c.createImageData(w,h);
      let seed=7231;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        const wave=Math.sin((x+y*1.5)*.032+Math.cos(y*.022+x*.03)*.83+Math.sin(x*.033)*1.4);
        const vein=9*Math.pow(Math.max(0,wave),68);
        const value=226+wave*5-vein+8*(seed/4294967296-.5);
        const i=(y*w+x)*4;image.data[i]=value-11;image.data[i+1]=value+4;image.data[i+2]=value+5;image.data[i+3]=255;
      }
      c.putImageData(image,0,0);
    });
    const paving=gem('#f3fcff',1,{map:stoneMap,roughness:.32,bumpMap:stoneMap,bumpScale:.016});
    paving.userData.jadeFloor=1;
    const pattern=painted(256,1024,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,w*.48,h);g.addColorStop(0,'#39617a');g.addColorStop(.28,'#4c98a3');g.addColorStop(.62,'#7fbdca');g.addColorStop(1,'#def6f5');c.fillStyle=g;c.fillRect(0,0,w,h);
      c.fillStyle='#fff1ce';c.strokeStyle='#edfff9';c.lineWidth=4;
      for(let j=0;j<2;j++){c.fillRect(j?(w-11):5,0,6,h);c.fillRect(j?(w-19):17,0,2,h);}
      for(const y of [214,524,834]){rosette(c,128,y,82);c.save();c.translate(128,y-150);c.rotate(PI/2);scrollwork(c,0,0,.58);c.restore();}
    });
    if(pattern)silk.map=pattern,silk.color.set('#f6fffd');
    // A continuous row of inscribed moon discs below the main canopy.
    const ceilingMap=painted(1024,256,(c,w,h)=>{
      c.fillStyle='#1e465c';c.fillRect(0,0,w,h);
      for(let j=0;j<4;j++){
        c.save();c.translate(256*j,0);
        c.fillStyle='#467e89';c.fillRect(10,10,236,236);border(c,256,256);
        c.strokeStyle='#b9eee4';c.fillStyle='#faedc5';c.lineWidth=3;rosette(c,128,128,79);
        c.beginPath();c.arc(128,128,85,0,twoPI);c.stroke();
        for(let i=0;i<8;i++){
          const a=PI*i/4;
          c.beginPath();c.arc(128+93*Math.cos(a),128+93*Math.sin(a),3,0,twoPI);c.fill();
        }
        c.restore();
      }
    });
    const ceiling=ornament(ceilingMap,blue);
    if(ceilingMap)ceiling.userData.mirrorPainting=.81;
    if(plaqueMap)plaqueMat.userData.mirrorPainting=1.23;
    // Pale brocade is only visible close to the lamp.
    const shadeMap=painted(1024,384,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#b17b40');g.addColorStop(.22,'#fad494');g.addColorStop(.41,'#fffee7');
      g.addColorStop(.61,'#fff5d6');g.addColorStop(.83,'#fac07c');g.addColorStop(1,'#ae7740');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      // Very fine woven ribs modulate the warm silk near the light source.
      c.fillStyle='rgba(129,74,31,.092)';
      for(let j=2;j<h;j+=5)c.fillRect(0,j,w,1.23);
      c.fillStyle='rgba(185,113,45,.093)';
      for(let j=2;j<w;j+=5)c.fillRect(j,0,1.2,h);
      c.strokeStyle='#835535';c.fillStyle='#a28548';c.lineWidth=3.6;
      for(let j=0;j<8;j++){
        c.save();c.translate(j*128,0);
        c.strokeRect(9,18,110,h-36);rosette(c,64,h*.5,46);
        for(const sign of [-1,1]){
          c.save();c.translate(64,h*.5);c.scale(1,sign);
          c.beginPath();c.moveTo(0,51);c.bezierCurveTo(34,80,31,114,0,155);
          c.bezierCurveTo(-31,114,-34,80,0,51);c.stroke();
          c.beginPath();c.arc(0,95,8,0,twoPI);c.fill();c.restore();
        }
        c.restore();
      }
    });
    if(shadeMap){paper.map=shadeMap;paper.emissiveMap=shadeMap;}
    // Paving inlays follow each sloped stone. No transparent decal planes overlap the deck.
    const processionalMap=painted(512,512,(c,w,h)=>{
      if(stoneMap)c.drawImage(stoneMap.image,0,0);
      c.strokeStyle='#83a5a5';c.fillStyle='#a58f65';c.lineWidth=4;
      for(const side of [-1,1]){
        c.save();c.translate(w/2,h/2);c.scale(1,side);c.strokeRect(-w/2,211,w,9);
        c.beginPath();c.moveTo(-w/2,186);
        c.bezierCurveTo(-152,211,-116,124,-29,174);c.bezierCurveTo(18,205,43,207,80,189);
        c.bezierCurveTo(141,162,203,186,w/2,186);c.stroke();c.restore();
      }
      rosette(c,w/2,h/2,69);
      c.lineWidth=2;c.beginPath();c.arc(w/2,h/2,82,0,twoPI);c.stroke();
      for(const s of [-1,1])scrollwork(c,w/2+s*167,h/2,.65);
    });
    const inlay=processionalMap?gem('#f2fdf8',.9,{map:processionalMap,roughness:.33}):paving.clone();
    inlay.userData.jadeFloor=1;
    // Most of the court is represented by instanced primitives. Bespoke contours
    // share indexed batches, so the number of roof ribs never multiplies draws.
    const cube=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,16);
    const oct=new T.CylinderGeometry(1,1,1,8),faceted=new T.CylinderGeometry(.37,1,1,8);
    const orb=new T.SphereGeometry(1,12,8), plane=new T.PlaneGeometry(1,1);
    const batches=new Map(),surfaces=new Map(),work=new T.Object3D();
    function inst(geo,m,x,y,z,w,h,d,rotation=0) {
      let set=batches.get(geo);if(!set){set=new Map();batches.set(geo,set);}
      if(!set.has(m))set.set(m,[]);
      work.position.set(x,y,z);work.scale.set(w,h,d);
      if(typeof rotation==='number')work.rotation.set(0,rotation,0);else work.quaternion.copy(rotation);
      work.updateMatrix();set.get(m).push(work.matrix.clone());
    }
    const box=(m,x,y,z,w,h,d,a)=>inst(cube,m,x,y,z,w,h,d,a);
    const post=(m,x,y,z,r,h,shape=cylinder)=>inst(shape,m,x,y,z,r,h,r);
    const tiny=new T.SphereGeometry(1,7,5);
    function ball(m,x,y,z,r,ratio=1){inst(r<.107?tiny:orb,m,x,y,z,r,r*ratio,r);}
    const up=V(0,1,0),q=new T.Quaternion();
    function rod(m,start,end,r,geometry=oct) {
      const a=V(...start),b=V(...end),span=b.clone().sub(a),length=span.length();if(length<1e-5)return;
      q.setFromUnitVectors(up,span.normalize());a.lerp(b,.5);inst(geometry,m,a.x,a.y,a.z,r,length,r,q);
    }
    function getBatch(m) {
      if(!surfaces.has(m))surfaces.set(m,{p:[],n:[],uv:[],i:[]});return surfaces.get(m);
    }
    function append(m,g) {
      const batch=getBatch(m),offset=batch.p.length/3;
      if(!g.attributes.normal)g.computeVertexNormals();
      batch.p.push(...g.attributes.position.array);batch.n.push(...g.attributes.normal.array);
      if(g.attributes.uv)batch.uv.push(...g.attributes.uv.array);else for(let i=0;i<g.attributes.position.count;i++)batch.uv.push(0,0);
      if(g.index){for(const j of g.index.array)batch.i.push(offset+j);}else for(let i=0;i<g.attributes.position.count;i++)batch.i.push(offset+i);
      g.dispose();
    }
    function path(m,points,r,segments=12,sides=5) {
      const pts=points.map(p=>V(...p));const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),segments,r,sides,false);append(m,g);
    }
    // A section is a rounded rectangle with independent width, height and
    // lift. Keep its tangent analytic along the four flats, where averaging
    // normals from the corners would make the entire board appear inflated.
    function moulding(m,sections,frame,divisions=2){
      const g=getBatch(m),stride=4*(divisions+1),first=g.p.length/3;
      const rings=sections.map(([z,x,y,r,lift=0])=>{
        const ring=[];
        for(let k=0;k<4;k++)for(let j=0;j<=divisions;j++){
          const a=PI*.5*(k+j/divisions),c=Math.cos(a),s=Math.sin(a);
          const px=(k===0||k===3?1:-1)*(x-r)+r*c;
          const py=(k<2?1:-1)*(y-r)+r*s+lift;
          const p=V(...frame(px,py,z));
          ring.push([p,V(...frame(px-s,py+c,z)).sub(p)]);
        }
        return ring;
      });
      const end=rings.length-1;
      for(let j=0;j<=end;j++)for(let i=0;i<stride;i++){
        const [p,tangent]=rings[j][i],next=rings[Math.min(end,j+1)][i][0],prev=rings[Math.max(0,j-1)][i][0];
        const lengthwise=next.clone().sub(p).normalize().add(p.clone().sub(prev).normalize());
        const normal=tangent.cross(lengthwise).normalize();
        g.p.push(p.x,p.y,p.z);g.n.push(normal.x,normal.y,normal.z);g.uv.push(i/stride,j/end);
        if(j<end){
          const a=first+j*stride+i,b=first+j*stride+(i+1)%stride;
          g.i.push(a,b,a+stride,b,b+stride,a+stride);
        }
      }
      for(const j of [0,end]){
        const ring=rings[j],base=g.p.length/3;
        const n=ring[0][0].clone().sub(ring[stride/2][0])
          .cross(ring[stride/4][0].clone().sub(ring[3*stride/4][0])).normalize().multiplyScalar(j?1:-1);
        for(let i=0;i<stride;i++){
          const p=ring[i][0];g.p.push(p.x,p.y,p.z);g.n.push(n.x,n.y,n.z);g.uv.push(0,0);
          if(i>1)g.i.push(base,base+(j?i-1:i),base+(j?i:i-1));
        }
      }
    }
    function face(m,a,b,c,d,u=1,v=1){
      const batch=getBatch(m),k=batch.p.length/3;
      const normal=V(...b).sub(V(...a)).cross(V(...d).sub(V(...a))).normalize();
      batch.p.push(...a,...b,...c,...d);for(let i=0;i<4;i++)batch.n.push(normal.x,normal.y,normal.z);
      batch.uv.push(0,0,u,0,u,v,0,v);batch.i.push(k,k+1,k+2,k,k+2,k+3);
    }
    function finish() {
      function add(mesh,m){mesh.castShadow=m!==paper&&m!==plaqueMat&&m!==friezeMat;mesh.receiveShadow=true;group.add(mesh);}
      for(const [g,set] of batches)for(const [m,matrices] of set){
        const mesh=new T.InstancedMesh(g,m,matrices.length);matrices.forEach((mx,i)=>mesh.setMatrixAt(i,mx));mesh.computeBoundingSphere();add(mesh,m);
        mesh.userData.fixedArchitecture=true;
      }
      for(const [m,b] of surfaces){
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.i);g.computeBoundingSphere();
        const mesh=new T.Mesh(g,m);
        mesh.userData.soffitMirror=m===soffit&&!!m.map;
        mesh.userData.roofMirror=m===gateTiles;
        add(mesh,m);
      }
      batches.clear();surfaces.clear();
    }
    function solid(x,y,z,w,h,d){
      if(world.solids)world.solids.push({min:V(x-w*.5,y-h*.5,z-d*.5),max:V(x+w*.5,y+h*.5,z+d*.5)});
    }
    // Share normals across a single carving but keep the seams between leaves.
    function relief(m,across,rows,point,flip=false){
      const p=[],idx=[];
      for(let j=0;j<=rows;j++)for(let i=0;i<=across;i++){
        const a=p.length/3,b=a+across+1;
        p.push(...point(i*2/across-1,j/rows));
        if(i===across||j===rows)continue;
        if(flip)idx.push(a,b,a+1,b,b+1,a+1);
        else idx.push(a,a+1,b,b,a+1,b+1);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);append(m,g);
    }
    // Radial low relief, individually curved petals rise from a foot or fall from a capital.
    function collar(cx,y,cz,r,h,count,angle){
      for(let petal=0;petal<count;petal++){
        const a=angle+twoPI*petal/count;
        const point=(u,t)=>{
          const bulge=Math.sin(PI*Math.pow(t,.76));
          const theta=a+u*(.07+.93*Math.pow(Math.max(0,bulge),.62))*PI/count;
          // Return both shoulders to the shaft. The petal has a rolled lip
          // but no open edge when seen from the low side of the bridge.
          const rr=r*(.993+(.104*(1-t)+(.28-.12*t)*bulge)*(1-u*u)-.04*bulge*Math.abs(u));
          return [cx+Math.sin(theta)*rr,y+h*t,cz+Math.cos(theta)*rr];
        };
        const nearFoot=h>0&&r>.5;
        relief(alabaster,nearFoot?6:4,nearFoot?9:7,point,h<0);
        // Taper the gilt inlay into the shoulder of each upright lotus leaf.
        relief(gilt,2,6,(u,t)=>{
          const arch=Math.sin(PI*t),lift=r*(.055*(1-u*u)*arch-.004);
          const p=point(u*(.01+.205*arch*(.6+t)),.33+.49*t);
          return [p[0]+lift*Math.sin(a),p[1],p[2]+lift*Math.cos(a)];
        },h<0);
      }
    }
    // A tiny jade pendant, terminated in translucent drops, hangs from each flying eave.
    function chime(x,y,z,size){
      const p=(h)=>y-h*size;
      post(gilt,x,p(.16),z,.018*size,.33*size,oct);
      const disc=new T.TorusGeometry(.16*size,.033*size,6,22);
      disc.translate(x,p(.475),z);append(mineral,disc);
      ball(pearl,x,p(.475),z,.077*size,1.13);
      post(gilt,x,p(.685),z,.028*size,.105*size,oct);
      lampPart(alabaster,turnProfile([[.018,-.906],[.107,-.902],[.111,-.882],[.079,-.863],
        [.065,-.812],[.061,-.762],[.046,-.729],[.017,-.718]],14),x,y,z,size);
      beadwork(gilt,x,p(.895),z,.119,.012,size);
      post(gilt,x,p(.986),z,.012*size,.18*size,oct);
      ball(pearl,x,p(1.136),z,.045*size,1.82);
    }
    const glowCentres=[],flags=[],pendants=[];
    // A thin hoop, the enamel collar and the folded silk are different cuts.
    // Angles match the eight silk panels. The embossed cap rises at each rib.
    const turnProfile=(pairs,n=24)=>new T.LatheGeometry(pairs.map(p=>new T.Vector2(...p)),n);
    // Lathed geometry has distinct UV vertices either side of its seam.
    // Match their normals again after adding the flutes and curling the leaf.
    function easeSeam(g){
      g.computeVertexNormals();
      const n=g.attributes.normal,stride=g.parameters.points.length,delta=n.count-stride;
      for(let i=0;i<stride;i++){
        const a=V().fromBufferAttribute(n,i).add(V().fromBufferAttribute(n,i+delta)).normalize();
        n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(i+delta,a.x,a.y,a.z);
      }
    }
    const lampSilk=turnProfile([[.237,-.369],[.265,-.307],[.285,-.208],[.296,0],[.285,.208],[.265,.307],[.237,.369]],32);
    for(let i=0;i<lampSilk.attributes.position.count;i++){
      const y=lampSilk.attributes.position.getY(i);
      lampSilk.attributes.uv.setY(i,y/.738+.5);
    }
    const canopy=turnProfile([[.08,.427],[.226,.423],[.379,.442],[.457,.469],[.458,.491],[.405,.488],[.309,.501],[.194,.539],[.131,.594],[.071,.668],[.018,.684]],32);
    {
      const pos=canopy.attributes.position;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z);
        const flute=Math.cos(8*Math.atan2(x,z))*Math.pow(r/.46,2);
        pos.setXYZ(i,x*(1+.048*flute),pos.getY(i)+.026*flute,z*(1+.048*flute));
      }
      easeSeam(canopy);
    }
    function lampPart(m,shape,x,y,z,s){
      const g=shape.clone();g.scale(s,s,s);g.translate(x,y,z);append(m,g);
    }
    // Rounded fillets meet at the inside of the wall, hiding the seam.
    function beadwork(m,x,y,z,r,w,s){
      const g=turnProfile([[r-.058,-w],[r-.026,-w],[r,-.58*w],[r,.43*w],[r-.021,w],[r-.058,w]],18);
      g.scale(s,s,s);g.translate(x,y,z);append(m,g);
    }
    function luminaire(x,y,z,s=1,hanging=false){
      lampPart(paper,lampSilk,x,y,z,s);
      lampPart(recess,canopy,x,y,z,s);
      for(const hand of [-1,1]){
        beadwork(blue,x,y+hand*.391*s,z,.296,.042,s);
        beadwork(gilt,x,y+hand*.345*s,z,.277,.013,s);
        beadwork(gilt,x,y+hand*.432*s,z,.315,.018,s);
      }
      lampPart(mineral,turnProfile([[.01,-.522],[.112,-.502],[.176,-.469],[.263,-.448],[.285,-.409],[.209,-.398]]),x,y,z,s);
      const trimPath=[];
      for(let i=0;i<=32;i++){
        const t=i*PI/16,f=Math.cos(8*t);
        trimPath.push([x+(.457+.021*f)*Math.sin(t)*s,y+(.48+.026*f)*s,z+(.457+.021*f)*Math.cos(t)*s]);
      }
      path(gilt,trimPath,.014*s,32,4);
      for(let i=0;i<8;i++){
        const a=i*PI/4,pt=(r,h)=>[x+Math.sin(a)*r*s,y+h*s,z+Math.cos(a)*r*s];
        path(gilt,[[.258,-.349],[.288,-.211],[.30,0],[.288,.211],[.258,.349]].map(p=>pt(...p)),.0105*s,5,4);
        path(mineral,[[.064,.669],[.177,.565],[.318,.523],[.414,.519],[.47,.508]].map(p=>pt(...p)),.015*s,5,4);
        ball(pearl,...pt(.469,.484),.022*s,1.52);
        if(hanging&&i%2===1)pendants.push([...pt(.276,-.435),s*.61,a]);
      }
      beadwork(gilt,x,y+.652*s,z,.118,.02,s);
      ball(gilt,x,y+.716*s,z,.066*s,1.49);
      if(hanging){
        beadwork(gilt,x,y-.51*s,z,.102,.018,s);
        pendants.push([x,y-.518*s,z,s*1.12,0]);
      }
      glowCentres.push([x,y,z,s]);
    }
    // Three colours of silk share one small mesh. Each pendant sways from
    // its knot rather than translating in the wind, including the jade bead.
    function makeTassels(){
      const p=[],col=[],idx=[];
      function piece(g,tone){
        const src=g.attributes.position.array,offset=p.length/3,c=new T.Color(tone);
        p.push(...src);
        for(let i=0;i<src.length;i+=3)col.push(c.r,c.g,c.b);
        for(const i of g.index.array)idx.push(i+offset);
        g.dispose();
      }
      piece(turnProfile([[.007,-.28],[.007,.011]],6),'#a97438');
      piece(turnProfile([[.01,-.26],[.029,-.23],[.036,-.188],[.021,-.168],[.023,-.135],[.006,-.125]],10),'#68c4ba');
      piece(turnProfile([[.016,-.304],[.033,-.29],[.033,-.25],[.011,-.24]],10),'#f5d590');
      const loop=new T.TorusGeometry(.047,.008,4,12);
      loop.translate(0,-.079,0);piece(loop,'#ecc488');
      for(let i=0;i<7;i++){
        const a=i*twoPI/7,h=.35+.032*Math.cos(a*3);
        const strand=new T.CylinderGeometry(.011,.014,h,3,2,true);
        strand.translate(.034*Math.sin(a),-.284-h*.5,.034*Math.cos(a));
        const pos=strand.attributes.position;
        for(let k=0;k<pos.count;k++){
          const t=(-.284-pos.getY(k))/h;
          pos.setX(k,pos.getX(k)+Math.sin(a)*.04*(t*t-.32));
          pos.setZ(k,pos.getZ(k)+Math.cos(a)*.04*(t*t-.32));
        }
        piece(strand,['#d6edd9','#9dcac9','#d5ac65'][i%3]);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(col,3));
      g.setIndex(idx);g.computeVertexNormals();
      const m=mat('#fff7dc',{vertexColors:true,roughness:.47,emissive:'#815e36',emissiveIntensity:.15});
      const mesh=new T.InstancedMesh(g,m,pendants.length);
      mesh.name='宫灯 · 绕珠流苏';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.receiveShadow=true;group.add(mesh);
      const rig=new T.Object3D();
      function sway(t){
        pendants.forEach(([x,y,z,s,a],i)=>{
          const u=t*1.57+x*.55+z*.36;
          const breeze=.88*Math.sin(u)+.39*Math.cos(.71*u+1.1)+.2*Math.sin(t*3.15+a);
          rig.position.set(x,y,z);rig.scale.setScalar(s);
          rig.rotation.set(.066*Math.cos(u),a+.16*Math.sin(.63*u),.123*breeze+.067,'ZXY');
          rig.updateMatrix();mesh.setMatrixAt(i,rig.matrix);
        });
        mesh.instanceMatrix.needsUpdate=true;
      }
      sway(0);mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.38;
      return sway;
    }
    function pillar(x,base,top,r){
      const h=top-base,z=22;
      // Turn each bead on the same lathe as the shaft. Outer edges have a short,
      // rounded shoulder and a shadow line where two pieces of jade meet.
      function turn(m,profile,steps=48){
        const g=new T.LatheGeometry(profile.map(([radius,rise])=>new T.Vector2(radius,base+rise)),steps);
        g.translate(x,0,z);append(m,g);
      }
      function bead(m,dy,scale,height){
        const rr=r*scale,t=height*.5,bevel=Math.min(.043,t*.72,rr-r*.977);
        turn(m,[[r*.97,dy-t],[rr-bevel,dy-t],[rr,dy-t+bevel],[rr,dy+t-bevel],[rr-bevel,dy+t],[r*.97,dy+t]]);
      }
      turn(ivory,[[r,0],[r,1.06],[r,2.85],[r,h-2.11],[r,h]],64);
      solid(x,base+h*.5,z,r*2,h,r*2);
      collar(x,base+1.26,z,r,1.048,12,0);
      collar(x,top-.93,z,r,-1.1,12,PI/12);
      // Lay out the relief on a cylinder in unwrapped coordinates. A rolled
      // shoulder on the broader strokes catches grazing light from the bridge.
      function cloud(m,theta,origin,sy,shape,width,steps){
        const curve=new T.CatmullRomCurve3(shape.map(([u,v])=>V(u,v,0)));
        const batch=getBatch(m),half=r>.5&&width>.06?2:1,stride=2*half+1;
        for(let j=0;j<=steps;j++){
          const t=j/steps,p=curve.getPoint(t),dir=curve.getTangent(t);
          const size=width*Math.pow(Math.sin(PI*t),.67)*(1-.37*t*t)+.001;
          const index=batch.p.length/3;
          for(let i=-half;i<=half;i++){
            const u=i/half,a=theta+p.x-u*size*dir.y;
            const lift=(1-u*u)*size*.65-.006*u*u;
            const radius=r*(1+lift);
            const yy=origin+sy*r*(p.y+u*size*dir.x);
            const sine=Math.sin(a),cosine=Math.cos(a);
            batch.p.push(x+sine*radius,yy,z+cosine*radius);
            const n=V(sine-1.28*u*dir.y*cosine,sy*1.28*u*dir.x,cosine+1.28*u*dir.y*sine).normalize();
            batch.n.push(n.x,n.y,n.z);batch.uv.push(t,u*.5+.5);
          }
          if(j)for(let i=0;i<stride-1;i++){
            const k=index+i,b=k-stride;
            if(sy>0)batch.i.push(b,k,k+1,b,k+1,b+1);
            else batch.i.push(b,k+1,k,b,b+1,k+1);
          }
        }
      }
      const tail=[[-.93,.23],[-.54,.37],[.22,.47],[.57,.75],[.53,1.13],[.04,1.38],[-.31,1.27],[-.33,1.04],[-.09,.94],[.07,1.12],[-.06,1.16]];
      const hook=[[-.83,.49],[-.4,.65],[-.02,.68],[.28,.89],[.17,1.09]];
      const wisp=[[.87,.53],[.76,1.19],[.27,1.57],[-.28,1.67],[-.51,1.98],[-.4,2.22],[-.09,2.17],[-.11,2.02],[-.22,2.04]];
      for(let ring=0;ring<2;ring++){
        const dy=2.55+(h-4.94)*ring,sy=ring?-1:1;
        bead(mineral,dy,1.021,.39);
        for(const k of [-1,1])bead(gilt,dy+k*.216,1.045,.036);
        const pts=[],steps=r>.5?144:96;
        for(let j=0;j<=steps;j++){
          const a=twoPI*j/steps;
          pts.push([x+Math.sin(a)*r*1.026,base+dy+.116*Math.cos(a*8),z+Math.cos(a)*r*1.026]);
        }
        path(silver,pts,.019,steps,4);
        for(let j=0;j<3;j++){
          const a=twoPI*j/3+ring*PI/3+(x>0?-.38:.38),y=base+dy+sy*.207;
          cloud(alabaster,a,y,sy,tail,.129,40);
          cloud(mineral,a,y,sy,hook,.042,24);
          cloud(silver,a,y,sy,wisp,.045,38);
          // Match the taper of the main cloud with a finer trail that
          // reaches up the post. The high point is set off with an inset.
          if(r>.5){
            cloud(alabaster,a,y,sy,[[.92,1.11],[.61,1.63],[.22,1.93],[.06,2.35],[-.31,2.62],[-.76,2.69],[-.99,3.01],[-.92,3.42],[-.64,3.59],[-.39,3.48],[-.42,3.21],[-.55,3.18]],.087,38);
            cloud(mineral,a,y,sy,[[.12,2.25],[.24,2.53],[.49,2.67],[.75,2.67],[.9,2.84],[.8,2.98],[.68,2.98],[.66,2.91]],.041,22);
            cloud(gilt,a,y,sy,[[.85,.41],[.81,.7],[.74,.94],[.63,1.07]],.023,9);
            const hole=a-.61,py=y+sy*3.34*r;
            ball(gilt,x+Math.sin(hole)*r,py,z+Math.cos(hole)*r,.058,1.34);
            ball(mineral,x+Math.sin(hole)*(r+.029),py,z+Math.cos(hole)*(r+.029),.042,1.26);
          }
        }
      }
      bead(limestone,.2,2.04,.476);
      bead(gilt,.354,2.052,.028);
      for(const [dy,scale,height,m] of [[.48,1.96,.17,alabaster],[.69,1.59,.24,limestone],[.86,1.8,.14,alabaster],[1.05,1.26,.26,recess],[1.23,1.38,.105,gilt],[1.4,1.05,.074,gilt],[h-.89,1.055,.11,gilt],[h-.64,1.1,.23,blue],[h-.51,1.23,.11,gilt],[h-.29,1.41,.34,recess]])bead(m,dy,scale,height);
      // Transition from the stepped foot to the shaft on a continuous
      // ogee. The scallops are cut into the shoulder, not separate rings.
      const waist=[[1.77,.52],[1.79,.564],[1.78,.59],[1.7,.62],[1.64,.654],[1.616,.69],[1.647,.732],[1.72,.763],[1.774,.803],[1.71,.86]];
      turn(ivory,waist.map(([k,y])=>[k*r,y]));
      turn(alabaster,[[1.678,.898],[1.683,.927],[1.659,.954],[1.587,.988],[1.472,1.027],[1.391,1.073],[1.353,1.126],[1.342,1.184],[1.283,1.21]].map(([k,y])=>[k*r,y]));
      for(let j=0;j<16;j++){
        const a=j*PI/8;
        relief(ivory,4,5,(u,t)=>{
          const p=a+u*(.119+.06*Math.cos(PI*t*.72)),k=Math.sin(PI*t);
          const rr=r*(1.699-.371*t-.073*k+.143*(1-u*u)*k);
          return [x+rr*Math.sin(p),base+.918+.252*t,z+rr*Math.cos(p)];
        });
      }
      for(let i=0;i<8;i++){
        const a=i*PI/4,px=x+Math.cos(a)*r*1.021,pz=z+Math.sin(a)*r*1.021;
        ball(pearl,px,base+2.56,pz,.054,1.28);
      }
    }
    function bracket(x,y,z,w) {
      // Three cantilevered courses. The middle block reaches under the eave,
      // so its forked white arms and the inlaid ends are visible from below.
      const block=(m,a,b,c,s,h,d)=>{
        // The exposed dou blocks flare under the arm and return at the lip.
        if(!c||h<.08)return box(m,x+w*a,y+w*b,z+w*c,w*s,w*h,w*d);
        const r=Math.min(s,d)*.159;
        moulding(m,[[-.5*h,.39*s,.39*d,.79*r],[-.29*h,.427*s,.427*d,.88*r],
          [.095*h,.496*s,.496*d,r],[.359*h,.5*s,.5*d,r],[.5*h,.47*s,.47*d,.9*r]],
          (u,v,t)=>[x+w*(a+u),y+w*(b+t),z+w*(c-v)]);
      };
      block(ivory,0,.06,0,.65,.32,1.29);
      block(gilt,0,.18,0,.78,.047,1.46);
      block(recess,0,.29,0,1.64,.19,.83);
      block(mineral,0,.41,0,1.83,.076,.94);
      block(ivory,0,.36,0,.28,.26,2.28);
      for(const sign of [-1,1]){
        block(mineral,sign*.66,.53,0,.39,.23,.91);
        block(gilt,sign*.66,.66,0,.49,.051,1.08);
        block(mineral,sign*.66,.74,0,.26,.15,2.26);
        block(mineral,0,.54,sign*1.15,.48,.19,.42);
        block(gilt,0,.62,sign*1.16,.56,.049,.49);
        moulding(ivory,[[.95,.31,.053,.026],[1.02,.345,.07,.036],[1.49,.345,.07,.036],[1.56,.313,.06,.029],[1.57,.296,.043,.024]],
          (u,v,t)=>[x+sign*w*u,y+w*(v+.71),z+sign*t*w],1);
        block(gilt,0,.47,sign*1.327,.39,.044,.089);
        const origin=[x,y,z],fit=shape=>shape.map(p=>p.map(a=>a*w));
        plume(alabaster,origin,[0,sign],fit([[.48,.056,0],[.88,.089,.1],[1.23,.27,.096],
          [1.47,.38,.083],[1.562,.229,.069],[1.433,.151,.039],[1.391,.231,0]]),15);
        for(const hand of [-1,1]){
          plume(mineral,[x,y,z+sign*w*1.064],[hand,0],fit([[.011,.31,0],[.27,.364,.082],
            [.48,.499,.065],[.688,.579,.069],[.78,.464,.042],[.663,.416,0]]),12);
          block(gilt,hand*.665,.56,sign*1.081,.178,.039,.17);
          block(ivory,hand*.665,.634,sign*1.081,.211,.117,.205);
        }
      }
      block(blue,0,.81,0,1.97,.16,.83);
    }
    // Celestial ceiling lacquer, seen in the recess of the eaves. The bands
    // are mapped in roof coordinates; they follow each flared corner.
    const soffit=ornament(painted(1024,256,(c,w,h)=>{
      const gradient=c.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,'#1e394c');gradient.addColorStop(.62,'#295367');
      gradient.addColorStop(.77,'#356978');gradient.addColorStop(1,'#143444');
      c.fillStyle=gradient;c.fillRect(0,0,w,h);
      c.fillStyle='#78b6b1';
      for(const j of [39,135,149,209,225,244])c.fillRect(0,j,w,2);
      c.fillStyle='#d6c79f';
      for(const j of [144,218])c.fillRect(0,j,w,2);
      for(let j=0;j<8;j++){
        const u=64+j*128;
        c.strokeStyle='#95cabc';c.lineWidth=2;
        rosette(c,u,180,21);
        c.save();c.globalAlpha=.7;
        for(const s of [-1,1])scrollwork(c,u+s*33,179,.157);
        c.restore();
      }
    }),nightBlue);
    // Glazed end tiles sit proud of the fascia. One shared radial stamp
    // gives each small roundel a beaded gilt edge and a lotus.
    const seal=ornament(painted(192,192,(c,w,h)=>{
      const gradient=c.createRadialGradient(94,88,2,96,96,95);
      gradient.addColorStop(0,'#b2dfce');gradient.addColorStop(.7,'#518f93');
      gradient.addColorStop(.78,'#285462');gradient.addColorStop(.84,'#d5b980');
      gradient.addColorStop(.91,'#fff3cd');gradient.addColorStop(1,'#ad8d5b');
      c.fillStyle=gradient;c.fillRect(0,0,w,h);c.fillStyle='#ffedbe';
      c.strokeStyle='#f0f8e7';c.lineWidth=4;rosette(c,96,96,73);
    }),mineral);
    const tileRim=new T.CylinderGeometry(1,.919,1,12,1,true);
    const roundel=new T.CircleGeometry(1,18);
    // Plumes and cloud brackets have a lenticular section that rolls down
    // to one point at either end. Work in a local upright plane at each hip.
    // A strand of gold follows both faces of the changing section.
    function plume(m,origin,azimuth,shape,steps,inlaid=false){
      const [x,y,z]=origin,[dx,dz]=azimuth;
      const guide=cloudCurve(shape),n=inlaid?8:6,points=[],idx=[],thread=[];
      const at=(u,v,h)=>[x+dx*u-dz*h,y+v,z+dz*u+dx*h];
      for(let j=0;j<=steps;j++){
        const t=j/steps,p=guide.getPoint(t),d=guide.getTangent(t);
        const r=p.z/Math.hypot(d.x,d.y),k=points.length/3;
        if(j===0||j===steps)points.push(...at(p.x,p.y,0));
        else for(let i=0;i<n;i++){
          const a=twoPI*i/n,b=r*Math.cos(a);
          points.push(...at(p.x-d.y*b,p.y+d.x*b,.73*p.z*Math.sin(a)));
        }
        if(j)for(let i=0;i<n;i++){
          const a=k+i,b=k+(i+1)%n;
          if(j===1)idx.push(0,b,a);
          else if(j===steps)idx.push(a-n,b-n,k);
          else idx.push(a-n,b-n,a,b-n,b,a);
        }
        if(inlaid)thread.push([p,d,r]);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);append(m,g);
      if(inlaid)for(const s of [-1,1]){
        relief(gilt,2,steps-2,(u,f)=>{
          const [p,d,r]=thread[1+Math.round(f*(steps-2))];
          const b=r*u*.163;
          return at(p.x-d.y*b,p.y+d.x*b,s*p.z*(.824-.177*u*u));
        },s>0);
      }
    }
    // A pierced jade disc on a pair of upward-folded cloud scrolls.
    function roofDisc(x,y,z,size) {
      const local=(a,b,c=0)=>[x+a*size,y+b*size,z+c*size];
      const arc=(m,r,tube,thick=1)=>{
        const g=new T.TorusGeometry(r*size,tube*size,7,40);
        g.scale(1,1,thick);g.translate(...local(0,.86));
        append(m,g);
      };
      arc(alabaster,.57,.089,1.14);arc(gilt,.683,.023);
      arc(blue,.457,.041);arc(gilt,.397,.014);
      const moon=new T.SphereGeometry(.267*size,22,12);
      moon.translate(...local(0,.86));append(pearl,moon);
      const rays=12;
      for(let i=0;i<rays;i++){
        const a=twoPI*i/rays;
        ball(gilt,...local(.69*Math.cos(a),.86+.69*Math.sin(a)),.041*size,1);
      }
      for(const side of [-1,1]){
        const scroll=(m,shape)=>plume(m,[x,y,z],[side,0],shape.map(p=>p.map(a=>a*size)),30,true);
        scroll(alabaster,[[.11,.2,0],[.64,.18,.163],[1.4,.61,.127],[2.03,.39,.119],
          [2.73,.38,.125],[3.07,.59,.082],[3.3,.91,0]]);
        scroll(mineral,[[.54,.29,0],[.94,.62,.115],[1.15,.93,.081],[1.63,1.08,.088],
          [1.95,.78,.071],[1.54,.62,.042],[1.55,.83,0]]);
        for(const [a,b,c] of [[1.13,1.14,.091],[2.13,.76,.057],[2.57,.78,.043]])ball(gilt,...local(side*a,b),size*c,1.19);
        rod(mineral,local(side*.38,.22),local(side*.81,.22),.13*size,cylinder);
      }
      post(blue,x,y+.12*size,z,.48*size,.24*size,oct);
    }
    function tiledCanopy(cx,y,half,depth,h,fine) {
      world.eaveShelters.push([cx,y,22,half,depth,.16]);
      // Four curved, connected facets. Each hip springs into a gilded ridge.
      const ridge=half-depth*.97, curve=(t,v)=>y+h*(1-v)**2.1+depth*(.13*v**5+.35*Math.abs(t)**4*v**3+.036*t*t);
      for(const side of [-1,1]){
        const panel=(t,v,hip=false)=>{
          const x=hip?side*(ridge+v*(half-ridge)):t*(ridge+v*(half-ridge)),z=hip?t*v*depth:side*v*depth;
          const yy=curve(hip?1:t,v)-(hip?depth*.28*(1-t*t)*v**3:0);
          return [cx+x,yy,22+z];
        };
        for(const hip of [false,true]){
          const nx=hip?10:24,ny=7,points=[],uv=[],idx=[];
          for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
            // The triangular hip starts at one shared ridge vertex, not a row of coincident corners.
            if(hip&&j===0){
              if(i===0){points.push(...panel(0,0,true));uv.push(.5,0);}
              if(i<nx){if(side===1)idx.push(0,i+2,i+1);else idx.push(0,i+1,i+2);}
              continue;
            }
            const t=2*i/nx-1,v=j/ny;points.push(...panel(t,v,hip));uv.push(i/nx,v);
            if(i<nx&&j<ny){const k=i+j*(nx+1)-(hip?nx:0);if((side===1)!==hip)idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);else idx.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);}
          }
          // Keep zero at the turned eave, as on the other halls.
          for(let j=1;j<uv.length;j+=2)uv[j]=1-uv[j];
          const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
          const underside=g.clone();underside.translate(0,-.18,0);const indices=underside.index.array;for(let i=0;i<indices.length;i+=3){const ii=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=ii;}underside.computeVertexNormals();append(soffit,underside);
          // Match a full glaze repeat to each rib. The soffit keeps its single painted panel.
          const count=hip?12:(fine?52:30);
          const tex=g.attributes.uv;
          for(let j=0;j<tex.count;j++)tex.setX(j,tex.getX(j)*count);
          append(gateTiles,g);
          for(let i=1;i<count;i++){
            const t=i/count*2-1,pts=[];
            for(let j=0;j<=6;j++){const v=.01+.99*j/6;const p=panel(t,v,hip);p[1]+=.032;pts.push(p);}
            path(mineral,pts,.051,7,5);
            const end=pts.at(-1),rx=hip?side:0,rz=hip?0:side;
            const radius=fine?.104:.089;
            inst(roundel,seal,end[0]+rx*.119,end[1]-.11,end[2]+rz*.119,radius,radius,1,
              hip?side*PI/2:side>0?0:PI);
            rod(gilt,[end[0],end[1]-.11,end[2]],[end[0]+rx*.115,end[1]-.11,end[2]+rz*.115],radius*.97,tileRim);
            // Curved, tapering eaves each have their own set of exposed rafters.
            // Their inner ends tuck behind the support course and the outer ends
            // terminate just shy of the copper drip rail.
            const timber=[];
            for(let j=0;j<=4;j++){
              const [px,py,pz]=panel(t,.47+j*.13,hip);
              timber.push([px,py-.218,pz]);
            }
            path(i%4===0?mineral:ivory,timber,fine?.056:.048,fine?7:4,6);
          }
          const lip=Array.from({length:21},(_,i)=>panel(i/10-1,1,hip));
          path(gilt,lip,.088,25,6);path(recess,lip.map(([x,y,z])=>[x,y-.126,z]),.099,25,6);
          path(gilt,lip.map(([x,y,z])=>[x,y-.224,z]),.042,25,5);
        }
        for(const sg of [-1,1]){
          const ridgePath=Array.from({length:9},(_,i)=>{const a=panel(sg,i/8);a[1]+=.121;return a;});
          path(gilt,ridgePath,.105,21,8);
          const [px,py,pz]=ridgePath.at(-1);
          const sweep=[sg*Math.SQRT1_2,side*Math.SQRT1_2];
          const quill=(m,shape,steps,thread)=>plume(m,[px,py,pz],sweep,shape,steps,thread);
          quill(alabaster,[[-.47,-.34,0],[-.18,-.169,.12],[.074,.015,.142],
            [.308,.326,.105],[.263,.641,.064],[.369,.914,0]],23,true);
          quill(gilt,[[-.18,-.12,0],[.032,.069,.071],[.016,.264,.048],[-.126,.318,.037],
            [-.211,.212,.032],[-.103,.164,.022],[-.094,.231,0]],16,false);
          chime(px,py-.25,pz,fine?1.14:.81);
          for(let k=0;k<3;k++){
            const p=ridgePath[5+k],lift=.224+.053*k;
            plume(ivory,p,sweep,[[-.12,-.037,0],[-.06,.105,.094],[.055,.164,.062],[.091,lift,0]],8);
          }
        }
      }
      const ridgeY=y+h+.14;
      path(gilt,Array.from({length:11},(_,i)=>[cx+(i/5-1)*ridge,ridgeY+(i/5-1)**2*.21,22]),.112,20,7);
      for(const s of [-1,1]) {
        const x=cx+s*ridge;
        plume(alabaster,[x,ridgeY,22],[s,0],[[-.61,.127,0],[-.12,.235,.147],[.25,.49,.146],
          [.492,.9,.109],[.44,1.147,.083],[.211,1.185,.073],[.082,.99,.051],[.223,.911,0]],27,true);
        plume(gilt,[x,ridgeY,22],[s,0],[[.238,.437,0],[.071,.682,.088],[-.19,.771,.058],
          [-.296,.599,.049],[-.163,.507,.04],[-.097,.62,0]],17);
        plume(ivory,[x,ridgeY,22],[s,0],[[-.958,.14,0],[-.645,.258,.083],[-.448,.479,.056],[-.481,.688,0]],12);
        ball(mineral,x,ridgeY+.406,22,.13,1.18);
      }
      if(y>23)roofDisc(cx,ridgeY,22,.743);
      else{
        post(recess,cx,ridgeY+.1,22,.3,.2,oct);post(gilt,cx,ridgeY+.34,22,.21,.38,faceted);
        ball(pearl,cx,ridgeY+.61,22,.169,1.26);post(gilt,cx,ridgeY+.92,22,.069,.47,faceted);
      }
    }
    function coffer(kind){
      return ornament(painted(512,512,(c,w,h)=>{
        const sun=kind==='sun',moon=kind==='moon';
        const enamel=c.createRadialGradient(256,256,0,256,256,336);
        enamel.addColorStop(0,sun?'#527b89':'#28576e');
        enamel.addColorStop(.51,'#255469');enamel.addColorStop(.6,'#487d83');
        enamel.addColorStop(.68,'#40747a');enamel.addColorStop(1,'#173844');
        c.fillStyle=enamel;c.fillRect(0,0,w,h);border(c,w,h);
        c.translate(256,256);
        const disc=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,twoPI);};
        c.fillStyle='#fcebb8';c.lineWidth=3;
        for(const r of [157,165,197,204]){
          c.strokeStyle=r===197?'#e1ca9c':'#96c7bf';disc(0,0,r);c.stroke();
        }
        for(let i=0;i<4;i++){
          c.rotate(PI/2);c.strokeStyle='#add4c4';
          rosette(c,166,166,52);
          c.save();c.translate(0,-218);c.scale(.62,.38);scrollwork(c,0,0,1);c.restore();
        }
        for(let i=0;i<32;i++){
          c.rotate(PI/16);disc(0,181,i%4===0?6.6:3.8);c.fill();
        }
        c.strokeStyle='#f3deae';
        if(sun){
          for(let i=0;i<24;i++){
            c.rotate(PI/12);c.beginPath();c.moveTo(-6,-74);
            c.quadraticCurveTo(15,-98,0,i%2?-126:-148);
            c.quadraticCurveTo(23,-102,8,-74);c.closePath();c.fill();
          }
          disc(0,0,67);c.stroke();disc(0,0,59);c.fill();
        }else if(moon){
          c.beginPath();c.arc(0,0,99,-1.15,1.15,true);
          c.bezierCurveTo(-56,69,-56,-69,40.44,-90.37);c.closePath();c.fill();
          c.strokeStyle='#a4d5d2';
          const stars=[[28,-30],[70,-69],[106,-44],[97,5],[54,42],[61,81],[104,96]];
          c.beginPath();for(const [x,y] of stars)c.lineTo(x,y);c.stroke();
          for(const [x,y] of stars){disc(x,y,6);c.fill();}
        }else{
          c.strokeStyle='#c2e8de';rosette(c,0,0,152);
          c.strokeStyle='#ecd7ab';c.rotate(PI/12);rosette(c,0,0,97);
        }
      }),recess);
    }
    const sunburst=coffer('sun'),crescent=coffer('moon'),lotus=coffer('lotus');
    // A low repoussé relief follows the painted motif. The highlights travel
    // along these raised ribs as the viewer passes under the lintel.
    function ribbedMedallion(x,base,kind){
      if(kind==='moon'){
        // Follow both boundaries of the painted crescent. Keep the points
        // below the paint so they taper smoothly back into the coffer.
        relief(gilt,4,18,(u,t)=>{
          const a=-1.15-t*(twoPI-2.3),b=1-t,w=(u+1)*.5;
          const innerX=40.44*(b**3+t**3)-168*b*t;
          const innerY=90.37*(t**3-b**3)+207*b*t*(t-b);
          return [x+.002815*((1-w)*innerX+w*99*Math.cos(a)),
            base-.013-.042*(1-u*u)*Math.sin(PI*t),
            22-.00283*((1-w)*innerY+w*99*Math.sin(a))];
        });
        for(const [u,v] of [[28,-30],[70,-69],[106,-44],[97,5],[54,42],[61,81],[104,96]]){
          ball(pearl,x+u*.002815,base-.022,22-v*.00283,.018);
        }
        return;
      }
      const sun=kind==='sun',count=sun?24:12;
      for(let i=0;i<count;i++){
        const a=i*twoPI/count,c=Math.cos(a),s=Math.sin(a);
        const rr=sun?(i%2?.36:.416):.355,inner=sun?.178:.058;
        const profile=(h,t)=>{
          const width=.001+(sun?.017:.046)*Math.sin(PI*t)**.72;
          const v=inner+t*(rr-inner),u=h*width+(sun?.019*Math.sin(t*PI):0);
          const depth=.016+(.048-.043*h*h)*Math.sin(PI*t);
          return [x+u*c+v*s,base-depth,22+v*c-u*s];
        };
        relief(sun?gilt:mineral,sun?2:4,5,profile);
      }
      if(sun){
        const ring=new T.TorusGeometry(.179,.016,6,36);
        ring.rotateX(PI/2);ring.translate(x,base-.045,22);append(gilt,ring);
      }
    }
    // Sweep a chisel along the centre of a leaf. The third ordinate is the
    // half-width of the cut. A rounded back closes the exposed lower petals
    // for the view from the bridge and the reverse view through the arch.
    // Interpolating the knots of a tight curl puts kinks in its inner edge.
    // Blend the turns with a cubic B-spline while pinning the two brush tips.
    function cloudCurve(shape){
      const p=shape.map(a=>V(...a)),last=p.length-1;
      const at=i=>i<0?p[0].clone().multiplyScalar(2).sub(p[1]):
        i>last?p[last].clone().multiplyScalar(2).sub(p[last-1]):p[i];
      const sample=(t,weights)=>{
        const k=Math.min(last-1,Math.floor(t*last)),u=t*last-k,b=1-u;
        const v=V(0,0,0),w=weights(u,b);
        for(let i=0;i<4;i++)v.addScaledVector(at(k+i-1),w[i]/6);
        return v;
      };
      return {
        getPoint:t=>sample(t,(u,b)=>[b**3,4-6*u*u+3*u**3,4-6*b*b+3*b**3,u**3]),
        getTangent:t=>sample(t,(u,b)=>[-3*b*b,9*u*u-12*u,12*b-9*b*b,3*u*u])
      };
    }
    function carving(m,hand,shape,seat,depth,steps,thread=false,detail=''){
      const curl=detail==='curl';
      const guide=curl?cloudCurve(shape):new T.CatmullRomCurve3(shape.map(p=>V(...p)));
      if(curl)steps=Math.ceil(steps*1.7);
      const section=[[-1,0],[-.91,.43],[-.63,.66],[-.26,.72],[-.1,.89],[0,1],
        [.1,.89],[.26,.72],[.63,.66],[.91,.43],[1,0],[.72,-.57],[0,-.8],[-.72,-.57]];
      const size=section.length,pos=[],idx=[];
      const triangle=(a,b,c)=>hand>0?idx.push(a,b,c):idx.push(a,c,b);
      for(let j=0;j<=steps;j++){
        const t=j/steps,p=guide.getPoint(t),d=guide.getTangent(t);
        const width=Math.max(.002,p.z)/Math.hypot(d.x,d.y);
        const lift=depth*Math.sin(PI*t)**.72,base=seat+lift*.39;
        const k=pos.length/3;
        if(j===0||j===steps)pos.push(p.x*hand,p.y,seat);
        else for(const [u,v] of section)
          pos.push((p.x-d.y*u*width)*hand,p.y+d.x*u*width,base+v*lift);
        if(j)for(let i=0;i<size;i++){
          const a=k+i,b=k+(i+1)%size;
          if(j===1)triangle(0,a,b);
          else if(j===steps)triangle(a-size,k,b-size);
          else{triangle(a-size,a,b);triangle(a-size,b,b-size);}
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);append(m,g);
      // Use the same parameter as the stone. Re-spacing evenly by length
      // shortcuts the tightest turns and lifts the gold off the carving.
      function vein(material,side){
        relief(material,2,steps,(u,f)=>{
          const t=side?.12+.76*f:.004+.992*f,arch=Math.sin(PI*f);
          const p=guide.getPoint(t),d=guide.getTangent(t);
          const lift=depth*Math.sin(PI*t)**.72;
          const a=side?side*(.295+.239*arch)+u*(.018+.055*arch):u*Math.min(.12,.014/Math.max(p.z,.001));
          const width=p.z*a/Math.hypot(d.x,d.y);
          const surface=side?.72-.06*(Math.abs(a)-.26)/.37:1-1.1*Math.abs(a);
          const raised=(1-u*u)*(.002+arch*(side?.023:.014))-.002;
          return [(p.x-d.y*width)*hand,p.y+d.x*width,seat+lift*(.39+surface)+raised];
        },hand>0);
      }
      if(thread)vein(gilt,0);
      if(detail==='petal')for(const s of [-1,1])vein(m===ivory?alabaster:ivory,s);
    }
    function lotusLintel(){
      // A single recessed bed covers both courses. Its narrow gold fillet
      // turns up at the ends instead of boxing in the silhouette of the flower.
      // Keep the central tenon embedded in the fascia. This simple solid
      // also carries the plaque's silhouette into the distant mirror view.
      box(blue,0,19.25,22.595,10.39,1.768,.317);
      moulding(blue,[[22.44,5.29,.95,.31],[22.53,5.365,1.01,.36],
        [22.84,5.365,1.01,.36],[22.901,5.343,.99,.34],[22.935,5.308,.963,.31],
        [22.94,5.28,.943,.29]],(u,v,t)=>[u,19.25+v,t],7);
      const heart=new T.SphereGeometry(1,24,12);
      heart.scale(1.37,.63,.36);heart.translate(0,18.75,22.995);append(mineral,heart);
      for(const s of [-1,1]){
        // The fillets chase the whole outline around the corner and turn
        // back under the lower course instead of ending on a square cut.
        for(const [m,width,h,r,z,tube] of [[alabaster,5.32,.987,.386,22.914,.067],[gilt,5.249,.916,.315,22.965,.025]]){
          const g=getBatch(m);
          let previous=-1;
          const ring=(x,y,ux,uy)=>{
            const start=g.p.length/3;
            for(let i=0;i<10;i++){
              const a=i*twoPI/10,nx=s*ux*Math.cos(a),ny=s*uy*Math.cos(a),nz=Math.sin(a);
              g.p.push(s*x+tube*nx,19.25+s*y+tube*ny,z+tube*nz);
              g.n.push(nx,ny,nz);g.uv.push(0,0);
              if(previous>=0){
                const next=(i+1)%10;
                g.i.push(previous+i,previous+next,start+i,previous+next,start+next,start+i);
              }
            }
            previous=start;
          };
          ring(0,h,0,1);
          for(let j=0;j<=12;j++){
            const a=PI*j/24;
            ring(width-r+r*Math.sin(a),h-r+r*Math.cos(a),Math.sin(a),Math.cos(a));
          }
          for(let j=0;j<=12;j++){
            const a=PI*j/24;
            ring(width-r+r*Math.cos(a),-h+r-r*Math.sin(a),Math.cos(a),-Math.sin(a));
          }
          ring(0,-h,0,-1);
        }
        // Broad returning cloud, two smaller counter-curls and the split tail.
        carving(alabaster,s,[[.61,18.79,0],[1.56,18.66,.145],[2.14,18.89,.2],
          [2.71,19.64,.218],[3.25,19.93,.209],[3.9,19.81,.17],[4.11,19.34,.15],
          [3.77,18.94,.13],[3.31,19.03,.11],[3.27,19.4,.089],[3.58,19.53,.07],[3.65,19.32,0]],22.97,.165,40,true,'curl');
        carving(ivory,s,[[3.71,19.79,0],[4.32,19.9,.103],[4.83,19.75,.154],
          [5.05,19.32,.138],[4.79,18.96,.117],[4.44,19.06,.09],[4.46,19.39,.054],[4.65,19.29,0]],22.952,.121,26,false,'curl');
        carving(ivory,s,[[1.53,18.57,0],[2.25,18.55,.085],[2.87,18.83,.124],
          [3.36,18.77,.1],[3.47,18.5,.076],[3.2,18.41,.055],[3.21,18.59,0]],22.955,.112,23,false,'curl');
        carving(mineral,s,[[3.06,19.62,0],[3.02,19.19,.086],[3.3,18.86,.112],
          [3.91,18.65,.153],[4.64,18.73,.108],[5.05,18.93,0]],22.94,.128,21,true);
        carving(ivory,s,[[1.16,19.09,0],[1.79,19.72,.15],[2.29,20.03,.11],[2.83,20.13,0]],22.973,.179,15);
        carving(alabaster,s,[[1.61,19.61,0],[2.22,19.67,.081],[2.38,19.42,.088],
          [2.21,19.26,.063],[2.12,19.4,0]],23.015,.099,16,false,'curl');
        carving(alabaster,s,[[3.65,18.76,0],[4.02,18.87,.083],[4.31,18.68,.07],
          [4.22,18.46,.064],[4.06,18.51,0]],22.986,.11,16,false,'curl');
        // Three tiers of petals lift away from the blue bed towards the viewer.
        carving(mineral,s,[[.06,18.66,0],[.46,19.17,.372],[.66,19.76,.307],[.75,20.22,0]],22.99,.212,16);
        carving(alabaster,s,[[.27,18.62,0],[.89,19.02,.386],[1.25,19.55,.287],[1.56,20.07,0]],23.018,.221,17,false,'petal');
        carving(ivory,s,[[.36,18.55,0],[1.03,18.77,.23],[1.56,19.16,.234],[2.17,19.43,0]],23.054,.196,15,true);
        carving(alabaster,s,[[.01,18.62,0],[.36,18.92,.26],[.79,19.24,.27],
          [.86,19.68,.138],[.62,19.83,0]],23.212,.16,18,false,'petal');
        carving(alabaster,s,[[.04,18.43,0],[.62,18.525,.213],[1.33,18.84,.206],[1.9,18.89,0]],23.193,.155,15,false,'petal');
        carving(ivory,s,[[.11,18.51,0],[.44,18.255,.142],[.94,18.18,.133],[1.41,18.37,0]],23.123,.128,14);
        carving(mineral,s,[[.16,18.58,0],[.59,18.11,.097],[1.13,18.046,.083],[1.64,18.22,0]],23.012,.094,14,true);
      }
      carving(ivory,1,[[0,18.86,0],[0,19.44,.396],[0,19.91,.288],[0,20.36,0]],23.107,.203,18,true,'petal');
      carving(ivory,1,[[0,18.36,0],[0,18.86,.425],[0,19.16,.332],[0,19.54,0]],23.295,.186,18,false,'petal');
      carving(alabaster,1,[[0,18.74,0],[0,18.369,.25],[0,18.07,.18],[0,17.76,0]],23.256,.143,16,true);
      // A small cabochon seated in the overlapping calyx.
      const setting=new T.TorusGeometry(.145,.021,6,24);
      setting.translate(0,18.61,23.49);append(gilt,setting);
      const bud=new T.SphereGeometry(.137,20,10);
      bud.scale(1,1,.58);bud.translate(0,18.61,23.496);append(mineral,bud);
      ball(gilt,0,17.81,23.255,.079,.68);ball(pearl,0,17.683,23.255,.088,1.32);
    }
    function fascia(cx,y,half,h,depth){
      const base=y-h*.5;
      box(nightBlue,cx,y,22,half*2,h,depth);
      // The lower mouldings form an open frame. The earlier solid plinth
      // passed straight through the caisson and hid it from below.
      const hero=half>6.5,wing=half<3;
      const count=hero?9:wing?7:Math.max(3,Math.round(half*2/depth));
      const span=(half*2-.1)/count;
      const down=new T.Quaternion().setFromAxisAngle(V(1,0,0),PI/2);
      for(let j=0;j<count;j++){
        const x=cx+(j-(count-1)*.5)*span,offset=j-Math.floor(count/2);
        const central=hero&&offset===0,lunar=hero&&Math.abs(offset)===2;
        const panel=central?sunburst:lunar?crescent:lotus;
        inst(plane,panel,x,base-.015,22,span-.025,depth-.062,1,down);
        if(hero){
          ribbedMedallion(x,base,central?'sun':lunar?'moon':'lotus');
          const rim=new T.TorusGeometry(central?.547:.478,central?.024:.014,5,40);
          rim.rotateX(PI/2);rim.translate(x,base-.035,22);append(central?gilt:silver,rim);
          if(central){
            const orb=new T.SphereGeometry(.16,28,12);
            orb.scale(1,.47,1);orb.translate(x,base-.018,22);append(pearl,orb);
          }
          if(!lunar&&!central)ball(gilt,x,base-.035,22,.048,.64);
        }
      }
      for(let j=0;j<=count;j++){
        const x=cx+(j-count*.5)*span;
        box(recess,x,base-.053,22,.075,.119,depth+.016);
        box(gilt,x,base-.116,22,.024,.019,depth-.01);
      }
      box(gilt,cx,y+h*.5-.04,22,half*2+.15,.082,depth+.12);
      box(mineral,cx,y+h*.5+.05,22,half*2+.29,.075,depth+.1);
      for(const s of [-1,1]){
        const edge=22+s*depth*.5;
        box(gilt,cx,base+.023,edge,half*2+.164,.086,.156);
        box(mineral,cx,base-.051,edge,half*2+.224,.087,.148);
        box(gilt,cx,base-.099,edge,half*2+.185,.021,.056);
        if(hero){
          const finish=edge+s*.065;
          rod(gilt,[cx-half-.06,base-.079,finish],[cx+half+.06,base-.079,finish],.024);
          for(let i=0;i<count;i++){
            const x=cx+(i-(count-1)*.5)*span;
            for(const k of [-1,1]){
              path(alabaster,[[0,.008],[.19,-.031],[.36,.002],[.46,.023],[.536,.012],[.563,-.026],[.534,-.041],[.51,-.022]].map(([u,v])=>[x+k*u,base+v,finish+s*.021]),.0125,10,5);
            }
            ball(gilt,x,base+.008,finish+s*.021,.029,1.27);
          }
        }
        const repeats=Math.max(1,Math.round(half/2.3)),len=half*2/repeats;
        for(let i=0;i<repeats;i++)inst(plane,friezeMat,cx-half+(i+.5)*len,y,edge+s*.008,len-.035,h-.13,1,s<0?PI:0);
        inst(plane,friezeMat,cx+s*(half+.008),y,22,depth-.018,h-.14,1,s*PI/2);
      }
      if(wing)inst(plane,ceiling,cx,16.04,22,5.64,2.17,1,down);
    }
    for(const side of [-1,1]){
      pillar(side*5.55,8.48,19.98,.55);pillar(side*10.62,8.47,16.38,.39);
      const ox=side*8.14;
      box(limestone,ox,8.49,22,7.05,1.07,4.45);box(alabaster,ox,8.98,22,7.28,.19,4.71);
      fascia(ox,15.08,2.88,.93,.79);
      bracket(side*10.58,15.48,22,.95);bracket(side*6.25,15.48,22,.95);
      box(blue,ox,16.16,22,5.67,.21,2.2);
      tiledCanopy(ox,16.43,3.82,1.82,1.45,false);
      for(const sg of [-1,1]){
        const bx=side*8.26,bz=22+sg*.57;
        const banner=new T.PlaneGeometry(1.03,5.95,8,28),flag=new T.Mesh(banner,silk);
        flag.position.set(bx,11.62,bz);group.add(flag);flags.push({mesh:flag,base:banner.attributes.position.array.slice(),sg,side});
        box(gilt,bx,14.56,bz,1.37,.059,.068);ball(gilt,bx-.715,14.56,bz,.071);ball(gilt,bx+.715,14.56,bz,.071);
        const lx=side*4.97,lz=22+sg*.99;
        // Seat the hangers under the frame so they don't pierce the carving.
        post(gilt,lx,17.55,lz,.021,1.31,cylinder);
        lampPart(mineral,turnProfile([[.012,-.104],[.046,-.089],[.056,-.052],
          [.097,-.036],[.116,-.014],[.106,.037],[.016,.058]],18),lx,18.18,lz,1);
        beadwork(gilt,lx,18.14,lz,.092,.012,1);
        luminaire(lx,16.17,lz,1.18,true);
        const sx=side*10.63,sz=22+sg*.8;
        post(gilt,sx,14.19,sz,.028,1.8,oct);luminaire(sx,12.78,sz,.87,true);
      }
    }
    fascia(0,18.65,6.67,.94,1.51);fascia(0,19.62,6.13,.53,1.21);
    solid(0,19.32,22,12.2,2.38,1.5);
    for(let i=-3;i<=3;i++)bracket(i*1.8,19.91,22,.92);
    box(nightBlue,0,20.71,22,13.82,.35,3.49);
    // Carved lintel immediately beneath the two courses of turned tile.
    for(const [yy,w,d] of [[20.71,13.82,3.49],[23.23,11.12,3.06]]){
      for(const side of [-1,1]){
        const edge=22+side*(d*.5+.018);
        for(const sign of [-1,1])box(sign<0?gilt:alabaster,0,yy+.126*sign,edge,w+.05,.043,.055);
        for(let i=-17;i<=17;i++){
          const x=i*w/35;
          box(mineral,x,yy,edge,.057,.228,.092);
          ball(gilt,x,yy,edge+side*.049,.061,.89);
        }
      }
    }
    for(const [height,width,depth] of [[20.52,13.77,3.47],[23.06,11.08,3]]){
      q.setFromAxisAngle(V(1,0,0),PI/2);inst(plane,ceiling,0,height,22,width,depth,1,q);
    }
    tiledCanopy(0,20.95,7.84,2.92,1.86,true);
    fascia(0,22.76,5.44,.77,2.43);box(nightBlue,0,23.23,22,11.12,.31,3.06);
    tiledCanopy(0,23.56,6.92,2.48,2.36,true);
    lotusLintel();
    for(const side of [-1,1]){
      const z=22+side*.92;
      if(side<0){
        box(recess,0,19.25,z,5.35,1.98,.32);
        inst(plane,plaqueMat,0,19.25,z-.169,5.09,1.793,1,PI);
        for(const sy of [-1,1])box(gilt,0,19.25+sy*.98,z,5.54,.085,.39);
      }
      for(const sign of [-1,1]){
        if(side<0){
          box(gilt,sign*2.656,19.25,z,.087,1.96,.39);
          const x0=2.74*sign;
          for(const sy of [-1,1]){
            path(alabaster,[[x0,19.25,z],[3.15*sign,19.25+sy*.37,z],[3.47*sign,19.25+sy*.52,z],[3.84*sign,19.25+sy*.27,z],[3.55*sign,19.25+sy*.13,z],[3.53*sign,19.25+sy*.3,z]],.062,13,6);
            for(let k=0;k<4;k++)ball(pearl,sign*(3.96+k*.23),19.25+sy*(.22+k*.083),z,.08);
          }
        }
        const sx=sign*5.55,sz=22+side*.46;
        path(gilt,[[sx,16.77,sz],[sx-sign*.27,17.38,sz],[sx-sign*.69,17.82,sz],[sx-sign*1.68,18.18,sz]],.085,9);
        path(recess,[[sx,16.88,sz],[sx-sign*.4,17.61,sz],[sx-sign*1.25,18.09,sz]],.16,9);
      }
      // Rounded jade cloud corbels inside the clear span.
      for(const hand of [-1,1]){
        const front=22+side*.19,seat=[0,0,front];
        plume(alabaster,seat,[hand,0],[[5.46,16.34,0],[5.08,16.9,.162],[4.86,17.42,.165],
          [4.39,17.79,.153],[3.55,17.82,.138],[3.17,17.45,.113],[3.49,17.143,.096],
          [3.81,17.324,.06],[3.667,17.531,0]],44,true);
        plume(mineral,seat,[hand,0],[[4.54,17.732,0],[4.16,17.28,.121],[4.22,16.89,.096],
          [4.57,16.956,.082],[4.56,17.22,.049],[4.42,17.14,0]],25);
        rod(blue,[hand*4.13,17.74,front],[hand*4.13,18.22,front],.05);
        rod(gilt,[hand*3.9,17.76,front],[hand*3.9,18.22,front],.023);
      }
      // The projecting ends widen into a fluted pendant and return toward
      // the roof. A sliver of gold below the white porcelain outlines the tip.
      for(let i=-6;i<=6;i++){
        if(side>0&&Math.abs(i)<=1)continue;
        const px=i*.82;
        const frame=(u,v,t)=>[px+side*u,20.43+v,22+side*t];
        moulding(i%3?alabaster:ivory,[[1.28,.101,.176,.048],[1.82,.106,.163,.048,.011],
          [2.04,.099,.135,.05,.044],[2.16,.094,.109,.042,.048],
          [2.26,.123,.142,.067,.031],[2.315,.123,.142,.067,.031],
          [2.341,.111,.127,.058,.031],[2.349,.093,.108,.043,.031]],frame);
        moulding(gilt,[[2.258,.119,.138,.07,.031],[2.275,.131,.15,.075,.031],
          [2.287,.13,.148,.075,.031],[2.304,.12,.139,.065,.031]],frame,1);
        const head=new T.SphereGeometry(1,12,7);
        head.scale(.071,.091,.024);head.translate(...frame(0,.031,2.345));append(mineral,head);
        const inset=new T.TorusGeometry(.071,.0095,4,12);
        inset.scale(1,1.27,1);inset.translate(...frame(0,.031,2.349));append(gilt,inset);
        ball(gilt,...frame(0,.031,2.365),.031,1.29);
        path(gilt,[[1.79,-.151],[1.95,-.114],[2.072,-.083],[2.16,-.064],[2.26,-.111]]
          .map(([t,y])=>frame(0,y,t)),.013,8,5);
      }
    }
    // Parametric ground profile shared by all decks, rails and bridge lamps.
    const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
    function profile(z) {
      if(z<22)return [0,9+1.59*ease((20-z)/15)];
      const t=Math.min(1,(z-22)/29);
      return [4*ease((t-.35)/.65),9-5*ease(t)+3.05*Math.sin(t*PI)];
    }
    world.roadLevel=z=>profile(z)[1];
    function pt(z,x=0,h=0){const p=profile(z);return [p[0]+x,p[1]+h,z];}
    // Slab shoulders meet 9 mm below the walking line. Use a continuous
    // profile normal across cuts so a reflected lamp can sweep over the arch.
    function slab(mat,z,n,left,right){
      const u=.014/(right-left),v=.014/(n-z);
      const at=(a,b,drop=0)=>{
        const p=pt(z,a,drop),q=pt(n,a,drop);
        return [p[0]+b*(q[0]-p[0]),p[1]+b*(q[1]-p[1]),z+b*(n-z)];
      };
      const outer=[at(left,0,-.009),at(left,1,-.009),at(right,1,-.009),at(right,0,-.009)];
      const inner=[at(left+.014,v),at(left+.014,1-v),at(right-.014,1-v),at(right-.014,v)];
      const stage=getBatch(mat),k=stage.p.length/3;
      for(const p of inner){
        stage.p.push(...p);
        const slope=(profile(p[2]+.19)[1]-profile(p[2]-.19)[1])/.38;
        const norm=Math.hypot(1,slope);stage.n.push(0,1/norm,-slope/norm);
      }
      stage.uv.push(u,v,1-u,v,1-u,1-v,u,1-v);
      stage.i.push(k,k+1,k+2,k,k+2,k+3);
      // Two cuts form a rolled stone lip. The narrow inner strip reflects
      // a sliver of light before the seam falls into shadow.
      const lip=outer.map((p,i)=>[p[0]*.74+inner[i][0]*.26,p[1]*.74+inner[i][1]*.26+.0044,p[2]*.74+inner[i][2]*.26]);
      for(let i=0;i<4;i++){
        const next=(i+1)%4;
        face(limestone,outer[i],outer[next],lip[next],lip[i]);
        face(ivory,lip[i],lip[next],inner[next],inner[i]);
      }
    }
    function deckPiece(z,n,edge,decorated){
      // Continuous vaulted stone body, cut paving and inlaid strips.
      face(limestone,pt(z,-edge,-.68),pt(z,edge,-.68),pt(n,edge,-.68),pt(n,-edge,-.68));
      for(const s of [-1,1]){
        const a=pt(z,s*edge,-.68),b=pt(n,s*edge,-.68),c=pt(n,s*edge),d=pt(z,s*edge);
        if(s>0)face(limestone,b,a,d,c);else face(limestone,a,b,c,d);
        for(const [x,h,r,m] of [[edge,-.17,.109,alabaster],[edge,-.45,.043,gilt],[edge,-.56,.096,alabaster],[edge-.84,.019,.029,recess],[edge-1.02,.02,.019,gilt]]){
          rod(m,pt(z,s*x,h),pt(n,s*x,h),r);
        }
      }
      for(let i=0;i<5;i++){
        const left=edge*(-1+2*i/5),right=edge*(-1+2*(i+1)/5);
        slab(i===2&&decorated?inlay:paving,z,n,left,right);
      }
    }
    function bridgeLamp(x,y,z,s) {
      // Hollowed stone stalks and splayed shoulders under the lantern body.
      const rise=(m,points)=>lampPart(m,turnProfile(points,20),x,y,z,s);
      rise(limestone,[[.427,-.203],[.428,.045],[.426,.102],[.408,.134],[.365,.159],[.347,.206],[.342,.294],[.303,.319],[.239,.375],[.188,.388]]);
      rise(alabaster,[[.209,.297],[.346,.347],[.358,.389],[.346,.438],[.246,.489],[.2,.537],[.171,.595],[.139,.977],[.116,1.275],[.12,1.538],[.157,1.773],[.192,1.844],[.202,1.912],[.126,1.965]]);
      for(const [h,r,w] of [[.178,.375,.019],[.445,.34,.017],[.563,.205,.014],[1.841,.199,.023],[2.184,.278,.018]])beadwork(gilt,x,y+h*s,z,r,w,s);
      rise(blue,[[.154,1.893],[.206,1.92],[.235,1.944],[.231,1.97],[.195,2.01],[.177,2.068],[.227,2.147],[.26,2.175],[.233,2.245],[.088,2.291]]);
      for(let i=0;i<8;i++){
        const a=PI*.25*i;
        q.setFromEuler(new T.Euler(.47,a,0,"YXZ"));
        inst(petal,alabaster,x+Math.sin(a)*.204*s,y+2.102*s,z+Math.cos(a)*.204*s,.079*s,.153*s,.046*s,q);
      }
      luminaire(x,y+2.74*s,z,s);
    }
    const railSpans=[];
    // Curved bolster, inset neck and eight-fold lotus bud atop the baluster.
    // Rolled lips disappear into the spindle, including the low side of
    // the arch where the deck used to fall away below the flat bottom.
    const trim=turnProfile([[.78,-.5],[.984,-.426],[1,0],[.984,.426],[.78,.5]],28);
    const stem=turnProfile([[.204,-.15],[.204,.092],[.202,.25],[.182,.29],[.156,.32],[.143,.4],[.126,.67],
      [.14,.86],[.165,.928],[.177,.96],[.177,1.05],[.15,1.1],[.093,1.14],[0,1.14]],32);
    const bud=turnProfile([[.04,1.09],[.128,1.119],[.14,1.154],[.13,1.208],[.105,1.247],
      [.048,1.313],[.018,1.365],[0,1.374]],28);
    // Pear-shaped petals have a thick heel and a narrow, slightly furled tip.
    const petal=turnProfile([[0,-1],[.46,-.857],[.69,-.716],[.892,-.543],[.975,-.36],
      [1,-.11],[.976,.102],[.772,.421],[.341,.79],[0,1]],12);
    {
      const pos=petal.attributes.position;
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i),t=pos.getY(i);
        pos.setZ(i,pos.getZ(i)-.29*u*u+.25*t*t);
      }
      // Weld the two small tips. Each end becomes a fan with a single
      // shared normal, avoiding open ends and one redundant band per tip.
      const rows=petal.parameters.points.length,idx=[];
      for(let i=0;i<12;i++){
        const a=i*rows,b=a+rows;
        idx.push(0,b+1,a+1);
        for(let j=1;j<rows-2;j++)idx.push(a+j,b+j,a+j+1,b+j,b+j+1,a+j+1);
        idx.push(b-2,b+rows-2,rows-1);
      }
      petal.setIndex(idx);easeSeam(petal);
    }
    const openwork=gem("#fff7e5"),jadeite=gem("#60b0a2",.72);
    openwork.userData.thickness=.061;jadeite.userData.thickness=.042;
    function parapet(z0,z1,span,edge,withRail){
      const step=(z1-z0)/span;
      for(let i=0;i<span;i++)for(let j=0;j<2;j++){
        const decorated=j===1&&(withRail?i%4===2:i>0&&i%3===0);
        deckPiece(z0+step*(i+j/2),z0+step*(i+(j+1)/2),edge,decorated);
      }
      for(const side of [-1,1]){
        const x=side*(edge-.29);
        for(let i=0;i<=span;i++){
          const z=z0+i*step,p=pt(z,x);
          if(i>=0&&i<span&&withRail){
            const n=z+step;
            const a=pt(z,x,.55),b=pt(n,x,.55);
            railSpans.push(new T.Matrix4().set(
              (b[0]-a[0])/step,0,-1,(a[0]+b[0])*.5,
              (b[1]-a[1])/step,1,0,(a[1]+b[1])*.5,
              1,0,0,z+step*.5, 0,0,0,1));
            // The handrail follows exactly the same shear as the pierced bay.
            // Its broad top has a round arris, a narrower waist and two gold
            // reeds meeting the posts just under the palm.
            const railFrame=(u,h,t)=>[a[0]+(b[0]-a[0])*t+u,a[1]+(b[1]-a[1])*t+h-.55,z+step*t];
            rod(limestone,pt(z,x,.15),pt(n,x,.15),.135,cylinder);
            for(const [h,width,high,round,m] of [[.245,.118,.056,.039,alabaster],[.299,.068,.026,.022,jadeite],
                [.81,.071,.027,.022,jadeite],[.859,.088,.051,.038,ivory],
                [.963,.128,.087,.067,alabaster]]){
              if(high>.08){
                // Small swept shoulders meet each post instead of a blunt
                // square butt joint. The two gold reeds sit below the sweep.
                const neck=t=>[t,.136,.104,.081,h+.012];
                const run=t=>[t,width,high,round,h];
                moulding(m,[neck(0),neck(.053),run(.141),run(.859),neck(.947),neck(1)],railFrame,4);
              }else moulding(m,[[0,width,high,round,h],[1,width,high,round,h]],railFrame);
            }
            for(const s of [-1,1]){
              rod(gilt,railFrame(s*.094,.878,0),railFrame(s*.094,.878,1),.011);
              rod(gilt,railFrame(s*.103,.293,0),railFrame(s*.103,.293,1),.009);
            }
          }
          if((withRail&&i%4===2)||(!withRail&&(i===1||i===span-1))){
            if(!withRail || (i!==6 && i!==10))bridgeLamp(...p,withRail?1.02:1.08);
          }else if(withRail){
            const [px,py]=p;
            inst(stem,ivory,px,py,z,1,1,1);inst(bud,openwork,px,py,z,1,1,1);
            for(const [h,r,d,m] of [[.075,.219,.11,limestone],[.185,.208,.036,gilt],[.273,.195,.046,blue],[.925,.164,.032,gilt],[1,.183,.069,jadeite],[1.045,.182,.017,gilt],[1.104,.124,.037,gilt]])post(m,px,py+h,z,r,d,trim);
            for(let i=0;i<8;i++){
              const t=i*PI/4,u=Math.sin(t),v=Math.cos(t);
              q.setFromEuler(new T.Euler(.31,t,0,"YXZ"));
              inst(petal,alabaster,px+.109*u,py+1.194,z+.109*v,.066,.139,.044,q);
              q.setFromEuler(new T.Euler(-.096,t,0,"YXZ"));
              inst(petal,mineral,px+.124*u,py+.479,z+.124*v,.051,.175,.027,q);
            }
          }
        }
      }
    }
    parapet(3.8,22,10,3.65,false);parapet(22,51,16,3.65,true);
    // Vaults sink into the cliff at each end and frame the cloud sea below.
    for(const s of [-1,1]){
      const x=s*3.09;
      function arch(z0,z1,drop,r){
        const points=[];
        for(let k=0;k<=18;k++){
          const t=k/18,a=t*PI,z=z0+(z1-z0)*(.5-.5*Math.cos(a));
          const p=pt(z,x,-.83-drop*(1-Math.sin(a)));
          points.push(p);
          if(k>0&&k<18&&k%2===0)rod(limestone,p,pt(z,x,-.39),.15,oct);
        }
        path(limestone,points,r,29,8);
        path(alabaster,points.map(([px,py,pz])=>[px+s*r*.82,py+.13,pz]),r*.37,28,6);
        path(gilt,points.map(([px,py,pz])=>[px+s*r*.94,py-.11,pz]),.057,28,5);
      }
      arch(24.5,48.1,9,.49);
      for(const z of [25.2,47.6]){
        const p=pt(z,x,-5.1);post(limestone,p[0],p[1],p[2],.57,10.1,oct);
        post(alabaster,p[0],p[1]+3.87,p[2],.89,.68,faceted);
      }
    }
    finish();
    const sway=makeTassels();
    window.carveBalustrades(T,group,[openwork,jadeite,gilt],railSpans);
    (world.jadeLamps??=[]).push(...glowCentres);
    // One batched transparent pass for pools of warm light. No per-lamp lights.
    const points=new T.BufferGeometry();
    points.setAttribute('position',new T.Float32BufferAttribute(glowCentres.flatMap(p=>p.slice(0,3)),3));
    points.setAttribute('size',new T.Float32BufferAttribute(glowCentres.map(p=>p[3]),1));
    const glowMat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      uniforms:{power:{value:.29},screenHeight:{value:800}},
      vertexShader:'attribute float size; uniform float screenHeight; varying float falloff; void main(){ vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.4*size;float z=max(.01,-p.z);falloff=smoothstep(.28,1.7,z)*(1.-smoothstep(62.,155.,z));gl_Position=projectionMatrix*p;gl_PointSize=clamp(screenHeight*size*2.4/z,2.,360.);}',
      fragmentShader:'uniform float power; varying float falloff;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(clamp(1.-d,0.,1.),3.2);gl_FragColor=vec4(1.,.785,.48,a*power*falloff);}'});
    const glows=new T.Points(points,glowMat);glows.renderOrder=10;group.add(glows);
    function setNight(dark){
      paper.emissiveIntensity=dark?2.06:.74;
      pearl.emissiveIntensity=dark?1.65:.82;
      gilt.emissive.set(dark?'#ffdfb2':'#c09c5b');gilt.emissiveIntensity=dark?.24:.14;
      nightBlue.emissive.set(dark?'#8eaeba':'#438194');nightBlue.emissiveIntensity=dark?.20:.155;
      glowMat.uniforms.power.value=dark?.49:.24;
      if(soffit!==nightBlue)soffit.emissiveIntensity=dark?.69:.18;
      if(plaqueMap)plaqueMat.emissiveIntensity=dark?.93:.43;
      if(friezeMap)friezeMat.emissiveIntensity=dark?.42:.19;
    }
    function update(time,delta,camera) {
      sway(time);
      glowMat.uniforms.screenHeight.value=typeof innerHeight==='number'?innerHeight:800;
      for(const {mesh,base,sg,side} of flags){
        const a=mesh.geometry.attributes.position;
        for(let i=0;i<a.count;i++){
          const j=i*3, u=base[j], v=.5-base[j+1]/5.95;
          const phase=v*5.8+time*1.74+side*.7+sg*.31;
          a.setXYZ(i,u+v*(.25*Math.sin(phase)+.25),base[j+1]+v*v*(.29*Math.sin(phase+u)+.27)+Math.abs(u)*Math.pow(v,14)*.48,
            sg*((.24+.18*Math.sin(phase*.9+u*2.5)+.04*Math.cos(phase*4+u))*v+.047*Math.sin(u*15+v*2.9+Math.sin(time*.57)*v)*Math.min(1,5*v)));
        }
        a.needsUpdate=true;mesh.geometry.computeVertexNormals();
      }
    }
    setNight(false);
    return {update,setNight};
  };
})();
