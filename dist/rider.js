/* 归云 · A wind-borne xianxia rider. Local -Z is the point of the sword.
   The hips, shoulders and head articulate separately. The same bones and
   embroidered meshes are used on deck and on foot. Dimensions are metres. */
(function(){
  'use strict';
  window.createSwordRider=function(T,world,{reducedMotion=false}={}){
    const {sin,cos,PI,pow,abs,sqrt}=Math, tau=2*PI, signs=[-1,1];
    const {clamp,lerp,smoothstep}=T.MathUtils;
    const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
    const portable=world?.quality===0&&!world.wardrobe;
    function joint(name,parent,x=0,y=0,z=0){
      const node=new T.Group();node.name=name;node.position.set(x,y,z);
      if(parent)parent.add(node);
      return node;
    }
    const root=joint('御剑仙人'),torso=joint('交领云裳',root,0,.976,0);
    const head=joint('玉冠束发',torso,0,.496,-.017),arms=[];
    const silk=0xfffcf1,pearl=0xd4eae8,sky=0x99c9c8,cyan=0x427f8e,
      petrol=0x10485e,indigo=0x132c43,ink=0x101627,jet=0x090d1c,
      jade=0x67c3bc,gold=0xd5a55d,wire=0xffe2af,flesh=0xeac2b1;
    const nocturne={value:0},lapShadow={value:0},silkMap=window.baiyuSilkSources(T).silk;
    const cloth=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.58});
    // Angular sheen of silk and gilt thread. Loose cloth deforms on the CPU
    // so both the reflected silhouette and lighting follow the current folds.
    cloth.onBeforeCompile=shader=>{
      shader.uniforms.robeNight=nocturne;
      shader.uniforms.onLotus=lapShadow;
      shader.uniforms.craneSilk={value:silkMap};
      shader.uniforms.longSilk={value:window.baiyuSilkSources(T).weave};
      shader.vertexShader='attribute float needlework,crease; attribute vec2 brocade; varying float stitch,falloff; varying vec2 garment; uniform float onLotus;\n'+
        shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stitch=needlework;garment=brocade;falloff=1.-onLotus*crease;');
      shader.fragmentShader='varying float stitch,falloff; varying vec2 garment; uniform float robeNight; uniform sampler2D craneSilk,longSilk;\n'+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor=.59-.285*max(stitch,0.)+.15*max(-stitch,0.);
        `)
        .replace('#include <metalnessmap_fragment>',`
          #include <metalnessmap_fragment>
          metalnessFactor=.47*max(stitch,0.);
        `)
        .replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float oblique=1.-abs(dot(normal,normalize(vViewPosition)));
          float rim=oblique*oblique*oblique;
          float metal=max(0.,stitch),strand=max(0.,-stitch);
          vec3 pearl=mix(vec3(.92,.95,1.),vec3(.61,.89,1.),robeNight);
          vec3 edge=mix(pearl,vec3(1.,.78,.43),metal);
          vec3 warp=normalize(vec3(-.54,.78,.31));
          float sheen=pow(max(0.,dot(normal,warp)),5.);
          if(strand>.2){
            float comb=pow(max(0.,dot(normal,normalize(vec3(.24,.46,.86)))),9.);
            totalEmissiveRadiance+=strand*comb*mix(vec3(.088,.079,.089),vec3(.032,.052,.092),robeNight);
          }
          totalEmissiveRadiance+=diffuseColor.rgb*(.067+.056*robeNight+.23*metal+
            (.14+.08*robeNight)*sheen*pearl);
          totalEmissiveRadiance+=edge*rim*(.115+.32*metal-.081*strand);
          // Coordinates come from the unbent tailoring grid. The embroidery
          // therefore follows each pleat and never slides over moving silk.
          float layer=floor(garment.y*.5);
          float v=garment.y-layer*2.;
          float u=garment.x;
          vec2 panel=vec2(u,v);
          float panelWeight=0.;
          if(layer==1.){
            panel.y=(v-.026)/.920;
            panelWeight=.94;
          }else if(layer==2.){
            panel.x=.5+(u-.5)/(.18+.11*v);
            panel.y=(v-.127)/.83;
            panelWeight=.79*(1.-smoothstep(.37,.50,abs(panel.x-.5)))*smoothstep(.12,.28,v);
          }else if(layer==3.){
            panel.x=abs(2.*u-1.);
            panel.y=.79+.19*v;
            panelWeight=.63*smoothstep(.13,.65,v);
          }
          vec3 motif=texture2D(craneSilk,vec2(clamp(panel.x,.003,.997),1.-clamp(panel.y,.003,.997))).rgb;
          vec2 weaveUV=vec2(270.+74.*cos(u*6.283),273.+566.*v);
          if(layer==4.)weaveUV=vec2(768.-302.*sin(u*6.283),956.-94.*v);
          vec3 damask=texture2D(longSilk,vec2(weaveUV.x/1536.,1.-weaveUV.y/1024.)).rgb;
          if(layer==4.){
            diffuseColor.rgb*=.22;
            diffuseColor.rgb+=damask*.75;
          }else if(layer==3.){
            diffuseColor.rgb=damask*(.81+.108*sin(u*43.98+5.4*v))+.019*diffuseColor.rgb;
            totalEmissiveRadiance*=.59;
            panelWeight*=.64;
          }
          if(panelWeight>.001){
            vec3 weave=clamp((motif-vec3(.82,.79,.79))*1.43+vec3(.84,.853,.866),.015,1.);
            if(layer==2.)weave*=vec3(.55,.82,.86);
            diffuseColor.rgb=mix(diffuseColor.rgb,weave,panelWeight);
            totalEmissiveRadiance+=weave*.023*panelWeight;
          }
          diffuseColor.rgb*=falloff;
          totalEmissiveRadiance*=falloff;
        `);
    };
    cloth.customProgramCacheKey=()=>'jade-pilot-brocade-v21';

    // A small surface loom. Longitudinal rings share their seam, so curved
    // profiles and piping have smooth normals from all viewing angles.
    function piece(parent,form,dynamic=false){
      const pos=[],rgb=[],needle=[],brocade=[],tri=[],weights=[],col=new T.Color();
      function grid(n,m,paint,at,loop=true,ornament=false){
        if(portable&&dynamic){
          if(n>=20)n=2*Math.ceil(n*.34);
          if(m>12)m=Math.ceil(m*.72);
        }
        const base=pos.length/3,stride=n+(loop?0:1);
        for(let j=0;j<=m;j++)for(let i=0;i<stride;i++){
          const u=i/n,v=j/m,p=at(u,v),pigment=typeof paint==='function'?paint(u,v,p):paint;
          const [c,bright=1,shine=(pigment===gold||pigment===wire?1:0)]=Array.isArray(pigment)?pigment:[pigment];
          col.set(c);rgb.push(col.r*bright,col.g*bright,col.b*bright);
          pos.push(p[0],p[1],p[2]);needle.push(shine);brocade.push(ornament<0?1-u:ornament?u:0,ornament?2*abs(ornament)+v:0);
          if(dynamic)weights.push(p[3]||0,p[4]||0,p[5]||0);
          if(i<n&&j<m){
            const k=base+i+j*stride,h=k+1===base+(j+1)*stride?k+1-stride:k+1;
            tri.push(k,h,k+stride,h,h+stride,k+stride);
          }
        }
      }
      function oval(x,y,z,a,b,c,paint,n=14,m=10){
        grid(n,m,paint,(u,v)=>{
          const f=(v-.5)*PI;
          return [x+a*sin(u*tau)*cos(f),y+b*sin(f),z+c*cos(u*tau)*cos(f)];
        });
      }
      // Curves are sampled once. Parallel transport keeps long, tapering locks
      // and curved metalwork from twisting at the vertical tangent.
      function stroke(points,radius,paint,steps=14,sides=5,digit=0){
        const path=new T.CatmullRomCurve3(points.map(q=>V(...q)),false);
        const axes=path.computeFrenetFrames(steps,false),p=V();
        grid(sides,steps,paint,(u,v)=>{
          const k=Math.round(v*steps),r=typeof radius==='function'?radius(v):radius;
          path.getPointAt(v,p).addScaledVector(axes.normals[k],sin(u*tau)*r)
            .addScaledVector(axes.binormals[k],cos(u*tau)*r);
          return [p.x,p.y,p.z,v,digit];
        });
      }
      form(grid,oval,stroke);
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.setAttribute('needlework',new T.Float32BufferAttribute(needle,1));
      const crease=new Uint8Array(needle.length);
      geo.setAttribute('crease',new T.BufferAttribute(crease,1,true));
      geo.setAttribute('brocade',new T.Float32BufferAttribute(brocade,2));
      geo.setIndex(tri);geo.computeVertexNormals();geo.computeBoundingSphere();
      geo.boundingSphere.radius+=.74;
      const mesh=new T.Mesh(geo,cloth);
      mesh.receiveShadow=true;mesh.name=parent.name+' · 绣纹';parent.add(mesh);
      if(!dynamic)return;
      const {position,normal}=geo.attributes;
      position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
      geo.boundingSphere.set(V(0,.24,0),1.85);
        // Only cloth with moving vertices needs updated lighting. Sum
        // face normals directly in the upload buffer, in rest index order.
        const index=geo.index.array,q=position.array,n=normal.array;
        function upload(){
          n.fill(0);
          for(let i=0;i<index.length;i+=3){
            const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
            const ux=q[b]-q[a],uy=q[b+1]-q[a+1],uz=q[b+2]-q[a+2];
            const vx=q[c]-q[a],vy=q[c+1]-q[a+1],vz=q[c+2]-q[a+2];
            const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
            n[a]+=x;n[a+1]+=y;n[a+2]+=z;
            n[b]+=x;n[b+1]+=y;n[b+2]+=z;
            n[c]+=x;n[c+1]+=y;n[c+2]+=z;
          }
          for(let i=0;i<n.length;i+=3){
            const x=n[i],y=n[i+1],z=n[i+2],m=1/(sqrt(x*x+y*y+z*z)||1);
            n[i]*=m;n[i+1]*=m;n[i+2]*=m;
          }
          normal.needsUpdate=position.needsUpdate=true;
        }
      return {
          rest:new Float32Array(pos),bind:new Float32Array(weights),vertices:q,crease,upload
      };
    }
    // Evaluate a monotone sequence of elliptical sections at an arbitrary
    // height. Keys follow the actual seams, not a uniform stack of cylinders.
    function section(keys,y){
      let j=1;
      while(j<keys.length-1&&keys[j][0]<y)j++;
      const a=keys[j-1],b=keys[j],v=clamp((y-a[0])/(b[0]-a[0]),0,1);
      return a.slice(1).map((value,i)=>lerp(value,b[i+1],v));
    }
    const bootSides=[[-.068,-.192,.063],[.073,.193,-.13]];
    const robe=piece(root,(grid,oval,stroke)=>{
      for(const [x,z,turn] of bootSides){
        const shoe=(u,v)=>{
          const a=tau*u, toe=pow(Math.max(0,-cos(a)),4);
          const [w,d,dz]=section([[0,.048,.127,-.028],[.14,.05,.13,-.029],
            [.28,.049,.128,-.029],[.53,.046,.094,-.003],[1,.042,.051,.019]],v);
          const xx=w*sin(a),zz=dz+d*cos(a);
          return [x+xx*cos(turn)+zz*sin(turn),.003+.129*v+toe*(.021-.015*sin(PI*v)),
            z+zz*cos(turn)-xx*sin(turn)];
        };
        grid(24,14,(u,v)=>v<.08?jet:v<.14?wire:v>.95?cyan:indigo,shoe);
        const bent=z<0?-.142:-.036;
        grid(22,28,(u,v)=>v<.31?indigo:v<.33?gold:v<.36?petrol:cyan,(u,v)=>{
          const a=tau*u,w=.042+.041*v+.008*sin(3*PI*v);
          const cent=lerp(z,bent,smoothstep(v,0,.58))*(1-smoothstep(v,.58,1));
          const r=w*(1+.066*sin(a*7+v*6));
          return [x*(1-v*.32)+r*sin(a),.101+v*.818,cent+r*cos(a),v,x<0?-1:-2,sin(v*PI)];
        });
        stroke([[x-.037,.038,z-.10],[x,.072,z-.132],[x+.039,.038,z-.10]],.003,sky,8,4);
      }
      // A dark pleated underskirt, a pale wrap, then two split panels.
      // The wide back hem catches more wind than the leading fold.
      for(const layer of [0,1,2]){
        const shell=layer===0,coat=layer===2;
        const hem=layer===0?.144:layer===1?.117:.162;
        function panel(u,v,lift=0){
          const edge=.025+.088*v*v;
          const a=coat?(u*2-1)*(2.86-.71*v)+(u<.5?-edge:edge):u*tau;
          const wave=sin(11*a+.75*v)+.37*sin(18*a+v*2.8);
          const flare=smoothstep(v,0,.3);
          const pleat=(shell?.38:1)*(wave*(.004+.015*v)+.016*sin(a*6+1.8*v)*flare);
          const drift=.052*(1-v)*sin(v*PI);
          const w=.127+.012*layer+(.072+.025*layer)*v+.017*flare+pleat*flare+lift;
          const d=.092+.013*layer+(.217+.033*layer)*v+(.9-.065*layer)*pleat*flare+lift;
          const y=lerp(1.005,hem,v)+v*v*(.026*cos(5*a)+.016*wave+(.022+.007*layer)*cos(a)+.015-.05*pow(Math.max(0,cos(a)),6));
          return [w*sin(a),y,d*cos(a)+(.042+.03*layer)*v*v-drift,v,layer+1,a];
        }
        function tint(u,v,p){
          const y=p[1],dark=.71+.18*sin(13*tau*u+.75*v)+.09*v;
          if(shell)return [petrol,dark];
          if(layer===1)return [v>.978?gold:v>.958?petrol:v>.926?cyan:0x759fac,.84+.113*sin(12*tau*u+v)+.08*cos(tau*19*u-1.5*v)];
          const pleat=.89+.15*sin(12*tau*u+v);
          return [y<.5?pearl:silk,pleat];
        }
        for(const s of coat?signs:[0]){
          const u0=s<0?0:s>0?.50001:0,span=s?.49999:1;
          const clothAt=(u,v,lift)=>panel(u0+u*span,v,lift);
          grid(coat?50:80,18,(u,v,p)=>tint(u0+span*u,v,p),clothAt,!coat,coat?-s:layer===1?2:0);
          if(!coat)continue;
          // Eau-de-nil facings, doubled gold piping and a fine wave repeat.
          for(const [v,w,c] of [[.944,.053,cyan],[.938,.007,wire],[.99,.01,gold],[.91,.005,sky]]){
            grid(64,2,c,(a,b)=>clothAt(a,v+w*b,.0036+(c===cyan?0:.0018)),false);
          }
          grid(96,1,wire,(a,b)=>clothAt(a,.968+.012*sin(a*tau*10)+.005*b,.007),false);
          for(const edge of [0,1]){
            const dir=edge?-1:1;
            grid(3,18,petrol,(u,v)=>clothAt(edge+dir*u*.018,v,.004),false);
            grid(2,18,gold,(u,v)=>clothAt(edge+dir*(u*.004+.014),v,.007),false);
          }
        }
      }
    },true);
    piece(torso,(grid,oval,stroke)=>{
      // Overlapping obi folds conceal the hip pivot. Carved knot over the
      // lower spine is the focal point between the two sash tails.
      grid(64,13,(u,v)=>v<.12||v>.91?gold:v>.76?sky:v<.27?petrol:cyan,(u,v)=>{
        const a=tau*u,edge=sin(PI*v);
        return [(.179-.012*edge)*sin(a),-.019+.104*v+.006*sin(a*3+.6*v),(.154-.011*edge)*cos(a)];
      },true,4);
      for(const s of signs){
        stroke([[0,.026,.142],[s*.054,.064,.14],[s*.114,.064,.106],[s*.125,.032,.093],
          [s*.094,.019,.12],[s*.076,.042,.131],[s*.098,.045,.125]],u=>.006-.002*u,gold,22);
        oval(s*.081,.014,.134,.009,.009,.009,jade);
      }
      oval(0,.02,.142,.048,.052,.014,gold);
      oval(0,.02,.151,.041,.045,.011,petrol);
      oval(0,.02,.161,.026,.034,.012,jade);
      // The front buckle is a five-petal jade rosette in a gilded almond.
      oval(0,.023,-.15,.049,.046,.012,petrol,20,12);
      for(const s of signs){
        stroke([[0,.073,-.15],[s*.053,.028,-.159],[s*.027,-.014,-.157],[0,-.029,-.15]],.0042,wire,17,6);
        stroke([[s*.047,.034,-.155],[s*.073,.06,-.148],[s*.106,.041,-.117],
          [s*.08,.016,-.134],[s*.074,.039,-.141]],.0036,gold,16,5);
        for(let j=0;j<7;j++){
          const q=(j+1)*.213;
          oval(s*.177*sin(q),.043+.009*cos(q*12),-.154*cos(q),.005,.005,.005,wire,7,5);
        }
        for(let j=0;j<3;j++){
          const x=.024-j*.007,y=.024+.016*j;
          stroke([[0,-.009,-.164],[s*x,y,-.166],[0,.014,-.162]],u=>.002+.0013*sin(u*PI),wire,9,5);
        }
      }
      oval(0,.022,-.167,.013,.018,.005,jade,15,8);
      for(const s of signs)stroke([[0,.069,.147],[s*.038,.019,.163],[0,-.029,.147]],.0035,wire);
    });

    // A whole sleeve is a continuous surface from shoulder to cuff.
    // Every ring shares its moving frame with its facing and couched thread.
    for(const side of signs){
      const arm=joint('广袖',torso,side*.174,.387,-.009);
      const rings=[],slots=new Map();
      function ring(v){
        if(!slots.has(v)){
          slots.set(v,rings.length);
          const d=v-.565,w=.155;
          // Round the elbow without shortening either bone at full reach.
          const fore=d<-w?0:d>w?d:(d+w)**2/(4*w);
          rings.push({v,arm:(v-fore)*(.264/.565),fore:fore*(.201/.435),
            mix:clamp((d+w)/(2*w),0,1),p:V(),up:V(),cross:V(),gust:V()});
        }
        return slots.get(v);
      }
      const sleeve=piece(arm,(grid,oval,stroke)=>{
        function arc(u,v,lift=0){
          const a=tau*u,drape=.5-.5*cos(a),gather=smoothstep(v,.012,.201);
          const fold=sin(7*a+5.4*v+.9*side)+.51*sin(12*a+v*4.7);
          const radius=.029+.052*gather-.031*v;
          const ripple=(.003+.009*v)*fold+lift;
          const height=radius+v*(.087+.103*v);
          const width=.03+.052*gather+.014*v;
          // Rest coordinates encode ring, drop, breadth, and free weight.
          return [ring(v),radius-2*height*drape+cos(a)*ripple,
            sin(a)*(width+ripple),drape*v,1,fold];
        }
        grid(52,26,(u,v)=>[v<.2?pearl:silk,.837+.114*sin(7*tau*u+5.4*v+.9*side)],arc,true,3);
        grid(52,4,sky,(u,v)=>arc(u,.863+.136*v,.003));
        for(const [v,w,c] of [[.81,.012,wire],[.848,.027,gold],[.882,.006,petrol],[.984,.016,wire]]){
          grid(58,1,c,(a,b)=>arc(a,v+w*b,.006));
        }
        grid(108,1,gold,(u,v)=>arc(u,.925+.017*sin(11*tau*u)+.012*v,.008));
        grid(52,3,petrol,(u,v)=>arc(u,1-.21*v,-.006-.025*v));
        // Small feathered embroidery just above the double gold facing.
        for(const s of signs){
          for(let i=0;i<4;i++){
            grid(8,2,i===0?gold:cyan,(u,v)=>arc(.5+s*(.056+i*.056+.064*u),
              .791-(.12-i*.017)*u-.018*cos(PI*u)+sin(PI*u)*.023*(v-.5),.006),false);
          }
        }
        // The narrow under-sleeve meets the palm at the wrist origin.
        function wrist(u,v,h=0){
          const a=tau*u,x=-.123+.124*v;
          const width=.041-.013*v+.0018*cos(a*7+2.36*v)+.001*cos(a*12+v)+.0038*sin(v*PI*4.5)+h;
          return [x,.813*width*cos(a),width*sin(a),v,7];
        }
        grid(24,11,(u,v)=>[v<.72?0x7fabb1:0xcbdccc,.79+.106*cos(7*tau*u+v*2)],wrist);
        for(const [v,w,c] of [[.69,.016,wire],[.781,.121,petrol],[.826,.021,gold],[.91,.032,wire]]){
          grid(24,1,c,(a,b)=>wrist(a,v+b*w,.0016));
        }
        grid(24,1,pearl,(u,v)=>wrist(u,1,-.012*v));
        // A tapered metacarpal arch instead of a ball between wrist and
        // fingers. Closed finger caps bend with their own proximal knuckle.
        const handKeys=[[-.012,.025,.017,0],[.012,.029,.018,-.002],
          [.037,.037,.019,-.003],[.063,.038,.015,-.002],[.081,.036,.012,-.003],
          [.089,.024,.008,-.004],[.092,.003,.002,-.005]];
        grid(28,14,(u,v)=>[flesh,.76+.14*cos(tau*u)+.03*cos(2*tau*u)],(u,v)=>{
          const x=-.012+.104*v,a=u*tau,[w,h,d]=section(handKeys,x);
          return [x,d+h*cos(a)-.003*sin(a)**2,w*sin(a)];
        });
        for(let j=0;j<4;j++){
          const len=[.058,.073,.08,.071][j],k=.0276-.0183*j,h=-.004+.001*j;
          const z=k*(.014+len),w=[.0084,.0091,.0097,.0091][j];
          grid(9,13,(u,v)=>[v>.88?0xf0b69c:flesh,.79+.151*cos(tau*u)+.044*sin(v*14)],(u,v)=>{
            const a=tau*u,taper=1-.238*v+.049*cos(v*12);
            const tip=1-smoothstep(v,.906,1);
            const width=w*taper*(.1+.9*sqrt(tip));
            return [.071+(len+.012)*v,h-.0041*v-.0127*v*v+width*cos(a),
              k+z*v+width*sin(a),v,j+2];
          });
        }
        stroke([[.004,-.001,-.016],[.027,-.007,-.029],[.048,-.017,-.041],
          [.068,-.025,-.046],[.085,-.026,-.047]],u=>(.019-.011*u)*(1-.82*smoothstep(u,.903,1)),[flesh,.815],16,9,6);
      },true);
      arms.push({arm,side,rings,sleeve});
    }
    const visage=window.createBaiyuFace(T,head,nocturne);
    const finery=window.createLotusVestments(T,torso,head,nocturne);
    const silkMotion=window.createRiderSilk(T,{root,torso,head,reducedMotion,portable,wardrobe:!!world.wardrobe});
    const pose={},stream={};
    let time=0,phase=0,castAge=1,castLift=0,cutAcross=0;
    // Raise the sword fingers, draw the forearm across the line of sight,
    // then let the sleeve fall. Keep the cadence independent of gait.
    function cast(){castAge=0;}
    function incantation(dt){
      if(castAge>=.49){castLift=cutAcross=0;return;}
      castAge=Math.min(.49,castAge+dt);
      castLift=smoothstep(castAge,0,.092)*(1-smoothstep(castAge,.211,.49))*(reducedMotion?.42:1);
      cutAcross=smoothstep(castAge,.049,.236);
    }
    const lags={flow:6.1,slip:5.3,load:5.9};
    function smooth(obj,key,target,rate,dt){
      const value=obj[key]??target;
      return obj[key]=lerp(value,target,1-Math.exp(-rate*dt));
    }
    // Precompute hem weights in material space. All bindings along a seam
    // use the same travelling wave, including the thread on its facing.
    const {rest,bind,vertices}=robe,hem=new Float32Array(rest.length*3);
    for(let i=0;i<rest.length;i+=3){
      const v=bind[i],layer=bind[i+1],a=bind[i+2];
      if(layer<=0)continue;
      const k=i*3,wing=layer===1?.30:layer===2?.67:1;
      const back=smoothstep(cos(a),-.84,.6);
      hem[k]=wing*v*v;
      hem[k+1]=back;
      hem[k+2]=1-smoothstep(v,.022,.29);
      hem[k+3]=sin(PI*v);
      const lag=-6*v+.9*sin(a*3)+1.32*sin(a)+.22*layer;
      hem[k+4]=cos(lag);hem[k+5]=sin(lag);
      hem[k+6]=cos(lag*1.47+a);hem[k+7]=sin(lag*1.47+a);
      hem[k+8]=sin(a);
    }
    const tmp=V();
    function dress(crouch,bank){
      const hip=torso.position,shiftY=hip.y-.976;
      const f=stream.flow,fan=stream.slip-.28*bank,load=stream.load;
      const a=sin(phase),b=cos(phase),c=sin(phase*1.62),d=cos(phase*1.62);
      for(let i=0;i<rest.length;i+=3){
        const layer=bind[i+1];if(!layer)continue; // boots stay planted
        const x=rest[i],y=rest[i+1],z=rest[i+2],v=bind[i];
        if(layer<0){
          const flex=bind[i+2]*crouch;
          vertices[i]=x+v*hip.x+Math.sign(x)*.018*flex;
          vertices[i+1]=y+shiftY*v;
          vertices[i+2]=z+v*hip.z-flex*(x<0?.111:.088);
          continue;
        }
        const k=i*3,free=hem[k],back=hem[k+1],waist=hem[k+2];
        const wind=a*hem[k+4]+b*hem[k+5],fold=c*hem[k+6]+d*hem[k+7];
        const flap=(.026+.059*f)*(wind+.42*fold),loose=free*(.32+.68*back);
        // The coat at the belt follows the hips; the leading fold rides
        // over the bent knee while the train separates in the slipstream.
        let xx=x+(1-v)*hip.x+loose*(.208*fan+flap+.038*f*hem[k+8]);
        let yy=y+shiftY*(1-v)+free*(.024+.029*f)+loose*(.026+.228*f+.079*load+.652*flap);
        let zz=z+(1-v)*hip.z-(.046+.097*crouch)*hem[k+3]*(1-back)+(layer===1?.027:-.026)*v*(1-back)+
          free*back*(.123+.255*f+flap*.6)+free*.031*f;
        if(waist>0){
          tmp.set(x,y-.976,z).applyQuaternion(torso.quaternion).add(hip);
          xx=lerp(xx,tmp.x,waist);yy=lerp(yy,tmp.y,waist);zz=lerp(zz,tmp.z,waist);
        }
        vertices[i]=xx;vertices[i+1]=Math.max(.043,yy);vertices[i+2]=zz;
      }
      robe.upload();
    }
    // Ground rig. In the support interval the sole moves backwards by
    // exactly the distance travelled by the hips. The recovery phase bends
    // the knee and rocks the boot from toe to heel over the next footfall.
    const steps=bootSides.map(([x,z,turn],index)=>({
      side:index?1:-1,x,z,turn,heel:V(),knee:V(),hip:V(),
      matrix:new T.Matrix4(),roll:new T.Matrix4(),angles:new T.Euler(),
      local:new T.Matrix4().makeRotationY(-turn).multiply(new T.Matrix4().makeTranslation(-x,0,-z)),
      bones:Array.from({length:29},(_,i)=>{
        const v=i/28,bent=z<0?-.142:-.036;
        return {center:V(),x:V(),z:V(),ox:x*(1-v*.32),
          oz:lerp(z,bent,smoothstep(v,0,.58))*(1-smoothstep(v,.58,1))};
      })
    }));
    const walk={seat:0,slope:0,across:0,normalLength:1,pace:0,run:0,swing:0,flare:0,
      turn:0,touch:0,phase:0,active:false};
    const plane=new T.Matrix4(),tilt=new T.Euler(),legAxis=V(),bend=V(),thigh=V(),calf=V(),offset=V();
    const level=(x,z)=>walk.across*x-walk.slope*z;
    function legPose(leg){
      const {seat:s,pace,run,turn}=walk,{side,matrix,roll,angles,heel,knee,hip}=leg;
      const q=(walk.phase/tau+(side>0?0:.5))%1,contact=.566-.29*run;
      const swing=clamp((q-contact)/(1-contact),0,1);
      const push=sin(PI*swing),back=smoothstep(q,.67*contact,contact);
      const stride=lerp(.835,1.50,run)*contact;
      const rollOut=(.31+.57*run)*back*(1-smoothstep(swing,.01,.69));
      const rollIn=(.13+.118*run)*(1-smoothstep(q,0,.124)+smoothstep(swing,.68,1));
      const stridePos=q<contact?2*q/contact-1:cos(PI*swing)+.22*sin(2*PI*swing);
      const lift=push*push*(.103+.24*run)*(1.27-.56*swing);
      const pitch=pace*(rollIn-rollOut);
      const shift=smoothstep(s,.17,.87);
      const crossed=smoothstep(s,.35,.97);
      const x=side*lerp(.089-.029*pace+.026*push*pace,-.095,crossed);
      const z=lerp(.021+stridePos*stride*pace,side>0?-.242:-.318,shift);
      const yaw=side*lerp(-.105+.033*turn,1.36,shift);
      const y=level(x,z)+.005+pace*lift+(pitch>0?.099:-.132)*sin(pitch)*walk.normalLength
        +(side>0?.101:.002)*crossed+.071*sin(PI*shift);
      leg.fore=-stridePos;
      leg.footX=x;leg.footZ=z;leg.contact=1-smoothstep(y-level(x,z),.016,.24);
      matrix.copy(plane).multiply(roll.makeRotationFromEuler(angles.set(pitch,yaw,0,'YXZ'))).setPosition(x,y,z);
      heel.set(0,.105,.019).applyMatrix4(matrix);matrix.multiply(leg.local);

      // Equal-length links and a rotating pole solve the knee independently
      // of frame rate. The pole folds out as the ankles cross under the robe.
      hip.set(side*.071,-.056,0).applyQuaternion(torso.quaternion).add(torso.position);
      legAxis.subVectors(hip,heel);
      const length=Math.max(.08,legAxis.length());legAxis.multiplyScalar(1/length);
      bend.set(side*(.085+1.57*s),.06*s,-1+.63*s);
      bend.addScaledVector(legAxis,-legAxis.dot(bend)).normalize();
      const flex=sqrt(Math.max(.00018,.419*.419-.25*length*length));
      knee.lerpVectors(hip,heel,.5).addScaledVector(bend,flex);
      knee.y=Math.max(knee.y,level(knee.x,knee.z)+.078*walk.normalLength);
      calf.subVectors(knee,heel);thigh.subVectors(hip,knee);
      for(let i=0;i<=28;i++){
        const r=leg.bones[i],u=(i-14)/14;
        // Ease over the kneecap rather than creasing the trouser into a V.
        const smooth=u<-.13?0:u>.13?u:(u+.13)**2/.52;
        r.center.copy(knee).addScaledVector(calf,u-smooth).addScaledVector(thigh,smooth);
        offset.lerpVectors(calf,thigh,smoothstep(u,-.13,.13)).normalize();
        const a=offset.x,b=offset.y,c=offset.z,d=1/Math.max(.001,1+b);
        r.x.set(1-a*a*d,-a,-a*c*d);r.z.set(-a*c*d,-c,1-c*c*d);
      }
    }

    // Bind each skirt vertex to a ring across both legs. The support
    // envelope keeps the silk over the forward knee and the trailing heel.
    const rings=Array.from({length:29},()=>({front:0,rear:0,side:0}));
    const cut=new Float32Array(rest.length*2);
    for(let i=0;i<rest.length;i+=3){
      const layer=bind[i+1];if(layer<=0)continue;
      const v=bind[i],a=bind[i+2],x=sin(a),z=cos(a),k=i*2;
      const front=1-smoothstep(z,-.58,.33),trail=smoothstep(z,.17,.85);
      const foot=smoothstep(v,.07,.8);
      const spread=.86*sin(PI*.5*Math.min(v/.764,1))+.14*foot*v*v;
      // Preserve the original trim offsets and pleats at their new girth.
      const dx=rest[i]-x*(.133+.013*(layer-1)+(.072+.025*(layer-1))*v+.017*smoothstep(v,0,.3));
      const dz=rest[i+2]-z*(.097+.014*(layer-1)+(.217+.033*(layer-1))*v)
        -(.046+.041*(layer-1))*v*v+.052*(1-v)*sin(v*PI);
      // A continuous fall over both knees. In a seated pose the leg bones
      // cross the torso centreline, so their standing left/right bounds
      // cannot be used to choose the back side of an individual pleat.
      // The longer outer wrap falls off the knees into two oblique folds.
      // Use the same cloth coordinates for the facings, hems and shadows.
      // Everything here is baked once. A step into meditation only blends
      // positions and one scalar for the occlusion of the seated pleats.
      const edgeFall=smoothstep(v,.52,.97);
      const gathering=smoothstep(v,.23,.58)*(1-.12*edgeFall);
      const sweep=.105*sin(4.3*v+.47)+.083*x+.055*cos(4*a+.6);
      const drape=sin((v+sweep)*27.4)+.39*sin((v+sweep)*46.21-.38);
      const flutes=cos(12*a+2.81*v-.63*sin(4*a))+.38*cos(23*a+3.25*v);
      const ripple=gathering*(.54*front*drape+.61*flutes);
      const puddle=edgeFall*(.58+.39*cos(7*a-1.8*v)+.18*sin(13*a+2*v));
      const radius=(.266+.016*layer)*spread+.061*puddle+.018*ripple;
      const linen=.007*sin(9*a+.7*v)+.013*cos(14*a+2.3*v)+.006*sin(19*a-1.1*v);
      const ridge=linen*spread*(.42+.73*foot);
      cut[k]=z;
      cut[k+1]=Math.round(28*(1-v));
      cut[k+2]=x*(.141+.012*(layer-1)+radius+.76*ridge)+dx*(1-.59*spread)+.026*front*gathering*sin(5.1*v+2*a);
      cut[k+3]=z*(.106+.014*(layer-1)+radius*(1.036-.148*trail)+ridge)-.199*smoothstep(v,0,.67)+dz*.56
        -.015*front*gathering*drape;
      const fold=sin(10*a+3*v)*.007+sin(18*a-3*v)*.004;
      const lap=.038+.011*front+.011*layer-.025*front*cos(a*4)
        -.061*trail+.024*x+.78*linen;
      const falling=1-smoothstep(v,.433-.342*trail+.074*x*x+.028*sin(6*a+.73),.897+.043*front);
      cut[k+4]=(.249+.009*layer+lap*sin(PI*v))*falling+
        .012+(fold+.006*(layer-1))*foot+gathering*(.013*flutes+.008*front*drape);
      const shadow=.185*(1-smoothstep(v,.08,.35))+.24*front*(1-x*x)*sin(PI*v)**2
        +.108*edgeFall+.109*gathering+.105*front*gathering*sweep-.138*ripple;
      robe.crease[i/3]=Math.round(255*clamp(shadow,0,.6));
      cut[k+5]=smoothstep(v,.25,.94);
    }
    function groundRobe(){
      const {seat:s,pace,run,turn,flare}=walk,hip=torso.position;
      const a=sin(phase),b=cos(phase),c=sin(phase*1.62),d=cos(phase*1.62);
      for(let i=0;i<=28;i++){
        const left=steps[0].bones[i].center,right=steps[1].bones[i].center,r=rings[i];
        r.front=Math.min(left.z,right.z)-.096;
        r.rear=Math.max(left.z,right.z)+.096;
        r.side=Math.max(abs(left.x),abs(right.x))+.089;
      }
      for(let i=0;i<rest.length;i+=3){
        const layer=bind[i+1],x=rest[i],y=rest[i+1],z=rest[i+2],v=bind[i];
        if(layer<=0){
          if(layer===0)tmp.set(x,y,z).applyMatrix4(steps[x<0?0:1].matrix);
          else{
            const r=steps[-layer-1].bones[Math.round(v*28)];
            tmp.copy(r.center).addScaledVector(r.x,x-r.ox).addScaledVector(r.z,z-r.oz);
            // The inside trouser folds compress under the sash. The ankle
            // and kneecap keep their volume below the draped outer layer.
            if(s>0)tmp.y=Math.max(tmp.y-.046*s*s*s*smoothstep(v,.54,.85),.008+level(tmp.x,tmp.z));
          }
          vertices[i]=tmp.x;vertices[i+1]=tmp.y;vertices[i+2]=tmp.z;
          continue;
        }
        const k=i*3,j=i*2,back=hem[k+1],waist=hem[k+2],lateral=hem[k+8],depth=cut[j];
        const free=hem[k],sway=cut[j+5],r=rings[cut[j+1]];
        const wind=a*hem[k+4]+b*hem[k+5],fold=c*hem[k+6]+d*hem[k+7];
        const flutter=(.012+.037*pace+.044*flare)*(wind+.37*fold);
        const flareOut=free*(.062*pace+.135*run+.041*flare);
        const brace=smoothstep(v,.003,.14)*(1-smoothstep(s,.41,.91));
        let xx=x+hip.x*(1-v)+free*(flutter-.099*turn+.033*walk.swing)+.35*flareOut*lateral;
        let yy=y+(hip.y-.976)*(1-v)+free*(.012+flutter*.74+.102*pace+.137*run+.10*flare);
        let zz=z+(1-v)*hip.z+flareOut*(.16+.84*back)+free*flutter*.62;
        // The coat spreads across the knees before its outer seam settles.
        if(s>0){
          xx=lerp(xx,cut[j+2]+hip.x*(1-v)+.34*free*flutter,s);
          yy=lerp(yy,cut[j+4]+(hip.y-.266)*(1-v)+.12*free*flutter,s);
          zz=lerp(zz,hip.z+cut[j+3]+.27*free*flutter,s);
        }
        const margin=.018*(layer-1);
        // Maintain an underlay even as a leading knee pushes out a deep pleat.
        // A raised outer leaf keeps the exposed centre panel continuous.
        if(layer===1){
          zz-=depth*brace*.017;xx-=lateral*brace*.015;
        }
        const sideRadius=abs(lateral)*(r.side+margin);
        xx+=Math.sign(lateral)*Math.max(0,sideRadius-abs(xx))*brace;
        if(depth<0)zz+=Math.min(0,(margin-r.front)*depth-zz)*brace;
        else zz+=Math.max(0,(r.rear+margin)*depth-zz)*brace;
        const floor=level(xx,zz);
        yy=Math.max(.007+floor,yy+sway*floor);
        if(waist>0){
          const belt=waist*(1-s*s*s);
          tmp.set(x,y-.976,z).applyQuaternion(torso.quaternion).add(hip);
          xx=lerp(xx,tmp.x,belt);yy=lerp(yy,tmp.y,belt);zz=lerp(zz,tmp.z,belt);
        }
        vertices[i]=xx;vertices[i+1]=yy;vertices[i+2]=zz;
      }
      robe.upload();
    }
    const upper=V(),lower=V(),hand=V(),axis=V(),up=V(),cross=V(),palm=V(),along=V(),shoulder=V();
    const cuffUp=V(),cuffAcross=V();
    // Relaxed opposing arm arcs on foot; wrists turn to face one another as
    // the elbows open for the meditation seal. Directions are in body space.
    function groundArm(s,drift){
      const {seat,run,pace,flare}=walk;
      const swing=steps[s>0?1:0].fore*pace;
      const fold=smoothstep(seat,.08,.81);
      const angle=-.145-.49*swing-.27*run*swing+.23*walk.touch+drift;
      const elbow=angle+.464+.813*run+.063*pace-.111*swing+.28*walk.touch;
      upper.set(s*(.237+.065*run+.14*walk.touch),-cos(angle),-sin(angle)).normalize();
      lower.set(s*.079,-cos(elbow),-sin(elbow)).normalize();
      upper.lerp(tmp.set(s*(.157+.336*flare),-.93+.18*flare,-.252-.097*flare),fold).normalize();
      lower.lerp(tmp.set(-s*(.554-.011*flare),.121+s*.073+.259*flare,-.826),fold).normalize();
      axis.set(s*.035,-cos(elbow+.071),-sin(elbow+.071)).normalize();
      axis.lerp(tmp.set(-s*(.988-.38*flare),-.046+.27*flare,-.088-.465*flare),fold).normalize();
      if(walk.reach>0){
        const r=walk.reach;
        if(s===walk.hand){
          upper.lerp(tmp.set(s*.28,-.74,-.62),r).normalize();
          lower.lerp(tmp.set(s*.27,-.47,-.84),r).normalize();
          axis.lerp(tmp.set(s*.17,-.43,-.88),r).normalize();
        }else upper.lerp(tmp.set(s*.62,-.65,.42),r).normalize();
      }
      palm.set(s*(1-fold),.18-1.17*fold,-.44*(1-fold)+.156*fold);
      palm.addScaledVector(axis,-palm.dot(axis)).normalize();
    }
    function direction(out,a,e,side){
      return out.set(side*cos(a)*cos(e),sin(e),-sin(a)*cos(e));
    }
    function sleevePose({arm,side:s,rings,sleeve},brace,spread,turn,bank){
      const right=s>0?1:0,inside=Math.max(0,s*turn),outside=Math.max(0,-s*turn);
      const run=pose.flow,wind=stream.flow;
      const drift=.028*sin(1.57*time+s*.9)+.015*cos(phase*.65-s);
      const reach=clamp(inside+spread*.43,0,1);
      // Swing from the clavicle. The inside hand follows the gaze; the
      // outside hand trails and balances the rider against the roll.
      const upperAzimuth=clamp(-.44+.20*right-.31*run-.70*brace+.94*inside-.37*outside+.24*spread+drift,-1.18,.59);
      const elevation=clamp(-1.04+.21*right+.79*run-.376*brace+.42*spread+
        .28*outside+.085*inside+drift,-1.1,.12);
      const elbow=clamp(.82+.29*right-.45*run+.025*brace+.22*reach-.23*outside,.18,1.28);
      const foreAzimuth=upperAzimuth+elbow;
      const foreElevation=clamp(elevation+.126+.151*right+.078*spread+.09*inside-.137*brace-.05*sin(time*1.8+s),-1.03,.31);
      direction(upper,upperAzimuth,elevation,s);
      direction(lower,foreAzimuth,foreElevation,s);
      const seated=walk.active?walk.seat:0;
      const guard=walk.active?0:pose.seal||0;
      if(guard>0){
        upper.lerp(tmp.set(s*.53,-.54,-.64),guard).normalize();
        lower.lerp(tmp.set(-s*.64,s>0?.63:.23,-.59),guard).normalize();
      }
      if(walk.active){
        groundArm(s,drift);
        shoulder.copy(arm.position).applyQuaternion(torso.quaternion).add(torso.position);
      }
      if(castLift>0){
        const q=cutAcross;
        if(s>0){
          upper.lerp(tmp.set(.85-.69*q,-.35+.39*q,-.58-.33*q),castLift).normalize();
          lower.lerp(tmp.set(-.37-.095*q,.655-.67*q,-.714-.21*q),castLift).normalize();
        }else{
          upper.lerp(tmp.set(-.77,-.39,.35+.4*q),castLift*.85).normalize();
          lower.lerp(tmp.set(-.66,-.46,.65),castLift*.83).normalize();
        }
      }
      // Express the pose in deck space to keep the sleeves sensitive to
      // gravity as the chest folds, rather than carrying them stiffly forward.
      arm.quaternion.copy(torso.quaternion).invert();
      for(const r of rings){
        const v=r.v,k=phase-4.1*v+s*1.39;
        const flutter=(.018+.041*wind)*(sin(k)+.27*sin(k*1.63+1.1));
        r.p.copy(upper).multiplyScalar(r.arm).addScaledVector(lower,r.fore);
        along.lerpVectors(upper,lower,r.mix);
        along.x+=s*(walk.active?.28:.38);
        along.normalize();
        // Project the cloth opening on the moving arm. Air pressure progressively
        // lifts the underside of the sleeve from elbow to hem.
        r.up.set(-.28*stream.slip+.19*bank,1-.31*wind,-.095-.81*wind-.12*stream.load);
        if(walk.active)r.up.z-=.58*(1-seated);
        r.cross.crossVectors(along,r.up).normalize().multiplyScalar(s);
        r.up.crossVectors(r.cross,along).multiplyScalar(s);
        r.gust.set(.066*stream.slip+s*flutter*.54,.124*wind+.058*stream.load+flutter,
          .042+.187*wind+.023*cos(k-.8));
      }
      hand.copy(upper).multiplyScalar(.264).addScaledVector(lower,.237);
      const az=foreAzimuth+.1*right+.15*reach-.11*brace;
      const el=foreElevation-.193+.167*reach+.058*sin(time*1.37+s);
      if(!walk.active){
        direction(axis,az,el,s);
        direction(up,az,el+PI*.5,s);
        cross.crossVectors(axis,up).multiplyScalar(s);
        palm.copy(up).applyAxisAngle(axis,s*(.3*right+.47*reach-.22*brace));
        if(guard>0){
          axis.lerp(tmp.set(-s*.38,s>0?.91:.24,-.36),guard).normalize();
          palm.lerp(tmp.set(-s,.19,-.15),guard);
          palm.addScaledVector(axis,-palm.dot(axis)).normalize();
        }
      }
      if(castLift>0&&s>0){
        axis.lerp(tmp.set(-.54+.28*cutAcross,.69-.69*cutAcross,-.59-.32*cutAcross),castLift).normalize();
        palm.lerp(tmp.set(.864,.385,-.33),castLift);
        palm.addScaledVector(axis,-palm.dot(axis)).normalize();
      }
      cross.crossVectors(axis,palm).multiplyScalar(s);
      cuffUp.copy(palm).addScaledVector(lower,-palm.dot(lower)).normalize();
      cuffAcross.crossVectors(lower,cuffUp).multiplyScalar(s);
      const {rest,bind,vertices}=sleeve;
      for(let i=0;i<rest.length;i+=3){
        const part=bind[i+1],x=rest[i],y=rest[i+1],z=rest[i+2];
        if(part===1){
          const r=rings[x];
          tmp.copy(r.p).addScaledVector(r.up,y).addScaledVector(r.cross,z)
            .addScaledVector(r.gust,bind[i]*(1+.074*bind[i+2]));
          if(walk.active){
            // The wide cuff falls outside the skirt. Its lower edge pools
            // across the thigh instead of continuing down through the lap.
            const low=Math.max(0,-y);
            tmp.x+=s*low*(.21+.336*seated);
            if(seated>0){
              const span=abs(tmp.x+shoulder.x);
              const onLap=.369-.199*smoothstep(span,.211,.518);
              const surface=onLap+level(tmp.x+shoulder.x,tmp.z+shoulder.z);
              const gap=surface-tmp.y-shoulder.y;
              const fold=.5*(gap+sqrt(gap*gap+.00105));
              tmp.y+=seated*fold*(.88+.032*bind[i+2]);
              tmp.z+=.217*seated*fold;
            }
          }
        }else if(part===7){
          tmp.copy(hand).addScaledVector(lower,x).addScaledVector(cuffUp,y).addScaledVector(cuffAcross,z);
        }else if(part===6){
          // Turn the thumbs up into a light seal while the relaxed fingers
          // rest in two layers. Keep the thumb knuckles at the wrist root.
          const q=bind[i],lift=q*q*(3-2*q)*seated;
          tmp.copy(hand).addScaledVector(axis,x+.001*lift)
            .addScaledVector(palm,y-(.043-.017*s)*lift).addScaledVector(cross,z+(.004-.004*s)*lift);
        }else{
          const flex=part>1?bind[i]**2*(part<=3?.02+.013*reach+(s>0?.034*castLift:0):.008-.008*reach)*(1-.87*seated):0;
          tmp.copy(hand).addScaledVector(axis,x-.64*flex).addScaledVector(palm,y-flex).addScaledVector(cross,z);
        }
        if(seated>0)tmp.y=Math.max(tmp.y,.009+level(tmp.x+shoulder.x,tmp.z+shoulder.z)-shoulder.y);
        vertices[i]=tmp.x;vertices[i+1]=tmp.y;vertices[i+2]=tmp.z;
      }
      sleeve.upload();
    }
    // Static architecture shadows are baked once. This one translucent
    // patch follows the sole contacts without re-rendering the shadow atlas.
    const shade={left:{value:V()},right:{value:V()},grade:{value:new T.Vector2()},
      sitting:{value:0},pressure:{value:1}};
    const contact=new T.Mesh(new T.PlaneGeometry(1.86,2.04),new T.ShaderMaterial({
      uniforms:shade,transparent:true,depthWrite:false,toneMapped:false,
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
      vertexShader:`
        uniform vec2 grade;
        varying vec2 site;
        void main(){
          site=vec2(position.x,-position.y);
          vec3 p=vec3(site.x,.016+dot(grade,position.xy),site.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform vec3 left,right;
        uniform float sitting,pressure;
        varying vec2 site;
        float sole(vec3 p){
          vec2 v=(site-p.xy+vec2(0.,.025))*vec2(13.4,6.7);
          return p.z*exp2(-1.46*dot(v,v));
        }
        void main(){
          vec2 u=(site+vec2(0.,.058*sitting))/mix(vec2(.24,.34),vec2(.47,.425),sitting);
          float shade=(.32+.32*sitting)*exp2(-1.84*dot(u,u))*pressure;
          shade+=.54*(sole(left)+sole(right))*(1.-sitting)*pressure*pressure;
          gl_FragColor=vec4(.011,.027,.05,min(shade,.77));
        }`
    }));
    contact.name='足下凝影';contact.visible=false;contact.renderOrder=1;root.add(contact);
    let idle=0;
    function shadowAt(altitude){
      contact.position.y=-altitude;
      shade.pressure.value=(1-smoothstep(altitude,0,1.55))*
        (1-.3*walk.run*(1-Math.max(shade.left.value.z,shade.right.value.z)));
    }
    function ground(dt,state={}){
      const speed=clamp(state.speed||0,0,8);
      const seat=clamp(state.sit||0,0,1);
      const touch=clamp(state.land||0,0,1);
      const reach=walk.reach=sin(PI*clamp(state.harvest||0,0,1))*(1-seat)*(1-smoothstep(speed,.6,3.2))*(reducedMotion?.25:1);
      walk.hand=state.pickSide||1;
      const burst=reducedMotion?0:clamp(state.burst||0,0,1);
      const flare=burst*(1-smoothstep(burst,.91,1));
      // Keep the contact patch on the paving throughout the landing arc.
      const altitude=Math.max(0,state.altitude||0);
      const step=clamp(dt,0,.12),still=castAge>=.49&&walk.active&&seat===walk.seat&&
        touch===walk.touch&&flare===walk.flare&&Math.abs(state.turn||0)<.001&&
        speed<.001&&walk.pace<.005&&walk.turn*walk.turn<.0001;
      idle+=step;
      if(still&&idle<(reducedMotion?.15:world?.quality===0?1/24:1/42)&&nocturne.value===+!!state.night){
        shadowAt(altitude);return;
      }
      const delta=Math.min(.15,idle);idle=0;
      incantation(delta);
      walk.active=contact.visible=true;
      lapShadow.value=seat;walk.seat=seat;walk.touch=touch;walk.flare=flare;
      walk.slope=clamp(state.slope||0,-.6,.6);walk.across=clamp(state.crossSlope||0,-.6,.6);
      walk.normalLength=sqrt(1+walk.slope*walk.slope+walk.across*walk.across);
      const attenuation=reducedMotion?.42:1;
      smooth(walk,'pace',smoothstep(speed,.015,1.24)*(1-seat),17,delta);
      smooth(walk,'run',smoothstep(speed,2.35,5.9)*(1-seat),12,delta);
      smooth(walk,'turn',clamp((state.turn||0)*.38,-1,1)*(1-seat)*attenuation,9,delta);
      const {pace,run,turn}=walk;
      const stride=lerp(.835,1.50,smoothstep(speed,2.35,5.9));
      walk.phase=((state.gait??(walk.phase+delta*speed*PI/stride))%tau+tau)%tau;
      const cycle=walk.phase,shift=sin(cycle),advance=cos(cycle);
      walk.swing=(.86*advance+.14*shift)*pace;
      const bend=sin(PI*seat),weight=cos(2*cycle+.61*run);
      smooth(stream,'flow',(.128*pace+.325*run+.44*flare)*attenuation,7,delta);
      smooth(stream,'slip',-.54*turn+.107*pace*shift*attenuation,8,delta);
      smooth(stream,'load',clamp(touch-.24*bend+.32*flare,-.4,1)*attenuation,10,delta);
      if(!reducedMotion){
        time+=delta;phase+=delta*(2.24+3.9*stream.flow+1.18*flare);
      }
      const pulse=sin(time*1.52)+.22*sin(time*2.36);
      const breath=reducedMotion?0:lerp(pulse,2*clamp(state.breath??.5,0,1)-1,seat);
      nocturne.value=state.night?1:0;
      // Lower the pelvis between the heels first, incline the trunk, then
      // straighten the back as the knees settle. Reverse the arc to stand.
      const bounce=pace*(.017+.032*run)*attenuation;
      torso.position.set(.031*turn+(.033-.018*run)*shift*pace*attenuation,
        .976-.106*reach-.710*seat-.105*touch-.022*pace-.053*run-bounce*weight+.006*breath+.014*flare,
        .103*seat+.043*bend-.046*run+.05*touch);
      torso.rotation.set(-.027-.072*pace-.189*run-.275*bend-.288*touch-.424*reach+.012*breath+.036*flare,
        -.114*walk.swing-.105*turn-.42*reach*walk.hand+castLift*(.52*cutAcross-.18), -.079*turn-.069*reach*walk.hand-.043*shift*pace*attenuation+.051*castLift,'YXZ');
      head.rotation.set(.016+.042*pace+.143*run-.11*seat+.09*bend+.078*touch-.083*reach+.154*flare-.013*breath,
        .073*walk.swing-.414*turn+.055*sin(.608*time)*(1-pace)*(1-seat)-castLift*(.41*cutAcross-.14),
        .029*turn+.023*shift*pace*attenuation,'YXZ');
      // The pitch acts in the rolled frame, so compensate for the cross grade.
      const pitch=Math.atan(walk.slope/sqrt(1+walk.across*walk.across));
      plane.makeRotationFromEuler(tilt.set(pitch,0,Math.atan(walk.across),'ZXY'));
      for(const leg of steps)legPose(leg);
      groundRobe();
      for(const arm of arms)sleevePose(arm,0,0,turn,0);
      finery(time,stream.slip);visage.update(time,smoothstep(seat,.59,.95));silkMotion.update(delta,state,walk);
      const [left,right]=steps;
      shade.left.value.set(left.footX,left.footZ,left.contact);
      shade.right.value.set(right.footX,right.footZ,right.contact);
      shade.sitting.value=seat;
      shade.grade.value.set(walk.across,walk.slope);
      shadowAt(altitude);
    }
    function releaseGround(){
      if(!walk.active)return;
      walk.active=contact.visible=false;
      lapShadow.value=walk.phase=walk.seat=walk.pace=walk.turn=walk.run=idle=0;
      vertices.set(rest);
    }
    function update(dt,state={}){
      releaseGround();
      const {speed=0,bank=0,pitch=0,boost=0,night=false,turn=0,climb=0,motion:m={}}=state;
      const step=clamp(dt,0,.12);
      incantation(step);
      const amount=reducedMotion?.38:1;
      const gust=clamp(m.flow??(speed/31),0,1);
      const steer=clamp(m.turn??(turn*.73),-1,1);
      const fast=clamp(m.rush??boost,0,1);
      const dive=clamp(m.dive??(-pitch*.72-climb*.031),0,1);
      const spread=clamp((m.pull||0)+.66*(m.brake||0),0,1);
      const press=clamp(.41*fast+.21*(m.drive||0)+.72*dive+.41*Math.max(0,m.accel||0),0,1);
      smooth(pose,'flow',gust*amount,8,step);
      smooth(pose,'turn',steer*amount,8.6,step);
      smooth(pose,'look',steer*amount,18,step);
      smooth(pose,'bank',bank*amount,6,step);
      smooth(pose,'brace',press*amount,10,step);
      smooth(pose,'spread',spread*amount,8.4,step);
      smooth(pose,'dive',dive*amount,9,step);
      const seal=smooth(pose,'seal',clamp(state.trial?.shield||0,0,1),13,step);
      const lean=pose.bank,curve=pose.turn,f=pose.flow,b=pose.brace,o=pose.spread;
      smooth(stream,'flow',f,lags.flow,step);
      smooth(stream,'slip',(m.slip??(-steer*.75))*amount,lags.slip,step);
      smooth(stream,'load',clamp(pose.dive-.65*o,-.65,1),lags.load,step);
      if(!reducedMotion){
        time+=step;
        phase+=step*(2.77+4.65*stream.flow);
      }
      const breath=sin(time*1.67)+.27*sin(time*2.47);
      const crouch=clamp(.25*f+.61*b+.21*abs(curve)+.11*o,0,1);
      nocturne.value=night?1:0;
      // Weight settles onto the forward leg after the shoulders initiate
      // acceleration. Keep the gaze near the horizon on the pull-out.
      const load=smooth(pose,'load',crouch,7,step);
      torso.position.set(.037*curve-.013*load,.976-.131*load+.005*breath,-.073*load+.027*o);
      torso.rotation.set(-.046-.22*f-.345*b+.203*o+.012*breath+.119*seal,
        -.084-.246*curve+.14*b-.24*seal+castLift*(.49*cutAcross-.14),-.082*curve-.19*lean+.046*castLift,'YXZ');
      head.rotation.set(.029+.131*f+.249*b-.13*o+.053*pose.dive-.013*breath,
        .074-.378*pose.look-.103*b+.19*seal-castLift*(.38*cutAcross-.11),-.33*lean+.057*curve,'YXZ');
      dress(load,lean);
      for(const arm of arms)sleevePose(arm,b,o,curve,lean);
      finery(time,stream.slip);visage.update(time,0);silkMotion.update(step,state);
    }
    function reset(){
      time=phase=0;castAge=1;
      for(const channel of [pose,stream])for(const k in channel)channel[k]=0;
      silkMotion.reset();
      update(0);
    }
    // Keep the actor independent of the portrait renderer, including when
    // both borrow the same Blender head. The detail switch never mutates
    // shared geometry and the two levels share vertex buffers.
    const reductions=[];
    root.traverse(o=>{
      if(!o.isMesh||!o.geometry.farIndex)return;
      const g=o.geometry,low=new T.BufferGeometry();
      low.setIndex(g.farIndex);
      for(const key of Object.keys(g.attributes))low.setAttribute(key,g.attributes[key]);
      low.boundingSphere=g.boundingSphere;
      reductions.push({o,full:g,low});
    });
    let compact=false;
    function detail(camera,location){
      const threshold=world.quality===0?2.42:world.quality===1?3.48:4.36;
      const range=threshold+(compact?-.17:.17);
      const far=camera.position.distanceToSquared(location)>range*range;
      if(compact===far)return;
      compact=far;
      for(const part of reductions)part.o.geometry=compact?part.low:part.full;
    }
    reset();
    return {root,update,ground,cast,reset,detail};
  };
})();
