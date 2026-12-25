/* 五城问剑 · A real-time painting of one celestial spirit, an arena and
   two camera rails. Only the selected spirit is constructed, on demand.
   The field and the arena share one combat controller and one sword. */
(function(){
  'use strict';
  const {sin,cos,PI,max,min,abs,pow,hypot}=Math,TAU=2*PI;
  const cities=['白玉京','昆仑','扶桑','蓬莱','瑶台'];
  const patrons=[
    ['残月剑魂','朔月开天','月落听潮，剑在影中。',0x78ece2,0x153855,[0,1,2,0,3]],
    ['北辰星傀','七曜引星','指北辰为界，步天罡成阵。',0x99c0ff,0x1e2561,[1,3,0,2,1]],
    ['赤羽炎灵','燎原焚天','火自扶桑生，羽落处皆明。',0xff9965,0x761731,[2,0,0,1,3]],
    ['沧溟水魅','回澜分海','一潮既退，二潮又生。',0x71d8ff,0x153967,[3,1,0,1,2]],
    ['幻音心魔','弦断惊鸿','心随镜转，弦中自有杀机。',0xffa4c9,0x562457,[1,2,3,0,2]]
  ];
  const stars=['一','二','三'];
  const artNames={sword:'金莲九剑',star:'北辰星落',elixir:'沧海回春','':'青莲剑阵'};

  // Piecewise cubic tailoring. Every fleck of gilding, mask and fold is
  // stitched into one indexed field; four of the five colourways stay cold.
  function weave(T,id){
    const coords=[],dyes=[],field=[],tri=[];
    const {lerp}=T.MathUtils,tone=hex=>new T.Color(hex),gold=tone(0xffcf7c),silk=tone(0xf0f0e9);
    const sea=tone(patrons[id][3]),ink=tone(patrons[id][4]),dark=ink.clone().multiplyScalar(.31);
    const cloud=sea.clone().lerp(silk,.42),bloom=gold.clone().lerp(silk,.52);
    const V=(x,y,z)=>new T.Vector3(x,y,z);
    function mesh(cols,rows,fn,tint,light=0,drift=0,wrap=true){
      const width=cols+(wrap?0:1),start=coords.length/3;
      for(let j=0;j<=rows;j++){
        for(let i=0;i<width;i++){
          const u=i/cols,v=j/rows,a=u*TAU;
          const p=fn(a,v,u),hue=typeof tint==='function'?tint(a,v,u):tint;
          coords.push(...p);dyes.push(hue.r,hue.g,hue.b);field.push(light,drift,u,v);
          if(j===rows||i===cols)continue;
          const r=start+j*width+i,s=i===cols-1&&wrap?r+1-cols:r+1;
          tri.push(r,s,s+width,r,s+width,r+width);
        }
      }
    }
    function orb(x,y,z,w,h,l,col,k=0,tilt=0){
      mesh(18,9,(a,v)=>{
        const b=(v-.5)*3.136,p=sin(a)*cos(b)*w,q=sin(b)*h;
        return [x+p*cos(tilt)-q*sin(tilt),y+q*cos(tilt)+p*sin(tilt),z+l*cos(a)*cos(b)];
      },col,k);
    }
    function cord(points,w,col,k=0,drift=0,n=14){
      const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
      const a=V(),b=V(),normal=V(),h=V(),p=V(),f=V(0,0,1),side=V(1,0,0);
      mesh(6,n,(u,v)=>{
        curve.getPoint(v,p);curve.getTangent(v,a);
        normal.crossVectors(a,abs(a.z)>.96?side:f).normalize();b.crossVectors(normal,a);
        const r=typeof w==='function'?w(v):w;
        return h.copy(p).addScaledVector(b,r*cos(u)).addScaledVector(normal,r*sin(u)).toArray();
      },col,k,drift);
    }
    function strand(points,w,col,k=0,drift=0){
      const curve=new T.CatmullRomCurve3(points.map(p=>V(...p))),a=V(),p=V(),side=V(),f=V(0,0,1);
      mesh(4,22,(_,v,u)=>{
        curve.getPoint(v,p);curve.getTangent(v,a);side.crossVectors(a,f).normalize();
        const r=w*(.016+sin(PI*pow(v,.84)));
        p.addScaledVector(side,r*(2*u-1));p.z+=.38*r*sin(PI*u);
        return p.toArray();
      },col,k,drift,false);
    }
    const knots=[[-2.85,1.16,.79],[-2.55,1.12,.73],[-1.8,.91,.65],[-.6,.53,.399],[-.2,.384,.31],
      [.12,.367,.278],[.62,.539,.367],[.91,.592,.311],[1.037,.317,.213],[1.13,.162,.142]];
    function curve(v){
      const f=v*(knots.length-1),i=min(knots.length-2,Math.floor(f));
      return knots[i].map((p,j)=>lerp(p,knots[i+1][j],f-i));
    }
    function gown(a,v){
      const [y,w,d]=curve(v),r=1+(.021+.061*(1-v))*(sin(13*a+v)+.5*cos(21*a-3*v));
      return [w*sin(a)*r,y+.19*(1-v)**3*cos(9*a),d*cos(a)*r-.48*(1-v)**3];
    }
    const base=ink.clone().lerp(sea,.14);
    mesh(80,54,gown,(a,v)=>{
      const e=abs(sin(a*6+.14*v));
      return v<.03||v>.45&&v<.5||e<.028?gold:cos(a)>.85?cloud:base;
    },0,1);
    for(const v of [.03,.048,.46,.483,.502])mesh(80,1,(a,_,u)=>{
      const p=gown(a,v+_*.008);return [p[0]*1.017,p[1],p[2]*1.027];
    },gold,.16,1);
    orb(0,.035,.331,.264,.128,.074,gold);
    orb(0,.051,.402,.077,.079,.057,sea,1);
    // The spirit's face is carved from obsidian, with two slivers of light
    // behind the eye slits. The headpiece differs with every gate.
    mesh(40,20,(a,v)=>{
      const h=sin(pow(v,.83)*PI)*.99+.015,chin=.64+.36*min(1,v*3.3);
      return [.24*h*sin(a)*chin,1.017+.702*v,.246*cos(a)*h+.032];
    },dark);
    orb(0,1.52,-.13,.29,.337,.295,ink);
    for(const s of [-1,1]){
      const right=s===1;
      cord([[s*.188,1.052,.202],[s*.16,.81,.36],[-s*.17,.42,.362],[-s*.334,.195,.149]],.053,gold,.1);
      cord([[s*.171,1.073,.202],[s*.132,.81,.408],[-s*.14,.442,.39],[-s*.323,.235,.25]],.019,cloud,.38);
      const sleeve=new T.CatmullRomCurve3([[s*.46,.84,0],[s*.74,.677,.026],[s*1.04,.49,.13],
        [s*1.31,right?.78:.27,.44],[s*1.42,right?.93:.36,.72]].map(a=>V(...a)));
      const p=V();
      mesh(36,20,(a,v)=>{
        sleeve.getPoint(v,p);
        const w=.252+v*.173+.014*cos(11*a),length=w+v*v*1.27;
        return [p.x+s*sin(a)*w*.71,p.y-w*sin(a)*.67-length*(1-cos(a))*.62,p.z+w*.69*sin(a)-.27*(1-cos(a))];
      },(a,v)=>v>.92||v>.72&&v<.77?gold:cos(a*4)>.85?base:ink);
      orb(s*1.4,right?.98:.39,.753,.115,.14,.166,dark);
      orb(s*1.418,right?.99:.49,.891,.099,.102,.091,sea,1);
      for(let j=0;j<5;j++){
        const t=j*.16;
        strand([[s*(.22+t*.31),.88-t*.4,.17],[s*(.46+t*.62),1.02-t*.32,.24],
          [s*(.8+t*.63),1.17-t*.28,.08],[s*(1.25+.43*t),1.34-.22*t,-.13]],.104-j*.007,j%2?base:gold,j%2?0:.2);
      }
      strand([[s*.29,1.04,.153],[s*.565,.818,.367],[s*.412,-.16,.27],[s*.966,-2.14,.62]],.14,ink,0,.71);
      strand([[s*.361,.05,.213],[s*.541,-.84,.318],[s*.644,-1.62,.454],[s*.87,-2.68,.61]],.113,gold,.097,.91);
      strand([[s*.058,.052,.41],[s*.162,-.83,.475],[s*.249,-1.92,.502],[s*.32,-2.81,.46]],.102,sea,.21,1);
      for(let j=0;j<4;j++){
        const b=j*.12;
        strand([[s*.182,1.66,-.067],[s*(.281+b),1.36,-.21],[s*(.4+b*2),.34,-.54-b],
          [s*(1.57-b),-1.4,-1.27+b],[s*(1.27+b),-2.56+b,-1.74]],.107+b*.136,j%2?dark:base,.043,1.37);
      }
      orb(s*.096,1.359,.256,.078,.012,.023,cloud,1.6,s*.3);
      cord([[s*.02,1.256,.282],[s*.091,1.397,.252],[s*.195,1.427,.172],[s*.306,1.546,.071]],.016,gold,.31);
      cord([[s*.039,1.101,.196],[s*.174,1.243,.186],[s*.205,1.381,.129]],.011,cloud,.4);
      for(let i=0;i<3;i++){
        const r=i*.091;
        const horn=[[.55,2.31],[.89,1.99],[.34,2.44],[.736,2.26],[.86,2.1]][id];
        const shape=[[0,1.47,.277],[s*(.188+r*.15),1.54,.212],[s*(.292+r),1.826-r,.145],
          [s*(horn[0]+r),horn[1]-r*1.43,-.068]];
        strand(shape,.085,i===1?sea:gold,.24);
        cord(shape,v=>.016*(1-v)+.003,cloud,.55);
      }
      // Curving wing vanes and tattered silk bend independently of the body.
      const spread=[5,6,9,4,7][id];
      for(let j=0;j<spread;j++){
        const k=j/(spread-1),spreadX=id===2?4.32:id===1?3.1:3.57;
        const y=id===2?3.46-3*k:id===4?2.68-4*k:2.51-3.9*k;
        const band=[[s*.42,.53,-.46],[s*1.3,.98-k*.98,-.95],[s*(1.76+k),y*.58,-1.16],
          [s*(spreadX-k*.82),y,-1.1-k]];
        strand(band,id===2?.148:.085,j%2?sea:gold,.56,1.1);
        if(j%2===0)cord(band,.011,cloud,.89,.97);
      }
      for(let j=0;j<3;j++){
        const f=j*.276;
        const line=[[s*.21,.82,-.29],[s*(1.41+f),.355,-1],[s*(1.93+f),-.73,-1.53],
          [s*(1.715+f),-1.886-f,-1.58],[s*(2.6+f),-2.54+f,-.87]];
        strand(line,.12-j*.02,j===0?sea:base,.35,1.4);cord(line,.012,gold,.58,1.5);
      }
    }
    orb(0,1.525,.282,.053,.122,.039,bloom,.79);
    const hilt=[[1.34,.61,.73],[1.422,.949,.81],[1.592,1.44,.85]];
    cord(hilt,.048,dark);cord([[1.215,1.53,.85],[1.592,1.44,.85],[1.967,1.24,.85]],.039,gold,.31);
    if(id===0||id===2){
      const sword=[[1.592,1.44,.85],[1.98,2.41,.915],[2.41,3.55,.992],[2.77,4.38,1.09]];
      strand(sword,.109,cloud,.99);cord(sword,.018,gold,1.14);
    }else{
      orb(1.742,1.921,.78,.26,.271,.259,sea,.7);
      for(let j=0;j<3;j++){
        mesh(44,4,(a,v)=>{
          const r=.443+.018*cos(v*TAU),w=r*sin(a);
          return [1.742+w*cos(j*1.04),1.921+r*cos(a),.78+w*sin(j*1.04)+.01*sin(v*TAU)];
        },gold,.5);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute('dye',new T.Float32BufferAttribute(dyes,3));
    geo.setAttribute('thread',new T.Float32BufferAttribute(field,4));geo.setIndex(tri);geo.computeVertexNormals();
    return geo;
  }


  function stage(T,world,d,boss,quiet){
    const group=new T.Group();group.name='五城问剑 · 霄汉结界';group.visible=false;world.scene.add(group);
    const bank=[];
    const timer={value:0},glint={value:0},hue={value:new T.Color()},charge={value:0};
    const robe=new T.ShaderMaterial({
      uniforms:{timer,hue,glint,charge},side:T.DoubleSide,
      vertexShader:`attribute vec3 dye;attribute vec4 thread;uniform float timer,charge;
        varying vec3 tone,n,v;varying vec4 seams;varying vec3 loc;
        void main(){
          vec3 p=position;
          float wave=thread.y*pow(max(.0,1.-thread.w),1.4);
          float spread=thread.y*smoothstep(.9,3.2,abs(p.x));
          p.x+=.169*wave*sin(timer*1.79+p.y*2.48)+.216*spread*cos(p.y*1.9+timer*1.53);
          p.y+=.082*wave*cos(timer*2.3+p.x*4.1)+spread*(.14*cos(timer*1.82+p.x*2.)+.41*charge);
          p.z+=.12*wave*sin(timer*2.3+p.x*2.2)+.32*spread*sin(p.x*2.31+timer*1.61);
          vec4 eye=modelViewMatrix*vec4(p,1.);
          n=normalize(normalMatrix*normal);v=normalize(-eye.xyz);
          tone=dye;seams=thread;loc=p;gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`uniform vec3 hue;uniform float timer,glint,charge;
        varying vec3 tone,n,v;varying vec4 seams;varying vec3 loc;
        void main(){
          vec3 nn=normalize(n);
          float fres=pow(1.-clamp(abs(dot(nn,normalize(v))),0.,1.),3.);
          float lit=.44+.53*abs(dot(nn,normalize(vec3(.38,.68,.84))));
          float stitch=pow(max(0.,sin(98.*seams.z+6.3*sin(17.*seams.w))),10.);
          float fringe=1.-smoothstep(-2.7,-.6,loc.y);
          vec3 silk=tone*(lit+.67*seams.x+stitch*seams.y*.225);
          silk+=hue*(.12+.33*charge)*fres+hue*(.1*fringe+.086*seams.x);
          silk+=glint*(.17+.48*fres)*vec3(1.,.92,.71);
          gl_FragColor=vec4(silk,1.);
        }`
    });
    const anchor=new T.Group();group.add(anchor);
    const spirit=new T.Mesh(new T.BufferGeometry(),robe);spirit.name='镇守灵影';anchor.add(spirit);
    const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true};
    function sigil(name,width,horizontal){
      const mat=new T.ShaderMaterial({...additive,uniforms:{timer,hue,charge,level:{value:horizontal?.73:1},seal:{value:horizontal?1:0}},
        vertexShader:'varying vec2 xy;void main(){xy=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`varying vec2 xy;uniform float timer,charge,level,seal;uniform vec3 hue;
          float line(float x,float w){return 1.-smoothstep(.0,w,abs(x));}
          void main(){
            float r=length(xy);if(r>.996)discard;
            float a=atan(xy.y,xy.x),b=a+timer*.074;
            float flower=.56+.155*cos(8.*b),vine=flower+.048*sin(24.*b+timer);
            float rim=line(r-.83,.008)+.75*line(r-.79,.0032)+.61*line(r-.68,.0068);
            float leaf=.63*line(r-vine,.0054)+.29*line(r-flower,.0055);
            float runes=step(.72,r)*step(r,.811)*pow(max(0.,cos(96.*a-4.*timer)),12.);
            float dial=step(.64,r)*step(r,.954)*pow(max(0.,cos(8.*b)),63.)*.6;
            float flare=exp(-16.*abs(r-.821))+1.4*exp(-20.*abs(r-.583));
            float fire=(.32+.42*charge)*flare+.89*rim+.68*runes+.75*dial+leaf;
            vec3 light=mix(hue,vec3(1.,.844,.52),smoothstep(.56,.91,r));
            gl_FragColor=vec4(light*1.17,fire*level*(1.-.41*seal)+.06*exp(-r*2.));
          }`
      });
      const o=new T.Mesh(new T.PlaneGeometry(width,width),mat);o.name=name;
      if(horizontal)o.rotation.x=-PI/2;
      (horizontal?group:anchor).add(o);return o;
    }
    const disc=sigil('太虚星图',48,true),mandala=sigil('星宿轮',9.52,false);
    mandala.position.set(0,.52,-2.23);
    const warp=new T.Mesh(new T.CylinderGeometry(17.4,17.4,9,70,1,true),new T.ShaderMaterial({
      ...additive,uniforms:{timer,hue},
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 st;uniform float timer;uniform vec3 hue;
        void main(){
          float q=st.y,a=st.x*6.283185;
          float streak=pow(max(0.,sin(148.*a)),30.)*.52+pow(max(0.,sin(36.*a)),10.)*.46;
          float amp=.48+.32*sin(a*7.+timer*.46)+.21*sin(17.*a-timer*.82);
          float shroud=exp(-q*(4.+3.*amp))*(streak+.18);
          gl_FragColor=vec4(hue*1.37,shroud*.72);
        }`
    }));
    group.add(warp);
    const blades=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({...additive}),63);
    blades.frustumCulled=false;blades.instanceMatrix.setUsage(T.DynamicDrawUsage);anchor.add(blades);
    const beads=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({...additive}),80);
    beads.frustumCulled=false;beads.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(beads);
    const cutMark=new T.Mesh(new T.PlaneGeometry(26,1),new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{power:{value:0}},
      vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 st;uniform float power;
        void main(){
          float a=abs(st.y-.5)*2.,r=abs(st.x-.5)*2.;
          float streak=pow(max(0.,sin(138.*r-power*8.+a*2.)),9.);
          vec3 ink=mix(vec3(.58,.04,.09),vec3(1.,.69,.29),power*.65);
          float thread=exp(-52.*abs(a-.91))+exp(-22.*a)*power;
          gl_FragColor=vec4(ink+thread+.15*streak,clamp(.14+.18*power+.72*thread+.15*streak,.0,.98)*(1.-smoothstep(.67,1.,r)));
        }`
    }));
    group.add(cutMark);
    const dummy=new T.Object3D(),gold=new T.Color(0xffe0a3),ink=new T.Color();
    function place(mesh,h){
      dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,h);
    }
    function ready(mesh){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}
    function begin(id,center){
      const [label,,,shine]=patrons[id];
      if(!bank[id])bank[id]=weave(T,id);
      spirit.geometry=bank[id];spirit.name=label;group.visible=true;hue.value.set(shine);
      disc.position.copy(center);disc.position.y-=4.3;warp.position.copy(center);warp.position.y+=.16;
      cutMark.visible=false;timer.value=0;
    }
    function draw(dt,p,center,warning,strike){
      const id=d.city,t=(timer.value+=quiet?dt*.31:dt),j=d.phase;
      charge.value=warning;glint.value=d.flash;
      anchor.position.copy(boss.p);anchor.rotation.y=Math.atan2(p.x-boss.p.x,p.z-boss.p.z);
      anchor.rotation.z=quiet?0:.054*sin(t*2.2)-.062*warning;
      spirit.rotation.x=.025+warning*.097-(quiet?0:strike*.16);
      mandala.rotation.z=.089*t;
      mandala.scale.setScalar(1+.087*warning+.042*j);
      blades.count=0;
      const n=[9,7,10,8,12][id],g=PI/n;
      for(let i=0;i<n;i++){
        const a=TAU*i/n+t*.21,rad=3.15+.26*warning+.24*cos(t*2.35+TAU*i/n*3);
        const len=.642+.26*cos(i*2.47+t*.89)+warning*.24;
        dummy.position.set(rad*sin(a),rad*cos(a)+.37,-1.82+.39*sin(a*4+t));
        dummy.rotation.set(0,0,-a+sin(a-t*.62)*g*.4);dummy.scale.set(.088,len,.066);
        place(blades,i<n*boss.poise*.1?gold:hue.value);
        dummy.scale.set(.184,.042,.092);dummy.translateY(-len*.49);place(blades,gold);
        if(boss.barrier>0){
          dummy.position.set(2.3*sin(a),2.3*cos(a),1.45);dummy.rotation.z=-a*1.01+PI*.5;
          dummy.scale.set(.125,.721,.091);place(blades,gold);
        }
      }
      ready(blades);beads.count=0;
      const q=quiet?32:54;
      for(let i=0;i<q;i++){
        const a=TAU*i/q+t*.17,r=12.61+.76*sin(i*26.11)+2.04*cos(i*4.36+t*.44);
        const phase=(i*.61803+t*.131)%1,w=.059*sin(phase*PI);
        dummy.position.set(center.x+sin(a)*r,center.y-3.76+phase*11,center.z+cos(a)*r);
        dummy.rotation.set(0,a,0);dummy.scale.set(w,w*2.7,w);
        ink.copy(i%3?gold:hue.value);place(beads,ink);
      }
      ready(beads);
      cutMark.visible=(d.move===2||d.move===3)&&warning>0||strike>.01;
      if(cutMark.visible){
        cutMark.position.copy(d.focus);cutMark.position.z-=.46;
        cutMark.rotation.z=d.vertical?PI*.5:0;
        cutMark.scale.y=strike>0?.4+d.width*strike:d.width*2;
        cutMark.material.uniforms.power.value=strike>0?1:warning;
      }
    }
    return {begin,draw,hide(){group.visible=false;}};
  }


  window.createBladeDuel=function(T,world,camera,practice,events){
    const {boss,d,keys,reducedMotion:quiet,shoot,harm,strew,remark,clearBolts}=events;
    const V=()=>new T.Vector3(),clamp=T.MathUtils.clamp,m=practice.state;
    const center=V(),eye=V(),focus=V(),pilot=V(),source=V(),camTarget=V(),offset=V();
    const track={place,frame,roll:0};
    const ui=typeof document!=='undefined'&&document.body&&document.createElement?buildControls(events,practice):null;
    let scene,slide=0,rise=0,meter=0,moveCount=0,show=0,lunge=0,until=0,x=0,y=0,dx=0,dy=0,dust=0;
    d.focus=focus;
    function place(s,dt,input){
      if(d.paused||d.finished)return;
      if(input&&dt>0){
        const ax=Number(input.has('d')||input.has('arrowright'))-Number(input.has('a')||input.has('arrowleft'));
        const ay=Number(input.has('e')||input.has('arrowup'))-Number(input.has('q')||input.has('arrowdown'));
        const len=max(1,hypot(ax,ay));
        const fast=(ax||ay)&&input.has('shift')&&d.stamina>0&&!d.exhaust;
        const speed=(fast?18.4:7.9)*clamp(m.stats.speed**.33,1,1.42);
        if(fast){d.stamina=max(0,d.stamina-dt*.77);if(!d.stamina)d.exhaust=.86;}
        else d.stamina=min(1,d.stamina+dt*.22);
        d.dashing=!!fast;
        const ease=1-Math.exp(-dt*(fast?16:13));
        dx+=(ax/len*speed-dx)*ease;dy+=(ay/len*speed-dy)*ease;
        x=clamp(x+dx*dt,-5.82,5.82);y=clamp(y+dy*dt,-3.02,3.08);
        track.roll=clamp(dx*.118,-1,1);
      }
      const float=quiet?0:.13*sin(meter*2.24);
      pilot.set(center.x+x,center.y+y+float,center.z+7.48+.21*sin(meter*.72));
      s.position.copy(pilot);s.yaw=Math.atan2(boss.p.x-pilot.x,pilot.z-boss.p.z);
    }
    function frame(cam,s,dt,instant){
      // Keep both actors in view as the rider crosses the arena. The
      // camera follows the rider more closely than it follows the target.
      const p=s.position,z=boss.p,aspect=cam.aspect,small=aspect<.82;
      const sway=quiet?0:sin(meter*.7)*.27;
      const pull=quiet?0:1.32*d.glow+.36*d.hurt-.13*lunge;
      const distance=(small?8.32:7.52)+pull+clamp((.53-aspect)*8,0,3);
      const shoulder=small?.46:1.27;
      const dx=z.x-p.x;
      const blend=instant?1:1-Math.exp(-dt*9.7);
      slide+=(dx*(-.34)+shoulder+sway-slide)*blend;
      rise+=(d.dashing?.43-rise:-rise)*blend;
      eye.set(p.x+slide,p.y+2.63+rise,p.z+distance);
      camTarget.set(p.x+dx*.19,p.y+1.59+(z.y-p.y-3.8)*.184,p.z-4.84);
      cam.position.copy(eye);
      cam.lookAt(camTarget);
      if(!quiet)cam.rotateZ(.012*d.hurt*sin(meter*25)-.041*track.roll);
      cam.fov=(small?65:52)+(quiet?0:d.glow*3+d.flash*.61+rise*6);
      cam.userData.closeLens?.set(0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    }
    function begin(id){
      const city=world.cities[id].position;
      center.set(city.x,82,city.z);
      d.phase=0;d.move=-1;d.windup=d.warning=0;d.holding=false;d.width=1.4;
      d.dashing=false;d.vertical=false;d.moveLabel='';d.moves=[0,0,0,0];
      x=y=dx=dy=slide=rise=meter=moveCount=show=lunge=dust=0;
      until=1.36;track.roll=0;boss.p.copy(center);boss.p.y+=3.61;boss.p.z-=8;
      if(!scene)scene=stage(T,world,d,boss,quiet);
      scene.begin(id,center);
      ui?.begin();
    }
    function prepare(p){
      const order=patrons[d.city][5];
      d.move=order[moveCount++%order.length];d.moves[d.move]++;
      d.windup=[1.22,1.47,1.68,1.64][d.move]-.11*d.phase+(quiet?.32:0);
      d.delay=d.windup;d.vertical=d.move===2;d.width=d.phase===2?1.64:1.42;
      d.moveLabel=['扇影剑雨 · 上下避锋','噬灵追珠 · 挥剑截断',
        patrons[d.city][1]+' · 横移','横扫千军 · 升降'][d.move];
      focus.copy(p);
    }
    function cast(p){
      const id=d.city;
      const sourceHeight=d.phase===2?-.48:0;
      source.copy(boss.p);source.y+=sourceHeight;
      if(d.move===0){
        const n=id===2||d.phase===2?3:2;
        for(let j=-n;j<=n;j++){
          const skew=id===4?.48*j:id===2?.4*cos(j*2.5):0;
          shoot(source,focus,'fan',j*(n===3?2.1:2.65),.99-.072*d.phase,0,skew);
        }
      }else if(d.move===1){
        const n=id===3||d.phase===2?3:id===1||id===4?2:1;
        for(let j=0;j<n;j++){
          const k=j-(n-1)/2;
          offset.copy(source);offset.x+=k*1.74;offset.y+=.42*abs(k);
          shoot(offset,p,'soul',k*1.4,1.56+j*.32,.92+j*.28);
        }
      }else{
        show=1;lunge=1;
        const hit=abs((d.vertical?focus.x:focus.y)-(d.vertical?p.x:p.y))<=d.width;
        if(hit)harm();else{
          d.intent=min(100,d.intent+6);
          remark('移形 · 避斩',1);
        }
      }
      strew(source,patrons[id][3],quiet?4:24,10);
      d.moveLabel='';
      d.windup=0;d.warning=0;
      until=2.59-d.phase*.45-(id===4?.33:0);
    }
    function step(dt,p){
      const id=d.city;
      meter+=dt;
      if(d.lead<=0&&!d.finished){
        const phase=boss.hp/boss.max<.32?2:boss.hp/boss.max<.67?1:0;
        if(d.phase<phase){
          d.phase=phase;boss.barrier=3+phase;d.warning=d.windup=0;
          d.moveLabel='';until=1.26;clearBolts();
          strew(boss.p,0xffe5ae,22,8);remark('灵罡再起 · 以重剑破之',1.7);
        }
        if(d.windup>0){
          d.windup=max(0,d.windup-dt);d.warning=1-d.windup/d.delay;
          if(!d.windup)cast(p);
        }else if((until-=dt)<=0)prepare(p);
      }
      const pace=(quiet?.48:1)*([.72,.59,.96,.82,1.06][id]+.055*d.phase);
      const angle=meter*pace;
      const span=camera.aspect<.82?3.19:4.64;
      let a=span*sin(angle),b=.82*cos(angle*1.71),c=1.52*cos(angle*1.1);
      if(id===1){a*=.72;b=1.27*sin(angle*2.2);}
      if(id===2){b=1.09*sin(angle*2.7);c+=1.83*sin(angle);}
      if(id===3){a+=.96*cos(2*angle);b=.66*sin(angle);c+=1.7*cos(angle*2);}
      if(id===4){a=span*Math.tanh(2*sin(angle));b=.77*sin(2*angle+.8);}
      const ease=1-Math.exp(-dt*(d.warning>0?1.9:5));
      boss.p.x+=(center.x+a-boss.p.x)*ease;
      boss.p.y+=(center.y+3.36+b+d.warning*.53-boss.p.y)*ease;
      boss.p.z+=(center.z-8.44+c+lunge*5.21-boss.p.z)*ease;
      show=max(0,show-3.34*dt);lunge=max(0,lunge-1.36*dt);
      scene.draw(dt,p,center,d.warning,show);
    }
    function paint(dt,cooldown,hide,near,projectiles,chase){
      if(!ui||d.finished||d.paused)return;
      if((dust-=dt)>0&&!hide)return;
      dust=.049;
      ui.paint(cooldown,hide,near,projectiles,chase);
    }
    function hide(){scene?.hide();ui?.hide();}
    return {track,begin,step,paint,hide,pause:value=>ui?.pause(value),result:()=>ui?.result()};
  };


  // The HUD is shared by field combat and all five encounters. The same
  // buttons work with a pen, multi-touch or keyboard activation.
  function buildControls({d,boss,keys,strike,guard,burst,pause,retry,leave},practice){
    const m=practice.state,page=document.body;
    const shell=document.createElement('section');shell.id='blade-field';shell.hidden=true;
    shell.setAttribute('aria-label','剑诀与镇魔试炼');
    shell.innerHTML=`
      <div class="duel-sky" hidden>
        <div class="duel-court">
          <div class="duel-title"><span data-ui="city"></span><strong data-ui="title"></strong><time data-ui="time"></time></div>
          <div class="duel-health"><i data-ui="health"></i></div>
          <p data-ui="tell"></p>
        </div>
        <button type="button" class="duel-pause" data-ui="pause" aria-label="暂停问剑" title="暂停问剑 P / Esc">
          <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 9v14m8-14v14" stroke-width="2"/></svg>
        </button>
        <div class="duel-hearts"><div data-ui="lamps"></div><span data-ui="ward"></span>
          <div class="duel-qi"><i data-ui="stamina"></i></div>
        </div>
        <div class="duel-step" aria-label="御剑方向">
          <button data-leap="e" aria-label="上升">升</button>
          <button data-leap="a" aria-label="向左">左</button>
          <button data-leap="shift" aria-label="疾闪">疾</button>
          <button data-leap="d" aria-label="向右">右</button>
          <button data-leap="q" aria-label="下降">降</button>
        </div>
        <div class="duel-movement">A D 横移　Q 降 E 升　Shift 疾闪　按住 F 连斩</div>
      </div>
      <div class="blade-skill" aria-label="斗法技能">
        <p data-ui="effect" aria-live="polite"></p>
        <div class="blade-meter"><span data-ui="style"></span><b><i data-ui="intent"></i></b><span data-ui="charge"></span></div>
        <div class="blade-row">
          <button type="button" data-skill="attack" title="按住连斩，靠近交互点时请用 Z">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m6 26 4-4m-3-4 6 7m-2-5L24 5l3-1-1 5-13 13m-3-7 7 8"/></svg>
            <span>剑诀</span><kbd>F</kbd></button>
          <button type="button" data-skill="heavy" title="重剑破开金色灵盾">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l3 5v12h-6V8zM9 18l7 6 7-6M16 24v5M5 12l2 6 4 5m16-11-2 6-4 5"/></svg>
            <span>重剑</span><kbd>1</kbd></button>
          <button type="button" data-skill="ultimate" title="剑意蓄满后施展绝技">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 27Q9 16 16 4q7 12 0 23Zm0 0Q6 26 4 12q6 1 8 7m4 8q10-1 12-15-6 1-8 7M5 6l2 3m20-3-2 3"/></svg>
            <span>绝技</span><kbd>2</kbd></button>
          <button type="button" data-skill="guard" title="将要受击时结印，精准格挡弹反">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3Q10 8 5 8q1 15 11 20Q26 23 27 8 21 8 16 3Zm0 7-4 6 4 5 4-5Z"/></svg>
            <span>格挡</span><kbd>3</kbd></button>
        </div>
      </div>`;
    const sheet=document.createElement('dialog');sheet.id='duel-sheet';
    sheet.setAttribute('aria-labelledby','duel-heading');
    sheet.innerHTML=`
      <small data-ui="where"></small>
      <h2 id="duel-heading"></h2>
      <div class="duel-score"></div>
      <div class="duel-payout"></div>
      <div class="duel-actions">
        <button data-ui="next">继续问剑</button>
        <button data-ui="again">再试一次</button>
        <button data-ui="return">返回仙城</button>
      </div>`;
    page.append(shell,sheet);
    const el={};
    for(const o of [shell,sheet])for(const node of o.querySelectorAll('[data-ui]'))el[node.dataset.ui]=node;
    const sky=shell.querySelector('.duel-sky'),heading=sheet.querySelector('h2'),score=sheet.querySelector('.duel-score');
    const loot=sheet.querySelector('.duel-payout'),btn={},mark=[];
    const text=(node,v)=>{if(node.textContent!==v)node.textContent=v;};
    const fill=(node,r)=>node.style.transform='scaleX('+max(0,min(1,r)).toFixed(4)+')';
    for(let i=0;i<6;i++){
      const node=document.createElement('i');el.lamps.append(node);mark.push(node);
    }
    const take={attack:()=>strike(),heavy:()=>strike(null,null,true),ultimate:burst,guard};
    const focus=()=>document.getElementById('scene')?.focus({preventScroll:true});
    for(const node of shell.querySelectorAll('[data-skill],[data-leap]')){
      const {skill,leap}=node.dataset;
      if(skill)btn[skill]=node;
      node.onpointerdown=e=>{
        if(e.button!==0||d.finished||d.paused)return;
        e.preventDefault();node.setPointerCapture(e.pointerId);node.classList.add('held');
        if(leap){keys.add(leap);return;}
        if(skill==='attack')d.holding=true;
        take[skill]();
      };
      node.onpointercancel=node.onpointerup=node.onlostpointercapture=()=>{
        node.classList.remove('held');
        if(leap)keys.delete(leap);else if(skill==='attack')d.holding=false;
      };
      node.onclick=e=>{if(!e.detail&&skill)take[skill]();};
      node.oncontextmenu=e=>e.preventDefault();
    }
    el.pause.onclick=pause;el.next.onclick=pause;el.again.onclick=retry;el.return.onclick=leave;
    sheet.addEventListener('cancel',e=>{e.preventDefault();pause();});
    const quick=btn.attack.querySelector('kbd'),block=btn.guard.querySelector('kbd');
    const coolText=btn.attack.querySelector('span'),wardText=btn.guard.querySelector('span');
    function hide(){
      if(sheet.open)sheet.close();
      shell.hidden=true;sky.hidden=true;d.holding=false;
      page.classList.remove('asking-sword','using-blade');
    }
    function begin(){
      if(sheet.open)sheet.close();
      page.classList.add('asking-sword','using-blade');
      shell.hidden=sky.hidden=false;
      el.title.textContent=patrons[d.city][0];
      el.city.textContent=cities[d.city]+' · 问剑';
      shell.style.setProperty('--soul','#'+patrons[d.city][3].toString(16).padStart(6,'0'));
      paint(0,false,1,[],0);focus();
    }
    function paint(cool,hidden,near,projectiles,chase){
      const visible=(d.active||m.canCast&&!hidden)&&!d.finished&&!d.paused;
      shell.hidden=!visible;
      page.classList.toggle('using-blade',visible);
      if(!visible){d.holding=false;return;}
      sky.hidden=!d.active;
      let danger='';
      if(d.active){
        text(el.time,Math.ceil(d.time)+' 秒');
        fill(el.health,boss.hp/boss.max);
        fill(el.stamina,d.stamina);
        for(let i=0;i<6;i++)mark[i].classList.toggle('dim',d.hp<=i);
        text(el.ward,'灵盾 '+d.ward);
        const move=d.windup>0?d.moveLabel+'　'+d.windup.toFixed(1):'';
        let next=Infinity,shot='';
        for(const b of projectiles)if(b.active&&b.duration-b.age>=0&&b.duration-b.age<next){
          next=b.duration-b.age;shot=b.kind==='fan'?'剑雨将至':'魔珠将至';
        }
        if(next<.55)danger=shot+' · 现在格挡';
        else if(next<1.8)danger=shot+' · '+next.toFixed(1)+' 秒';
        const tip=d.lead>0?patrons[d.city][2]+'　'+Math.ceil(d.lead):
          move||danger||(boss.barrier>0?'灵罡护体 · 按 1 破盾':boss.poise>8.1?'金轮卸力 · 留心格挡':
            !d.moves.some(Boolean)?'按住 F 出剑 · 来袭时按空格格挡':'第'+stars[d.phase]+'式 · '+patrons[d.city][1]);
        text(el.tell,tip);
        el.tell.classList.toggle('warn',!!danger||!!move);
        el.tell.classList.toggle('now',next<.55||d.windup>0&&d.windup<.48);
        el.health.parentNode.classList.toggle('armored',boss.barrier>0);
      }else{
        for(const b of projectiles)if(b.active){danger='噬灵魔弹 · 出剑或格挡';break;}
      }
      text(quick,!d.active&&practice.contextual?'Z':'F');text(block,d.active?'空格':'3');
      const full=d.intent>=100;
      fill(el.intent,d.intent/100);
      text(el.style,d.style==='sword'?'剑心 '+d.chain+'/5':d.style==='star'?'星阵':d.style==='elixir'?'药灵':'剑意');
      text(el.charge,full?(artNames[d.style]||'绝技'):Math.floor(d.intent)+'%');
      text(coolText,cool>.08?cool.toFixed(1):'剑诀');
      text(wardText,d.guard>0?'结印':d.guardCD>.1?d.guardCD.toFixed(1):'格挡');
      text(el.effect,d.hint>0?d.label:!d.active?danger||(chase>0?'噬灵 · '+Math.ceil(chase)+' 秒':near?'灵盾 '+max(0,d.ward):''):'');
      btn.attack.classList.toggle('cool',cool>0);btn.heavy.classList.toggle('cool',cool>0);
      btn.guard.classList.toggle('cool',d.guardCD>0&&d.guard<=0);
      btn.guard.classList.toggle('ready',d.guard>0);btn.ultimate.classList.toggle('ready',full);
      btn.ultimate.classList.toggle('cool',!full);
    }
    function sheetView(){
      shell.hidden=true;d.holding=false;
      for(const node of shell.querySelectorAll('.held'))node.classList.remove('held');
      el.where.textContent=cities[d.city]+' · '+patrons[d.city][0];
      el.next.hidden=d.finished;el.again.hidden=!d.finished;
      el.return.textContent='返回'+cities[d.city];
      heading.textContent=!d.finished?'剑意暂歇':d.won?(d.first?'问剑初胜':'灵影已伏'):d.hp<=0?'心灯将熄':'剑约未竟';
      score.textContent='用时 '+(90-d.time).toFixed(1)+' 秒　·　命中 '+d.hits+'　·　弹反 '+d.parries;
      const steps=d.finished?d.won?d.reward:[
        '问剑落败不扣道行。按住剑诀连斩，重剑可破金盾。',
        '剑雨用升降避开，魔珠可挥剑劈散。刃光将近时格挡，可还击灵影。'
      ]:[
        '横移躲竖斩，升降避横斩与扇形剑雨。魔珠近身前，挥剑可将其劈散。',
        '按住剑诀持续出剑，用重剑破金盾。将受击时格挡可反击，剑意蓄满可放绝技。',
        '灵影背后的金轮会在连击中渐渐卸力，放缓出剑后消退。'
      ];
      loot.replaceChildren(...steps.map(v=>{const row=document.createElement('p');row.textContent=v;return row;}));
      if(!sheet.open)sheet.showModal();
      (d.finished?el.again:el.next).focus({preventScroll:true});
    }
    return {hide,begin,paint,result:sheetView,pause(val){
      if(val)sheetView();else{if(sheet.open)sheet.close();shell.hidden=false;focus();}
    }};
  }
})();

