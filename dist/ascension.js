/* 法相 · All shapes use the character's local frame. The same backlight,
   ink seal and orbiting spirit are present in the dressing mirror. */
(function(){
  'use strict';
  window.createImmortalAura=function(T,parent,quiet=false,portrait=false){
    const group=new T.Group();group.name='金丹 · 身外身';
    group.visible=false;parent.add(group);
    const time={value:0},realm={value:0},force={value:0};
    const add={transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true};
    const glass=new T.ShaderMaterial({
      ...add,uniforms:{time,realm,force},
      // Preserve the HDR surface tag in the world. On the transparent
      // portrait canvas only the lit filigree contributes coverage.
      blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
      blendSrcAlpha:portrait?T.OneFactor:T.ZeroFactor,
      blendDstAlpha:portrait?T.OneMinusSrcAlphaFactor:T.OneFactor,
      vertexShader:`varying vec2 pos;
        void main(){pos=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 pos;uniform float time,realm,force;
        float line(float d,float w){return 1.-smoothstep(w*.2,w,abs(d));}
        void main(){
          float a=atan(pos.y,pos.x),r=length(pos);
          float u=a+time*.11,b=a-time*.139;
          float sun=step(5.9,realm);
          float shade=.08+.02*sin(time*2.)+.12*force+.05*sun;
          float light=exp(-4.*r*r)*shade+exp(-39.*abs(r-.38))*shade*.47;
          float petal=.46+.16*cos(8.*u);
          float leaf=line(r-petal,.013)+line(r-.47-.09*cos(8.*u),.008)*.51;
          float rim=line(r-.66,.01)+line(r-.685,.006)*.74;
          float rays=line(r-.753,.08)*pow(max(.0,cos(24.*b)),16.);
          float feathers=pow(.5+.5*cos(16.*u),12.)*line(.79-r,.183);
          float filigree=(leaf*.61+rim+.75*rays)*(.028*realm+.16*sun)+.37*sun*feathers;
          vec3 c=mix(vec3(.15,.95,1.03),vec3(1.46,.82,.28),sun);
          vec3 lit=c*light+mix(c,vec3(1.48,1.11,.51),.6)*filigree;
          float fade=1.-smoothstep(.82,.984,r);
          gl_FragColor=vec4(lit*fade,clamp(max(lit.r,max(lit.g,lit.b)),0.,1.)*fade);
        }`
    });
    const disk=new T.Mesh(new T.PlaneGeometry(2,2),glass);
    disk.name='莲华背光';group.add(disk);
    let shade;
    function awaken(){
      const silks=new T.ShaderMaterial({
        ...add,uniforms:{time,realm},
        vertexShader:`varying vec3 point;varying float rim;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          point=position;rim=pow(max(.0,1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)))),1.8);
          gl_Position=projectionMatrix*p;
        }`,
        fragmentShader:`varying vec3 point;varying float rim;
        uniform float time,realm;
        void main(){
          float glint=.82+.18*cos(24.*point.y-time*2.);
          vec3 tint=realm>5.5?vec3(1.3,.91,.44):vec3(.43,.96,1.12);
          gl_FragColor=vec4(tint*glint,(.079+.34*rim)*smoothstep(.02,.45,point.y));
        }`
      });
      silks.side=T.FrontSide;
      shade=new T.Mesh(window.createImmortalEffigy(T),silks);
      shade.name='元婴法相';group.add(shade);
    }
    function update(dt,level,s){
      group.visible=level>0&&!s.near;
      if(!group.visible)return;
      realm.value=level;
      if(!quiet)time.value+=dt;
      const t=time.value,sit=s.sit||0;
      force.value=(s.boost||0)*.7+(s.combo>=6?.4:0);
      disk.scale.setScalar(level===6?1.06:level>=3?.79:.655);
      disk.position.set(0,1.27-.676*sit,.127);
      if(level>=3&&!shade)awaken();
      if(shade){
        shade.visible=level>=3;
        shade.scale.setScalar(level===6?.271:.199);
        shade.rotation.set(0,Math.PI-t*.7,0);
        shade.position.set(.63*Math.cos(t*.7),1.15-.58*sit+.092*Math.cos(t*1.34),.52*Math.sin(t*.7));
      }
    }
    return {group,update};
  };

  // A single batch lights the lanterns in all five cities after a breakthrough.
  window.createHeavenSigns=function(T,world,practice,quiet=false){
    const root=new T.Group();world.scene.add(root);root.name='天光 · 万灯';
    const m=practice.state;
    const tint=new T.Color(),stamp=new T.Object3D(),direction=new T.Vector3(),z=new T.Vector3(0,0,1);
    const up=new T.Vector3(0,1,0);
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{strength:{value:0},lift:{value:0}},
      vertexShader:`varying vec2 p;varying vec3 hue;uniform float lift;
        void main(){
          p=uv*2.-1.;hue=instanceColor;
          vec4 origin=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
          origin.xyz+=vec3(position.xy*(3.+hue.g*1.5),0.);
          origin.y+=lift*(.46+hue.g*.72);
          gl_Position=projectionMatrix*origin;
        }`,
      fragmentShader:`varying vec2 p;varying vec3 hue;uniform float strength;
        void main(){
          vec2 petal=vec2(p.x,p.y+.045);
          float d=length(petal),a=atan(petal.y,petal.x);
          float lily=(1.-smoothstep(.03,.19,d+.048*cos(7.*a)))*1.8;
          float glow=.58*exp(-6.9*d*d)+exp(-23.*abs(p.x)-2.2*abs(p.y))*.92;
          gl_FragColor=vec4(hue,strength*(lily+glow));
        }`
    });
    const lamps=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,160);
    const draws=new T.Group();draws.visible=false;draws.add(lamps);root.add(draws);
    let j=0;
    for(const c of world.cities)for(let k=0;k<32;k++){
      const a=k*2.39996,r=k%3?c.poolRadius*(.59+.34*Math.sin(7*k)):c.radius*.88;
      stamp.position.set(k%3?c.pool.x:c.position.x,k%3?c.pool.y+.17:c.floorY+.91,k%3?c.pool.z:c.position.z);
      stamp.position.x+=Math.sin(a)*r;stamp.position.z+=Math.cos(a)*r;
      stamp.updateMatrix();lamps.setMatrixAt(j,stamp.matrix);
      lamps.setColorAt(j++,tint.setRGB(1.66,.7+.33*Math.sin(k*4),.19+.19*Math.cos(k*1.7)));
    }
    lamps.frustumCulled=false;
    const sonic=new T.Mesh(new T.TorusGeometry(1,.044,6,64),
      new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,color:0xc6fffa,blending:T.AdditiveBlending}));
    sonic.name='化神 · 破云环';sonic.visible=false;root.add(sonic);
    let shine=0,next=0,mach=0;
    function light(){shine=6.2;draws.visible=true;}
    practice.bus.on('advance',light);practice.bus.on('ascended',light);
    function update(dt,s,play){
      if(draws.visible){
        shine=Math.max(0,shine-dt);draws.visible=shine>0;
        material.uniforms.strength.value=T.MathUtils.smoothstep(shine,0,3);
        material.uniforms.lift.value=quiet?0:(6.2-shine)*.87;
      }
      if(!quiet&&s&&m.level>=4&&s.speed>24&&!s.near&&s.position.y>24&&!s.trial){
        if((next-=dt)<=0){
          next=3.45;mach=1;sonic.visible=true;sonic.position.copy(s.position);
          direction.set(Math.sin(s.yaw),0,-Math.cos(s.yaw)).addScaledVector(up,.1).normalize();
          sonic.quaternion.setFromUnitVectors(z,direction);play('wind');
        }
      }else next=Math.max(.1,next-dt);
      if(sonic.visible){
        mach=Math.max(0,mach-dt*1.48);
        sonic.visible=mach>0;sonic.scale.setScalar(.85+(1-mach)*4.12);
        sonic.material.opacity=.52*mach*mach;
      }
    }
    function hide(){sonic.visible=draws.visible=false;shine=mach=next=0;}
    return {update,hide};
  };
})();
