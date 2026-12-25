/* 云钟 · The bronze bell, the traveling peal and the answering windows. */
(function(){
  'use strict';
  window.createResonance=function(T,world,{reducedMotion=false}={}){
    const bell=world.bell;
    const {anchor,pivot,shell,wires,tongue,wave}=bell;
    const view={eye:anchor.clone().add(new T.Vector3(3.55,-.47,7.55)),look:anchor.clone()};
    const raycaster=new T.Raycaster(),hits=[],framePoint=new T.Vector3();
    const rayTargets=[shell,tongue];
    raycaster.far=61;
    function hit(ray){
      if(ray.origin.distanceToSquared(anchor)>62*62||ray.distanceSqToPoint(anchor)>6.76)return null;
      pivot.updateWorldMatrix(true,true);
      raycaster.ray.copy(ray);hits.length=0;
      raycaster.intersectObjects(rayTargets,false,hits);
      if(!hits.length)raycaster.intersectObject(wires,false,hits);
      if(!hits.length)return null;
      for(const bounds of bell.stops){
        if(ray.intersectBox(bounds,framePoint)&&ray.origin.distanceToSquared(framePoint)<hits[0].distance**2)return null;
      }
      return hits[0].point;
    }

    // Operate on the actual cloth, retaining each panel's painting,
    // individual paper grain, cast shadow and daytime emission.
    const peal={value:-1},impact={value:new T.Vector3()};
    for(const m of new Set(bell.screens)){
      if(!m)continue;
      const paint=m.onBeforeCompile,key=m.customProgramCacheKey();
      m.onBeforeCompile=(shader,renderer)=>{
        paint.call(m,shader,renderer);
        shader.uniforms.bellSignal=peal;
        shader.uniforms.bellOrigin={value:anchor};
        shader.vertexShader='uniform float bellSignal; uniform vec3 bellOrigin; varying float throughSilk;\n'+
          shader.vertexShader.replace('#include <project_vertex>',`
            #include <project_vertex>
            throughSilk=0.;
            if(bellSignal>=0.){
              vec3 bay=modelMatrix[3].xyz;
              #ifdef USE_INSTANCING
                bay=(modelMatrix*instanceMatrix[3]).xyz;
              #endif
              float reach=distance(bay.xz,bellOrigin.xz);
              float arrival=.048*reach+.52*(1.-exp(-.29*reach));
              float age=bellSignal-arrival-.019*max(0.,bay.y-12.);
              throughSilk=smoothstep(0.,.54,age)*(1.-smoothstep(.91,5.2,age));
            }
          `);
        shader.fragmentShader='varying float throughSilk;\n'+
          shader.fragmentShader.replace('#include <lights_fragment_begin>',`
            totalEmissiveRadiance+=throughSilk*vec3(3.51,1.44,.329)*diffuseColor.rgb;
            #include <lights_fragment_begin>
          `);
      };
      m.customProgramCacheKey=()=>key+'-peal';
      m.needsUpdate=true;
    }
    // Leave the alpha channel intact: it encodes jade and water surfaces.
    const additive={
      transparent:true,depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      blendEquationAlpha:T.AddEquation
    };
    const local={value:-1};
    const group=new T.Group();
    group.name='十二楼 · 晚钟回响';group.visible=false;world.scene.add(group);
    if(!reducedMotion){
      // A shallow fold of light skims the mist. Stagger the thinner echo
      // and let the stonework cut the arcs where they cross the building.
      const ripple=new T.PlaneGeometry(1,1,160,16);
      for(const delay of [0,.64]){
        const m=new T.ShaderMaterial({
          ...additive,side:T.DoubleSide,forceSinglePass:true,
          uniforms:{clock:local,delay:{value:delay}},
          vertexShader:`
            uniform float clock,delay;
            varying vec3 ribbon;
            void main(){
              float t=max(0.,clock-delay),a=uv.x*6.283185;
              float v=2.*uv.y-1.;
              float r=1.04+t*(4.2+16.63*smoothstep(.0,1.07,t));
              float curl=sin(6.*a-.48*t)+.48*sin(11.*a+t);
              float folds=sin(3.*a+.69*t)+.32*sin(7.*a-1.7*t);
              float height=.095*folds+.057*curl+.43*v-.18*t;
              r+=.084*curl+v*(.19+.14*t);
              vec3 p=vec3(sin(a)*r,height,cos(a)*r);
              gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
              ribbon=vec3(v-.072*curl,folds,clock-delay);
            }`,
          fragmentShader:`
            varying vec3 ribbon;
            uniform float delay;
            void main(){
              float t=ribbon.z;
              float strand=ribbon.x+.11*ribbon.y;
              float amp=smoothstep(0.,.22,t)*(1.-smoothstep(.48,3.2,t));
              amp*=.21+.47*smoothstep(-.85,1.19,ribbon.y);
              float silk=exp(-7.*strand*strand)+.72*exp(-127.*strand*strand);
              gl_FragColor=vec4(1.5,.88,.314,amp*silk*(.63-.55*delay)/(1.+.42*t));
            }`
        });
        const mesh=new T.Mesh(ripple,m);
        mesh.frustumCulled=false;mesh.position.copy(anchor);mesh.position.y-=.94-.24*delay;group.add(mesh);
      }
      // Embers in one draw call. The first few are tied to the struck
      // point, then the lip answers, then each tower sheds warm sparks.
      const p=[],data=[];
      function sparks(pos,n,reach,stage){
        for(let i=0;i<n;i++){
          p.push(pos.x,pos.y,pos.z);
          data.push(i*2.399963+.15*pos.x,reach,(.27+i*.75487766)%1,stage);
        }
      }
      sparks(anchor,21,1,0);sparks(anchor,64,1.28,1);
      for(const tower of world.landmarks)sparks(tower.position,23,tower.size*3.54,2);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('grain',new T.Float32BufferAttribute(data,4));
      const lights=new T.Points(g,new T.ShaderMaterial({
        ...additive,
        uniforms:{peal,clock:local,center:{value:anchor},impact},
        vertexShader:`
          uniform float peal,clock;
          uniform vec3 center,impact;
          attribute vec4 grain;
          varying float brilliance;
          void main(){
            float a=grain.x,k=grain.z;
            bool farLamps=grain.w>1.5;
            bool atStrike=grain.w<.5;
            float d=distance(position.xz,center.xz);
            float arrival=.048*d+.52*(1.-exp(-.29*d));
            float age=farLamps?peal-arrival-.58-k*1.21:clock-(atStrike?.136:.87)*k;
            float life=atStrike?.89:(farLamps?2.8:2.26);
            float t=clamp(age/life,.0,1.);
            float drift=1.-exp(-3.*t);
            float theta=a+drift*(.33+.61*k);
            float radius=(.65+.68*k)*drift;
            if(farLamps)radius=grain.y*(.98+.48*drift+.29*sin(a*3.));
            else if(!atStrike)radius=grain.y+drift*(.79+2.74*k);
            vec3 p=atStrike?impact:position;
            p.xz+=vec2(sin(theta),cos(theta))*radius;
            p.y+=atStrike?drift*(.23+1.12*k)-1.35*t*t:
              (farLamps?.81+drift*(3.+k*5.4):-1.04+drift*(.3+2.91*k)-1.32*t*t);
            vec4 mv=modelViewMatrix*vec4(p,1.);
            gl_Position=projectionMatrix*mv;
            float size=farLamps?560.:98.;
            gl_PointSize=clamp(size*(.59+.56*k)/max(-mv.z,1.),2.5,24.);
            brilliance=smoothstep(.0,.12,t)*(1.-smoothstep(.21,1.,t));
            brilliance*=.64+.34*sin(t*11.+a*4.);
          }`,
        fragmentShader:`
          varying float brilliance;
          void main(){
            vec2 p=gl_PointCoord*2.-1.;
            float r=dot(p,p);
            float core=exp(-44.*r);
            float halo=exp(-5.*r);
            gl_FragColor=vec4(vec3(1.67,.81,.21)+vec3(1.,1.12,.85)*core,brilliance*(core+.29*halo));
          }`
      }));
      lights.frustumCulled=false;group.add(lights);
    }

    const bronze=shell.material,gilt=wires.material;
    const rest=bronze.emissive.clone(),lit=new T.Color('#ffac47');
    const baseGold=gilt.emissiveIntensity;
    let swing=0,speed=0;
    function trigger(point=anchor){
      impact.value.copy(point||anchor);
      if(impact.value.distanceToSquared(anchor)<.04){
        impact.value.subVectors(view.eye,anchor).setLength(1.01).add(anchor);
      }
      // A quick second tap adds momentum to the pendulum without
      // extinguishing the answering lamps already crossing the valley.
      if(peal.value<0||peal.value>=8)peal.value=0;
      local.value=0;
      if(!reducedMotion){
        const dir=impact.value.x<anchor.x?-1:1;
        speed=T.MathUtils.clamp(speed*.48+dir*.86,-1.16,1.16);
        group.visible=true;
      }
      return true;
    }
    function reset(){
      wave.value.w=local.value=peal.value=-1;
      group.visible=false;speed=swing=0;
      bronze.emissive.copy(rest);gilt.emissiveIntensity=baseGold;
      pivot.rotation.set(0,0,0);
    }
    function update(dt,camera){
      if(peal.value<0)return;
      peal.value+=dt;local.value+=dt;
      if(peal.value>14){reset();return;}
      const t=local.value;
      if(!reducedMotion){
        wave.value.w=peal.value;
        // Exact damped pendulum step, stable even at low frame rates.
        const w=4.56,k=.64,c=Math.cos(w*dt),s=Math.sin(w*dt),drag=Math.exp(-k*dt);
        const x=swing;
        swing=drag*(x*c+(speed+k*x)*s/w);
        speed=drag*(speed*c-(k*speed+(w*w+k*k)*x)*s/w);
        pivot.rotation.z=swing;
        pivot.rotation.x=.28*swing;
        group.children[0].visible=t<3.2;
        group.children[1].visible=t<3.84;
      }
      const glow=reducedMotion?.58*T.MathUtils.smoothstep(t,0,.7)*(1-T.MathUtils.smoothstep(t,1,3.9)):
        (1.-Math.exp(-t*17.))*Math.exp(-.83*t)*(.83+.17*Math.cos(t*7.));
      bronze.emissive.copy(rest).lerp(lit,glow);
      gilt.emissiveIntensity=baseGold+glow*2.94;
    }
    return {anchor,view,hit,trigger,update,reset};
  };
})();
