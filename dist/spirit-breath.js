/* 静坐 · 玉莲承露，山岚归息。
   The floor rosette follows the stone, while the airborne layers use the
   vertical axis. Only the windborne seeds are visible away from meditation. */
(function(){
  'use strict';
  window.createSpiritBreath=function(T,world,{reducedMotion=false,renderer,portrait=false}={}){
    const root=new T.Group(),up=new T.Vector3(0,1,0);
    root.name='灵台 · 松风入怀';root.visible=false;world.scene.add(root);
    const {smoothstep,clamp}=T.MathUtils;
    const {PI,cos,sin}=Math,TAU=2*PI;
    const tide=new T.Vector4(),sky=new T.Vector4(),place=new T.Vector3();
    const uniforms={tide:{value:tide},sky:{value:sky},place:{value:place}};
    // Preserve the scene alpha. The jade resolve uses it as a material ID.
    const style={uniforms,transparent:true,depthWrite:false,depthTest:true,
      toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,
      blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,blendEquationAlpha:T.AddEquation};
    const shared=`
      // sit, inhalation, breakthrough strength, stored energy
      uniform vec4 tide;
      // local clock, night mix, cultivation level, target height in pixels
      uniform vec4 sky;
      uniform vec3 place;
    `;
    function batch(name,g,vs,fs,points=false){
      const mat=new T.ShaderMaterial({...style,vertexShader:shared+vs,fragmentShader:shared+fs,
        side:points?T.FrontSide:T.DoubleSide,forceSinglePass:true});
      const child=points?new T.Points(g,mat):new T.Mesh(g,mat);
      child.name=name;child.frustumCulled=false;child.renderOrder=3+root.children.length;
      root.add(child);return child;
    }
    function geometry(){
      const xyz=[],data=[],index=[];
      function grid(width,length,sample){
        const start=xyz.length/3;
        for(let i=0;i<=length;i++)for(let j=0;j<=width;j++){
          sample(i/length,2*j/width-1,xyz,data);
          if(i===length||j===width)continue;
          const k=start+i*(width+1)+j,k1=k+width+1;
          index.push(k,k+1,k1,k1,k+1,k1+1);
        }
      }
      function build(){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        g.setAttribute('leaf',new T.Float32BufferAttribute(data,4));
        g.setIndex(index);
        return g;
      }
      return {grid,build};
    }

    // Two staggered whorls rise from a dim pool of colour. Each blade is
    // concave across its ribs and turns up individually at the end.
    const bed=geometry();
    bed.grid(48,1,(u,v,p,a)=>{
      p.push(1.69*u*cos(PI*v),.014,1.69*u*sin(PI*v));a.push(u,v,-1,0);
    });
    for(let k=0;k<16;k++){
      const inner=k%2,angle=k*PI/8;
      bed.grid(6,18,(u,v,p,a)=>{
        const length=portrait?(inner?.927:1.033):(inner?.81:1.09);
        const x=(portrait?.398:.285)+u*length+.014*sin(5*angle)*u;
        const curl=sin(PI*u);
        const w=(inner?.235:.316)*Math.pow(Math.max(0,curl),.76)*(.64+.58*u);
        const z=w*(v+.10*cos(angle*3+u*4));
        const lift=portrait?u*u*u*u:u*u;
        const y=.027+.024*inner+lift*(.097+(portrait?.13:.20)*inner+.025*cos(3*angle))
          +curl*(.045*v*v+.016*inner-.010);
        p.push(x*cos(angle)-z*sin(angle),y,x*sin(angle)+z*cos(angle));
        a.push(u,v,inner,angle);
      });
    }
    const lotus=batch('莲台 · 玉瓣回光',bed.build(),`
      attribute vec4 leaf;
      varying vec4 petal;
      varying vec2 floorPoint;
      void main(){
        petal=leaf;
        vec3 p=position;
        float flash=tide.z*(1.-smoothstep(.0,.97,1.-tide.z));
        float open=smoothstep(0.,.9,tide.x);
        if(leaf.z>=0.){
          float t=leaf.x*leaf.x;
          p.y+=t*(.061*tide.y+.023*sin(1.42*sky.x+3.*leaf.w))*(.8+leaf.z);
          p.y+=t*(.19+.14*leaf.z)*(1.-open+flash);
          p.xz*=.99+.029*tide.y-.22*(1.-open)+.11*flash;
        }
        floorPoint=p.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,`
      varying vec4 petal;
      varying vec2 floorPoint;
      void main(){
        float u=petal.x,v=petal.y;
        float rise=tide.x;
        float inhale=tide.y;
        float flash=tide.z*tide.z;
        float strength=(.81+.27*inhale+.19*tide.w+.38*flash)*rise;
        vec3 blue=vec3(.087,.78,.81);
        vec3 pearl=vec3(.68,1.13,1.16);
        vec3 gold=vec3(1.59,.97,.37);
        if(petal.z<0.){
          float r=length(floorPoint);
          float w=(1.-smoothstep(.48,1.55,r))*rise;
          float delta=r-.12-2.*(1.-tide.z);
          float swell=exp2(-42.*delta*delta)*flash;
          vec3 back=mix(vec3(.008,.047,.069),vec3(.013,.21,.24),inhale*.35);
          gl_FragColor=vec4(w*(back+gold*.34*swell),w*(.36+.13*sky.y));
          return;
        }
        float av=abs(v);
        float aa=clamp(fwidth(v),.012,.34);
        float edge=1.-smoothstep(.019,.054+aa,1.-av);
        float inner=petal.z;
        float vein=1.-smoothstep(.004,.023+aa,abs(v));
        float arc=av-(.17+.59*sin(u*2.88));
        float silk=exp2(-arc*arc*175.)*smoothstep(.17,.48,u);
        float veinTip=exp2(-90.*(u-.91)*(u-.91));
        float radiance=.5+.5*sin(8.*u+1.21*sky.x+2.*petal.w);
        float dew=edge*(.40+.61*radiance)+.29*silk+.23*vein+.52*veinTip;
        float curl=sin(3.14159*u);
        vec3 color=mix(blue,pearl,u*.49+inner*.27);
        vec3 thread=mix(pearl,gold,.17+.42*inner+.14*sky.z+.16*flash);
        vec3 core=color*(.055+.055*inhale+.12*u+.047*av)*curl;
        float ink=.18+.083*inner+.14*edge+.063*curl;
        float fade=smoothstep(.01,.21,u);
        gl_FragColor=vec4((core+thread*dew*(.58+.16*inhale))*strength*fade,ink*rise*fade);
      }`);

    // The paper portrait has a transparent canvas, without the court's
    // material-ID alpha channel. Keep one copy of the same living lotus,
    // with no world-space emitters, petals or stream buffers attached.
    if(portrait){
      lotus.material.blendSrcAlpha=T.OneFactor;
      lotus.material.blendDstAlpha=T.OneMinusSrcAlphaFactor;
      // Centre the opening on the crossed shins. Keep the upturned tips
      // outside the hem and let the base curve under it.
      lotus.scale.set(.54,.62,.54);lotus.position.set(0,-.083,-.12);
      return {root,update(dt,level){
        sky.x+=reducedMotion?0:Math.min(.1,dt);
        sky.y=.71;sky.z=clamp(level/6,0,1);
        tide.set(1,.47+.27*sin(sky.x*1.61),0,.62);
      }};
    }
    // Bands of air follow different paths through the court. The same
    // centreline also carries the gathering fireflies at the next pass.
    const course=`
      vec3 current(float t,float id,float clock){
        float seed=id*2.399963;
        float radius=.112+t*(3.84+.83*sin(seed+1.84));
        float swirl=1.07*seed-.167*clock+.29*sin(1.56*seed+clock*.21);
        float az=swirl+t*(2.69+.74*cos(seed*1.7))+.42*sin(t*4.31+clock*.38+seed);
        float lift=.47+.89*(.5+.5*sin(1.73*seed))+.41*mod(id,2.);
        float y=.59+t*lift+t*(.48*sin(6.23*t+seed+.51*clock)+.31*cos(t*9.8+2.*seed));
        return vec3(cos(az)*radius,y,sin(az)*radius);
      }
      // Attenuate the near ends of streamers where they pass in front of
      // the face. Keep the light behind the silhouette and below the hands.
      float focusFade(vec3 pos){
        vec3 chest=(modelViewMatrix*vec4(0.,.72,0.,1.)).xyz;
        vec2 offset=pos.xy-chest.xy*(pos.z/min(-.08,chest.z));
        float mask=1.-smoothstep(.21,.51,length(offset*vec2(1.,.75)));
        return smoothstep(.58,1.82,-pos.z)*(1.-.91*mask*smoothstep(.02,.66,pos.z-chest.z));
      }
    `;
    const veil=geometry();
    const spans=60;
    for(let id=0;id<6;id++){
      veil.grid(1,spans,(t,v,p,a)=>{
        p.push(t,v,id);
        a.push(0,0,0,0);
      });
    }
    const streams=batch('归息 · 六脉游丝',veil.build(),course+`
      varying vec4 flow;
      varying vec2 ripple;
      void main(){
        float t=position.x,v=position.y,id=position.z;
        float clock=sky.x;
        vec3 p=current(t,id,clock);
        vec3 h=current(t+.008,id,clock);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        vec3 normal=cross(eye.xyz,mat3(modelViewMatrix)*(h-p));
        normal*=inversesqrt(max(.0000001,dot(normal,normal)));
        float paper=.62+.38*sin(id*1.39+clock*.85+11.4*t);
        float width=(.065+(.052+.12*paper)*sin(3.14159*t))*(.79+.21*tide.y);
        float presence=smoothstep(.006,.15,t)*(1.-smoothstep(.45,1.,t));
        float light=focusFade(eye.xyz)*presence*tide.x*(.62+.35*tide.y+.14*tide.w);
        flow=vec4(t,v,light,id);
        ripple=vec2(1.64*t+.28*clock+id*.38,paper);
        eye.xyz+=normal*v*width;
        gl_Position=projectionMatrix*eye;
      }`,`
      varying vec4 flow;
      varying vec2 ripple;
      void main(){
        float v=flow.y;
        float crest=sin(ripple.x*6.283185);
        float curl=.33*sin(13.*flow.x+1.46*sky.x+flow.w*2.);
        float side=v-curl;
        float warp=side+.28*cos(9.6*flow.x+sky.x*.57+flow.w);
        float line=exp2(-134.*side*side)+.51*exp2(-232.*warp*warp);
        float aura=exp2(-4.5*v*v)*(1.-smoothstep(.68,1.,abs(v)));
        float bead=exp2(-8.*(1.-crest));
        float silk=(.11+.095*ripple.y+.085*crest+.61*bead)*line+(.087+.069*crest)*aura;
        float gold=step(2.5,mod(flow.w+.1,4.))*.71;
        vec3 color=mix(vec3(.20,1.12,1.16),vec3(1.69,1.07,.38),gold+.23*tide.z);
        color+=vec3(.52,.43,.31)*bead;
        gl_FragColor=vec4(color*silk*flow.z,(.086*aura+.12*line)*flow.z);
      }`);
    // Windborne seeds have fixed world addresses. As the traveller moves,
    // the square of samples wraps outside the feathered rim, never in view.
    const pollen=new T.BufferGeometry();
    let seed=197193;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    const seeds=[],ambient=84,gather=174;
    for(let k=0;k<ambient+gather;k++)seeds.push(random(),random(),random(),k<ambient?-1:(k-ambient)%6);
    pollen.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(3*(ambient+gather)),3));
    pollen.setAttribute('kernel',new T.Float32BufferAttribute(seeds,4));
    const sparks=batch('清露 · 星萤',pollen,course+`
      attribute vec4 kernel;
      varying vec4 shine;
      void main(){
        float t=sky.x;
        vec3 p;
        float power=0.;
        float phase=kernel.z*6.283185;
        float scale=kernel.x;
        float glint=.5+.5*sin(phase+t*(.86+.78*kernel.x));
        if(kernel.w<0.){
          vec2 pos=mod(kernel.xy*10.-place.xz+5.,10.)-5.;
          pos+=.27*vec2(cos(phase+t*.44),sin(t*.43+3.*phase));
          float rise=fract(kernel.z+t*(.079+.061*kernel.x));
          p=vec3(pos.x,.08+2.76*rise,pos.y);
          power=(1.-smoothstep(3.36,4.73,length(pos)))*sin(rise*3.14159)*(.04+.56*glint*glint);
        }else{
          float u=fract(kernel.x-t*(.153+.065*kernel.y));
          p=current(u,kernel.w,t);
          float travel=1.-tide.z;
          float release=tide.z*smoothstep(.0,.27,travel);
          float radius=(.068+u*.24)*(.31+kernel.y);
          p+=vec3(sin(phase+t*1.72),cos(phase+t*2.13),sin(phase*2.+t*1.08))*radius;
          p.y+=release*(1.42+2.3*kernel.y);
          p.xz+=release*.88*vec2(cos(phase),sin(phase));
          power=tide.x*smoothstep(.003,.11,u)*(1.-smoothstep(.56,1.,u));
          power*=(.20+.86*glint*glint)*(.51+.69*tide.y+.32*tide.w+.95*tide.z);
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float amber=smoothstep(.14,.84,kernel.y);
        vec3 c=mix(vec3(.47,1.52,1.63),vec3(2.49,1.48,.42),amber);
        shine=vec4(c,power*focusFade(eye.xyz));
        float radius=(.021+.038*scale+.012*glint)*(.96+.27*tide.z);
        gl_PointSize=clamp(radius*sky.w*projectionMatrix[1].y/max(1.,-eye.z),2.65,22.);
        gl_Position=projectionMatrix*eye;
      }`,`
      varying vec4 shine;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        float aura=exp2(-6.*r)*.22;
        float bead=exp2(-42.*r);
        gl_FragColor=vec4((shine.rgb*(bead+aura)+vec3(.72,.67,.59)*bead)*shine.w,.04*bead*shine.w);
      }`,true);

    // On a breakthrough a second, smaller blossom unfolds and sheds its
    // petals into the updraft. A petal turns about its own bent axis.
    const drift=geometry();
    for(let i=0;i<34;i++){
      const phi=i*2.399963,tall=random(),wide=random(),bias=random();
      drift.grid(3,6,(t,v,p,a)=>{
        const width=sin(PI*t)*(.27-.09*t);
        p.push(width*v,t-.39,.081*(v*v+t*t));
        a.push(phi,tall,wide,bias);
      });
    }
    const petals=batch('破境 · 飞花',drift.build(),course+`
      attribute vec4 leaf;
      varying vec4 sheen;
      void main(){
        float age=1.-tide.z;
        float f=clamp((age-.18*leaf.w)/.82,0.,1.);
        float u=f*(2.-f);
        float az=leaf.x+u*(1.24+leaf.y);
        float radius=.28+leaf.z*.72+u*(.43+.8*leaf.y);
        vec3 dir=vec3(cos(az),0.,sin(az));
        vec3 rise=vec3(0.,1.,0.);
        vec3 right=vec3(-dir.z,0.,dir.x);
        float h=.058+(.77+2.93*leaf.y)*u+.19*sin(6.*f+leaf.x)*f;
        vec3 centre=dir*radius+rise*h;
        float angle=1.05-2.4*u+sin(leaf.x+f*6.27)*.72;
        vec3 axis=rise*cos(angle)+dir*sin(angle);
        vec3 side=cross(axis,right);
        float tilt=leaf.x+u*(4.3+leaf.w*4.3);
        vec3 lateral=cos(tilt)*right+sin(tilt)*side;
        vec3 normal=cross(axis,lateral);
        vec3 p=centre+(.084+.18*leaf.z)*(lateral*position.x+axis*position.y+normal*position.z);
        vec4 v=modelViewMatrix*vec4(p,1.);
        float power=smoothstep(.0,.11,f)*(1.-smoothstep(.34,.98,f))*focusFade(v.xyz);
        sheen=vec4(position.x,position.y+.39,power,leaf.z);
        gl_Position=projectionMatrix*v;
      }`,`
      varying vec4 sheen;
      void main(){
        float u=sheen.y;
        float rib=exp2(-320.*sheen.x*sheen.x);
        vec3 color=mix(vec3(.26,.88,.97),vec3(1.48,.72,.17),sheen.w);
        color+=vec3(.69,.59,.38)*(.59*rib+.83*u*u);
        gl_FragColor=vec4(color*sheen.z,.72*sheen.z);
      }`);

    let elapsed=0;
    function reset(){root.visible=false;elapsed=0;}
    function update(dt,s,camera){
      const level=world.quality??2;
      const sit=smoothstep(s.sit||0,.05,.98);
      const flash=clamp(s.burst||0,0,1);
      const quiet=!!s.near;
      root.visible=true;root.position.copy(s.position);
      if(!reducedMotion)elapsed+=Math.min(.12,Math.max(0,dt));
      const height=renderer?.domElement?.height||(level===0?480:level===1?720:950);
      place.copy(s.position);
      sky.set(elapsed,s.night?1:0,clamp((s.level||0)/6,0,1),height);
      tide.set(sit,reducedMotion?.43:clamp(s.breath??.5,0,1),
        reducedMotion?.19*flash:flash,clamp((s.energy||0)+Math.min(1,(s.combo||0)/6)*.54,0,1.42));
      lotus.visible=sit>.001;
      if(lotus.visible)lotus.quaternion.setFromUnitVectors(up,s.groundNormal||up);
      streams.visible=sit>.001&&!quiet;
      petals.visible=sit>.03&&flash>.005&&!reducedMotion&&!quiet;
      const chain=Math.min(1,(s.combo||0)/6);
      const count=level===0?3+Math.round(chain*2):level===1?5+Math.round(chain):6;
      streams.geometry.setDrawRange(0,spans*6*count);
      petals.geometry.setDrawRange(0,108*(level===0?18:level===1?26:34));
      const flying=level===0?42:level===1?60:ambient;
      const sparksIn=Math.ceil((level===0?74:level===1?116:gather)*(.75+.25*chain));
      sparks.geometry.setDrawRange(0,sit>.001&&!quiet?ambient+sparksIn:flying);
    }
    return {update,reset};
  };
})();
