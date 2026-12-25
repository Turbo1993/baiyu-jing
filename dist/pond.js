/* 瑶池 · Through the reflected eaves, carp turn towards a hand on the water. */
(function(){
  'use strict';
  const {sin,cos,hypot,PI}=Math, tau=2*PI;

  // A continuous spindle from the upper lip to the caudal peduncle. The
  // dorsal and paired fins have their own fan coordinates for the rays.
  function carp(T){
    const pos=[],uv=[],kind=[],idx=[];
    function grid(n,m,id,sample){
      const start=kind.length;
      for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
        const u=i/n,v=j/m,k=start+i*(m+1)+j;
        pos.push(...sample(u,v));uv.push(u,v);kind.push(id);
        if(i<n&&j<m)idx.push(k,k+m+1,k+1,k+1,k+m+1,k+m+2);
      }
    }
    const silhouette=new T.CatmullRomCurve3([
      [.376,.009,.016],[.351,.042,.041],[.298,.071,.062],[.236,.092,.087],
      [.153,.108,.094],[.067,.113,.090],[-.062,.095,.078],[-.202,.055,.048],
      [-.302,.034,.024],[-.34,.036,.012]
    ].map(p=>new T.Vector3(...p)));
    const spine=x=>.015*sin(6*x+.55)-.033*Math.pow(Math.max(0,x/.376),7);
    grid(43,26,0,(u,v)=>{
      const p=silhouette.getPointAt(u);
      return [p.x,spine(p.x)+p.y*cos(v*tau),p.z*sin(v*tau)];
    });
    grid(13,24,1,(u,v)=>{
      const h=v*2-1,tip=.155+.12*Math.pow(Math.abs(h),1.45);
      return [-.31-u*tip,-.01+h*(.03+.133*u)+.018*sin(3*u),.035*h*u*u];
    });
    grid(9,13,2,(u,v)=>[
      .08-v*.31-u*(.082+v*.014),
      .085-v*.071+.025*sin(PI*v)+u*(.08-.041*v),.017*u*sin(5*v)
    ]);
    for(const side of [-1,1]){
      for(const rear of [false,true])grid(9,13,3,(u,v)=>{
        const scale=rear?.65:1;
        const length=u*(.119+.068*sin(PI*v))*scale;
        return [(rear?-.098:.194)-.064*v*scale-length*(.29+.86*v),
                -.016-.03*v+.04*u*sin(v*PI),
                side*((rear?.053:.076)+length*(.96-.61*v))];
      });
      grid(8,4,4,(u,v)=>[.35+.082*u,-.027-.046*u+.009*sin(4*u),
                         side*(.028+.042*u+.004*(v-.5)*(1.-u))]);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setAttribute('part',new T.Float32BufferAttribute(kind,1));
    geometry.setIndex(idx);geometry.computeVertexNormals();
    return geometry;
  }

  // The pool is an opaque optical surface with a material code in alpha.
  // Refract the underwater vertices onto it, preserving the depth of lilies,
  // the marble rim and the reflected branches in the subsequent resolve.
  const swim=`
    attribute float part;
    attribute vec4 pulse;
    uniform vec4 basin;
    uniform vec4 wakes[4];
    uniform float clock;
    varying vec3 scales,rayLight;
    varying vec4 mark;
    varying vec2 along;
    void main(){
      vec3 p=position;
      float wave=pulse.x;
      float fromHead=clamp(.38-p.x,0.,1.);
      float swing=wave-fromHead*5.7;
      float flex=.18*fromHead*fromHead+.012*(1.-fromHead);
      float drift=sin(swing)*flex*pulse.y;
      float bend=-cos(swing)*flex*5.7*pulse.y;
      p.z+=drift;
      p.x+=bend*position.z+flex*(.11+.15*sin(swing)*sin(swing));
      if(part==3.)p.y+=cos(wave*1.24+uv.y)*uv.x*.04;
      if(part==1.||part==2.)p.z+=uv.x*.028*sin(swing*1.27+uv.y);
      vec3 n=normalize(vec3(normal.x+bend*normal.z,normal.y,normal.z-bend*normal.x));
      vec3 body=(instanceMatrix*vec4(p,1.)).xyz;
      vec3 eye=cameraPosition-body;
      float z=max(.012,basin.y-body.y);
      // Snell's law, using the direction at the virtual depth for the
      // initial estimate. No texture card above the water at glancing angles.
      vec3 toEye=normalize(eye-vec3(0.,z*.25,0.));
      vec2 sine=toEye.xz*.7502;
      vec2 surface=body.xz+sine*z*inversesqrt(max(.04,1.-dot(sine,sine)));
      surface+=z*.014*vec2(cos(dot(surface,vec2(7.1,6.7))-.7*clock),
                         sin(dot(surface,vec2(3.4,-9.1))+clock));
      for(int j=0;j<4;j++){
        vec4 w=wakes[j];
        if(w.w>0.){
          vec2 d=surface-w.xy;
          float r=length(d);
          float phase=r-w.z;
          float ring=smoothstep(-.72,-.10,phase)*(1.-smoothstep(0.,.17,phase));
          surface+=w.w*ring*.017*sin(phase*24.)*d/max(.07,r);
        }
      }
      vec3 light=normalize(mat3(instanceMatrix)*n);
      rayLight=vec3(max(.0,dot(light,normalize(vec3(-.4,.85,.3)))),
                    max(0.,dot(light,toEye)),z);
      scales=position;
      along=uv;
      mark=vec4(part,pulse.z,pulse.w,
        smoothstep(.09,.54,toEye.y)*(1.-smoothstep(basin.w-.21,basin.w,length(surface-basin.xz))));
      gl_Position=projectionMatrix*viewMatrix*vec4(surface.x,basin.y+.004,surface.y,1.);
    }`;
  const colour=`
    uniform float clock;
    varying vec3 scales,rayLight;
    varying vec4 mark;
    varying vec2 along;
    void main(){
      // Separate lacquer, silver and gold patterns along a continuous back.
      vec3 p=scales; float strain=mark.y;
      float s=14.71*strain;
      float wash=sin(24.*p.x+s+sin(25.*p.z))+sin(13.2*p.x-27.*p.z-1.4*s)*.78+
                 .39*sin(51.*p.x+32.*p.z+.68*s)+.19*sin(74.*p.z-61.*p.x);
      float mica=pow(max(.0,cos(163.*p.x+.99*cos(18.*along.y*6.283))),7.);
      float glint=pow(max(0.,sin(45.*p.x+55.*p.z+clock*1.9+sin(17.*p.z))),8.);
      vec3 cream=vec3(1.18,1.11,.85),red=vec3(1.95,.079,.019),amber=vec3(1.86,.59,.048);
      vec3 col=mix(red,amber,.095);
      float opacity=1.;
      if(mark.x<.5){
        if(!gl_FrontFacing)discard;
        if(strain<.5)col=mix(cream,red,smoothstep(-.47,-.31,wash));
        else if(strain<1.5)col=mix(cream,amber,smoothstep(-1.24,-1.,wash));
        else if(strain<2.5)col=mix(mix(cream,red,smoothstep(-.13,.07,wash)),
                                     vec3(.032,.038,.069),1.-smoothstep(-.84,-.76,wash));
        else col=mix(red,amber,.13+.19*smoothstep(-1.,1.,wash));
        float shoulders=1.-smoothstep(.19,.24,p.x);
        col*=.84+shoulders*mica*.28;
        col+=vec3(.55,.36,.08)*(mica*.36+glint*.41)*shoulders;
        float gill=1.-smoothstep(.001,.009,abs(p.x-.19-.32*abs(p.y)));
        col*=1.-gill*.37;
        float eye=length(vec2(p.x-.286,p.y-.045));
        col=mix(col,vec3(.69,.42,.09),1.-smoothstep(.018,.021,eye));
        col=mix(col,vec3(.012,.012,.017),1.-smoothstep(.012,.014,eye));
        col+=vec3(.81,.74,.59)*(1.-smoothstep(.001,.004,length(vec2(p.x-.289,p.y-.05))));
        col*=.56+.42*rayLight.x+.29*rayLight.y;
      }else{
        float rib=pow(max(.0,cos(along.y*69.12-1.6*along.x*along.x)),8.);
        float tint=.86-.48*along.x+.11*rib;
        col=mix(cream,strain>.5&&strain<1.5?amber:red,tint);
        col+=vec3(.36,.36,.28)*rib;
        opacity=.61+.23*rib-.27*along.x;
      }
      float depth=rayLight.z;
      col=mix(col,vec3(.03,.31,.32),.085+.42*smoothstep(.13,.75,depth));
      gl_FragColor=vec4(col,opacity*mark.z*mark.w);
    }`;

  // Retain the underlying reflectivity, even with a school crossing a petal.
  function optical(T,settings){
    return new T.ShaderMaterial({
      depthWrite:false,transparent:true,blending:T.CustomBlending,
      blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      blendEquationAlpha:T.AddEquation,...settings
    });
  }

  window.createPondPlay=function(T,world,{reducedMotion=false}={}){
    const {clamp,smoothstep}=T.MathUtils;
    const anchor=world.cities[0].pool.clone();
    const view={eye:new T.Vector3(-9.27,11.72,20.25),look:new T.Vector3(-8.23,9.31,14.62)};
    const pools=world.cities.map(c=>({
      center:c.pool,radius:c.poolRadius*3.816/4.3,
      barriers:(world.solids||[]).filter(b=>
        c.pool.x>b.min.x-16&&c.pool.x<b.max.x+16&&c.pool.z>b.min.z-16&&c.pool.z<b.max.z+16)
    }));
    const tmp=new T.Vector3(),block=new T.Vector3(),stamp=new T.Object3D();
    function hit(ray){
      if(ray.direction.y>=-.045)return null;
      for(const {center,radius,barriers} of pools){
        const distance=(center.y-ray.origin.y)/ray.direction.y;
        if(distance<.1||distance>16)continue;
        ray.at(distance,tmp);
        if(center.distanceToSquared(tmp)>(radius-.02)**2)continue;
        for(const b of barriers)if(ray.intersectBox(b,block)&&
            block.distanceToSquared(ray.origin)<(distance-.035)**2)return null;
        return tmp.clone();
      }
      return null;
    }

    const wakes=world.pondTouches??=Array.from({length:4},()=>new T.Vector4(0,0,0,0));
    const waveAge=wakes.map(()=>Infinity);
    let next=0,active=null,now=0,attract=Infinity;
    const target=new T.Vector3(),school=new T.Group();
    school.name='瑶池 · 金鳞听雨';world.scene.add(school);
    const basin={value:new T.Vector4()},clock={value:0};
    const swimmers=[.93,.73,.86,.61].map((length,i)=>{
      const bearing=1.14+i*2.4, radius=.94+.26*i;
      return {length,x:cos(bearing)*radius,z:sin(bearing)*radius,
              heading:bearing+PI/2,phase:i*2.3,speed:.43};
    });
    const body=carp(T);
    const pulses=new T.InstancedBufferAttribute(new Float32Array(4*swimmers.length),4);
    pulses.setUsage(T.DynamicDrawUsage);body.setAttribute('pulse',pulses);
    const silk=optical(T,{uniforms:{basin,clock,wakes:{value:wakes}},
      vertexShader:swim,fragmentShader:colour,side:T.DoubleSide,forceSinglePass:true});
    const fish=new T.InstancedMesh(body,silk,swimmers.length);
    fish.name='红白、山吹与三色';
    fish.instanceMatrix.setUsage(T.DynamicDrawUsage);
    fish.frustumCulled=false;fish.renderOrder=-1;school.add(fish);

    // Fine glints over the underlying deformation. Clip the crests at the
    // inside of the inlaid rim; the same crest remains visible on WebGL 1.
    const circle=new T.Mesh(new T.PlaneGeometry(2,2),optical(T,{
      uniforms:{basin,wakes:{value:wakes}},
      vertexShader:`
        varying vec2 p;
        void main(){p=(modelMatrix*vec4(position,1.)).xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
        varying vec2 p;
        uniform vec4 basin,wakes[4];
        void main(){
          if(distance(p,basin.xz)>basin.w-.024)discard;
          float light=0.;
          for(int j=0;j<4;j++){
            vec4 w=wakes[j];if(w.w<=0.)continue;
            vec2 h=p-w.xy;
            float r=length(h);
            vec2 d=h/max(.055,r);
            float a=r-w.z+.009*sin(h.x*15.)*sin(h.y*19.);
            float front=1.-smoothstep(.005,.045,abs(a));
            float follow=1.-smoothstep(.003,.036,abs(a+.235));
            float after=1.-smoothstep(.002,.03,abs(a+.421));
            float gleam=.5+.44*pow(abs(dot(d,vec2(.6,.8))),5.)+.16*sin(27.*h.x+4.*h.y);
            light+=w.w*gleam*(.48*front+.21*follow+.13*after)*smoothstep(.0,.11,r);
            light+=w.w*.72*(1.-smoothstep(.0,.21,r))*(1.-smoothstep(.0,.37,w.z));
          }
          gl_FragColor=vec4(.88,1.34,1.41,clamp(light,.0,.81));
        }`
    }));
    circle.name='指下清漪';circle.rotation.x=-PI/2;circle.renderOrder=1;
    school.add(circle);

    const perSplash=16;
    const spray=new T.InstancedMesh(new T.SphereGeometry(1,8,6),optical(T,{
      vertexShader:`
        varying vec3 n;
        void main(){
          n=normalMatrix*normalize(mat3(instanceMatrix)*normal);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 n;
        void main(){
          vec3 N=normalize(n);
          float glint=pow(max(.0,dot(N,vec3(-.57,.46,.68))),6.);
          float rim=pow(1.-abs(N.z),1.32);
          vec3 c=mix(vec3(.18,.52,.68),vec3(1.27,2.05,2.27),rim);
          gl_FragColor=vec4(c+glint*vec3(3.1,2.9,2.1),.56+.41*glint);
        }`
    }),perSplash*wakes.length);
    spray.name='溅玉';spray.count=0;school.visible=false;
    spray.instanceMatrix.setUsage(T.DynamicDrawUsage);
    spray.frustumCulled=false;spray.renderOrder=2;school.add(spray);
    function reset(){
      for(let i=0;i<wakes.length;i++){waveAge[i]=Infinity;wakes[i].w=0;}
      active=null;attract=Infinity;school.visible=false;
      spray.count=0;circle.visible=false;
    }
    function select(pool){
      if(pool===active)return;
      reset();active=pool;
      if(!pool)return;
      const {center,radius}=pool;
      basin.value.set(center.x,center.y,center.z,radius);
      circle.position.copy(center);circle.position.y+=.009;
      circle.scale.setScalar(radius);
      school.visible=true;
      // Keep fish safely inside a smaller bowl after a change of city.
      for(const f of swimmers){
        const factor=Math.min(1,(radius-.64)/Math.max(.01,hypot(f.x,f.z)));
        f.x*=factor;f.z*=factor;
      }
    }
    function trigger(point=anchor){
      if(!point)return;
      const pool=pools.find(({center,radius})=>point.distanceToSquared(center)<=radius*radius);
      if(!pool)return;
      select(pool);
      const {center}=pool;
      target.copy(point).sub(center).clampLength(0,pool.radius-.81);
      attract=0;
      wakes[next].set(point.x,point.z,.055,reducedMotion?.35:1);
      waveAge[next]=0;next=(next+1)%wakes.length;
    }
    function surface(dt){
      spray.count=0;circle.visible=false;
      for(let j=0;j<wakes.length;j++){
        const w=wakes[j],age=waveAge[j]+=dt;
        if(age>=3.1){w.w=0;continue;}
        circle.visible=true;
        w.z=.055+age*(2.18-.174*age);
        w.w=(reducedMotion?.35:1)*(1.-smoothstep(age,.09,3.1))/(1.+.33*age);
        if(reducedMotion||age>.76)continue;
        for(let k=0;k<perSplash;k++){
          const a=k*2.399+j*.611;
          const vy=1.34+1.79*(.5+.5*cos(k*7.66+j)),v=.32+.81*(.5+.5*sin(k*8.76-j));
          const y=age*(vy-4.905*age);
          if(y<=0)continue;
          const size=(.014+.013*sin(k*17.4)**2)*smoothstep(y,0,.051);
          const x=w.x+v*age*cos(a),z=w.y+v*age*sin(a);
          if(hypot(x-active.center.x,z-active.center.z)>active.radius-.035)continue;
          stamp.position.set(x,active.center.y+y,z);
          stamp.rotation.set(0,0,0);stamp.scale.set(size,size*(1.1+.31*Math.abs(vy-9.81*age)),size);
          stamp.updateMatrix();spray.setMatrixAt(spray.count++,stamp.matrix);
        }
      }
      spray.visible=spray.count>0;
      if(spray.visible)spray.instanceMatrix.needsUpdate=true;
    }
    function update(dt,camera){
      const nearest=pools.find(({center})=>camera.position.y>center.y&&
        camera.position.distanceToSquared(center)<400);
      select(nearest||null);
      if(!active)return;
      surface(dt);
      const {center,radius}=active;
      const range=1-smoothstep(camera.position.distanceTo(center),12,19);
      const step=reducedMotion?dt*.43*(1-smoothstep(attract,2,4)):dt;
      now+=step;clock.value=now;attract+=dt;
      for(let i=0;i<swimmers.length;i++){
        const f=swimmers[i];
        // Bounded turning carries each fish past the touch in a shallow
        // arc. Smaller koi hang back and dive a little later.
        const age=attract-i*.20;
        const activity=smoothstep(age,-.05,.26)*(1-smoothstep(age,2.45,5.2));
        const a=now*(.24+.033*i)+1.14+2.4*i;
        const loop=radius*(.32+.083*i+.069*sin(.61*now+i*1.7));
        const turn=now*1.03+i*2.4,span=.34+.13*i;
        const dx=cos(a+.47)*loop*(1-activity)+(target.x+span*cos(turn))*activity-f.x;
        const dz=sin(a+.47)*loop*(1-activity)+(target.z+span*sin(turn))*activity-f.z;
        const delta=Math.atan2(dz,dx)-f.heading;
        const angle=Math.atan2(sin(delta),cos(delta));
        const rate=(1.86+activity*1.54)*step;
        f.heading+=clamp(angle,-rate,rate);
        const speed=(.34+.84*activity+.43*smoothstep(hypot(dx,dz),.15,1.82))*
                    (1-.66*smoothstep(Math.abs(angle),.66,2.76));
        f.speed+=(speed-f.speed)*(1-Math.exp(-step*4.1));
        f.x+=cos(f.heading)*step*f.speed;
        f.z+=sin(f.heading)*step*f.speed;
        const limit=Math.min(1,(radius-.56)/Math.max(.01,hypot(f.x,f.z)));
        f.x*=limit;f.z*=limit;
        f.phase+=step*(3.92+4.1*f.speed);
        const depth=.32+.051*i+.07*cos(.97*now+1.19*i)-activity*(.085+.033*i)+
                    .22*smoothstep(age,2.6,3.3)*(1.-smoothstep(age,3.3,5.3));
        stamp.position.set(center.x+f.x,center.y-depth,center.z+f.z);
        stamp.rotation.set(.2*clamp(angle,-1,1),-f.heading,.038*cos(now+f.phase*.2),'YXZ');
        stamp.scale.setScalar(f.length);stamp.updateMatrix();fish.setMatrixAt(i,stamp.matrix);
        pulses.setXYZW(i,f.phase,.75+.35*f.speed,i,range*(1.-smoothstep(depth,.32,.83)*.91));
      }
      fish.instanceMatrix.needsUpdate=true;pulses.needsUpdate=true;
    }
    return {anchor,view,trigger,hit,update,reset};
  };
})();
