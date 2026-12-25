/* 沧溟 · Inlaid jian, chasing silk and a wake suspended in the air.
   The upper ridge is y = 0, the blade points along local -Z. */
(function(){
  'use strict';
  window.createJadeBlade=function(T,world,{reducedMotion=false}={}){
    const root=new T.Group();
    root.name='沧溟 · 白玉飞剑';
    const tau=Math.PI*2,{cos,sin,abs,sqrt,exp}=Math;
    const {clamp,lerp,smoothstep}=T.MathUtils;
    const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
    const sides=[-1,1],glide={value:new T.Vector4()},light={value:0};
    // Base tint, roughness, metal, emitted radiance, jade transmission.
    function finish(hex,rough,metal,glow=0,jade=0){
      const c=new T.Color(hex);
      return [c.r,c.g,c.b,rough,metal,glow,jade];
    }
    const gold=finish(0xf3b765,.27,.72,.14),wire=finish(0xffe1a2,.21,.54,.44);
    const bronze=finish(0xa76431,.34,.72,.08),dark=finish(0x123b47,.42,.23,.055);
    const leather=finish(0x142d41,.52,.16),silk=finish(0x308c97,.44,.08,.12);
    const ice=finish(0xecffff,.19,.5,.66,.52),silver=finish(0x8abfc9,.26,.68,.26,.22);
    const mineral=finish(0x76e1df,.24,.19,.16,.85),sea=finish(0x0a6b7b,.28,.25,.18,.79);
    const gem=finish(0x36dada,.22,.25,.91,1),rune=finish(0x98fff4,.23,.02,2.21,.81);
    const position=[],color=[],finishData=[],indices=[];
    function grid(cols,rows,tone,point){
      const start=position.length/3,w=cols+1;
      for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
        const u=col/cols,v=row/rows;
        const c=typeof tone==='function'?tone(u,v):tone;
        const xyz=point(u,v);
        position.push(xyz[0],xyz[1],xyz[2]);
        color.push(c[0],c[1],c[2]);
        finishData.push(c[3],c[4],c[5],c[6]);
        if(col===cols||row===rows)continue;
        const i=start+row*w+col;
        indices.push(i,i+1,i+w,i+w,i+1,i+w+1);
      }
    }
    function jewel(x,y,z,rx,ry,rz,mat,segments=12){
      grid(segments,8,mat,(u,v)=>{
        const a=u*tau,b=(v-.5)*Math.PI;
        return [x+rx*cos(a)*cos(b),y+ry*sin(b),z+rz*sin(a)*cos(b)];
      });
    }
    // A swept round profile. Adjacent rings parallel-transport their frames
    // to let the fine ridges turn back on themselves without a twisted seam.
    function strand(points,thickness,mat,n=points.length*3,m=6){
      const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)));
      const {normals,binormals}=curve.computeFrenetFrames(n,false);
      let p;
      grid(m,n,mat,(u,v)=>{
        const j=Math.round(n*v);
        if(!u)p=curve.getPointAt(v);
        const r=typeof thickness==='function'?thickness(v):thickness;
        return p.clone().addScaledVector(normals[j],r*cos(u*tau))
          .addScaledVector(binormals[j],r*sin(u*tau)).toArray();
      });
    }
    function ferrule(z,radius,half,mat,depth=1){
      grid(24,6,mat,(u,v)=>{
        const r=radius*(.902+.098*sin(Math.PI*v));
        return [cos(tau*u)*r,-.038+sin(tau*u)*r*depth,z+half*(2*v-1)];
      });
    }
    const width=z=>{
      const t=clamp((z+2.45)/3.49,0,1);
      return .0008+(.165+.044*t)*Math.min(1,1.17*sqrt(t/.23))*smoothstep(t,0,.024);
    };
    // Independently faceted, hollow-ground shoulders and a bright cutting
    // edge. The spine, two sunken channels and the bevel share a thickness.
    const section=[[0,0],[.085,-.002],[.12,-.01],[.26,-.012],[.32,-.008],
      [.605,-.015],[.69,-.018],[.738,-.016],[.93,-.035],[.982,-.037],[1,-.043]];
    const hues=[sea,mineral,sea,silver,mineral,sea,gem,ice,silver,ice];
    for(const s of sides)for(const up of sides)for(let j=0;j<section.length-1;j++){
      const a=section[j],b=section[j+1];
      grid(1,32,hues[j],(u,t)=>{
        const z=-2.45+3.53*t;
        const edge=lerp(a[1],b[1],u)+.043;
        return [s*width(z)*lerp(a[0],b[0],u),-.043+up*edge*smoothstep(t,0,.078),z];
      });
    }
    // Long inlaid channels and the constellation on the fuller.
    for(const side of sides){
      const channel=(from,to,k,y,r,c)=>grid(1,36,c,(u,v)=>{
        const z=lerp(from,to,v);
        return [side*width(z)*(k+r*(u-.5)*sin(v*Math.PI)**.38),y,z];
      });
      channel(-2.12,.9,.43,-.009,.045,wire);
      channel(-2.12,.94,.68,-.014,.066,rune);
      channel(-2.01,.94,.24,-.010,.034,gem);
      strand([[side*.016,.002,-1.88],[side*.031,.003,-1.72],[side*.012,.003,-1.59],
        [side*.04,.003,-1.32],[side*.044,.003,-.59],[side*.02,.003,-.46]],
        t=>.0045*(sin(Math.PI*t)*.6+.4),wire,20,4);
      for(const end of [-1,1]){
        const z=end===1?.97:-2.02;
        const depth=end===1?.54:.29;
        strand([[.013*side,.001,z],[.096*side,-.004,z-end*depth*.35],
          [.091*side,-.003,z-end*depth*.59],[.116*side,-.012,z-end*depth],
          [.06*side,-.001,z-end*depth*.57],[.086*side,-.003,z-end*depth*.52]],
          t=>.003+.006*sin(t*Math.PI),gold,24,6);
      }
    }
    // 白 玉 京 cut into the jade. Small even when the visitor looks down.
    const seals=[
      [[[-.004,-.108],[-.015,-.055]],[[-.028,.083],[-.028,-.054],[.028,-.054],[.028,.083]],
       [[-.028,.02],[.028,.02]],[[-.028,.078],[.028,.078]]],
      [[[-.029,-.082],[.029,-.082]],[[-.025,-.014],[.025,-.014]],[[-.032,.079],[.032,.079]],
       [[0,-.082],[0,.079]],[[.014,.017],[.022,.044]]],
      [[[0,-.1],[0,-.072]],[[-.033,-.072],[.033,-.072]],
       [[-.023,.017],[-.023,-.035],[.023,-.035],[.023,.017],[-.023,.017]],
       [[0,.017],[0,.09],[-.01,.086]],[[-.014,.038],[-.03,.079]],[[.014,.038],[.03,.079]]]
    ];
    seals.forEach((glyph,i)=>glyph.forEach(path=>{
      const z=-1.31+.28*i;
      for(let j=1;j<path.length;j++)strand(path.slice(j-1,j+1).map(([x,d])=>[x,.003,z+d]),.005,rune,1,5);
    }));
    // Lacquered grip over an octagonal tang, wrapped with two counterwound
    // cords. The darker gaps under the gold thread remain visible at speed.
    grid(16,14,leather,(u,v)=>{
      const r=.070-.009*sin(v*Math.PI);
      return [r*cos(u*tau),-.038+r*.84*sin(u*tau),1.15+.525*v];
    });
    for(const s of sides){
      for(const [phase,mat,radius] of [[0,silk,.012],[.205,wire,.004]]){
        const cord=Array.from({length:80},(_,i)=>{
          const u=i/79,a=s*(tau*5*u+phase);
          const r=.073-.009*sin(u*Math.PI);
          return [r*cos(a),-.038+r*.84*sin(a),1.15+u*.524];
        });
        strand(cord,radius,mat,100,5);
      }
    }
    for(const [z,r,w,m,d] of [
      [.946,.187,.046,bronze,.44],[.925,.189,.014,wire,.46],[1.045,.182,.087,gold,.61],
      [1.14,.12,.036,bronze,.85],[1.17,.10,.019,gold,.8],[1.19,.085,.009,wire,.79],
      [1.638,.086,.013,wire,.83],[1.68,.105,.043,gold,.85],[1.733,.122,.041,bronze,.93],
      [1.756,.151,.024,wire],[1.79,.139,.036,sea],[1.831,.13,.017,gold]
    ])ferrule(z,r,w,m,d);
    // The swept wings support opposing ruyi curls. Their backs face the
    // rider's trailing camera; the jade cabochons sit in wire bezels.
    for(const s of sides){
      function wing(t,a){
        const crown=sin(Math.PI*t),r=.021+.090*Math.pow(Math.max(0.,1.-t),.76)+.025*crown;
        const x=s*(.089+.398*t);
        const y=-.04+.182*t*t-.029*crown;
        const z=1.041-.266*t*t+.045*crown;
        return [x,y+.67*r*cos(a),z+r*sin(a)];
      }
      grid(20,23,(u,v)=>v>.91?gold:u<.09||u>.87||abs(u-.5)<.08?gold:sea,
        (u,v)=>wing(v,tau*u));
      for(const a of [.41,2.57,3.88,5.8]){
        strand(Array.from({length:10},(_,i)=>wing(i/9,a)),t=>.014-.007*t,wire,20,6);
      }
      const cloud=[
        [.105,.026,1.12],[.18,.052,1.13],[.217,.112,1.08],[.301,.119,.998],
        [.336,.058,.99],[.308,.015,1.038],[.256,.033,1.059],[.265,.066,1.078]
      ].map(([x,y,z])=>[s*x,y,z]);
      strand(cloud,t=>.021*(1-.69*t*t),gold,27,8);
      strand(cloud.map(([x,y,z])=>[x,y+.011,z+.008]),t=>.006*(1.-.84*t*t),wire,27,5);
      strand([[s*.33,.037,.973],[s*.39,.106,.97],[s*.455,.145,.912],
        [s*.453,.181,.816],[s*.487,.142,.775]],.014,gold,19,7);
      jewel(s*.16,.009,1.129,.035,.039,.024,gem);
      jewel(s*.48,.137,.8,.033,.029,.044,wire);
    }
    jewel(0,.046,1.034,.135,.058,.106,wire);
    jewel(0,.073,1.037,.112,.058,.084,sea);
    jewel(0,.102,1.049,.079,.046,.069,gem);
    jewel(0,-.038,1.839,.123,.123,.021,dark,24);
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      const point=(r,t)=>[r*cos(a+t),-.038+r*sin(a+t),1.858];
      strand([point(.036,-.28),point(.108,0),point(.036,.28)],.0073,gold,6,5);
    }
    jewel(0,-.038,1.859,.047,.047,.022,wire);
    jewel(0,-.038,1.87,.036,.036,.023,gem);
    // Keep the loops on the pommel. Only the small pendant and silk fringe
    // need dynamic vertices; the mirror can share their current position.
    for(const s of sides)strand([[s*.016,-.149,1.807],[s*.04,-.194,1.86],
      [s*.034,-.192,1.91],[0,-.176,1.932]],.009,gold,13,5);
    jewel(0,-.176,1.93,.034,.034,.034,wire);
    const knot=position.length/3,threadIndex=indices.length;
    for(const [z,r,m] of [[1.974,.045,sea],[2.012,.026,wire],[2.043,.039,gold]]){
      jewel(0,-.176,z,r,r,r,m);
    }
    const fringe=position.length/3-knot;
    for(let i=0;i<13;i++){
      const a=i*2.4;
      const thread=Array.from({length:7},(_,j)=>{
        const t=j/6,r=.015+.033*t;
        return [r*cos(a+t*2),-.177+r*.55*sin(a+t*2),2.058+t*(.554+.066*sin(a))];
      });
      strand(thread,t=>.011*(1.-t**6)+.0012,i%6===0?wire:i%2?silk:sea,14,4);
    }
    function part(start,end,from,to){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(position.slice(3*start,3*end),3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(color.slice(3*start,3*end),3));
      geometry.setAttribute('alloy',new T.Float32BufferAttribute(finishData.slice(4*start,4*end),4));
      geometry.setIndex(indices.slice(from,to).map(i=>i-start));
      geometry.computeVertexNormals();geometry.computeBoundingSphere();
      return geometry;
    }
    const geometry=part(0,knot,0,threadIndex);
    const silkGeo=part(knot,position.length/3,threadIndex,indices.length);
    const jade=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
    jade.onBeforeCompile=shader=>{
      shader.uniforms.jianGlide=glide;
      shader.uniforms.jianLight=light;
      const shared='uniform vec4 jianGlide; uniform float jianLight; varying vec3 bladeCoordinate; varying vec4 blendMetal;\n';
      shader.vertexShader=shared+'attribute vec4 alloy;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        bladeCoordinate=position;
        blendMetal=alloy;
      `);
      shader.fragmentShader=shared+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=blendMetal.x;')
        .replace('#include <metalnessmap_fragment>','float metalnessFactor=blendMetal.y;')
        .replace('#include <opaque_fragment>',`
          vec3 v=normalize(vViewPosition);
          vec3 reflected=inverseTransformDirection(reflect(-v,normal),viewMatrix);
          float rim=1.-abs(dot(normal,v));
          float horizon=smoothstep(-.57,.48,reflected.y);
          float sheen=pow(abs(dot(reflected,normalize(vec3(-.62,.44,-.47)))),18.);
          vec3 chrome=mix(vec3(.20,.23,.28),vec3(.97,1.09,1.17),horizon);
          chrome*=mix(vec3(1.),vec3(.58,.78,.91),jianGlide.w);
          outgoingLight+=blendMetal.y*diffuseColor.rgb*(chrome+.91*sheen+.42*rim*rim);
          float z=bladeCoordinate.z;
          float arc=sin(4.*z+4.3*jianGlide.x+bladeCoordinate.x*1.6);
          float flash=pow(max(0.,arc),11.);
          float milky=.5+.5*sin(z*9.+56.*bladeCoordinate.x+sin(z*11.));
          outgoingLight+=blendMetal.w*(vec3(.051,.166,.17)*milky+
            vec3(.23,.46,.46)*rim*rim+vec3(.31,.74,.79)*flash*(.09+.63*jianLight));
          outgoingLight+=diffuseColor.rgb*blendMetal.z*(.68+.72*jianLight+.28*flash);
          #include <opaque_fragment>
        `);
    };
    const blade=new T.Mesh(geometry,jade);
    blade.name='金错云纹剑';root.add(blade);
    const tassel=new T.Mesh(silkGeo,jade);
    tassel.name='迎风剑穗';root.add(tassel);
    const at=silkGeo.attributes.position,normal=silkGeo.attributes.normal;
    at.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
    const rest=at.array.slice(),baseNormal=normal.array.slice();
    silkGeo.boundingSphere=new T.Sphere(V(0,-.176,1.93),.86);
    const links=10,step=.8/links,cord=Array.from({length:links+1},()=>V(0,-.176,1.93));
    const tangent=cord.map(()=>V(0,0,1)),across=V(),above=V(),draft=V();
    const guide=V(),frame=V(),basis=V(),silkAxis=V(),vertical=V();
    let fresh=true,windTime=0;
    function streamSilk(dt,state){
      const {motion:m={},speed=0,turn=0,velocity,water=-Infinity}=state;
      const pace=reducedMotion?0:smoothstep(speed,0,23);
      windTime+=reducedMotion?0:dt*(5.2+7.8*pace);
      above.setFromMatrixColumn(root.matrixWorld,1);
      const rise=velocity&&!reducedMotion?clamp(-above.dot(velocity)/24,-.42,.42):0;
      const slip=reducedMotion?0:m.slip??clamp(-turn*.63,-1,1);
      const lift=reducedMotion?0:rise+.19*(m.dive||0)-.31*(m.pull||0);
      const me=root.matrixWorld.elements;
      vertical.set(me[1],me[5],me[9]);
      for(let i=1;i<=links;i++){
        const u=i/links,w=windTime-u*5.1;
        const ripple=u*(.053+.155*pace);
        // A heavy braided knot, followed by lighter silk. Tangent filtering
        // delays the tips without stretching the cord or detaching the knot.
        draft.set(slip*(.25+.48*u)+ripple*(sin(w)+.45*sin(1.97*w)),
          lift*(.41+.59*u)-(.94-.88*pace)*(.48+.52*u)+ripple*.8*cos(w*1.21),
          .65+.51*pace).normalize();
        const axis=tangent[i];
        axis.lerp(draft,fresh?1:1-exp(-dt*(18+8*pace-10*u))).normalize();
        const node=cord[i],prior=cord[i-1];
        // Let a low trailing knot skim the lake without dipping below it.
        const minimum=(water+.085-me[13]-vertical.dot(prior))/step;
        const rise=vertical.dot(axis);
        if(rise<minimum){
          const h=Math.min(minimum,1);
          axis.addScaledVector(vertical,-rise).setLength(sqrt(1-h*h)).addScaledVector(vertical,h);
        }
        node.copy(prior).addScaledVector(axis,step);
      }
      fresh=false;
      const width=at.count-fringe;
      for(let j=0;j<at.count;j++){
        const n=3*j,d=clamp((rest[n+2]-1.93)/step,0,links);
        const a=Math.min(links-1,Math.floor(d)),f=d-a;
        guide.lerpVectors(cord[a],cord[a+1],f);
        silkAxis.lerpVectors(tangent[Math.max(1,a)],tangent[a+1],f).normalize();
        across.set(silkAxis.z,0,-silkAxis.x).normalize();
        above.crossVectors(silkAxis,across);
        const loose=smoothstep(d,2.2,links);
        const flutter=Math.floor((j-fringe)*13/width)*2.4+.85*windTime-.58*d;
        const fl = loose*(.017+.015*pace);
        frame.copy(guide).addScaledVector(across,rest[n]+fl*cos(flutter))
          .addScaledVector(above,rest[n+1]+.176+fl*sin(flutter*1.17));
        basis.copy(across).multiplyScalar(baseNormal[n]).addScaledVector(above,baseNormal[n+1])
          .addScaledVector(silkAxis,baseNormal[n+2]);
        at.setXYZ(j,frame.x,frame.y,frame.z);
        normal.setXYZ(j,basis.x,basis.y,basis.z);
      }
      at.needsUpdate=normal.needsUpdate=true;
    }

    // Store positions and wing axes at evenly spaced moments. Only the newest
    // point follows the rider; older samples stay at their location in the
    // valley, so even a sharp bank leaves a continuous arc behind the sword.
    const stride=1/76,N=77;
    const sample=()=>({p:V(),side:V(),up:V(),energy:0,slip:0,
      arc:0,pace:0,load:0,foam:0,kick:0,lake:0});
    const path=Array.from({length:N},sample),previous=sample(),head=sample();
    const additive={transparent:true,depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,
      blendDstAlpha:T.OneFactor,blendEquationAlpha:T.AddEquation};
    const flux=new T.BufferGeometry(),embers=new T.BufferGeometry();
    const dynamic=(g,n,label,size)=>{
      const a=new T.BufferAttribute(new Float32Array(n*size),size);
      a.setUsage(T.DynamicDrawUsage);g.setAttribute(label,a);return a;
    };
    // Two strokes leave the gold guard. A second pair of wisps peels
    // from them on a different plane, in the same draw. Small GPUs omit
    // that second pair entirely via the index draw range.
    const xyz=dynamic(flux,8*N,'position',3),trailUV=dynamic(flux,8*N,'band',4);
    const silkUV=dynamic(flux,8*N,'current',4);
    const dust=dynamic(embers,2*N,'position',3),fleck=dynamic(embers,2*N,'spark',3);
    const elements=[];
    for(let side=0;side<4;side++)for(let i=0;i<N-1;i++){
      const k=2*(i+side*N);
      elements.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    flux.setIndex(elements);
    const steel={value:new T.Color(0x47dcd0)},edgeTint={value:new T.Color(0xf5ffe5)},crown={value:0};
    const uniforms={glide,light,steel,edgeTint,crown};
    const sheet=new T.Mesh(flux,new T.ShaderMaterial({
      ...additive,uniforms,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`
        attribute vec4 band;
        attribute vec4 current;
        varying vec4 ribbon;
        varying vec4 drift;
        void main(){
          ribbon=band;
          vec4 p=viewMatrix*vec4(position,1.);
          // Fade strokes as the camera overtakes them, including when the
          // orbit moves inside the turn. Keep the motion local to the air.
          ribbon.z*=smoothstep(1.55,3.72,-p.z);
          drift=current;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec4 ribbon;
        varying vec4 drift;
        uniform vec4 glide; uniform vec3 steel,edgeTint;uniform float crown;
        // Compact bell, with a true zero at its edge. The narrow brush
        // and the vapour share a curved spine, but lose light separately.
        float wash(float x){
          float f=max(0.,1.-x*x);
          return f*f*f;
        }
        void main(){
          float r=ribbon.y, x=r-drift.x;
          float edge=1.-smoothstep(.68,.998,abs(r));
          float split=drift.y;
          float haze=wash(x*1.16);
          vec3 c;
          if(ribbon.w<.5){
            float fresh=ribbon.x;
            float needle=wash(x*mix(7.8,4.25,fresh));
            float shine=wash((x+.61*split)*10.5);
            float spun=wash((x-split)*7.);
            // A sharp, short centre. The gilt winding becomes visible
            // through the gaps rather than drawing a continuous rail.
            c=vec3(.084,.61,.69)*haze*(.22+.28*drift.z);
            c+=vec3(.64,1.86,1.88)*needle*fresh*(.41+.66*drift.z);
            c+=vec3(.25,1.13,1.)*spun*(.32+.36*drift.z);
            c+=vec3(1.96,1.13,.41)*shine*drift.w;
          }else{
            float billow=wash((x+.32*split)*1.8);
            float thread=wash((x-split)*6.9);
            float fold=wash((x+.89*split)*4.3);
            c=mix(vec3(.146,.63,.71),vec3(.61,.96,.91),drift.w)*
              ((.26*haze+.38*billow+thread)*drift.z+.3*fold);
          }
          float splitGold=wash((x+.49*split+.25)*7.);
          c=mix(c,(steel*1.28+.046)*max(c.r,max(c.g,c.b)),.88);
          c+=edgeTint*wash((x-split)*11.)*.73*drift.z;
          c+=crown*(vec3(1.82,1.09,.34)*splitGold+vec3(.06,.75,.76)*wash((x-.45*split-.18)*8.))*drift.z;
          gl_FragColor=vec4(c,edge*ribbon.z*(1.1-.13*glide.w));
        }`
    }));
    const ember=new T.Points(embers,new T.ShaderMaterial({
      ...additive,uniforms,
      vertexShader:`
        attribute vec3 spark;
        varying vec2 colorPower;uniform vec3 steel,edgeTint; uniform float crown;
        void main(){
          vec4 p=viewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp((7.+25.*spark.y)/max(.1,-p.z),1.,8.);
          colorPower=vec2(spark.x*smoothstep(1.33,3.4,-p.z),spark.z);
        }`,
      fragmentShader:`
        varying vec2 colorPower;uniform vec3 steel,edgeTint; uniform float crown;
        void main(){
          vec2 p=gl_PointCoord*2.-1.;
          float r=dot(p,p);
          vec3 c=mix(steel*1.81,mix(edgeTint*1.64,vec3(2.03,1.37,.6),crown),colorPower.y);
          float seed=max(0.,1.-r);
          gl_FragColor=vec4(c,(.36*seed*seed+exp2(-19.*r))*colorPower.x);
        }`
    }));
    // Tiny suspended wisps are anchored in the air. The same point seen
    // through two camera poses gives its apparent motion during the shutter.
    // No radial screen pattern; tilt and cornering sweep the wisps sideways.
    const veil=new T.BufferGeometry(),motes=36,sections=4;
    const streak=dynamic(veil,motes*(sections+1)*2,'position',3);
    const illumination=dynamic(veil,streak.count,'silk',3);
    const triangles=[];
    for(let i=0;i<motes;i++)for(let j=0;j<sections;j++){
      const k=2*(i*(sections+1)+j);triangles.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    veil.setIndex(triangles);
    const vapour=new T.Mesh(veil,new T.ShaderMaterial({
      ...additive,uniforms,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`
        attribute vec3 silk;
        varying vec3 wisp;
        void main(){
          wisp=silk;
          gl_Position=projectionMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 wisp;
        void main(){
          float glow=exp2(-6.8*wisp.x*wisp.x)*wisp.y;
          gl_FragColor=vec4(mix(vec3(.51,.93,1.06),vec3(1.,.83,.56),wisp.z),glow);
        }`
    }));
    vapour.frustumCulled=false;vapour.visible=false;vapour.renderOrder=4;
    vapour.name='风中游丝';
    const field=Array.from({length:motes},()=>({p:V(),age:0}));
    const pastView=new T.Matrix4(),now=V(),prior=V();
    let haveCamera=false,wind=0,seed=3107;
    function random(){
      seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;
    }
    function exposure(dt,s,camera,jump){
      vapour.visible=false;
      if(world.quality===0){wind=0;haveCamera=false;return;}
      const {speed=0,motion:m={},near=false}=s;
      const rush=m.rush??s.boost??0;
      const demand=clamp(.84*rush+.57*(m.dive||0)+.46*Math.max(0,m.accel||0)+.17*abs(m.turn||0),0,1);
      wind=lerp(wind,smoothstep(speed,11,21)*demand,1-exp(-10*dt));
      if(!camera||!dt||wind<.05||jump){
        haveCamera=false;return;
      }
      const view=camera.matrixWorldInverse;
      const px=camera.projectionMatrix.elements[0],py=camera.projectionMatrix.elements[5];
      let count=0;
      const visibleMotes=world.quality===1?22:motes;
      for(let i=0;i<visibleMotes;i++){
        const mote=field[i];
        now.copy(mote.p).applyMatrix4(view);
        mote.age+=dt;
        if(!haveCamera||now.z>-1.3||mote.age>.71||now.z< -19){
          const a=random()*tau,spread=2.45+random()*2.75;
          now.set(spread*cos(a)/px,spread*sin(a)/py,-(haveCamera?9.:2.)-random()*7);
          mote.p.copy(now).applyMatrix4(camera.matrixWorld);
          mote.age=0;mote.shutter=.019+.026*random();mote.curve=random()-.5;
          mote.tone=random()>.85?.89:0;mote.glint=.45+.55*random();
          continue;
        }
        const depth=-now.z;
        const edge=Math.max(abs(now.x)*px,abs(now.y)*py)/depth;
        if(edge>1.65||edge<.29||depth>=14)continue;
        // Camera cuts, quick zooms and the first-person switch should not
        // throw long filaments across the view.
        prior.copy(mote.p).applyMatrix4(pastView);
        if(prior.z>=-.6||prior.distanceToSquared(now)>Math.max(4,dt*dt*3200))continue;
        prior.sub(now).multiplyScalar(mote.shutter/dt);
        const dx=prior.x+now.x*prior.z/depth,dy=prior.y+now.y*prior.z/depth;
        const span=sqrt(dx*dx+dy*dy);
        if(span<.05||span>3.4)continue;
        const power=wind*mote.glint*(near?.12:.165)*smoothstep(edge,.29,.78)*
          smoothstep(depth,1.35,3.1)*(1-smoothstep(depth,7,14))*smoothstep(span,.05,.3);
        if(power<.007)continue;
        for(let j=0;j<=sections;j++){
          const u=j/sections,pin=4*u*(1-u);
          const z=now.z+prior.z*u;
          if(z>-.35)break;
          const halo=-z*.0046/py*(.64+.36*pin);
          for(const side of sides){
            const tip=(halo*side+pin*mote.curve*.026)/span;
            const k=2*(count*(sections+1)+j)+(side+1)/2;
            streak.setXYZ(k,now.x+prior.x*u-dy*tip,now.y+prior.y*u+dx*tip,z);
            illumination.setXYZ(k,side,power*pin*(1.27-.78*u),mote.tone);
          }
          if(j===sections)count++;
        }
      }
      haveCamera=true;pastView.copy(view);
      if(count){
        veil.setDrawRange(0,count*sections*6);vapour.visible=true;
        streak.needsUpdate=illumination.needsUpdate=true;
      }
    }
    const wake=new T.Group();
    wake.name='流光剑气';wake.visible=false;
    sheet.frustumCulled=ember.frustumCulled=false;
    sheet.renderOrder=ember.renderOrder=3;
    wake.add(sheet,ember,vapour);world.scene.add(wake);
    const point=V(),curve=sample(),incoming=V(),outgoing=V();
    let wasNear=false;
    let cursor=0,count=0,clock=0,remainder=0,offset=0;
    function reset(){
      wake.visible=vapour.visible=false;light.value=0;
      fresh=true;windTime=wind=0;haveCamera=wasNear=false;
      cursor=count=clock=remainder=offset=0;
    }
    function copyAt(out,a,b,t){
      out.p.lerpVectors(a.p,b.p,t);
      out.side.lerpVectors(a.side,b.side,t).normalize();
      out.up.lerpVectors(a.up,b.up,t).normalize();
      out.energy=lerp(a.energy,b.energy,t);
      out.slip=lerp(a.slip,b.slip,t);
      out.arc=lerp(a.arc,b.arc,t);
      out.pace=lerp(a.pace,b.pace,t);
      out.load=lerp(a.load,b.load,t);
      out.foam=lerp(a.foam,b.foam,t);
      out.kick=lerp(a.kick,b.kick,t);
      out.lake=lerp(a.lake,b.lake,t);
    }
    function read(age){
      return age<=0?head:path[(cursor-Math.min(count,age)+N)%N];
    }
    // A compact time-domain spline filter rounds an elbow even at low
    // frame rates. Keep the launch points fixed to the two gold wings.
    function rounded(j,t){
      const s=read(j);
      if(!j||j>=count)return s;
      curve.p.copy(s.p).multiplyScalar(20);
      curve.side.copy(s.side).multiplyScalar(20);
      curve.up.copy(s.up).multiplyScalar(20);
      for(let h=1;h<=3;h++){
        const w=h===1?15:h===2?6:1;
        for(const side of sides){
          const q=read(j+side*h*2);
          curve.p.addScaledVector(q.p,w);
          curve.side.addScaledVector(q.side,w);
          curve.up.addScaledVector(q.up,w);
        }
      }
      const pinned=1-smoothstep(t,0,.09);
      curve.p.multiplyScalar(1/64).lerp(s.p,pinned);
      curve.side.normalize().lerp(s.side,pinned).normalize();
      curve.up.normalize().lerp(s.up,pinned).normalize();
      // A brake or reversal dissolves the hook rather than crossing the
      // pair of bright cores over the rear face of the hilt.
      incoming.subVectors(s.p,read(j+4).p).normalize();
      outgoing.subVectors(read(j-4).p,s.p).normalize();
      curve.energy=s.energy*lerp(1,.16, (1-pinned)*(1-smoothstep(incoming.dot(outgoing),-.38,.63)));
      curve.slip=s.slip;
      curve.arc=s.arc;curve.pace=s.pace;curve.load=s.load;curve.foam=s.foam;
      curve.kick=s.kick;curve.lake=s.lake;
      return curve;
    }
    const centre=V(),wing=V(),plume=V();
    // Fixed birth noise. Sparkles stay with the air from the instant
    // they part company with the metal, even at a variable frame rate.
    const flecks=Array.from({length:256},(_,i)=>{
      const r=sin(i*28.648+1.33)*16478.5,v=r-Math.floor(r);
      return {size:v*v,angle:i*1.21,spread:.4+.49*sin(i*17.77),tone:v<.58?1:0};
    });
    function stroke(s,index,origin,axis,width,u,energy,ghost,shift,spread,fibre,gilt){
      for(let edge=0;edge<2;edge++){
        const w=edge*2-1,k=2*index+edge;
        point.copy(origin).addScaledVector(axis,w*width);
        const dry=smoothstep(point.y-s.lake,.02,.19);
        xyz.setXYZ(k,point.x,point.y,point.z);
        trailUV.setXYZW(k,u,w,energy*dry,ghost);
        silkUV.setXYZW(k,shift,spread,fibre,gilt);
      }
    }
    function draw(){
      let active=false;
      const detail=world.quality??2;
      const ghost=detail>0;
      const lanes=ghost?4:2;
      flux.setDrawRange(0,lanes*(N-1)*6);
      for(let i=0;i<N;i++){
        const j=Math.min(i,count);
        const t=j?(j-1)*stride+remainder:0;
        const s=rounded(j,t);
        const strength=i>count?0:s.energy;
        const d=Math.max(0,head.arc-s.arc);
        if(t>.85||strength<.006){
          // Collapse expired vertices to the path itself. An invisible
          // vertex left at the previous position makes a stretched slash.
          for(let lane=0;lane<lanes;lane++){
            const k=2*(i+lane*N);
            for(let q=k;q<k+2;q++){
              xyz.setXYZ(q,s.p.x,s.p.y,s.p.z);
              trailUV.setXYZW(q,0,0,0,lane>=2?1:0);
            }
          }
          fleck.setXYZ(i,0,0,0);fleck.setXYZ(i+N,0,0,0);
          continue;
        }
        const speed=s.pace,pull=s.kick,skim=s.foam;
        // Use distance for the sharp cut of the jian and age for the
        // eddies left behind it. A dive stretches the high, pale tip.
        const open=1-exp(-.81*d);
        const lift=t*(.42+pull*.78+.23*speed)+.058*open*skim;
        const breath=clock*.79;
        const broken=smoothstep(d,.11,2.94);
        for(let k=0;k<2;k++){
          const sign=k*2-1,index=i+N*k;
          const outside=-sign*s.load;
          const life=.44+.26*speed+.082*outside+.072*pull;
          const u=t/life;
          const taper=1-smoothstep(u,.035,1);
          const value=strength*taper;
          if(value>.012)active=true;
          // The outer side of a bank grows a broad, long curl. The
          // inside hugs the heel and sheds its light sooner.
          const gust=.29*pull+.18*skim+.24*outside;
          const wave=1.12*d+1.7*t-breath*2.2+sign*1.63;
          const curl=sin(wave);
          const eddy=sin(.54*wave+1.17*sign+.63*breath);
          const fringe=sin(1.68*wave-breath+1.36*eddy);
          const arc=.144*open+t*(.73+.42*outside)+.056*broken*eddy;
          const x=.333+arc*(1+gust)-.11*smoothstep(d,1.9,6.7)
            +(.068+.094*t)*open*curl+.12*sign*t*s.slip;
          const roll=(.037+.093*t)*open*(eddy+.67*curl);
          centre.copy(s.p).addScaledVector(s.side,sign*x)
            .addScaledVector(s.up,.025+roll+.57*lift);
          centre.y+=.43*lift;
          const width=(.121+.158*open+.15*t)*(1+.41*gust+.19*open*eddy);
          wing.copy(s.side).multiplyScalar(sign)
            .addScaledVector(s.up,.18+.39*curl*open+.24*outside).normalize();
          const coil=.48*eddy+.29*curl+.23*fringe;
          const shift=open*(.28*coil+.073*fringe);
          const spread=.15+.31*curl+.071*fringe+.083*gust;
          const fibre=clamp(.59+.32*coil+.26*fringe,.12,1);
          const gilt=clamp(.14+.28*curl+.17*fringe+.32*pull,.04,.76);
          const bright=(1-.92*smoothstep(d,.05,2.35+speed))*(1-smoothstep(u,.04,.45));
          stroke(s,index,centre,wing,width,bright,value*(1-.15*skim),0,shift,spread,fibre,gilt);
          if(ghost){
            plume.copy(centre).addScaledVector(wing,open*(.12*eddy+.105+.16*outside))
              .addScaledVector(s.up,open*(.069*curl+.097*pull)+.37*lift);
            wing.copy(s.up).addScaledVector(s.side,sign*(.42*fringe+.49)).normalize();
            const shade=(detail===1?.34:.47)*open*value*(.76+gust);
            stroke(s,index+2*N,plume,wing,width*(1.18+.17*curl),0,shade,1,
              -.26*coil,.36*eddy+.071*fringe,.61-.32*fringe,gilt);
          }
          const grain=flecks[(offset+1-j+67*k)&255];
          const scatter=(.089*open+.83*t)*(.74+grain.size+.38*outside);
          point.copy(centre).addScaledVector(s.side,sign*scatter*grain.spread)
            .addScaledVector(s.up,scatter*(.81*cos(grain.angle)+.34+pull*.73));
          dust.setXYZ(index,point.x,point.y,point.z);
          const sparkle=smoothstep(d,.1,.81)*(.68+.32*sin(t*15+grain.angle));
          const a=value*grain.size*sparkle*(.62+.53*pull+.22*outside)*smoothstep(point.y-s.lake,.04,.19);
          fleck.setXYZ(index,detail===0&&grain.size<.56?0:a,grain.size,grain.tone);
        }
      }
      wake.visible=active;
      if(active){
        xyz.needsUpdate=trailUV.needsUpdate=silkUV.needsUpdate=true;
        dust.needsUpdate=fleck.needsUpdate=true;
      }
    }
    function update(dt,state,camera){
      const {speed=0,boost=0,night=false,turn=0,motion:m={}}=state;
      const pace=smoothstep(abs(speed),.55,20.);
      clock+=dt;
      const power=clamp(.60*pace+.36*(m.rush??boost)+.16*(m.dive||0)+.23*Math.max(0,m.accel||0),0,1);
      light.value+=((reducedMotion?.18:power)-light.value)*(1-exp(-6*dt));
      glide.value.set(reducedMotion?0:clock,light.value,reducedMotion?0:clamp(turn,-1.,1.),+night);
      streamSilk(dt,state);
      if(reducedMotion)return;
      head.p.set(0,-.041,1.034).applyMatrix4(root.matrixWorld);
      head.side.setFromMatrixColumn(root.matrixWorld,0).normalize();
      head.up.setFromMatrixColumn(root.matrixWorld,1).normalize();
      const jump=!count||head.p.distanceToSquared(previous.p)>64||dt>.32;
      const cut=jump||wasNear!==!!state.near;
      exposure(dt,state,camera,cut);
      wasNear=!!state.near;
      const advance=jump||!dt?speed:head.p.distanceTo(previous.p)/dt;
      const skim=1-smoothstep((state.height??1e3)-(state.water??0),.52,1.7);
      head.arc=jump?0:previous.arc+head.p.distanceTo(previous.p);
      head.pace=smoothstep(abs(speed),5,34);
      head.lake=Number.isFinite(state.water)?state.water:-1e3;
      head.load=m.curve??clamp(turn*.76,-1,1)*pace;
      head.foam=m.contact??skim;
      head.kick=clamp(.68*(m.pull||0)+.72*(m.impact||0)+.6*(m.shed||0),0,1);
      head.energy=smoothstep(Math.min(advance,abs(speed)),1,7)*(.65+.38*power+.11*head.kick)*(1-.13*head.foam);
      head.slip=m.slip??clamp(-turn,-1,1);
      if(jump){
        cursor=1;count=1;offset=remainder=0;
        copyAt(path[0],head,head,0);
      }else{
        remainder+=dt;
        while(remainder>=stride){
          remainder-=stride;
          copyAt(path[cursor],previous,head,1.-remainder/dt);
          cursor=(cursor+1)%N;count=Math.min(count+1,N-1);offset++;
        }
      }
      copyAt(previous,head,head,0);
      // In the pilot view the guard is behind the eye. Keep the birth
      // history but skip drawing and deforming the offscreen ribbons.
      sheet.visible=ember.visible=!state.near;
      if(state.near)wake.visible=vapour.visible;
      else if(head.energy>.001||wake.visible||cut)draw();
    }
    const original=geometry.attributes.color.array.slice(),ribbonBase=silkGeo.attributes.color.array.slice();
    const finishColor=new T.Color();
    let current=-1;
    function equip(id=0,level=0){
      const catalogue=window.BaiyuChronicle?.blades;
      if(!catalogue?.[id])return;
      crown.value=level>=2?1:0;
      if(current===id)return;
      current=id;root.name=catalogue[id][0];
      steel.value.set(catalogue[id][3]);edgeTint.value.set(catalogue[id][4]);
      blade.scale.x=[1,.83,1.08,1.22,1.14][id];
      // Restore the immutable alloy before tinting the jade channels. The
      // gold filigree and wrapped grip keep their own roughness and colour.
      for(const [geo,src] of [[geometry,original],[silkGeo,ribbonBase]]){
        const col=geo.attributes.color,alloy=geo.attributes.alloy;
        col.array.set(src);
        if(id)for(let i=0;i<col.count;i++){
          const alpha=alloy.getW(i);
          if(alpha<.05&&col.getX(i)>col.getZ(i)*.53)continue;
          const value=Math.max(col.getY(i),col.getZ(i));
          finishColor.copy(steel.value).lerp(edgeTint.value,alloy.getZ(i)>1?.82:alpha<.6?.46:.04)
            .multiplyScalar(Math.max(.043,value*(alpha>.5?1.32:1.16)));
          col.setXYZ(i,finishColor.r,finishColor.g,finishColor.b);
        }
        col.needsUpdate=true;
      }
    }
    return {root,update,reset,equip};
  };
})();
