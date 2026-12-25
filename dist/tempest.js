/* 九霄引雷 · all trial art is local to the existing WebGL scene.
   A transparent annulus is also used for the gold ascension sword ornament. */
(function(){
  'use strict';
  const {sin,cos,PI,abs,max,min}=Math,tau=PI*2;
  function sealMap(T){
    const map=document.createElement('canvas');map.width=map.height=768;
    const c=map.getContext('2d');c.translate(384,384);
    c.strokeStyle=c.fillStyle='#fff';c.lineCap='round';c.lineJoin='round';
    function ring(r,width=2,from=0,to=tau){
      c.lineWidth=width;c.beginPath();c.arc(0,0,r,from,to);c.stroke();
    }
    function edge(x,y,u,v,w=2){
      c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    }
    function leaf(y,h,w){
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(-w,y+h*.28,-w,y+h*.54,0,y+h);
      c.bezierCurveTo(w,y+h*.54,w,y+h*.28,0,y);c.closePath();c.stroke();
    }
    c.globalAlpha=.56;ring(111);ring(176);ring(201);ring(273);ring(352);ring(361);c.globalAlpha=.95;
    ring(267,3);ring(344,3);
    for(let i=0;i<128;i++){
      c.rotate(tau/128);edge(0,276,0,i%4?281:288,i%4?1.55:2.4);
    }
    for(let i=0;i<16;i++){
      c.rotate(tau/16);c.lineWidth=2.8;
      leaf(79,116,34);c.lineWidth=1.7;leaf(116,70,12);
      c.save();c.rotate(tau/32);leaf(154,105,26);
      edge(0,227,0,261);
      c.beginPath();c.arc(0,225,4.6,0,tau);c.fill();
      c.restore();
      if(i%2===0){
        const code=[7,3,5,4,0,2,1,6][i/2];
        c.save();c.rotate(tau/16);
        for(let k=0;k<3;k++){
          const y=298+k*15;
          if(code&(1<<k))edge(-37,y,37,y,7.4);
          else{edge(-37,y,-8,y,7.4);edge(8,y,37,y,7.4);}
        }
        c.restore();
        ring(338,2.2,1.62,2.31);
        c.lineWidth=2.6;leaf(245,129,17);
        c.beginPath();c.arc(0,322,6.1,0,tau);c.fill();
      }
    }
    const a=new T.CanvasTexture(map);a.anisotropy=2;return a;
  }
  // A branching discharge with an emissive spine and a continuous falloff
  // across each ribbon. Branches share one material and one draw per tree.
  function discharge(T,seed){
    let key=seed;
    const rand=()=>((key=Math.imul(1664525,key)+1013904223>>>0)/4294967296);
    const positions=[],power=[],index=[];
    function path(x,y,z,dx,dy,dz,width,depth){
      const n=depth===0?58:depth===1?17:7;
      let px=0,pz=0;
      const nodes=[];
      for(let i=0;i<=n;i++){
        const t=i/n,m=sin(t*PI);
        if(i%4===0){px=(rand()-.5)*1.3;pz=(rand()-.5)*.54;}
        const spread=depth===0?1:depth===1?.37:.13;
        const a=x+t*dx+spread*(px+.3*(rand()-.5))*m,b=y+dy*t;
        const f=z+t*dz+spread*(pz+.37*(rand()-.5))*m;
        nodes.push([a,b,f]);
        const w=width*(.79+.3*rand())*(depth===0?1:1-.85*t);
        const j=positions.length/3;
        for(const sign of [-1,1]){
          positions.push(a+w*sign,b,f);power.push(sign,depth===0?1:depth===1?.7:.47);
        }
        if(i>0)index.push(j-2,j-1,j,j-1,j+1,j);
      }
      if(depth>1)return;
      const count=depth===0?13:3;
      for(let i=0;i<count;i++){
        const at=nodes[Math.floor((.09+.86*rand())*n)],sign=rand()<.5?-1:1;
        const size=(depth===0?1:.37)*(.78+rand()*1.36);
        path(...at,sign*size*(.35+rand()),-size*(.35+1.44*rand()),size*(rand()-.86),width*.38,depth+1);
      }
    }
    path(0,0,0,(rand()-.5)*5,11.5,-2.58,.402,0);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('arc',new T.Float32BufferAttribute(power,2));geometry.setIndex(index);
    const material=new T.ShaderMaterial({
      uniforms:{flux:{value:0},ink:{value:new T.Color(.39,.49,1.36)}},
      vertexShader:'attribute vec2 arc;varying vec2 edge;void main(){edge=arc;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 edge; uniform vec3 ink; uniform float flux;void main(){float r=abs(edge.x);float c=exp(-r*30.);vec3 col=vec3(6.5,7.4,8.4)*c+ink*(1.68*exp(-r*5.)+.19*max(0.,1.-r));gl_FragColor=vec4(col,flux*edge.y);}',
      side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false
    });
    material.forceSinglePass=true;
    const result=new T.Mesh(geometry,material);result.renderOrder=61;return result;
  }
  function ascent(T){
    const n=216,v=new Float32Array(n*3);
    let seed=804;const rand=()=>((seed=Math.imul(1103515245,seed)+12345>>>0)/4294967296);
    for(let i=0;i<n;i++){v[i*3]=tau*rand();v[i*3+1]=rand();v[i*3+2]=rand();}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(v,3));
    const mat=new T.ShaderMaterial({
      uniforms:{u:{value:0},warm:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float u; varying float glow;
        void main(){
          float h=fract(position.y+u*(.47+.29*position.z));
          float a=position.x+u*(.51+position.z);
          float r=.91+position.z*3.+max(0.,u-1.55)*2.;
          vec3 pos=vec3(cos(a)*r,h*8.2-2.,sin(a)*r-1.7);
          vec4 eye=modelViewMatrix*vec4(pos,1.);
          glow=sin(h*3.14159)*(.6+.8*position.z);
          gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp((57.+54.*position.z)/max(-eye.z,.5),.5,33.);
        }`,
      fragmentShader:`
        varying float glow;uniform float warm;
        void main(){
          vec2 p=gl_PointCoord-.5;float r=dot(p,p);
          float light=exp(-36.*r)*.42+exp(-340.*r)*2.35+exp(-abs(p.x)*110.-abs(p.y)*7.)*.67;
          gl_FragColor=vec4(mix(vec3(.26,.79,1.),vec3(1.55,.91,.26),warm),light*glow);
        }`
    });
    const p=new T.Points(geo,mat);p.frustumCulled=false;p.renderOrder=63;return p;
  }
  // A shallow funnel of storm cloud. The underside is visible in perspective
  // from both lanes. Radial shear advects the billows around the open eye.
  // Reuse the sky noise and the existing storm uniform in one extra draw.
  function whirlpool(T,sky){
    const mesh=new T.PlaneGeometry(2,2,42,40);
    const mat=new T.ShaderMaterial({uniforms:{storm:sky.uTempest,density:sky.uGrain},
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`
        varying vec2 plane;
        uniform vec4 storm;
        void main(){
          plane=position.xy;
          float r=length(plane);
          float shear=1.3*sin(7.*r+1.8*plane.y-.21*storm.y);
          float roll=1.6*sin(6.2*plane.x+.25*storm.y)*sin(5.1*plane.y);
          float lift=5.8*smoothstep(.04,.92,r)+shear+roll;
          vec3 p=vec3(plane.x*53.,13.6+lift-3.1*plane.y,plane.y*43.-57.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec2 plane;
        uniform sampler2D density;
        uniform vec4 storm;
        void main(){
          float r=length(plane);
          if(r>1.)discard;
          float clock=storm.y,burst=storm.z;
          float a=4.24*r-.071*clock/(r+.27);
          float c=cos(a),s=sin(a);
          vec2 q=mat2(c,-s,s,c)*plane;
          vec3 bank=texture2D(density,.56*q+vec2(.517,.211-.004*clock)).rgb;
          vec3 curl=texture2D(density,1.7*q+.091*bank.gb+vec2(.312,.009*clock)).rgb;
          vec3 grain=texture2D(density,4.11*q+.109*curl.rg+vec2(-clock*.007,.29)).rgb;
          float f=dot(vec3(bank.r,curl.g,grain.g),vec3(.55,.32,.13));
          float edge=r+.32*(f-.5);
          float tunnel=smoothstep(.08,.21,edge)*(1.-smoothstep(.53,1.,edge));
          float core=exp(-41.*abs(edge-.154));
          float ribs=.5+.5*cos(3.*atan(q.y,q.x)+1.72*r+6.6*(f-.5));
          float cut=smoothstep(.27,.737,f+.21*ribs-.078);
          vec3 ink=mix(vec3(.009,.015,.05),vec3(.054,.084,.172),cut);
          float silver=core+.36*cut*cut*ribs+.21*pow(1.-cut,4.);
          ink+=vec3(.29,.48,.94)*silver*(.55+1.62*burst);
          ink+=vec3(.79,.69,1.3)*exp(-13.*edge)*(.36+1.76*burst);
          float alpha=storm.x*(.87*tunnel+.68*core+.23*exp(-22.*r));
          gl_FragColor=vec4(ink,clamp(alpha,0.,.97));
        }`
    });
    const layer=new T.Mesh(mesh,mat);layer.name='九霄 · 雷云涡心';
    layer.renderOrder=52;layer.frustumCulled=false;
    return layer;
  }
  // Two moving veils for the demons, seven emissive swords for the Dipper,
  // and five pillars for the allies. All reuse the trial's local coordinates.
  // Every pool is bounded, independent of run length or number of retries.
  function skyGlyphs(T,root,plate,map,camera){
    const time={value:0},body=new T.Object3D(),tone=new T.Color(),tmp=new T.Vector3();
    const additive={transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending};
    const wing=new T.Group();root.add(wing);wing.name='天阙 · 应劫';
    function pool(g,m,n,name){
      const o=new T.InstancedMesh(g,m,n);
      o.count=0;o.frustumCulled=false;o.name=name;o.renderOrder=56;
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);wing.add(o);return o;
    }
    function put(o,color){
      body.updateMatrix();o.setMatrixAt(o.count,body.matrix);o.setColorAt(o.count++,color);
    }
    const omens=pool(plate,new T.ShaderMaterial({uniforms:{time},transparent:true,depthWrite:false,
      vertexShader:`
        varying vec2 p;varying vec3 ink;
        void main(){
          p=2.*uv-1.;ink=instanceColor;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 p; varying vec3 ink; uniform float time;
        void main(){
          float t=time+ink.y*2.;
          float y=p.y;
          float x=abs(p.x+.061*sin(t*2.+5.*y)*(1.-smoothstep(-1.,.24,y)));
          float d=length(vec2(x,(y-.28)*.8)),r=length(p);
          float bands=sin(19.*y+7.*p.x-3.2*t)+.7*sin(38.*p.x+17.*y+2.*t);
          float shoulder=x-.51*exp(-7.*abs(y-.037))-.12-.19*smoothstep(.0,.81,-y);
          float robe=1.-smoothstep(-.075,.12,shoulder+.062*bands);
          float head=1.-smoothstep(.135,.17,d);
          float horns=1.-smoothstep(.005,.042,abs(d-.263)+.87*max(0.,.25-y));
          float cut=abs(y-.305-.21*x)+.6*max(x-.109,0.)+.46*max(.034-x,0.);
          float halo=exp(-23.*abs(d-.337));
          float smoke=exp(-2.7*r*r)*(.66+.14*bands);
          float face=max(robe,head)*smoothstep(-.98,-.35,y);
          vec3 col=vec3(.43,.14,.86)*smoke;
          col=mix(col,vec3(.028,.009,.065)+vec3(.087,.019,.1)*x,face);
          col+=vec3(.76,.53,1.)*(.56*halo+.36*horns+2.3*exp(-135.*cut));
          col+=vec3(.32,.091,.43)*exp(-24.*abs(shoulder))*(.69+.29*bands);
          col+=ink.z*vec3(1.4,1.,.54)*exp(-21.*abs(y-.43*p.x));
          float alpha=max(max(.64*smoke,.94*face),max(halo,horns))*(1.-smoothstep(.74,1.,r));
          gl_FragColor=vec4(col,alpha*ink.x);
        }`}),2,'心魔幻雷 · 双影');
    // The pillar shader is also the sword trail. Its local +Y is its axis.
    const shafts=pool(plate,new T.ShaderMaterial({...additive,uniforms:{time},
      vertexShader:`
        varying vec2 p; varying vec3 ink;
        void main(){
          p=vec2(2.*uv.x-1.,uv.y);ink=instanceColor;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 p; varying vec3 ink; uniform float time;
        void main(){
          float h=p.y,x=abs(p.x),phase=18.*h-time*1.5;
          float strand=exp(-49.*abs(x-.35-.12*sin(phase+9.*x)));
          float rays=.52+.48*sin(39.*p.x+sin(phase*.56)+time);
          float glow=.48*exp(-4.*x)+.16*strand+.17*rays*rays*exp(-3.*x)+.92*exp(-52.*x);
          float base=exp(-19.*abs(h-.128)-4.8*x);
          glow=(glow+.75*base)*smoothstep(0.,.13,h)*(1.-smoothstep(.46,1.,h));
          gl_FragColor=vec4(ink,glow);
        }`}),14,'五彩天光 · 云瀑');
    const rings=pool(plate,new T.MeshBasicMaterial({...additive,map,opacity:.79}),10,'太虚 · 聚灵星图');
    const steel=[],light=[];
    // A lenticular tip and a forked, swept guard, facing +Y.
    function diamond(y0,y1,x,w,y,z,mid,rim){
      for(const side of [-1,1])for(const s of [-1,1]){
        steel.push(x,y0,0,x+s*w,y,0,x,y,side*z, x,y1,0,x+s*w,y,0,x,y,side*z);
        for(let i=0;i<2;i++)light.push(1.,.97,.79,...rim,...mid);
      }
    }
    diamond(-.35,1.45,0,.092,.78,.054,[1.25,1.53,1.54],[.51,.86,1.]);
    diamond(-.86,-.29,0,.053,-.53,.033,[.8,.58,.39],[.61,.47,.21]);
    diamond(-.48,-.18,0,.286,-.34,.057,[1.41,1.18,.56],[.87,.74,.41]);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(steel,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(light,3));
    const blades=pool(geometry,new T.MeshBasicMaterial({...additive,vertexColors:true}),7,'北斗七星 · 破云剑');
    const gold=new T.Color(1.9,1.16,.35),star=new T.Color(.55,1.25,2.2);
    const pigments=[0x6fffee,0x91b0ff,0xff8c4c,0x49caff,0xff86b1].map(v=>new T.Color(v));
    let allies=null;
    // Reuse the actual five NPCs. Only their pose matrices are new; the
    // low-detail garment buffers, face atlas and regalia stay shared.
    function gather(){
      if(!window.createBaiyuSpirits||!window.prepareBaiyuRegalia)return;
      const actors=new T.Group();wing.add(actors);actors.name='莫逆 · 五方来援';
      const people=window.createBaiyuSpirits(T,time,(geo,mat,n,label)=>{
        const mesh=new T.InstancedMesh(geo,mat,n);
        mesh.name=label;mesh.count=0;mesh.frustumCulled=false;actors.add(mesh);
        mat.emissive.setRGB(.091,.119,.16);return mesh;
      });
      people.detail(false);
      const gilt=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x46462c,metalness:.28,roughness:.51});
      const tools=pigments.map((_,i)=>{
        const item=i===3?window.createSeaHermit(T,time):new T.Mesh(window.prepareBaiyuRegalia(T,i).farMesh,gilt);
        if(i===3)item.detail(false);
        actors.add(item);item.visible=false;return item;
      });
      allies={actors,people,tools};
    }
    function ring(x,y,z,r,spin,tint,f=1){
      body.position.set(x,y,z);body.rotation.set(-PI/2,0,spin);body.scale.setScalar(r);
      put(rings,tone.copy(tint).multiplyScalar(f));
    }
    function update(q){
      const t=time.value=q.quiet?0:q.time;
      const aspect=camera?.aspect||1.65,spread=min(1,max(.36,aspect*1.21));
      const cloud=q.cutKind==='phantom'&&q.cut>0;
      wing.visible=!!(q.phantoms||cloud||q.cut||q.star||q.counter||q.guardPulse||q.finale);
      if(!wing.visible)return;
      omens.count=shafts.count=rings.count=blades.count=0;
      if(allies)allies.actors.visible=false;
      if(q.guardPulse>0)ring(0,.18,-.28,3.6+6.9*(1-q.guardPulse),t*.21,star,q.guardPulse);
      for(let i=0;i<2;i++){
        const side=i?1:-1,revoked=cloud&&(!q.cutSide||q.cutSide===side);
        if((q.phantoms<2-i||q.ended)&&!revoked)continue;
        const f=revoked?1-q.cut:0;
        const x=side*3.43*spread,y=1.32+.27*sin(t*1.58+i*3);
        body.position.set(x,y,-6.8);body.rotation.set(0,0,side*.18*f);
        body.scale.set(3.01*(1+f),3.96-.45*f,1);
        put(omens,tone.setRGB(1-f,i,f));
        if(revoked){
          body.position.z=-6.5;body.rotation.z=-.96*side;body.scale.set(.48,5.45,1);
          put(shafts,tone.copy(gold).multiplyScalar(1.8*q.cut));
        }
      }
      const flying=!cloud&&q.cut>0,auto=flying?q.cutKind==='star':q.star;
      if(flying||q.star||q.counter&&!q.ended){
        const age=flying?1-q.cut:0,progress=flying?min(1,age*1.48):0;
        const tint=auto?star:gold,count=auto?7:1;
        const strength=flying?min(1,q.cut*2.4):.63+.14*sin(5*t);
        for(let i=0;i<count;i++){
          const a=tau*i/count+.6*t,rad=auto?2.08:1.09;
          const x=auto?cos(a)*rad*spread:.79*spread;
          const y=auto?1.34+.76*sin(a):1.17;
          const z=auto?-1.96+.98*sin(a):-.62;
          body.position.set(x*(1-progress),y+progress*12.68,z-progress*43);
          body.rotation.set(-.36-progress*.82,0,-.38*x);
          const scale=(auto?.72:.88)+progress*2.33;
          body.scale.setScalar(scale);put(blades,tone.copy(tint).multiplyScalar(.91*strength));
          if(flying){
            tmp.set(0,1,0).applyQuaternion(body.quaternion);
            body.position.addScaledVector(tmp,-2.25*scale);
            body.scale.set(1.58*scale,7.25*scale,1);put(shafts,tone.copy(tint).multiplyScalar(strength));
          }
        }
        if(auto)ring(0,-.49,-.65,5.8+age*8.4,-t*.63,star,strength);
      }
      if(q.finale){
        const fade=q.ended?max(0,1-q.finish/1.38):1,arrival=min(1,3.6*q.charge);
        if(fade>0){
          ring(0,-.61,0,4.55+q.array*.42,.37*t,gold,fade*(.28+.077*q.array));
          if(q.array>0)ring(0,-.72,0,7.1+q.array*.51,-.22*t,star,fade*(.2+.066*q.array));
          const n=q.allies.length;
          if(n&&!allies)gather();
          if(n&&allies){
            allies.actors.visible=true;allies.people.body.count=allies.people.portrait.count=0;
            for(const tool of allies.tools)tool.visible=false;
          }
          for(let k=0;k<n;k++){
            const i=q.allies[k],slot=k-(n-1)*.5,tint=pigments[i];
            const amount=min(1,max(0,arrival*1.38-.085*k))*fade;
            const x=slot*2.55*spread,z=-10.75+abs(slot)*1.14;
            const y=1.79-abs(slot)*1.01+.088*sin(t*1.7+k*2)+3.25*(1-amount)**2;
            body.position.set(x,y+4.21,z-.57);body.rotation.set(0,0,0);body.scale.set(2.95,12.42,1);
            put(shafts,tone.copy(tint).multiplyScalar(1.4*amount));
            ring(x,y,z,2.19*amount,.56*t+k,tint,1.22*amount);
            if(!allies||amount<.05)continue;
            const tool=allies.tools[i];
            tool.position.set(x,y+.06,z);tool.rotation.y=-.071*x;tool.visible=true;
            tool.scale.setScalar((.9+.33*spread)*amount);tool.updateMatrix();
            if(i!==3)allies.people.add(i,tool.matrix,true);
          }
          if(n&&allies){
            allies.people.body.instanceMatrix.needsUpdate=true;
            allies.people.portrait.instanceMatrix.needsUpdate=true;
          }
        }
      }
      mark(omens);mark(shafts);mark(rings);mark(blades);
    }
    function mark(o){
      o.visible=o.count>0;
      if(o.visible)o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true;
    }
    return update;
  }
  window.createTempest=function(T,world,sky,camera){
    const root=new T.Group();root.name='九霄 · 引雷阵';root.visible=false;world.scene.add(root);
    const plate=new T.PlaneGeometry(1,1),map=sealMap(T);
    const whiteGold=new T.Color(1.66,1.16,.48),azure=new T.Color(.41,1.12,1.24);
    function disk(y,tint){
      const mat=new T.MeshBasicMaterial({transparent:true,map,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,color:tint});
      mat.forceSinglePass=true;
      const surface=new T.Mesh(plate,mat);
      surface.rotation.x=-PI/2;surface.position.y=y;surface.renderOrder=54;
      root.add(surface);return surface;
    }
    const talisman=disk(-.39,whiteGold),target=disk(-.59,0xff6851),disc=disk(.92,whiteGold);
    const flank=disk(-.59,0xff6851);
    target.name='雷轨 · 主印';flank.name='雷轨 · 夹击';
    const firmament=disk(13.15,new T.Color(1.76,1.12,.55));
    firmament.position.z=-58;firmament.rotation.x=1.39;firmament.scale.setScalar(48);
    const vortex=whirlpool(T,sky);root.add(vortex);
    const dome=new T.Mesh(new T.SphereGeometry(1.59,32,17),new T.ShaderMaterial({
      uniforms:{strength:{value:0},color:{value:whiteGold}},
      vertexShader:'varying float v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);v=abs(dot(normalMatrix*normal,normalize(-q.xyz)));gl_Position=projectionMatrix*q;}',
      fragmentShader:'uniform float strength; uniform vec3 color; varying float v; void main(){float f=pow(clamp(1.-v,0.,1.),3.3);gl_FragColor=vec4(color,strength*(.015+f*.96));}',
      transparent:true,depthWrite:false,blending:T.AdditiveBlending
    }));
    dome.position.y=.91;dome.renderOrder=59;root.add(dome);
    const forkA=discharge(T,3542),forkB=discharge(T,284579),horizon=discharge(T,109);
    const sparks=ascent(T);
    root.add(forkA,forkB,horizon,sparks);
    const skyStorm=sky.uTempest.value;
    let hasLighting=false,sun=0,rim=0,glyphs=null;
    const lightColor=new T.Color(),blue=new T.Color(0xb5cbff),amber=new T.Color(0xffcf87);
    function reset(){
      if(hasLighting){
        world.sunLight.intensity=sun;world.rimLight.intensity=rim;world.rimLight.color.copy(lightColor);
        skyStorm.set(0,0,0,0);hasLighting=false;
      }
      root.visible=false;
    }
    function travel(rider,won,wind){
      if(hasLighting)reset();
      root.visible=(won||wind)&&!rider.near;
      if(!root.visible)return;
      for(const o of root.children)o.visible=o===talisman;
      root.position.copy(rider.position);root.rotation.set(rider.pitch,-rider.yaw,rider.bank,'YXZ');
      talisman.scale.setScalar(won?1.76:1.41);talisman.rotation.z=rider.time*.29;
      talisman.material.color.copy(won?whiteGold:azure);
      talisman.position.y=-.19;talisman.material.opacity=.47+.07*cos(2*rider.time);
    }
    function update(q,rider){
      if(!hasLighting){
        sun=world.sunLight.intensity;rim=world.rimLight.intensity;
        lightColor.copy(world.rimLight.color);hasLighting=true;
      }
      root.visible=true;root.position.copy(rider.position);root.rotation.set(0,-rider.yaw,0,'YXZ');
      if(!glyphs)glyphs=skyGlyphs(T,root,plate,map,camera);
      glyphs(q);
      const t=q.quiet?0:q.time;
      const emerge=q.passed?T.MathUtils.smoothstep(q.finish,.12,1.95):0;
      const finalHelp=q.finale?T.MathUtils.smoothstep(q.charge,0,.41)*(1-emerge):0;
      vortex.visible=emerge<.98;
      firmament.visible=true;firmament.rotation.z=.043*t;
      firmament.material.opacity=.27+.28*q.charge+.37*emerge+.23*finalHelp+.23*q.cut;
      firmament.material.color.copy(q.source?whiteGold:azure).lerp(whiteGold,finalHelp);
      const warning=q.locked&&!q.ended;
      const lock=warning?1-q.remaining/q.lockTime:0;
      const cue=warning&&q.remaining<=q.window;
      const flash=q.glow**3*(q.quiet?.25:.98);
      const thunder=(1-emerge)*min(1,.28+q.time*.47);
      skyStorm.set(thunder,t,.32*lock+flash+.15*q.cut,emerge+.18*finalHelp);
      world.sunLight.intensity=sun*(1-.39*thunder+flash*.49+emerge*.27);
      world.rimLight.intensity=rim*(1+.29*thunder+flash*2.4+q.shield*.42+emerge);
      world.rimLight.color.copy(lightColor).lerp(blue,thunder).lerp(amber,max(emerge,q.shield*.8));
      talisman.visible=true;talisman.position.y=-.34;
      talisman.scale.setScalar(1.94+.18*lock+.72*q.shield+2.4*emerge+q.glow*.48);
      talisman.rotation.z=-.26*t;talisman.material.color.copy(azure).lerp(whiteGold,max(q.shield,emerge));
      talisman.material.opacity=.55+.16*lock+.32*q.shield+emerge*.24;
      target.visible=warning;flank.visible=warning&&q.dual;
      if(warning){
        target.scale.setScalar((q.dual?5.96:5.2)+.45*(1-lock));target.position.x=q.aim-q.lane;
        target.rotation.z=.23*t;
        target.material.color.setRGB(1.66,.075+.59*Number(cue),.066+.09*Number(cue));
        target.material.opacity=.44+.24*lock;
        if(q.dual){
          flank.position.x=q.aimB-q.lane;flank.scale.copy(target.scale);flank.rotation.z=-.23*t;
          flank.material.color.copy(target.material.color);flank.material.opacity=target.material.opacity;
        }
      }
      const shield=max(q.shield,emerge,(.25+.075*q.grace)*finalHelp);
      dome.visible=disc.visible=shield>.005;
      if(dome.visible){
        dome.material.uniforms.strength.value=shield*(1-.91*emerge);
        disc.rotation.set(.13,.08*cos(t*2),.21*t);disc.position.z=-1.31;
        disc.scale.setScalar(3.45+emerge*4.23);
        disc.material.opacity=shield*(.51+.12*q.glow);
        disc.material.color.copy(q.official||!q.passed?whiteGold:azure);
      }
      horizon.visible=!q.ended&&q.charge>.36;
      if(horizon.visible){
        horizon.position.set((q.number%2?1:-1)*16,-10,-44);horizon.scale.set(4.1,5,4.1);
        horizon.material.uniforms.flux.value=sin((q.charge-.36)/.64*PI)*.88;
      }
      const live=q.glow>.08&&!q.hitKind;
      if(live){
        const ink=forkA.material.uniforms.ink.value;
        if(q.shield>.12)ink.setRGB(1.8,.89,.29);
        else if(q.finale&&q.ended)ink.setRGB(1.9,.54,.22);
        else if(q.source>=1)ink.setRGB(.91,.33,1.82);
        else ink.setRGB(.21,.99,1.56);
        forkB.material.uniforms.ink.value.copy(ink);
      }
      forkA.visible=live;forkB.visible=live&&(!q.quiet||q.hitOther!==null);
      if(live){
        const off=q.hitLane-q.lane;
        const tip=q.shield>.2?2.41:abs(off)<2.25?.76:-.83;
        forkA.position.set(off,tip,-.21);
        if(q.hitOther!==null)forkB.position.set(q.hitOther-q.lane,-.83,-.23);
        else forkB.position.set(off,tip,-.23);
        const sign=q.number%2?-1:1;
        forkA.scale.set(sign,1,1);forkB.scale.set(-sign*.78,1,.89);
        forkA.material.uniforms.flux.value=(q.quiet?.29:1.9)*q.glow**1.64;
        forkB.material.uniforms.flux.value=(q.quiet?.24:1.28)*q.glow**2.32;
      }
      sparks.visible=q.passed&&!q.quiet;
      if(sparks.visible){sparks.material.uniforms.u.value=q.finish;sparks.material.uniforms.warm.value=q.official?1:0;}
    }
    return {update,reset,travel};
  };
})();
