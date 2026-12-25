/* 松风花雨 · Branches, foliage and water curtains in world space. */
(function () {
  'use strict';
  window.createCelestialGarden = function (T, world) {
    const group = new T.Group();
    group.name = '松风花雨';
    world.scene.add(group);
    const tau = Math.PI * 2, sin = Math.sin, cos = Math.cos;
    let seed = 460211;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const range = (a,b) => a + (b-a) * rand();
    const pick = a => a[Math.floor(rand() * a.length)];
    const vec = (x,y,z) => new T.Vector3(x,y,z);
    const polar = (a,r,y=0) => vec(cos(a)*r,y,sin(a)*r);
    const point = (v,a,r,y=0) => polar(a,r,y).add(v);
    const lerp = (a,b,t) => a.clone().lerp(b,t);
    const tint = (hex, light=1) => new T.Color(hex).multiplyScalar(light);
    const nightMix = { value: 0 }, clock = { value: 0 };
    const cities = world.cities.map(c => ({ x:c.position.x, y:c.floorY - .35, z:c.position.z, r:c.radius }));

    // Four small illustrations per species. The transparent texels are black
    // in linear space; undo the filtered alpha in the material after mip sampling.
    function paintedSpray(type) {
      const n=512, pixels=new Uint8Array(n*n*4);
      let offset=0;
      const rgb=(r,g,b,v=1)=>[r,g,b].map(c=>Math.min(255,Math.round(c*c*v/255)));
      function dot(x,y,r,color) {
        for(let j=Math.max(1,Math.floor(y-r));j<=Math.min(254,Math.ceil(y+r));j++) {
          const half=Math.sqrt(Math.max(0,r*r-(j-y)*(j-y)));
          for(let i=Math.max(1,Math.ceil(x-half));i<=Math.min(254,Math.floor(x+half));i++) {
            const p=offset+(j*n+i)*4;
            pixels[p]=color[0]; pixels[p+1]=color[1]; pixels[p+2]=color[2]; pixels[p+3]=255;
          }
        }
      }
      function stroke(x,y,X,Y,r,color,leaf=false){
        const steps=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)/Math.max(1,r*.7)));
        for(let i=0;i<=steps;i++){
          const u=i/steps;
          dot(x+(X-x)*u,y+(Y-y)*u,Math.max(.6,r*(leaf?sin(u*Math.PI):1-.68*u)),color);
        }
      }
      for(let tile=0;tile<4;tile++){
        offset=((tile%2)*256+Math.floor(tile/2)*n*256)*4;
        if(type==='grass') {
          for(let j=0;j<55;j++){
            const h=range(72,207),lean=range(-75,75),x=128+range(-34,34)+lean*.28;
            const c=rgb(138,199,144,range(.55,1.38)),bend=range(0,.6);
            for(let k=0;k<10;k++) {
              const t=k*.1,u=t+.1;
              stroke(x+lean*t*t,8+h*t*(1-bend*t),x+lean*u*u,8+h*u*(1-bend*u),Math.max(1,3*(1-t)),c);
            }
            if(j%6===0){
              for(let k=0;k<5;k++)dot(x+lean+range(-3,3),h*(1-bend)+k*3+8,range(1.3,3.7),rgb(254,222,172));
            }
          }
          continue;
        }
        // Each quadrant grows from the attachment point but has a different
        // habit: upright, trailing, windswept or split into separate lobes.
        const pine=type==='pine',stalk=rgb(116,84,68),tips=[];
        const count=pine?10:9;
        for(let j=0;j<count;j++){
          const u=(j+range(.12,.88))/count;
          // Fan the stems into asymmetric groups. Leave tapered openings
          // through the foliage that still read when seen from another hill.
          const wing=(u-.5)*2+.077*sin(7*Math.PI*u+tile*.74);
          const gap=wing-[.32,-.39,.27,-.09][tile];
          const split=1-[.24,.47,.36,.61][tile]*Math.exp(-gap*gap*17);
          const span=range(.72,1.06)*split;
          const lean=[0,-.19,.16,.06][tile];
          const xx=wing*[76,81,84,93][tile]*(.4+.6*span);
          const yy=(1-.5*wing*wing)*[177,157,142,163][tile]*span;
          const x=128+xx+lean*yy,y=34+yy+lean*xx*1.26;
          const mx=128+(x-128)*.42+range(-11,9),my=y*.53+range(-6,7);
          stroke(128,19,mx,my,2.45,stalk);
          stroke(mx,my,x,y,1.46,stalk);
          const angle=Math.atan2(y-my,x-mx);
          const twigs=5+Math.floor(range(0,4));
          for(let k=0;k<twigs;k++){
            const t=.06+.94*k/(twigs-1),dx=mx+(x-mx)*t,dy=my+(y-my)*t;
            const b=angle+range(.37,1.46)*(k%2?1:-1);
            const r=range(12,34)*(1-.41*t),u=dx+cos(b)*r,v=dy+sin(b)*r;
            stroke(dx,dy,u,v,1.25,stalk);
            tips.push({u,v,a:b*.65+angle*.35});
          }
        }
        tips.sort((a,b)=>a.v-b.v);
        for(const {u,v,a} of tips){
          const level=.24+v*.0059;
          const col=rgb(134,214,165,level*range(.56,1.32));
          const leafCount=pine?12:2;
          for(let l=0;l<leafCount;l++){
            const angle=a*.78+Math.PI*.11+range(-1.05,1.05),len=pine?range(10,30):range(8,21);
            const p=u+range(-4,4),q=v+range(-4,5);
            const fresh=l%5===0?rgb(233,253,170,level):col;
            const r=pine?range(.69,1.47):3.31;
            const mx=p+cos(angle)*len*.48,my=q+sin(angle)*len*.48;
            // The underside of each needle bundle cools towards the wood.
            if(pine){
              stroke(p,q,mx,my,r,level<.86?rgb(99,178,161,level):col);
              stroke(mx,my,p+cos(angle)*len,q+sin(angle)*len+len*.11,r*.86,fresh);
            }else{
              stroke(p,q,p+cos(angle)*len,q+sin(angle)*len,r,fresh,true);
            }
          }
          if(!pine)for(let j=0;j<2;j++){
            const r=range(1.54,4.21),x=u+range(-10,10),y=v+range(-9,15),angle=rand()*tau;
            const c=pick([[255,158,182],[255,249,239],[255,204,211],[255,239,240]]);
            for(let k=0;k<5;k++){
              const b=angle+tau*k/5;
              const light=(.84+.16*sin(b))*(.7+.48*level);
              dot(x+cos(b)*r,y+sin(b)*r,r*1.01,rgb(...c,light));
            }
            dot(x,y,r*.68,rgb(222,86,112));dot(x-1,y+1,r*.34,rgb(255,208,143));
          }
        }
      }
      const tex = new T.DataTexture(pixels,n,n);
      tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
      tex.anisotropy=type==='grass'?2:4;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
    }
    // Geometry built directly into batches. Foliage uses independent non-camera-facing sprays.
    function batch() {return {p:[],c:[],i:[],uv:[],normals:[],anchors:[]};}
    const bark=batch(),pine=batch(),flowers=batch(),grass=batch(),water=batch(),foam=batch();
    function vertex(b,p,c,u=0,v=0){
      b.p.push(p.x,p.y,p.z);b.c.push(c.r,c.g,c.b);b.uv.push(u,v);
      return b.p.length/3-1;
    }
    function quad(b,a,b1,c,d){b.i.push(a,b1,c,c,d,a);}
    function finish(b,material,name,shadows=false) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      g.setIndex(b.i);
      if(b.anchors.length)g.setAttribute('wood',new T.Float32BufferAttribute(b.anchors,4));
      if(b.normals.length)g.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3));
      else g.computeVertexNormals();
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,material);
      mesh.name=name;mesh.castShadow=shadows;mesh.receiveShadow=true;group.add(mesh);
      b.p.length=b.c.length=b.uv.length=b.anchors.length=b.normals.length=b.i.length=0;return mesh;
    }
    // Fine branches are instanced in three dimensions only near the visitor.
    // Each prototype is a small curved spray growing along Z; Y is up.
    // Its independent generator keeps the garden and waterfall layout stable.
    let budSeed=18541;
    const randomBud=()=>((budSeed=Math.imul(budSeed,1664525)+1013904223>>>0)/4294967296);
    const natural=(a,b)=>a+(b-a)*randomBud();
    const forks=[],limbs=world.mirrorBoughs=[];
    function sprig(flower){
      const p=[],c=[],ix=[],flex=[],petalCoords=[];
      function vert(position,color,softness=0,vein=0,width=0){
        p.push(position.x,position.y,position.z);c.push(color.r,color.g,color.b);
        petalCoords.push(vein,width);
        flex.push(T.MathUtils.clamp(position.z,0,1),softness);return p.length/3-1;
      }
      const plane=(base,a,b,y,z)=>base.clone().addScaledVector(a,y).addScaledVector(b,z);
      const up=vec(0,1,0),toX=vec(1,0,0);
      function frame(normal){
        const x=normal.clone().cross(Math.abs(normal.y)<.91?up:toX).normalize();
        return [x,normal.clone().cross(x).normalize()];
      }
      function rod(a,b,r,tip,base,end){
        const [x,y]=frame(b.clone().sub(a).normalize());
        const k=p.length/3;
        for(let j=0;j<3;j++){
          const u=cos(j*tau/3),v=sin(j*tau/3);
          vert(plane(a,x,y,r*u,r*v),base);vert(plane(b,x,y,tip*u,tip*v),end);
          const i=k+2*j,l=k+2*((j+1)%3);
          ix.push(i,l,i+1,i+1,l,l+1);
        }
      }
      // Folded leaves have a raised midrib; the outer half sags under its own weight.
      function leaf(q,a,s,green){
        const end=point(q,a,s,s*natural(-.37,.71));
        const w=polar(a+tau*.25,s*.185,natural(-.1,.1)*s);
        let stem=vert(q,tint(0x355948));
        for(let i=1;i<=3;i++){
          const t=i*.25,curve=sin(Math.PI*t),lift=.15*curve*s;
          const mid=lerp(q,end,t).addScaledVector(up,lift);
          const edge=mid.clone().addScaledVector(up,-.076*curve*s);
          const width=Math.pow(curve,.74)*(1.18-t*.42);
          const l=vert(edge.clone().addScaledVector(w,width),green,.24);
          vert(mid,green.clone().multiplyScalar(1.26),.24);
          vert(edge.addScaledVector(w,-width),green,.24);
          if(i===1)ix.push(stem,l,l+1,stem,l+1,l+2);
          else ix.push(l-3,l,l+1,l-3,l+1,l-2,l-2,l+1,l+2,l-2,l+2,l-1);
        }
        const tip=vert(end,green.clone().multiplyScalar(1.38),.5);
        ix.push(tip-3,tip,tip-2,tip-2,tip,tip-1);
      }
      function flowerBud(joint,tip){
        const dir=tip.clone().sub(joint).normalize(),[x,y]=frame(dir);
        const base=vert(joint,tint(0x724639));
        for(let ring=0;ring<2;ring++){
          const color=tint(ring?0xffb4c4:0xd85b79),radius=ring?.022:.03;
          const cen=tip.clone().addScaledVector(dir,ring?.025:-.008);
          for(let k=0;k<6;k++){
            const a=k*tau/6;
            vert(plane(cen,x,y,cos(a)*radius,sin(a)*radius),color,.34);
          }
        }
        const top=vert(tip.clone().addScaledVector(dir,.043),tint(0xffdbde),.38);
        for(let k=0;k<6;k++){
          const a=base+k+1,b=base+(k+1)%6+1;
          ix.push(base,b,a,a,b,b+6,a,b+6,a+6,a+6,b+6,top);
        }
      }
      function bloom(center,normal,r){
        const [x,y]=frame(normal);
        const heart=tint(0xe65d77),cream=tint(0xfff8f0,1.27),pink=tint(0xffc9d2);
        const start=natural(0,tau);
        // Five cupped petals, with a small notch at each tip and warm corollas.
        for(let m=0;m<5;m++){
          const a=start+tau*m/5+natural(-.09,.09);
          const size=r*natural(.9,1.13),curl=natural(.17,.49);
          const u=x.clone().multiplyScalar(cos(a)).addScaledVector(y,sin(a));
          const v=normal.clone().cross(u);
          const petal=(i,j,h,col)=>vert(plane(center,u,v,i*size,j*size).addScaledVector(normal,h*size),col,.24,i,j);
          const k=petal(.41,0,.07,pink);
          petal(.001,0,.001,heart);petal(.39,-.36,.18,pink);
          petal(.81,-.365,curl+.067,cream);petal(1.,-.15,curl,cream);
          petal(.935,0,curl-.04,cream);petal(.99,.18,curl+.045,cream);
          petal(.78,.39,curl+.085,cream);petal(.4,.334,.19,pink);
          for(let i=1;i<=8;i++)ix.push(k,k+i,k+i%8+1);
        }
        const gold=tint(0xffc85e,1.48);
        for(let j=0;j<7;j++){
          const a=start+tau*j/7;
          const root=plane(center,x,y,r*.21*cos(a),r*.21*sin(a));
          const end=root.addScaledVector(normal,r*natural(.22,.42));
          const k=vert(center,heart,.24);
          vert(end.clone().addScaledVector(x,-.044*r),gold,.24);
          vert(end.clone().addScaledVector(y,.078*r),gold,.24);
          vert(end.clone().addScaledVector(x,.063*r),gold,.24);
          ix.push(k,k+1,k+3,k+1,k+2,k+3);
        }
      }
      function needles(q,dir,amount){
        const [x,y]=frame(dir);
        for(let i=0;i<amount;i++){
          const a=i*2.4+natural(-.5,.5),rad=natural(.035,.125);
          const d=dir.clone().multiplyScalar(natural(.08,.21)).addScaledVector(x,cos(a)*rad).addScaledVector(y,sin(a)*rad);
          d.y+=.027*cos(a*2.4);
          const light=natural(.65,1.17)*(1+.33*d.y);
          const n=d.clone().cross(dir).normalize();
          const k=vert(q.clone().addScaledVector(n,.0068),tint(0x205251,light));
          vert(q.clone().addScaledVector(n,-.0068),tint(0x296657,light));
          vert(q.clone().add(d),tint(i%4===0?0xc4d99e:0x8bd3b6,light),.7);
          ix.push(k,k+1,k+2);
        }
      }
      const hue=tint(flower?0x87504b:0x584533),tip=tint(flower?0xaa5a52:0x708655);
      const main=[vec(0,0,0),vec(.055,.018,.26),vec(.027,.08,.53),vec(-.057,.09,.79),vec(-.11,.16,.976)];
      for(let j=0;j<4;j++){
        const from=main[j],to=main[j+1],hand=j%2?1:-1;
        rod(from,to,.012-j*.002,.01-j*.002,hue,tip);
        const side=point(to,hand*1.12+(hand<0?Math.PI:0),natural(.21,.36),natural(-.13,.17));
        rod(to,side,.007,.003,hue,tip);
        if(flower){
          leaf(to,hand*1.27,.164+.02*j,tint(0x729d66));
          leaf(lerp(to,side,.68),-hand*.7,.115+.01*j,tint(0xa2b86d));
          const n=vec(hand*.76,natural(-.69,1.),natural(-.72,.89)).normalize();
          bloom(side,n,natural(.056,.084));
          const bud=lerp(to,side,.72).addScaledVector(up,.041);
          flowerBud(lerp(to,side,.63),bud);
        }else{
          const dir=to.clone().sub(from).normalize();
          const other=side.clone().sub(to).normalize();
          needles(to,dir,24);needles(side,other,26);
          needles(lerp(to,side,.54),other,16);
        }
      }
      if(flower)bloom(main[4],vec(.25,.76,.67).normalize(),.087);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(c,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(flex,2));
      g.setAttribute('petalLocal',new T.Float32BufferAttribute(petalCoords,2));
      g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
      return g;
    }
    // The same small spring wave bends wood, painted sprays, instanced
    // stamens and their reflection. Outside the touched branch it is zero.
    const flowerPulse={value:new T.Vector4(0,0,0,-1)};
    const springMotion=`
      uniform vec4 flowerPulse;
      vec3 boughSway(vec3 p){
        if(flowerPulse.w<0.)return vec3(0.);
        vec3 offset=p-flowerPulse.xyz;
        float r2=dot(offset,offset);
        if(r2>12.25)return vec3(0.);
        float age=max(0.,flowerPulse.w-.097*sqrt(r2));
        float envelope=(1.-smoothstep(.06,12.25,r2))*exp(-1.73*age);
        return vec3(.121*sin(age*9.),-.223*sin(age*11.4),.107*sin(age*8.))*envelope;
      }
    `;
    const bladeMotion=springMotion+`
      vec3 gardenWind(vec3 p,float stiffness,float flutter){
        float phase=p.x*.43+p.z*.65+p.y*.29+gardenClock*1.13;
        float gust=sin(phase)+.39*sin(phase*.68+p.z*.49+gardenClock*.23);
        float twitch=sin(p.x*3.1+p.z*3.2+p.y*4.6+gardenClock*2.57);
        return stiffness*vec3(.049*gust+.014*twitch*flutter,.012*gust+.011*twitch*flutter,.03*gust);
      }
      vec3 droop(vec3 p,mat4 branch,float softness,out float key){
        key=dot(branch[3].xyz,vec3(9.53,3.7,21.37))+dot(branch[2].xyz,vec3(5.,8.,3.));
        float bend=.052-.295*pow(.5+.5*sin(key*.63),3.);
        p.y+=bend*softness*softness*length(branch[2].xyz);
        return p;
      }
      vec3 leafPose(vec3 p,vec4 root,vec3 eye,float tip,out float cover){
        float d=distance(eye,root.xyz);
        float phase=sin(dot(root.xyz,vec3(3.2,-2.57,1.19)));
        float lip=step(1.5,root.w);
        float lod=mix(1.,smoothstep(2.95+phase*.66+lip*3.25,7.7+phase+lip*2.16,d),min(1.,root.w));
        cover=mix(1.,smoothstep(2.85+phase*.66+lip*3.42,9.15+phase+lip*1.83,d),min(1.,root.w));
        float size=lod*(2.-lod);
        return mix(root.xyz,p,size)+gardenWind(p,tip,.91)*size;
      }
    `;
    const detailGroups=[];
    function prepareSprigs(flower){
      const g=sprig(flower);
      const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      mat.onBeforeCompile=shader=>{
        shader.uniforms.gardenClock=clock;
        shader.uniforms.gardenNight=nightMix;
        shader.uniforms.flowerPulse=flowerPulse;
        const vary='varying float blush; varying vec2 petalUV;varying float gardenSun;\n';
        shader.vertexShader=vary+'attribute vec2 petalLocal; uniform float gardenClock;\n'+bladeMotion+shader.vertexShader.replace('#include <project_vertex>',`
          vec3 local=(instanceMatrix*vec4(transformed,1.)).xyz;
          petalUV=petalLocal;
          float key;
          local=droop(local,instanceMatrix,uv.x,key);
          blush=.5+.5*sin(key+dot(position,vec3(1.8,2.57,3.2)));
          float lightPatch=sin(dot(local,vec3(1.15,3.46,-1.79))+.3*sin(gardenClock*.6+key*.03));
          gardenSun=.91+.13*lightPatch+.14*sin(dot(local,vec3(4.12,-1.4,.62)));
          local+=gardenWind(local,uv.x,uv.y);
          local+=boughSway(local);
          if(petalLocal.x<=0.&&local.x< -68.&&local.x> -82.&&local.z> -29.&&local.z< -20.){
            gardenSun*=.62;
          }
          vec4 mvPosition=modelViewMatrix*vec4(local,1.);
          gl_Position=projectionMatrix*mvPosition;
        `);
        shader.fragmentShader=vary+'uniform float gardenNight;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',`
          #include <normal_fragment_begin>
          float soft=smoothstep(.10,.60,diffuseColor.g);
          float warm=smoothstep(.24,.9,diffuseColor.r);
          vec3 rose=mix(vec3(.98,.63,.69),vec3(1.1,1.12,1.09),blush);
          diffuseColor.rgb*=gardenSun*mix(vec3(.8+.26*blush),rose,warm);
          vec3 dirEye=normalize(vViewPosition);
          float rim=1.-min(1.,abs(dot(normal,dirEye)));
          vec3 lightDir=mat3(viewMatrix)*normalize(mix(vec3(-.71,.88,.66),vec3(-.64,.47,-1.),gardenNight));
          float transmit=pow(max(0.,dot(-dirEye,lightDir)),2.)*max(0.,-dot(normal,lightDir));
          if(petalUV.x>0.){
            float fan=petalUV.y/(.22+petalUV.x);
            float vein=pow(.5+.5*cos(36.*fan+1.25*petalUV.x),5.);
            float fine=(1.-smoothstep(1.3,4.3,length(vViewPosition)))*(1.-petalUV.x);
            diffuseColor.gb*=1.-.24*vein*fine;
            diffuseColor.rgb+=vec3(.031,.017,.012)*petalUV.x;
          }
          totalEmissiveRadiance+=diffuseColor.rgb*(.113+.217*soft+.205*rim*rim+.44*transmit);
        `);
      };
      const stamps=[];
      const x=vec(1,0,0),y=vec(0,1,0),z=vec(0,0,1),up=vec(0,1,0);
      // Draw the extra cliff forks last, without advancing the bud sequence
      // for the next species or shifting the source of drifting petals.
      let keep;
      for(const fork of forks.concat(tips)){
        if(fork===tips[0])keep=budSeed;
        if(Boolean(fork.flower)!==flower)continue;
        const {q:base,b,size}=fork;
        const paths=fork.short?2:flower?6:4;
        const fullness=.5+.5*sin(base.x*2.62+base.y*1.78-base.z*3.21);
        for(let i=0;i<paths;i++){
          // One of the original sprays at each extended fork follows the
          // new shoot all the way to its tip. Keep the instance budget fixed.
          const edge=i===1?fork.edge:null;
          const q=edge?edge.tip:base;
          const a=(edge?edge.a:b+i*2.39996)+natural(-.47,.47);
          const tilt=edge?edge.tilt+natural(-.38,.29):natural(-.31,flower?1.39:.51);
          z.set(cos(a)*cos(tilt),sin(tilt),sin(a)*cos(tilt));
          x.crossVectors(up,z).normalize().applyAxisAngle(z,natural(-1.6,1.6));
          y.crossVectors(z,x);
          const s=edge?edge.len*natural(.66,1.15):size*natural(.55,1.15);
          if(i>=2&&i>=paths-Math.floor(fullness*(flower?2.55:1.43)))continue;
          if(Math.abs(q.x)<2.1+1.3*s&&Math.abs(q.z)<30)continue;
          const transform=new T.Matrix4().makeBasis(x,y,z).scale(vec(s,s,s)).setPosition(q);
          const center=g.boundingSphere.center.clone().applyMatrix4(transform);
          const radius=(g.boundingSphere.radius+.26)*s+.09;
          stamps.push({q,transform,center,radius,fine:i>=2});
        }
      }
      if(keep!==undefined)budSeed=keep;
      const mesh=new T.InstancedMesh(g,mat,stamps.length);
      mesh.name=flower?'花蕊凝露':'细针凝翠';
      mesh.receiveShadow=true;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.count=0;mesh.frustumCulled=false;
      group.add(mesh);
      // A coarse sphere around each 8-unit cell limits per-frame sprig work
      // to the crowns visible near the camera.
      const patches=new Map();
      for(const stamp of stamps){
        const {x,y,z}=stamp.q;
        const key=Math.floor(x/8)+128*Math.floor(z/8)+16384*Math.floor(y/8);
        let patch=patches.get(key);
        if(!patch){
          patch={center:vec(Math.floor(x/8)*8+4,Math.floor(y/8)*8+4,Math.floor(z/8)*8+4),items:[]};
          patches.set(key,patch);
        }
        patch.items.push(stamp);
      }
      detailGroups.push({mesh,patches:Array.from(patches.values())});
    }
    const temp=new T.Matrix4(),scale=vec(1,1,1);
    const seen=new T.Frustum(),clip=new T.Matrix4(),volume=new T.Sphere(vec(0,0,0),2.45);
    function updateSprigs(camera){
      if(!camera)return;
      camera.updateMatrixWorld();
      seen.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      placeSprigs(detailGroups,camera.position,seen);
    }
    function placeSprigs(groups,eye,frustum,cut=-Infinity){
      for(const {mesh,patches} of groups){
        let total=0;
        for(const {center,items} of patches){
          if(eye.distanceToSquared(center)>380)continue;
          for(const stamp of items){
            const d=eye.distanceToSquared(stamp.q);
            if(d>=(stamp.fine?60.84:156.25))continue;
            // Grow along the supporting wood. No alpha sorting or LOD cut.
            const fade=1.-T.MathUtils.smoothstep(Math.sqrt(d),stamp.fine?4.5:7,stamp.fine?7.8:12.5);
            if(fade<.018)continue;
            volume.center.lerpVectors(stamp.q,stamp.center,fade);
            volume.radius=stamp.radius*fade+.06;
            if(volume.center.y+volume.radius<cut||!frustum.intersectsSphere(volume))continue;
            temp.copy(stamp.transform).scale(scale.setScalar(fade));
            mesh.setMatrixAt(total++,temp);
          }
        }
        mesh.count=total;mesh.visible=total>0;
        if(total){
          mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,total*16);
          mesh.instanceMatrix.needsUpdate=true;
        }
      }
    }

    function bough(path,r0,r1,sides=5,base=0x584137,round=false,soilY=-1000,carve=false) {
      const first=bark.p.length/3;
      let axis=vec(1,0,0),arc=path[0].y;
      if(round){
        // Generate an even number of intervals per span; all shoots meet a ring of their parent.
        for(let k=0;k<(sides===11?21:path.length)*sides;k++)rand();
        path=new T.CatmullRomCurve3(path).getPoints((path.length-1)*2);
      }
      // Keep fork stations, garden layout and the order of bud colours stable
      // even when the wood between two stations gets extra subdivisions.
      const joints=path,phase=path[0].x*.93+path[0].z*1.7+arc*3.43;
      if(carve){
        for(let k=0;k<path.length*sides;k++)round?randomBud():rand();
        const n=path.length>12?1:path.length>6?3:4;
        if(n>1)path=new T.CatmullRomCurve3(joints).getPoints((joints.length-1)*n);
        sides=Math.min(14,sides+(r0>.15?5:2));
        for(let j=1;j<path.length-1;j++){
          if(j%n===0)continue;
          const p=path[j],s=Math.sin(Math.PI*(j%n)/n);
          const w=r0*s*(1-.7*j/path.length);
          p.x+=w*(.19*sin(phase+j*.84)+.078*sin(j*1.85));
          p.z+=w*.19*cos(phase+j*.68);
          p.y+=w*.22*sin(3.6*phase+j*.84);
        }
      }
      for(let j=0;j<path.length;j++){
        if(j)arc+=path[j].distanceTo(path[j-1]);
        const dir=path[Math.min(path.length-1,j+1)].clone().sub(path[Math.max(j-1,0)]).normalize();
        if(Math.abs(dir.dot(axis))>.98)axis=vec(0,0,1);
        const z=dir.clone().cross(axis).normalize(), x=z.clone().cross(dir).normalize();axis=x;
        const t=j/(path.length-1);
        const swell=carve?.14*sin(arc*4.7+phase)+.065*cos(arc*9.2-phase):0;
        const neck=carve&&soilY===-1000?-.61:carve?.41:.19;
        const r=T.MathUtils.lerp(r0,r1,t)*(1+neck*Math.exp(-t*14)+.055*sin(t*15)+swell);
        for(let k=0;k<sides;k++){
          const a=k/sides*tau;
          const flute=carve?sin(3*a+phase+t*3.8)+.6*sin(5*a+arc*1.32):0;
          const q=r*(1+(carve?flute*.135:sin(k*17.61+t*2.8)*.095));
          const p=path[j].clone().addScaledVector(x,cos(a)*q).addScaledVector(z,sin(a)*q);
          // Grain follows each curving limb. Two cylindrical projections avoid an angular seam.
          bark.anchors.push(path[0].x+r0*cos(a),path[0].z+r0*sin(a),arc,r);
          const value=carve?.88+.16*flute+.093*cos(a+phase+t*1.7):.78+.18*cos(k*13.16)+(round?natural(0,.18):range(0,.16));
          vertex(bark,p,tint(base,value),
            Math.max(0,p.y-soilY),sin(a*3+path[0].z));
          const a0=first+j*sides+k, a1=first+j*sides+(k+1)%sides;
          if(j)quad(bark,a0-sides,a1-sides,a1,a0);
        }
      }
      return joints;
    }
    // Root flares split across the shelf and dip back into the actual rock,
    // including on steep faces. Shorten a root if the ledge runs out.
    function rootFan(trunk,r,y,angle,wood,count){
      const origin=trunk[0],level=(y-origin.y)/(trunk[1].y-origin.y);
      const start=lerp(origin,trunk[1],level+.28);
      for(let k=0;k<count;k++){
        const a=angle+tau*k/count+.26*sin(origin.x+3.4*k);
        const path=[start],len=r*(4.6+1.74*sin(k*4.8+origin.z));
        for(let j=1;j<=5;j++){
          const t=j/5,v=point(origin,a+.26*sin(k*2.1+t*5.3),t*len);
          const h=world.terrainHeight(v.x,v.z);
          if(!Number.isFinite(h)||Math.abs(path.at(-1).y-h)>r*2.8||h>y+r)break;
          v.y=h+r*(.29-.31*t+.14*sin(k+t*7));
          path.push(v);
        }
        if(path.length<3)continue;
        path.at(-1).y-=.52*r;
        bough(path,r*.58,r*.021,5,wood,false,y,count>3);
        const v=point(path[1],a+.68,1.83*r);
        const h=world.terrainHeight(v.x,v.z);
        if(Number.isFinite(h)&&Math.abs(h-y)<2*r){
          v.y=h-.34*r;
          bough([path[1],point(path[1],a+.93,.96*r),v],r*.29,.009,3,wood,false,y);
        }
      }
    }
    // A flexible fan with a rounded surface and irregular shoulders. Keep grass and distant
    // plants to four triangles. Larger tree sprays wrap over and around each terminal shoot.
    function spray(b,origin,a,tilt,w,h,color,crown=false){
      const tx=rand()<.5?0:.5,ty=rand()<.5?0:.5;
      if(!crown)for(const city of world.cities){
        const deck=city.forecourt;
        if(!deck||origin.y>deck.y+.12||origin.y<deck.y-2.1)continue;
        // Include the spread of a low fan rooted just outside the landing.
        // A centre-only test lets its tips poke through the first stair.
        const pad=.21+.46*w+.73*h*Math.abs(cos(tilt));
        if(Math.abs(origin.x-deck.x)<deck.w+pad&&Math.abs(origin.z-deck.z)<deck.d+pad)return;
      }
      // Keep ground cover outside the carved pool rim without shifting the planting seed.
      if(!crown&&world.cities.some(c=>origin.y<c.pool.y+.1&&Math.hypot(origin.x-c.pool.x,origin.z-c.pool.z)<c.poolRadius+.07))return;
      const full=crown===true;
      const wood=full||crown==='shoot';
      // Flatten the highest buds into wind-trained pine pads. An upright
      // tuft on every fork formed a row of identical tips above the canopy.
      if(crown&&b===pine&&tilt>.5){
        const upright=(tilt-.5)*(.82+.18*sin(origin.z*2.8+origin.x*4.2));
        tilt-=upright*.83;
        a+=upright*.69*sin(origin.y*3.27+a*4.8);
        w*=1+.16*upright;
        h*=1-.17*upright;
      }
      const bow=crown?natural(-.19,.26):.17;
      const roll=crown?natural(-.41,.41):0;
      const taper=crown?natural(.72,1.25):1;
      const across=polar(a+Math.PI/2,w*.5,roll*h);
      const along=polar(a,cos(tilt)*h,sin(tilt)*h);
      const k=b.p.length/3;
      const skew=crown?.22*sin(a*3+w+h):0;
      function leaf(x,y){
        const t=2*x-1;
        // The bottom of a branch painting is empty up to its first stem.
        // Land that stem on the real fork, even on strongly tilted sprays.
        const v=origin.clone().addScaledVector(along,crown?.98*y:y-.075);
        const shoulder=crown?(.48+.72*y-.18*y*y):(.68+.36*y);
        v.addScaledVector(across,t*shoulder+skew*y);
        if(crown)v.y+=h*.106*t*cos(a+y*3.8);
        const curl=4*y*(1-y);
        v.y+=h*curl*(bow-.12*t*t);
        const n=polar(a,(y-.31)*.95,b===grass?.93:.54+.58*sin(tilt));
        n.addScaledVector(across,t/w).normalize();
        b.normals.push(n.x,n.y,n.z);
        const trained=wood&&origin.x< -68&&origin.x> -82&&origin.z> -29&&origin.z< -20;
        b.anchors.push(origin.x,origin.y,origin.z,trained?2:wood?1:0);
        const strength=(.35+.91*y+.09*curl)*taper;
        vertex(b,v,color.clone().multiplyScalar(strength),tx+.002+x*.496,
          ty+(crown?.036+y*.462:.002+y*.496));
      }
      if(full){
        for(let i=0;i<=2;i++)for(let j=0;j<=2;j++){
          leaf(j*.5,i*.5);
          const t=k+3*i+j;
          if(i&&j)quad(b,t-4,t-3,t,t-1);
        }
      }else{
        leaf(0,0);leaf(1,0);leaf(1,1);leaf(0,1);leaf(.5,.49);
        b.i.push(k,k+1,k+4,k+1,k+2,k+4,k+2,k+3,k+4,k+3,k,k+4);
      }
    }
    const blossomTwigs=[];
    function tree(x,y,z,s,flower,heading,ledge=false,setback=null) {
      const bed=[x,y,z,1.68*s,.71*s,14];
      if(setback){
        const [dx,dz,maxSize]=setback;
        const height=world.terrainHeight(x+dx,z+dz);
        if(Number.isFinite(height)&&Math.abs(height-y)<1.46){x+=dx;z+=dz;y=height;}
        s=Math.min(s,maxSize);
      }
      if(setback&&Math.abs(x)<28&&Math.abs(z)<33){bed[0]=x;bed[1]=y;bed[2]=z;}
      const near=!ledge&&Math.abs(x)<28&&Math.abs(z)<33;
      const wind=sin(1.264*x-.43*z);
      const spreadFactor=near?1:flower?.91+.12*wind:1.14+.25*wind;
      const vertical=near?1:flower?.97+.16*wind:1.03-.17*wind;
      const origin=vec(x,y-.25*s,z),wood=flower?0x8c5f52:0x6e5849;
      const grow=(r,dy,side=0)=>point(point(origin,heading,r*s,dy*s),heading+Math.PI/2,side*s);
      const trunk=[origin],lean=range(.18,.46)*(flower?.4:1),twist=range(1.8,2.75);
      for(let i=1;i<9;i++) {
        const y=i*(flower?.64:.7)*vertical;
        trunk.push(grow(lean*y+.36*sin(twist*y-1.2)+range(-.09,.09),y,.56*sin(y*1.33)+range(-.11,.11)));
      }
      limbs.push([trunk,s*(flower?.232:.32)]);
      const spine=new T.CatmullRomCurve3(trunk);
      const controls=near?spine.getPoints(24):trunk;
      bough(controls,s*(flower?.232:.32),s*.032,near?11:6,wood,!ledge,y,near);
      if(near){
        const keep=seed;
        rootFan(trunk,s*(flower?.232:.32),y,heading,wood,4);
        seed=keep;
      }

      for(let j=0;j<(ledge?2:5);j++) {
        const a=j*tau/5+range(-.4,.4);
        bough([lerp(origin,trunk[1],.82),point(origin,a,s*.52,s*.31),point(origin,a,s*range(.75,1.5),s*.13)],s*.14,.016,5,wood,false,y);
      }
      const count=ledge?5:flower?9:10, baseColor=flower?pick([0xffeee5,0xffedf0,0xfff8fd,0xffdee4]):pick([0x97c1bd,0x8ebfb4,0x8bb7c1,0xacccb0]);
      for(let j=0;j<count;j++){
        const f=j/(count-1),a=heading+j*2.399+range(-.58,.58);
        const root=trunk[Math.min(8,Math.floor(2.5+f*5.7))];
        const spread=spreadFactor*s*range(1.8,3.55)*(1-f*.61),lift=s*(flower?range(.76,2.14):range(-.12,.64));
        const main=flower||near?a:a+.46*Math.sin(heading-a);
        const bend=point(root,main+range(-.43,.05),spread*.31,lift*.5-s*.19);
        const fork=point(root,main+range(-.18,.23),spread*.72,lift*.72+s*.16);
        const tip=point(root,main,spread,lift+s*.33);
        const arm=[root,bend,fork,tip];
        const twigs=bough(near?new T.CatmullRomCurve3(arm).getPoints(6):arm,s*(.118-.062*f),s*.013,near?6:4,wood,!ledge);
        const shoots=near?6:ledge?3:4;
        for(let k=0;k<shoots;k++){
          const t=k<2?1.4+k*.37:2+(k-1)/(shoots-2);
          const n=(twigs.length-1)*t/3,lo=Math.floor(n);
          const base=lerp(twigs[lo],twigs[Math.min(twigs.length-1,lo+1)],n-lo);
          const b=a+(k%2?1:-1)*range(.27,1.72),size=s*range(.58,1.14)*(near?.92:1.12);
          const q=point(base,b,size*range(.43,1.07),size*(flower?range(.24,1.1):range(.06,.46)));
          const mid=point(base,b+.35,size*.34,size*.03);
          bough([base,mid,q],.036*s,.013*s,near?4:3,wood,near);
          forks.push({q,b,size,flower});
          if(flower)blossomTwigs.push({q,size});
          if(near){
            const v=point(mid,b-.9,size*.47,size*.26);
            bough([mid,v,point(v,b-.7,.18*size,.24*size)],.018*s,.004*s,3,wood,true);
            if(k%2)forks.push({q:v,b:b-.9,size:size*.72,flower});
            spray(flower?flowers:pine,v,b-.94,.63,size*1.11,size*.86,tint(baseColor),true);
          }
          const cards=near?7:ledge?5:6;
          for(let l=0;l<cards;l++){
            const angle=b+l*2.399+range(-.53,.53);
            const tilt=l===0?range(.91,1.41):flower?range(-.45,1.3):range(-.33,.79);
            const v=point(q,angle,range(-.009,.016)*size,range(-.009,.009)*size);
            const color=tint(baseColor,range(.75,1.25)*(.81+f*.42)*(1+.23*sin(tilt)));
            spray(flower?flowers:pine,v,angle,tilt,size*range(1.09,1.86),size*range(.68,1.39),color,near||l<2?true:'shoot');
          }
        }
      }
      if(!ledge)meadow(...bed);
    }
    const primary=[
      [14.3,20.1,1.13,0,2.9],[-14.5,19.4,1.1,0,3.42],[-7.25,15.7,1.02,1,1.8,[2.04,-3.24,.96]],
      [7.4,13.6,.92,1,.14],[-7.5,6.8,.79,1,2.2],[8.5,6.35,.76,1,.5],
      [-18,16.8,.9,0,3.5],[16.8,16.8,.87,1,5.3],[-20.3,-4.35,1.02,0,2.6],
      [23.75,-6.4,.95,0,6.2],[11.2,-17.4,.93,1,2.9],[-8.6,-14.6,.91,1,3.9],
      [-18.7,-15,.85,0,1.6],[17.5,-16.6,.8,0,1.2]
    ];
    for(const [x,z,s,b,a,shift] of primary)tree(x,cities[0].y,z,s,b,a,false,shift);
    // Set back the plantings along low passes. Entries are keyed by the
    // angular planting bed in each court and specify x/z offsets and size.
    const setbacks=[
      {},
      {1:[0,0,.67],3:[0,0,.67]},
      {1:[2.65,-3.25,.66],3:[0,0,.91],4:[.12,2.05,.57],5:[1.11,-1.8,.94]},
      {4:[0,0,.93],5:[2.57,1.32,.71],6:[2.66,4.73,.76]},
      {1:[-4.6,-2.84,.82],3:[2.44,-3.58,.65],4:[0,0,.67],5:[0,0,.91],
        6:[0,0,.96],8:[-4.1,1.89,.88],9:[-4.56,2.48,.85]}
    ];
    for(let i=1;i<cities.length;i++) {
      const c=cities[i];
      for(let j=0;j<10;j++){
        const a=j*tau/10+.29+.14*sin(i*19.38+j*7.16);
        if(Math.abs(cos(a))<.19||Math.abs(sin(a))<.16)continue;
        const radius=c.r*(.797+.105*cos(j*2.17+i*5.81));
        const x=c.x+cos(a)*radius,z=c.z+sin(a)*radius;
        if(world.landmarks.some(l=>Math.hypot(l.position.x-x,l.position.z-z)<4.8))continue;
        const y=world.terrainHeight(x,z);
        if(!Number.isFinite(y)||Math.abs(y-c.y)>1.6)continue;
        tree(x,y,z,range(.68,1.36),(i+j)%3===0||i===4&&j%5!==3,a+range(-.9,.9),false,setbacks[i][j]);
      }
    }

    // Blade clumps in the foreground and woody growth on exposed shelves.
    function shrub(p,a,s){
      const base=point(p,a,.04*s,-.13*s);
      for(let j=0;j<10;j++){
        const angle=a+j*2.4,h=range(.55,1.4)*s;
        const c=pick([0x99bc88,0x9ccab7,0xb9ce98,0x9fc0a0]);
        spray(pine,base,angle,range(.11,1.17),1.44*h,h,tint(c,range(.74,1.17)));
      }
    }
    for(const {x,y,z,a,s} of world.ledges||[]) {
      if(rand()<.47)tree(x,y,z,s,false,a+range(-.86,.86),true);
      shrub(vec(x,y,z),a,s*2.23);
    }
    function meadow(x,y,z,r,s,count) {
      for(let i=0;i<count;i++){
        const a=rand()*tau,d=r*Math.sqrt(rand()),w=s*range(.36,.92);
        const q=vec(x+cos(a)*d,y-.053,z+sin(a)*d);
        const actual=world.terrainHeight(q.x,q.z);
        if(!Number.isFinite(actual)||Math.abs(actual-y)>1.25)continue;
        q.y=actual-.045;
        if(Math.abs(q.x)<2.75&&Math.abs(q.z)<28)continue;
        if(Math.abs(q.x)<12.7&&Math.abs(q.z-22)<2.63)continue;
        const color=tint(pick([0xc0deae,0xe0d6af,0xbad1c1,0xa0c39c]),range(.72,1.13));
        spray(grass,q,a,range(.96,1.59),w*1.38,w,color);
        spray(grass,q,a+1.57,1.2,w*1.4,w*.81,color);
        if(i%6===1)spray(flowers,q,a,range(.72,1.56),w*.97,w*1.18,tint(0xffece9));
      }
    }
    for(const [index,c] of cities.entries()) {
      const count=c.r>22?72:40;
      for(let i=0;i<count;i++){
        const a=(i+rand()*.91)*tau/count,rr=c.r*(.96+.055*sin(a*3+c.x)+.045*sin(a*7));
        const inFall=world.falls[index].some(([theta,width])=>Math.abs(2*c.r*sin((a-theta)*.5))<width*.53+.9);
        const {x,y,z}=world.cities[index].edge?.(a)||{x:c.x+cos(a)*rr,z:c.z+sin(a)*rr,y:c.y};
        if(Math.min(Math.abs(x-c.x),Math.abs(z-c.z))<3.6)continue;
        const foot=vec(x,y,z);
        if(inFall)continue;
        if(rand()<.74)shrub(foot,a,range(.58,1.58));
        if(rand()<.5)meadow(x,y,z,.56,.74,7);
        if(rand()<.39){
          const reach=range(1.,2.47);
          for(let j=0;j<3;j++){
            let p=point(foot,a+Math.PI*.5,range(-.55,.55),-.12);
            const vine=[p],n=4+Math.floor(rand()*7);
            for(let k=0;k<n;k++) {
              p=point(p,a+sin(k*1.4+j)*.51,k===0?reach:k===1?.45:-.07,-(k===0?.09:range(.27,.61)));
              vine.push(p);
              spray(pine,p,a+range(-1.12,1.12),range(-1.45,-.61),range(.49,1.07),range(.66,1.2),tint(0x96bd91));
            }
            bough(vine,.032,.009,3,0x395b4b);
          }
        }
      }
      for(let i=0;i<28;i++){
        const a=i*2.4,r=c.r*range(.61,.86),x=c.x+cos(a)*r,z=c.z+sin(a)*r;
        if(Math.min(Math.abs(x-c.x),Math.abs(z-c.z))<4.1||world.landmarks.some(l=>Math.hypot(l.position.x-x,l.position.z-z)<4.4))continue;
        meadow(x,c.y,z,range(1.5,2.5),range(.55,.9),17);
        shrub(vec(x,c.y,z),a,range(.81,1.58));
      }
    }
    for(const side of [-1,1])for(let j=0;j<19;j++) {
      const x=side*range(3.45,5.25), z=j*1.08+4.55;
      meadow(x,cities[0].y,z,.94,range(.56,.87),12);
      if(rand()<.54)shrub(vec(x,cities[0].y,z),j*1.78,range(.78,1.22));
    }
    // Cascade strips turn over the edge and accelerate downwards, separating into silver filaments.
    function waterfall(c,a,width,height) {
      const rr=c.r*(.96+.055*sin(a*3+c.x)+.045*sin(a*7));
      const at=(u,r,y)=>vec(c.x+cos(a)*(r+rr)-sin(a)*u,c.y+y,c.z+sin(a)*(r+rr)+cos(a)*u);
      for(const side of [-1,1]){
        const p=at(side*width*.57,1.6,.7);
        meadow(p.x,p.y,p.z,1.06,.95,12);
      }
      for(let band=0;band<7;band++){
        const offset=(band/6-.5)*width*.84+range(-.16,.16),seed=rand(),fall=height*range(.72,1.1);
        const w=width*range(.125,.25), depth=range(1.3,3.5);
        for(let j=0;j<=32;j++) {
          const t=j/32, y=.68-t*t*fall;
          const r=-1.34+4.25*(1-Math.exp(-t*25))+depth*t;
          const spread=w*(1+t*.72+sin(t*7+seed*21)*.075);
          for(let i=0;i<=5;i++){
            const u=i/5,q=at(offset+(u-.5)*spread+.47*sin(t*3+seed*14)*t,r+.14*sin(u*7+seed*31+t*6),y);
            const k=vertex(water,q,new T.Color(seed,range(.75,1),j/32),u,t);
            if(i&&j)quad(water,k-7,k-6,k,k-1);
          }
        }
      }
      for(let i=0;i<14;i++){
        const p=at(range(-.67,.67)*width,range(3.1,6.5),-height*range(.32,.94));
        const w=range(.5,1.6)*width, h=w*range(.36,.68);
        for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]])vertex(foam,point(p,a+Math.PI/2,(x-.5)*w,(y-.5)*h),tint(0xcee7ee),x,y);
        const k=foam.p.length/3-4;quad(foam,k,k+1,k+2,k+3);
      }
    }
    waterfall(cities[0],1.03,5.9,32);waterfall(cities[0],2.29,7.3,37);
    waterfall(cities[0],-2.47,4.5,30);waterfall(cities[1],1.08,5.1,38);
    waterfall(cities[2],2.44,7.3,35);waterfall(cities[3],-.84,6.2,32);
    waterfall(cities[4],.48,5.6,32);waterfall(cities[4],1.1,3.1,25);

    // The cracks under the bell tower, galleries and moon terrace face the pass.
    // Keep the water in the existing two draw calls, independent of the grove seed.
    const plantingSeed=seed;
    seed=813901;
    for(const {x,y,z,width,lip,drift,drop,bands} of world.springs) {
      for(let band=0;band<bands;band++){
        const side=(band+.5)/bands-.5,phase=rand(),w=width*range(.68,2.15)/bands;
        const start=x+side*width, run=range(.72,1.23),fall=drop*range(.82,1.05);
        const split=width<1?.46*band:0;
        // Water leaves the rock nearly level, splits and fans out in the air.
        // Concentrate samples at the crest so the sheet rounds over the
        // ledge without an abrupt change of slope against the wet granite.
        const closeFall=x<-72,rows=closeFall?82:36,cols=closeFall?10:5;
        for(let j=0;j<=rows;j++){
          const d=j/rows,t=closeFall?d*(.36+.64*d):d;
          const spread=w*(1-.23*sin(t*5)+t*1.16+.14*sin(t*15+phase*32));
          for(let i=0;i<=cols;i++){
            const u=i/cols,swirl=sin(phase*37+u*6+t*4);
            const px=start+(u-.5)*spread+t*(side*.45+.41*sin(t*4+phase*24));
            const py=y+.13*swirl-.17*phase-t*t*fall-split;
            const extra=closeFall?.22*T.MathUtils.smoothstep(t,.02,.13):0;
            const pz=z+lip*(1-Math.exp(-t*23))+drift*t*run+.14*swirl+extra;
            const k=vertex(water,vec(px,py,pz),new T.Color(phase,run,width<1?-.53:-1),u,t);
            if(i&&j)quad(water,k-cols-2,k-cols-1,k,k-1);
          }
        }
      }
      for(let i=0;i<10;i++){
        const t=range(.25,.87),r=range(.72,1.44)*width;
        const p=vec(x+range(-.6,.6)*width,y-drop*t*t,z+lip+drift*t);
        const a=range(-.6,.6);
        for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]])vertex(foam,point(p,a,(u-.5)*r*2,(v-.5)*r),tint(0xcee7ee),u,v);
        const k=foam.p.length/3-4;quad(foam,k,k+1,k+2,k+3);
      }
    }
    seed=plantingSeed;

    // Wet stone gardens, ground orchids and groups of short azaleas.
    for(const {x,z,a,s} of world.beds){
      for(let i=0;i<7;i++){
        const angle=a+2.4*i+range(-.4,.4),r=range(.7,1.95)*s;
        const px=x+cos(angle)*r,pz=z+sin(angle)*r,py=world.terrainHeight(px,pz);
        if(!Number.isFinite(py)||Math.abs(px)<12.7&&Math.abs(pz-22)<2.7)continue;
        const p=vec(px,py,pz);
        if(i%3===0)shrub(p,angle,range(.75,1.25)*s);
        for(let j=0;j<3;j++){
          const size=range(.32,1.04)*s;
          const tone=pick([0xffd4ce,0xffede8,0xf4e6ba,0xeddafd]);
          spray(i%3===1?flowers:grass,p,angle+j*2.4,range(.68,1.42),size*1.44,size,tint(i%3===1?tone:0xc4df93));
        }
      }
      meadow(x,world.terrainHeight(x,z),z,1.97*s,.75,12);
    }
    // Low plants gather along the outer stone path, parting at the terrace steps.
    for(const city of world.cities.slice(1))for(const walk of city.walks){
      for(const {x,z,width,a} of walk.slice(5,12)){
        for(const sign of [-1,1]){
          const d=sign*(width*.5+range(.49,1.1)),px=x-d*sin(a),pz=z+d*cos(a);
          const y=world.terrainHeight(px,pz);
          if(!Number.isFinite(y)||Math.abs(city.floorY-y)>1.1)continue;
          if(world.landmarks.some(l=>Math.hypot(px-l.position.x,pz-l.position.z)<l.size*5.4+.54))continue;
          if(rand()<.4)shrub(vec(px,y,pz),a,range(.67,1.26));
          meadow(px,y,pz,.72,.79,7);
        }
      }
    }
    // Green crevices trace the outline of the higher pinnacles; leaves are planted on the rock.
    for(const [x,y,z,w,d] of world.terraces){
      for(let j=0;j<36;j++){
        const a=j*2.399;
        let q;
        for(let i=0;i<11;i++){
          const r=.57+.029*i,px=x+cos(a)*r*w,pz=z+sin(a)*r*d;
          const py=world.terrainHeight(px,pz);
          if(!Number.isFinite(py)||py<y-18||py>y-2.7)continue;
          q=vec(px,py,pz);
          if(py<y-5&&rand()<.36)break;
        }
        if(!q)continue;
        const s=range(.47,1.36);
        shrub(q,a,s);
        if(j%5===1)for(let u=0;u<6;u++){
          const origin=point(q,a+sin(u*1.54+j)*.65,.18+u*.17,-u*.46);
          spray(pine,origin,a+sin(u*2+j),-1.14,1.19-u*.1,.91,tint(0x789991));
        }
      }
    }
    // The upper courtyards need silhouettes at the scale of the stone, not
    // an even hedge. Sample the real shoulders, let a pine lean out into
    // open air, and keep the railed paths clear. A sapling and its elder
    // often share a ledge, with the young tree reaching more vertically.
    const rooted=[];
    const allowed=(x,z,spacing)=>!rooted.some(p=>(x-p.x)**2+(z-p.z)**2<(spacing+p.r)**2);
    const rock=(x,z)=>{
      const y=world.terrainHeight(x,z);
      return Number.isFinite(y)?vec(x,y,z):null;
    };
    const tips=[];
    // The old pine at the head of the waterfall has no shelf on the
    // downhill side. Long exposed roots curl back into two cracks on its left.
    function waterfallPine(trunk,wood,y){
      const o=trunk[0];
      const at=(x,h,z)=>vec(o.x+x,y+h,o.z+z);
      const keep=seed;
      const main=lerp(o,trunk[1],.94),lower=lerp(o,trunk[1],.74);
      const fan=[
        [main,at(-.12,.57,.36),at(-.28,.23,.44),at(-.48,-.12,.48),
          at(-.64,-.28,.42),at(-.88,-.39,.46),at(-1.28,-.92,.52)],
        [lower,at(.16,.39,.34),at(.22,.06,.36),at(.13,-.24,.34),
          at(-.17,-.45,.39),at(-.49,-.57,.47),at(-.7,-.72,.33)],
        [lower,at(-.22,.23,.19),at(-.41,-.11,.14),at(-.68,-.40,.19),
          at(-.93,-.44,.13),at(-1.22,-.81,.21)],
        [main,at(.18,.43,.18),at(.34,.27,-.03),at(.41,.06,-.35),at(.38,-.3,-.45)]
      ];
      for(const [i,r] of fan.entries())bough(r,i===0?.158:.113,.013,7,wood,false,y,true);
      bough([fan[0][3],at(-.53,-.27,.66),at(-.79,-.39,.69),at(-.9,-.6,.65),
        at(-1.22,-.98,.65)],.064,.009,5,wood,false,y,true);
      bough([fan[1][2],at(.27,-.09,.28),at(.22,-.33,.21),at(.04,-.66,.1)],
        .044,.009,4,wood,false,y,true);
      seed=keep;
    }
    function cliffTree(foot,direction,h,reach,flower=false,young=false){
      const {x,y,z}=foot;
      rooted.push({x,z,r:h*.27});
      const pass=x< -44&&x> -83&&z> -43&&z< -21;
      const lip=x< -68&&x> -82&&z> -29&&z< -20;
      const veteran=Math.hypot(x+75.43,z+26.63)<.24;
      if(pass&&flower){h*=.72;reach*=.69;}
      // Ease the forks in front of the moon while preserving the layout of
      // every other tree. The original control points stay on the curve.
      function branch(path,r0,r1,sides,wood,soil){
        return bough(path,r0,r1,sides,wood,false,soil,pass);
      }
      const wood=flower?0x905e52:0x725749;
      const barkColor=flower?pick([0xffc7cf,0xfff8f2,0xffece3,0xf6bfce]):
        pick([0xa3c6b3,0x99c2c4,0x8fbfb7,0xb7d5ae,0xa3c6ce]);
      const span=flower?.44:young?.31:.49;
      const skew=range(-.32,.32),off=range(-.16,.16);
      const station=(out,top,side)=>point(point(foot,direction,reach*out,h*top),direction+Math.PI*.5,h*side);
      const trunk=[station(0,-.08,0),station(.12,.16,off*.46),
        station(.49,.34,off),station(.61,.53,skew*.44),
        station(.55,.71,off*.49+skew*.51),station(.95,.86,skew),station(1,1,skew+off*.54)];
      limbs.push([trunk,h*(young?.044:.05)]);
      branch(trunk,h*(young?.044:.05),.009*h,young?4:5,wood,y);
      if(pass||!young){
        const keep=seed;
        if(veteran)waterfallPine(trunk,wood,y);
        else rootFan(trunk,h*(young?.044:.05),y,direction,wood,pass?6:3);
        seed=keep;
      }
      function tuft(q,a,size,light,detail){
        if(flower)blossomTwigs.push({q,size});
        // Sprays overlap at skewed angles about a real fork; no turn-to-camera planes.
        // The thickest twigs carry the same volumetric buds and needles as garden trees.
        if(detail)forks.push({q,b:a,size:size*.86,flower,short:true});
        if(lip&&!detail)tips.push({q,b:a,size:size*.83,flower,short:!flower});
        const n=young?3:detail?5:4;
        for(let j=0;j<n;j++){
          const b=a+j*2.4+range(-.35,.35);
          const lift=j===0?range(.63,1.42):flower?range(-.51,1.1):range(-.31,.64);
          const w=size*range(1.43,2.39),l=size*range(.79,1.46);
          const shade=lip&&!flower?.73:1;
          spray(flower?flowers:pine,q,b,lift,w,l,tint(barkColor,range(.76,1.38)*light*shade),detail||lip?'shoot':'tuft');
        }
      }
      const branches=young?5:7;
      const hand=rand()>.5?1:-1;
      for(let i=0;i<branches;i++){
        const t=i/(branches-1),root=trunk[Math.floor(2+3.45*t)];
        const a=direction+hand*(i%2?-1:1)*range(.53,1.87);
        const len=span*h*(1-.49*t)*range(.67,1.34);
        const bend=point(root,a+range(-.5,.5),len*.49,-.093*len);
        const tip=point(root,a,len,range(-.11,.41)*len+(flower?.36*len:0));
        if(veteran){
          // The low branch tracks the shelf, with its weight out over the spray.
          if(i===0){
            bend.set(-74.92,20.28,-24.18);
            tip.set(-73.36,20.55,-23.52);
          }
          // Lift from below the crotch, then bow outwards. The buried
          // first section keeps the open tube end inside the parent limb.
          const prev=trunk[trunk.indexOf(root)-1];
          const heel=lerp(root,prev,i===0?.61:.18);
          const elbow=lerp(root,bend,i===0?.56:.37);
          elbow.y-=(i===0?.028:.092)*len;
          const keep=seed;
          if(i===0){
            // The first limb emerges lower than its opposite. Hide the end
            // inside the trunk, then taper up from a vertical branch collar.
            const collar=lerp(root,prev,.39);
            collar.x+=.13;collar.z+=.022;
            branch([heel,collar,elbow,bend,tip],len*.052,len*.008,8,wood);
          }else branch([heel,elbow,bend,tip],len*.054,len*.008,6,wood);
          seed=keep;
          for(let j=0;j<9;j++)rand();
        }else branch([root,bend,tip],len*.064,len*.012,3,wood);
        const size=h*range(.21,.287)*(1-.22*t);
        const light=(.76+.54*t)*range(.82,1.21);
        tuft(tip,a,size,light,!young&&i%2===0);
        if(pass){
          // A lateral shoot breaks the hollow triangle between each knuckle
          // and the next pad of needles. Buds replace the fans at arm's length.
          const keep=seed,oldBud=budSeed;
          const b=a+hand*range(-1.32,-.44),w=size*range(.44,.84);
          const joint=point(bend,b+.31,w*.52,w*range(-.28,.21));
          const end=point(joint,b,w*.62,w*(flower?.65:.31));
          const split=point(joint,b-1.07,w*.48,w*range(.08,.47));
          bough([bend,joint,end],w*.059,.008,3,wood,false,y,true);
          bough([joint,lerp(joint,split,.55),split],w*.028,.005,3,wood,false,y,true);
          for(const [q,az] of [[end,b],[split,b-1.07]]){
            tips.push({q,b:az,size:w*.63,flower,short:true});
            for(let u=0;u<3;u++)
              spray(flower?flowers:pine,q,az+1.91*u,range(.04,.81),w,w*.87,tint(barkColor,light*range(.81,1.21)*(lip&&!flower?.75:1)),'shoot');
          }
          seed=keep;budSeed=oldBud;
        }
        if(!young||i===0||i===3){
          const side=a+hand*range(.54,1.49);
          const q=point(bend,side,size*.56,size*range(.14,.61));
          branch([bend,q],size*.047,.009,3,wood);
          tuft(q,side,size*range(.55,.96),light*.91,false);
        }
      }
      tuft(trunk[6],direction,h*range(.215,.31),1.28,!young);
    }
    // Gather real points near an outer corner. Favour a high shelf that has
    // air on its outward side. Recessed shelves are used for hanging stems.
    function shoulder(x,y,z,w,d,side,end){
      let best,score=-Infinity;
      for(let j=0;j<38;j++){
        const u=range(.42,1.17),v=range(.32,1.28);
        const px=x+w*.5*side*u,pz=z+d*.5*end*v;
        if(Math.abs(px-x)<w*.5+.13&&Math.abs(pz-z)<d*.5+.13)continue;
        const p=rock(px,pz);
        if(!p||p.y>y-2.72||p.y<y-12.5||!allowed(px,pz,1.9))continue;
        const level=p.y+u*2.18+v*1.28+rand()*.65;
        if(level>score){best=p;score=level;}
      }
      return best;
    }
    function tendril(root,direction,len){
      const start=point(root,direction,-.16,-.11);
      const stem=[start,point(root,direction,.43,.27)];
      const n=Math.ceil(2.15*len);
      const phase=rand()*tau;
      for(let i=0;i<=n;i++){
        const t=i/n;
        const q=point(root,direction+.4*sin(phase+t*6),.71+.84*t,-len*t);
        stem.push(q);
        const a=direction+range(-1.29,1.29),s=range(.84,1.52)*(1-.55*t);
        spray(pine,q,a,range(-1.35,.34),s*1.56,s,tint(0xb1c695,.9+sin(phase+t*4)*.25),'tuft');
        if(i<4&&rand()<.31)spray(flowers,q,a-.4,-1.36,s*.78,s*.66,tint(0xefd3e2),'tuft');
      }
      bough(stem,.046,.01,3,0x47624b);
    }
    for(const [i,[x,y,z,w,d]] of world.terraces.entries()){
      let primaries=0;
      const first=i%2===0?1:-1;
      for(const end of [1,-1])for(const side of [first,-first]){
        const p=shoulder(x,y,z,w,d,side,end);
        if(!p)continue;
        const heading=Math.atan2(p.z-z,p.x-x)+range(-.38,.38);
        const tall=primaries===0||rand()<.27;
        const h=tall?range(5.12,7.73):range(2.95,4.62);
        const reach=h*range(.39,.78);
        cliffTree(p,heading,h,reach,(i===0||i===4||i===7)&&primaries===0);
        primaries++;
        for(const hand of [1,-1]){
          const q=point(p,heading+hand*1.48,range(1.63,3.75)),pt=rock(q.x,q.z);
          if(!pt||Math.abs(pt.y-p.y)>5.6||pt.y>y-2.88)continue;
          if(Math.abs(pt.x-x)<.5*w+.29&&Math.abs(pt.z-z)<.5*d+.29)continue;
          if(allowed(pt.x,pt.z,.46)&&rand()<.8)cliffTree(pt,heading+hand*.74,h*range(.36,.71),reach*.44,false,true);
          tendril(pt,heading,range(2.3,5.6));
        }
      }
    }
    // Let small groves trail down the fissures towards the cloud bank.
    // The narrower bridge piers are left clear of tall growth.
    for(const [i,p] of world.ledges.entries()){
      if(Math.abs(p.x)<8||Math.abs(p.x)<17&&p.z>12)continue;
      const isHigh=p.y>14;
      if(!allowed(p.x,p.z,1.35)||rand()>(isHigh?.95:.53))continue;
      const h=range(2.6,4.85)*(isHigh?1.11:.84);
      const root=vec(p.x,p.y,p.z);
      cliffTree(root,p.a+range(-.66,.66),h,h*range(.36,.78),i%8===2,true);
      if(rand()<.68)tendril(root,p.a,range(1.35,4.84));
    }
    // Short trailing sprays wrap the wet rock lips, leaving the water clear.
    const groveSeed=seed;
    seed=9448;
    for(const [x,z,a,len] of [[-79.32,-23.73,1.2,4.7],[-79.73,-23.36,1.81,2.7],
        [-73.65,-24.22,1.4,3.9],[-73.16,-24.13,1.18,2],[-66.41,-26.15,1.76,3.6],
        [-65.87,-26.04,1.31,5.2],[-66.75,-26.13,1.9,2.55],[-49.92,-32.1,1.39,3.35]]){
      const ledge=rock(x,z);
      if(ledge&&ledge.y>9)tendril(ledge,a,len);
    }
    seed=groveSeed;
    // Keep central approaches open. Young trees gather in two or three loose
    // groups per outer city, with different proportions of blossom and pine.
    for(const [i,c] of cities.entries()){
      if(!i)continue;
      const city=world.cities[i];
      const phase=rand()*tau;
      for(let j=0;j<4;j++){
        const angle=phase+j*2.4;
        for(let k=0;k<8;k++){
          const a=angle+range(-.24,.29),r=c.r*range(.63,.98);
          const x=c.x+cos(a)*r,z=c.z+sin(a)*r;
          if(Math.min(Math.abs(x-c.x),Math.abs(z-c.z))<5.7||!allowed(x,z,1.18))continue;
          if(city.pool&&Math.hypot(x-city.pool.x,z-city.pool.z)<city.poolRadius+.48)continue;
          if(world.falls[i].some(([a0,w])=>Math.abs(2*r*sin((a-a0)*.5))<w*.5+1.6))continue;
          if(world.landmarks.some(l=>Math.hypot(l.position.x-x,l.position.z-z)<l.size*5.23+1.96))continue;
          if(city.walks.some(path=>path.some(p=>Math.hypot(x-p.x,z-p.z)<p.width*.5+1.21)))continue;
          const p=rock(x,z);
          if(!p||Math.abs(p.y-c.y)>1.2)continue;
          const edgeHeight=i===3&&x<0&&z<59?2.78:i===4&&z>16?2.66:i===2&&x<51&&z>1?3.16:4.94;
          const h=range(2.34,edgeHeight);
          const flower=rand() < [0,.14,.34,.26,.55][i];
          cliffTree(p,a+range(-.8,1.24),h,h*range(.11,.32),flower,true);
          meadow(x,p.y,z,1.23,.63,6);
        }
      }
    }

    // Along the lip, search below the stone moulding for a seam in the
    // rock. A long first arm breaks up the exposed straight horizontal edge.
    const foreground=[-.28,.118,.164,-.125,-.22,.246,-.225,.245,.042,.26];
    for(const [i,[x,y,z,w,d]] of world.terraces.entries()){
      const ideal=foreground[i]*w;
      let site,quality=-Infinity;
      for(let j=0;j<104;j++){
        const u=x+ideal+range(-.133,.133)*w,v=z+d*.5+range(.15,1.72);
        const p=rock(u,v);
        if(!p||p.y>y-2.73||p.y<y-9.17||!allowed(u,v,1.51))continue;
        const score=p.y-.33*Math.abs((u-x)-ideal)+range(-.39,.39);
        if(score>quality){quality=score;site=p;}
      }
      if(!site)continue;
      const dir=Math.PI*.5+(ideal>0?-1:1)*range(.18,.69);
      const height=Math.min(8.58,y-site.y+range(1.64,3.85));
      cliffTree(site,dir,height,height*range(.49,.71),i===3||i===9);
      for(const hand of [1,-1]){
        const p=rock(site.x+hand*range(1.82,3.61),site.z+range(-.4,.73));
        if(!p||p.y<site.y-6||p.y>y-2.91)continue;
        if(allowed(p.x,p.z,.57))cliffTree(p,dir+hand*.79,height*range(.44,.8),height*.37,false,true);
        shrub(p,dir,range(1.2,2.12));
        tendril(p,dir,range(2.7,6.1));
      }
    }
    // Small groups of flowering climbers root in the recessed ledge of
    // the plinth, passing over the cornice and tapering into the haze.
    function hangingGarden(root,angle,count,depth){
      const shade=pick([0xffded8,0xffcdd9,0xecd1fc,0xffecdd]);
      for(let k=0;k<count;k++){
        const f=k/(count-1),size=range(.61,1.27);
        const p=point(root,angle+Math.PI*.5,(f-.5)*count*.66);
        const stem=[point(p,angle,-.29,.12)];
        const n=Math.ceil(depth*(.45+.66*sin(f*3.14))*range(1.67,3.16));
        let q=p;
        for(let i=0;i<=n;i++){
          const t=i/n;
          const a=angle+sin(i*.7+k)*.44;
          q=point(q,a+(i>1?Math.PI*.5:0),i>1?.093*sin(k+i*1.28):.39,i>0?-.386:.18);
          stem.push(q);
          const w=(1.1-.58*t)*range(.81,1.37)*size;
          spray(pine,q,a+range(-1.,1.),range(-1.17,.33),1.79*w,w,tint(0x9fd092,range(.68,1.27)),'tuft');
          if(i<3||rand()<.16)spray(flowers,q,a+range(-.8,.8),range(-1.4,.52),w,w*1.02,tint(shade,range(.78,1.22)),'tuft');
        }
        bough(stem,.036,.009,3,0x556346);
      }
    }
    for(const [i,[x,y,z,w,d]] of world.terraces.entries()){
      const side=foreground[i]<0?1:-1;
      const px=x+side*(w*.5-range(2.07,3.24));
      hangingGarden(vec(px,y-1.07,z+d*.5+.16),Math.PI*.5,5+i%3,range(2.09,4.65));
      if(i%3!==1)hangingGarden(vec(x+side*(w*.5+.16),y-1.07,z+d*.22),side>0?0:Math.PI,4,range(1.76,3.7));
    }

    // Extend selected outer forks beyond the dense interior. A curved twig
    // holds two uneven fans, often separated by a little bare wood. The new
    // tips share the same physical stems in the main view and the reflection.
    function finishTips(){
      const oldSeed=seed,oldBud=budSeed;
      seed=730123;budSeed=428909;
      for(const fork of forks){
        const {q,b,size,flower,short}=fork;
        if(size<.41||rand()>(short?.73:flower?.55:.46))continue;
        const a=b+range(-1.12,1.12),lean=range(-.36,.36);
        const hang=rand()<.21;
        const dy=hang?range(-.64,-.26):range(-.05,flower?.87:.41);
        const reach=size*range(.64,short?1.14:1.03);
        const knuckle=point(q,a+lean,reach*.49,reach*(dy*.26-.06));
        const tip=point(knuckle,a-lean*.62,reach*.51,reach*(dy*.74+.06));
        if((Math.abs(tip.x)<2.8&&Math.abs(tip.z)<30)||
            (tip.x-5.3)**2+(tip.z-16)**2+(tip.y-12.29)**2<.95||
            (tip.x+9.27)**2+(tip.z-19.87)**2+(tip.y-10.93)**2<1.75)continue;
        const len=size*range(.38,.68),tilt=hang?range(-.89,-.34):range(.1,flower?.95:.52);
        const wood=flower?0x925a4c:0x735135;
        bough([q,knuckle,tip],size*.015,size*.0045,3,wood);
        fork.edge={tip,a,tilt,len};
        const leaves=flower?flowers:pine;
        const col=flower?pick([0xffb5ca,0xffd9cf,0xffede4,0xfff7eb]):pick([0xb7d3b2,0xb8d7bf,0x8dbcba]);
        spray(leaves,tip,a,tilt,len*range(.87,1.29),len,tint(col,range(.94,1.52)),'shoot');
        const side=a+(rand()<.5?-1:1)*range(.87,1.42);
        spray(leaves,rand()<.59?knuckle:tip,side,tilt*.55+range(-.5,.32),
              .95*len,len*range(.54,.89),tint(col,range(.74,1.18)),'shoot');
      }
      seed=oldSeed;budSeed=oldBud;
    }
    finishTips();

    // A seamless bark tile, independent of the world layout seed. Store the raised flakes,
    // directional slope and damp moss flecks separately so that shadows keep their detail.
    function barkRelief(){
      const n=256,d=new Uint8Array(n*n*4),h=new Float32Array(n*n);
      let state=36214;
      const field=Float32Array.from({length:n*n},()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296));
      const mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
      function noise(u,v,w,h){
        const x=u*w,y=v*h,i=Math.floor(x),j=Math.floor(y),s=ease(x-i),t=ease(y-j);
        const x0=i&(w-1),x1=(i+1)&(w-1),a=n*(j&(h-1)),b=n*((j+1)&(h-1));
        return mix(mix(field[a+x0],field[a+x1],s),mix(field[b+x0],field[b+x1],s),t);
      }
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const i=y*n+x,u=x/n,v=y/n;
        const mottled=noise(u,v,8,8)*.55+noise(u,v,16,16)*.27+noise(u,v,64,64)*.18;
        const twist=u+.05*(mottled-.5)+.019*(noise(u,v,8,32)-.5);
        const vein=noise(twist,v,32,8)*.66+noise(twist,v,64,16)*.34;
        const fissure=Math.abs(vein-.43);
        const cut=1-Math.min(1,fissure*15);
        // Broken lips on the bark plates, with short fissures where flakes lift.
        const split=Math.abs(noise(twist,v+.081*(vein-.5),16,8)-.51);
        const cross=(1-Math.min(1,split*19))*Math.max(0,1-fissure*4);
        const lip=Math.max(0,1-Math.abs(fissure-.086)*21);
        h[i]=.23+.28*vein+.32*mottled-.235*cut+.14*(field[i]-.5)+.081*lip-.165*cross;
        h[i]=Math.max(.01,Math.min(.99,h[i]));
        d[4*i]=Math.round(h[i]*255);
        d[4*i+2]=Math.floor(255*(.60*mottled+.18*noise(u,v,32,64)+.22*field[i]));
        d[4*i+3]=255;
      }
      for(let i=0;i<h.length;i++){
        const grad=h[(i&~255)|((i+1)&255)]-h[(i&~255)|((i-1)&255)];
        d[4*i+1]=Math.round(128+Math.max(-126,Math.min(126,grad*178)));
      }
      const tex=new T.DataTexture(d,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
      tex.needsUpdate=true;return tex;
    }
    const ridges=barkRelief();
    const trunkMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x16151a});
    trunkMat.onBeforeCompile=shader=>{
      shader.uniforms.barkMap={value:ridges};
      shader.uniforms.gardenNight=nightMix;
      shader.uniforms.flowerPulse=flowerPulse;
      const coords='varying vec4 bole;varying vec2 rootLevel;\n';
      shader.vertexShader=coords+springMotion+'attribute vec4 wood;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbole=wood;rootLevel=uv;transformed+=boughSway(position);');
      shader.fragmentShader=coords+'uniform sampler2D barkMap; uniform float gardenNight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 primary=texture2D(barkMap,bole.xz*vec2(1.32,.82)).rgb;
        vec3 fine=texture2D(barkMap,bole.yz*vec2(1.96,1.72)).rgb;
        float depth=smoothstep(.012,.082,bole.w);
        vec3 plate=texture2D(barkMap,bole.xz*vec2(.31,.23)+.085*vec2(bole.y,rootLevel.y)).rgb;
        float grain=primary.r*.53+fine.r*.24+plate.r*.23;
        float cover=primary.b*.44+fine.b*.2+plate.b*.36;
        float wet=1.-smoothstep(.0,1.21,rootLevel.x+.16*rootLevel.y);
        float moss=smoothstep(.498,.68,cover+.126*wet)*wet;
        float cleft=smoothstep(.42,.56,plate.r);
        float silver=smoothstep(.57,.72,cover)*depth;
        diffuseColor.rgb*=mix(.86,clamp(1.+4.23*(grain-.5),.19,1.66)*(.69+.53*cleft),depth);
        diffuseColor.rgb+=vec3(.099,.117,.104)*silver;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.061,.121,.057)*(.42+1.46*grain),moss*.91);
      `).replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        #if __VERSION__ >= 300
          // Derive the slope in the bent branch frame, also on horizontal limbs.
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
          vec3 a=cross(dy,normal),b=cross(normal,dx);
          float area=dot(dx,a);
          float relief=.021*primary.r+.006*fine.r+.058*plate.r;
          vec3 bump=a*dFdx(relief)+b*dFdy(relief);
          normal=normalize(normal-sign(area)*depth*bump/max(abs(area),1.e-7));
        #else
          vec3 across=cross(mat3(viewMatrix)*vec3(.05,1.,.09),normal);
          normal=normalize(normal+across*(.78*(primary.g-.5)+.53*(fine.g-.5))*depth);
        #endif
        vec3 moon=mat3(viewMatrix)*normalize(mix(vec3(-.91,.66,.58),vec3(-.637,.425,-1.),gardenNight));
        float edge=1.-abs(dot(normalize(vViewPosition),normal));
        float catchLight=smoothstep(-.42,.86,dot(normal,moon));
        vec3 rim=mix(vec3(.16,.12,.072),vec3(.068,.115,.151),gardenNight);
        totalEmissiveRadiance+=rim*(.32+.68*cleft)*catchLight*(edge*edge+.32*silver);
        vec3 sky=mat3(viewMatrix)*normalize(vec3(-.54,.41,.75));
        float bounce=smoothstep(-.35,.88,dot(normal,sky))*(.17+.83*cleft);
        totalEmissiveRadiance+=depth*diffuseColor.rgb*vec3(.23,.27,.32)*(.12+bounce)*(.75+.33*gardenNight);
      `);
    };
    const garden=world.mirrorGarden={
      bark:finish(bark,trunkMat,'松枝虬虬',true),leaves:[],clock,bladeMotion,detailGroups,placeSprigs,flowerPulse
    };
    const leafMats=[];
    for(const [b,kind,name] of [[pine,'pine','云松翠盖'],[flowers,'flowers','海棠花枝'],[grass,'grass','兰草花径']]){
      const mat=new T.MeshLambertMaterial({map:paintedSpray(kind),vertexColors:true,side:T.DoubleSide,
        color:kind==='pine'?0xdddccd:kind==='grass'?0xe6ebe8:0xfffcf9,
        alphaTest:kind==='grass'?.22:kind==='pine'?.24:.21});
      mat.onBeforeCompile=shader=>{
        shader.uniforms.gardenClock=clock;
        shader.uniforms.gardenNight=nightMix;
        shader.uniforms.flowerPulse=flowerPulse;
        const vary='varying float dapple,leafCover;\n';
        shader.vertexShader=vary+'attribute vec4 wood;\nuniform float gardenClock;\n'+bladeMotion+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float tip=fract(2.*uv.y);
          float wind=sin(position.x*.62+position.z*.77+gardenClock*.68);
          float u=dot(position,vec3(2.13,1.74,-1.51))+.27*wind;
          float v=dot(position,vec3(-3.34,1.21,2.56))-.22*wind;
          dapple=.93+.24*sin(u)+.16*cos(v)+.091*wind;
          // Different boughs change detail at slightly different depths.
          // The outer contour survives until the individual shoots are open.
          transformed=leafPose(position,wood,cameraPosition,tip,leafCover);
          transformed+=boughSway(transformed);`);
        shader.fragmentShader=vary+'uniform float gardenNight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec4 twig=texture2D(map,vMapUv,-.32);
          float dist=length(vViewPosition);
          float close=1.-smoothstep(3.,13.,dist);
          vec2 local=fract(vMapUv*2.);
          float margin=min(min(local.x,local.y),min(1.-local.x,1.-local.y));
          float mask=twig.a*smoothstep(.009,.078,margin);
          // Use the contours of the spray itself for the edge threshold.
          // Screen-space noise here made the leaves crawl during slow pans.
          float farView=smoothstep(8.,54.,dist);
          float filigree=smoothstep(.29,.52,length(local-vec2(.5,.43)));
          mask*=1.-.37*close;
          mask*=mix(.10,1.,sqrt(leafCover));
          mask-=(.052+.109*filigree)*smoothstep(5.,14.,dist)*(1.-.61*farView);
          vec3 spray=twig.rgb/max(twig.a,.058)*dapple;
          spray*=mix(vec3(.73,.8,.89),vec3(1.11,1.08,.99),smoothstep(.1,.78,local.y));
          diffuseColor*=vec4(spray,mask);`)
          .replace('#include <normal_fragment_begin>',`
          #include <normal_fragment_begin>
          normal=normalize(vNormal);
          vec3 view=normalize(vViewPosition);
          vec3 lightDir=mat3(viewMatrix)*normalize(mix(vec3(-.91,.66,.58),vec3(-.637,.425,-1.),gardenNight));
          float back=pow(max(0.,dot(-view,lightDir)),3.);
          float rim=1.-abs(dot(normal,view));
          // Light scatters through the tuft and warms the youngest tips.
          float vein=1.-smoothstep(.22,.69,twig.a);
          float scattering=.097+.13*rim*rim+back*(.17+.26*rim)+.11*vein;
          totalEmissiveRadiance+=diffuseColor.rgb*scattering*mix(vec3(1.08,1.,.89),vec3(.8,1.,1.06),gardenNight);`);
      };
      const mesh=finish(b,mat,name,kind!=='grass');
      if(kind!=='grass')garden.leaves.push(mesh);
      leafMats.push(mat);
    }
    prepareSprigs(true);prepareSprigs(false);
    const common='varying vec2 coord; varying vec3 data; uniform float t,night;';
    function veil(b,name,vertex,fragment) {
      const material=new T.ShaderMaterial({uniforms:{t:clock,night:nightMix},transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true,
        vertexShader:common+'void main(){coord=uv;data=color;vec3 p=position;'+vertex+'gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader:common+fragment});
      const mesh=finish(b,material,name);mesh.receiveShadow=false;mesh.renderOrder=-2;
      if(b===water)world.cascadeMaterial=material;
    }
    veil(water,'云中飞瀑','p.x+=.095*sin(t*1.5+p.y*.37+color.r*24.)*uv.y;',`
      float hash(float a){return fract(sin(a*34.731)*4335.239);}
      float noise1(float a){float p=floor(a);return mix(hash(p),hash(p+1.),smoothstep(0.,1.,fract(a)));}
      void main(){
        float v=coord.y, seed=data.r*72.;
        float x=coord.x+.014*sin(v*15.+seed-t*2.)+.011*sin(v*34.-t+seed);
        float ribbon=noise1(x*48.+seed)*.52+noise1(x*11.+seed)*.48;
        float flow=noise1(v*16.-t*3.2+seed+x*2.)*.65+noise1(v*52.-t*10.+seed+x*6.)*.35;
        float mist=smoothstep(.04,.2,v)*(1.-smoothstep(.49,.98,v));
        float edge=smoothstep(.01,.18,x)*(1.-smoothstep(.75,1.,x));
        vec3 col=mix(vec3(.62,.95,1.2),vec3(.17,.37,.51),night);
        float glint=smoothstep(.67,.84,ribbon*.47+flow*.53);
        if(data.b<0.){
          float dist=v*data.g-t*.23;
          float braid=noise1(x*4.2+seed+noise1(dist*18.+seed)*.84);
          float foam=noise1(dist*33.+braid*1.7+seed);
          float drops=smoothstep(.32,.82,foam*.43+braid*.33+flow*.39);
          float fade=smoothstep(.01,.24+.21*v,x)*(1.-smoothstep(.73-.21*v,.99,x));
          mist=smoothstep(.01,.096,v)*(1.-smoothstep(.53,.99,v));
          edge=mix(fade,edge,.35)*(.39+.32*braid+.62*drops)*(-data.b);
          col=mix(vec3(.83,1.04,1.17),vec3(.31,.52,.79),night);
          col+=vec3(.36,.41,.44)*smoothstep(.42,.83,ribbon*.63+braid*.23+drops*.33)*(1.-v);
          glint+=.86*drops*drops;
        }
        gl_FragColor=vec4(col*(.67+.56*flow+glint*.55),(.17+ribbon*.51+flow*.16)*mist*edge);
      }`);
    veil(foam,'水雾','p.x+=sin(t*.61+p.y)*.4;',`
      void main(){
        float v=smoothstep(.0,.53,length(coord-.5));
        gl_FragColor=vec4(mix(vec3(.76,.9,1.),vec3(.16,.38,.6),night),.13*(1.-v)*(1.-v));
      }`);

    // Individual petals tumble in a continuous cross-breeze. Seeded positions keep each visit coherent.
    const count=460,spores=new T.BufferGeometry(),locations=[],metadata=[];
    for(let i=0;i<count;i++) {
      const c=cities[i<count*.55?0:1+i%4];
      locations.push(c.x+range(-c.r,c.r),c.y+range(0,14),c.z+range(-c.r,c.r));
      metadata.push(rand()*tau,range(.5,1.4),rand());
    }
    spores.setAttribute('position',new T.Float32BufferAttribute(locations,3));
    spores.setAttribute('meta',new T.Float32BufferAttribute(metadata,3));
    const petalMat=new T.ShaderMaterial({uniforms:{t:clock,night:nightMix},transparent:true,depthWrite:false,
      vertexShader:`uniform float t; attribute vec3 meta; varying vec3 flutter;
        void main(){
          float f=meta.x, life=fract(t*.052*meta.y+f);
          vec3 p=position+vec3(sin(t*.54+f)*1.7+life*3.-1.5,2.6-life*6.+.3*cos(t+f),cos(t*.5+f)*1.15);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(95.*meta.y/max(2.,-mv.z),1.,18.);
          flutter=vec3(t*meta.y+f,meta.z,smoothstep(.0,.16,life)*(1.-smoothstep(.75,1.,life)));
        }`,
      fragmentShader:`uniform float night;varying vec3 flutter;
        void main(){
          float a=flutter.x;vec2 p=gl_PointCoord-.5;
          p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
          p.y*=1.24+.98*abs(sin(a*.81));
          float m=1.-smoothstep(.26,.49,length(p));
          vec3 col=mix(vec3(1.45,1.07,1.15),vec3(1.3,1.56,1.72),flutter.y);
          gl_FragColor=vec4(col*mix(.88,1.24,night),m*flutter.z*.88);
        }`});
    const petals=new T.Points(spores,petalMat);petals.name='落英飞雪';group.add(petals);
    // Close to the promenade each blossom has a cupped, notched outline.
    // A gust carries petals from the trees. They slow down, land on a particular
    // slab, then rest for a few seconds before the next cycle.
    const settled=[];
    const silhouette=[
      [0,.04,0],[-.33,.16,.47],[-.41,.22,.91],[-.14,.16,1.12],
      [0,.13,1.02],[.15,.19,1.14],[.38,.20,.96],[.32,.08,.48]
    ];
    const shape=new T.BufferGeometry();
    // A cupped, slightly twisted blade. Sample each lobe independently so
    // the centre notch still reads when the wind carries a petal close.
    const outline=new T.CatmullRomCurve3(silhouette.map(a=>vec(...a)),true);
    const petalPoints=[0,0,.56],colors=[1,.56,.66],petalIndex=[];
    const steps=32;
    for(let j=0;j<3;j++)for(let i=0;i<steps;i++){
      const r=[.38,.76,1][j],p=outline.getPoint(i/steps);
      const x=p.x*r,z=.56+(p.z-.56)*r;
      const fold=.026*cos(11*x+z*3.7)*r*r;
      const blush=.045*cos(20*x/(.6+z))+.095*r**4;
      petalPoints.push(x,p.y*r*r+fold,z);
      colors.push(1+.16*r**4,.24+.55*z+blush,.34+.48*z+blush);
      const k=1+j*steps+i,n=1+j*steps+(i+1)%steps;
      if(j)petalIndex.push(k,n,n-steps,k,n-steps,k-steps);
      else petalIndex.push(k,n,0);
    }
    shape.setAttribute('position',new T.Float32BufferAttribute(petalPoints,3));
    shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    shape.setIndex(petalIndex);
    shape.computeVertexNormals();
    // At a few pixels wide a silhouette fan reads just like the folded
    // petal. Share the same rim and its blush rather than using a sprite.
    const wisp=new T.BufferGeometry(),outlineFaces=[];
    for(const attr in shape.attributes)wisp.setAttribute(attr,shape.attributes[attr]);
    for(let i=0;i<steps;i+=2)outlineFaces.push(1+steps*2+i,1+steps*2+(i+2)%steps,0);
    wisp.setIndex(outlineFaces);shape.userData.distant=wisp;
    const blossomMat=new T.MeshLambertMaterial({
      side:T.DoubleSide,vertexColors:true,emissive:0x4c2529
    });
    world.blossomGarden={twigs:blossomTwigs,shape,flowerPulse};
    const flakes=new T.InstancedMesh(shape,blossomMat,104),vane=new T.Object3D();
    flakes.name='风过玉阶';flakes.receiveShadow=true;
    flakes.instanceMatrix.setUsage(T.DynamicDrawUsage);
    flakes.boundingSphere=new T.Sphere(vec(0,12.7,11.8),16);
    group.add(flakes);
    for(let i=0;i<flakes.count;i++){
      const side=rand()>.48?1:-1;
      const x=side*(i%4===0?range(.01,1.82):range(1.89,2.96));
      const z=range(5.9,19.2),s=range(.055,.107);
      const h=world.roadLevel(z),pitch=-Math.atan((world.roadLevel(z+.06)-world.roadLevel(z-.06))/.12);
      settled.push({x,y:h+.005,z,side,s,pitch,phase:rand(),speed:range(.048,.088),
        height:range(3.1,6.2),turn:range(0,tau),bend:range(-.82,.82)});
      flakes.setColorAt(i,tint(i%5?0xffc6cd:0xffefdc,range(.78,1.14)));
    }
    // The breeze comes from the nearest flowering bough. On islands where
    // the orchard is farther away, start the visible flight above the bank.
    const basins=world.cities.map(({pool,poolRadius})=>{
      let source,nearest=Infinity;
      for(const {q,flower} of forks){
        if(!flower||q.y<pool.y+2.35)continue;
        const d=q.distanceToSquared(pool);
        if(d<nearest){source=q;nearest=d;}
      }
      const delta=source?source.clone().sub(pool):vec(3,3,-3);
      return {pool,unit:poolRadius/4.3,bearing:Math.atan2(delta.z,delta.x),
              reach:Math.min(4.7,Math.hypot(delta.x,delta.z)),height:Math.min(4.5,delta.y)};
    });
    const phases=[.74,4.17,5.55,10.25,14.51],period=17;
    const floating=new T.InstancedMesh(shape,blossomMat,phases.length);
    floating.name='落英点水';
    floating.instanceMatrix.setUsage(T.DynamicDrawUsage);
    floating.visible=false;
    floating.boundingSphere=new T.Sphere(vec(0,0,0),8);
    for(let i=0;i<phases.length;i++)floating.setColorAt(i,tint(i%3?0xffbfce:0xffe0db,1.12));
    group.add(floating);
    // Two impulses suffice even for the closest pair of landings. Keep the
    // impact fixed in world space while the petal drifts with the surface.
    const ripples=world.pondRipples=[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)];
    function updateBasin(t,camera){
      let basin,limit=30*30;
      for(const candidate of basins){
        const d=camera.position.distanceToSquared(candidate.pool);
        if(d<limit){basin=candidate;limit=d;}
      }
      for(const pulse of ripples)pulse.w=0;
      floating.visible=!!basin;
      if(!basin)return;
      const {pool,unit,bearing,reach,height}=basin;
      floating.boundingSphere.center.copy(pool);
      let k=0;
      for(let i=0;i<phases.length;i++){
        const fall=4.1+.47*sin(i*3.74),local=t+phases[i];
        const cycle=Math.floor((local+fall)/period),age=local-cycle*period;
        const angle=.33+2.4*i+cycle*1.04;
        const radius=unit*(.91+.52*sin(1.91*angle));
        const x=pool.x+radius*cos(angle),z=pool.z+radius*sin(angle);
        const u=Math.max(0,-age/fall),drift=Math.max(0,age);
        const gust=sin(u*Math.PI),turn=angle*2.7+age*1.42;
        const a=bearing+.24*cos(angle);
        const air=T.MathUtils.smoothstep(u,0,.14);
        const size=(.081+.014*cos(i*4.1))*T.MathUtils.smoothstep(age,-fall,.61-fall)*
                   (1.-T.MathUtils.smoothstep(age,period-fall-1.7,period-fall));
        vane.position.set(
          x+u*(pool.x+reach*cos(a)-x)+.42*gust*sin(turn)+unit*drift*.026*cos(a+2.83),
          pool.y+.006+u*height+.107*gust*sin(turn*1.56)+.002*sin(drift*2.2),
          z+u*(pool.z+reach*sin(a)-z)+.38*gust*cos(turn)+unit*drift*.026*sin(a+2.83));
        vane.rotation.set(.056*sin(turn)+air*.8*cos(turn),angle+age*.12+u*4.8,
                          (.045+air*.96)*sin(turn*.86),'XYZ');
        vane.scale.setScalar(size);vane.updateMatrix();
        floating.setMatrixAt(i,vane.matrix);
        if(age>=0&&age<2.45){
          const strength=T.MathUtils.smoothstep(age,0,.098)*(1.-T.MathUtils.smoothstep(age,.08,2.45));
          ripples[k++].set(x,z,.06+age*(.52-.047*age),strength*size*.145);
        }
      }
      floating.instanceMatrix.needsUpdate=true;
    }
    function updatePetals(t,camera){
      if(camera)updateBasin(t,camera);
      if(camera&&camera.position.distanceToSquared(flakes.boundingSphere.center)>1600){
        flakes.visible=false;return;
      }
      flakes.visible=true;
      for(let i=0;i<settled.length;i++){
        const {x,y,z,side,s,pitch,phase,speed,height,turn,bend}=settled[i];
        const u=(t*speed+phase)%1;
        const air=1.-T.MathUtils.smoothstep(u,.62,.74);
        const above=Math.max(0,1-u/.74);
        const sway=turn+t*.97;
        const size=s*T.MathUtils.smoothstep(u,0,.09)*(1.-T.MathUtils.smoothstep(u,.94,1.));
        vane.position.set(x+side*above*4.07+air*.61*sin(sway),
          y+above*height+air*(.18+.11*cos(sway*1.86)),
          z+air*(bend+.42*cos(sway*1.41)));
        vane.rotation.set(pitch+air*(.37+1.51*sin(sway)),turn+air*2.1*cos(sway*.63),air*.87*cos(sway*2.27),'XYZ');
        vane.scale.setScalar(size);vane.updateMatrix();
        flakes.setMatrixAt(i,vane.matrix);
      }
      flakes.instanceMatrix.needsUpdate=true;
    }
    function setNight(night) {
      nightMix.value=night?1:0;
      leafMats[0].emissive.set(night?0x0e2521:0x0c1d19);
      leafMats[1].emissive.set(night?0x3e1e31:0x351a24);
      leafMats[2].emissive.set(night?0x102822:0x0d1f15);
    }
    setNight(false);
    return { update(time,delta,camera) {clock.value=time;updateSprigs(camera);updatePetals(time,camera);}, setNight };
  };
})();
