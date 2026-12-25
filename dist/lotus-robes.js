/* 雪照 · hand-fitted surfaces. The two portrait charts are only albedo.
   Coordinates are in atlas units to make the tracing of fine jewelry and the
   seam of the two views easy to audit. No camera-facing planes are used. */
(function(){
  'use strict';
  const wardrobe=new WeakMap();
  window.createLotusVestments=function(T,torso,head,night,warm=-1){
    if(!wardrobe.has(T))wardrobe.set(T,new Map());
    const patterns=wardrobe.get(T);
    let part=0;
    const atlas=window.baiyuSilkSources(T),{sin,cos,abs,max,min,sqrt,pow,PI}=Math;
    const {lerp,smoothstep:step,clamp}=T.MathUtils,tau=2*PI,unit=1/2775;
    const silver=0xdde2f7,edge=0xfdf8e9,gold=0xc59966,pale=0x9fb4c6,
      jade=0x92c4c2,teal=0x446b81,pearl=0xfaf4ee,shadow=0x343449;
    const mat=new T.MeshStandardMaterial({map:atlas.face,vertexColors:true,roughness:.61,side:T.DoubleSide});
    const clock={value:0},breeze={value:0},pose={value:new T.Matrix4()};
    mat.onBeforeCompile=s=>{
      s.uniforms.inkNight=night;s.uniforms.lateral={value:atlas.side};s.uniforms.damask={value:atlas.weave};
      s.uniforms.chestClock=clock;s.uniforms.sideWind=breeze;s.uniforms.gazeBasis=pose;
      s.vertexShader='attribute vec4 cameo; varying vec4 wash;uniform mat4 gazeBasis;uniform float sideWind,chestClock;\n'+s.vertexShader
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          wash=cameo;
          if(cameo.w<-1.5){
            float v=-cameo.w-2.;
            float w=smoothstep(.09,.51,v);
            vec3 pin=vec3(0.,.496,-.017);
            vec3 top=(gazeBasis*vec4(position-pin,1.)).xyz;
            transformed=mix(top,position,w);
            transformed.x+=v*v*(.01*sin(2.6*chestClock-7.*v)+sideWind*.019);
            transformed.z-=v*v*(.006+.007*abs(sideWind)+.003*cos(chestClock*2.18-9.*v));
            wash.w=-.94;
          }
        `);
      s.fragmentShader='varying vec4 wash; uniform float inkNight;uniform sampler2D lateral,damask;\n'+s.fragmentShader
        .replace('#include <map_fragment>',`
          vec3 straight=texture2D(map,vMapUv).rgb;
          vec3 oblique=texture2D(lateral,wash.xy).rgb;
          vec3 silk=texture2D(damask,wash.xy).rgb;
          vec3 pigment=mix(straight,wash.z<0.?silk:oblique,min(1.,abs(wash.z)));
          if(wash.z < -1.00001){
            // Far from the collar, reuse the front UV channel for the
            // orthogonal grain on the sleeve head. No extra draw call.
            vec3 sideRoll=texture2D(damask,vMapUv).rgb;
            pigment=mix(silk,sideRoll,clamp(-1.-wash.z,0.,1.));
          }
          if(vMapUv.x<-.1)pigment=vec3(1.);
          diffuseColor.rgb*=pigment;
          float ink=max(0.,-wash.w),silver=max(0.,wash.w);
        `)
        .replace('#include <roughnessmap_fragment>',`
          float roughnessFactor=.65-.39*silver+.14*ink;
        `)
        .replace('#include <metalnessmap_fragment>',`
          float metalnessFactor=.56*silver;
        `)
        .replace('#include <opaque_fragment>',`
          float rim=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
          rim*=rim;
          vec3 moon=mix(vec3(1.,.91,.851),vec3(.63,.84,1.),inkNight);
          vec3 sat=diffuseColor.rgb*mix(vec3(.69,.67,.676),vec3(.575,.61,.684),inkNight);
          float glint=pow(max(0.,dot(normal,normalize(vec3(-.51,.45,.87)))),14.);
          outgoingLight=outgoingLight*(.332+.39*silver-.156*ink)+sat;
          outgoingLight+=moon*(rim*(.092+.24*silver-.051*ink)+glint*(.29*silver+.012*ink));
          outgoingLight+=vec3(.38,.61,1.)*ink*rim*.037;
          #include <opaque_fragment>
        `);
    };
    mat.customProgramCacheKey=()=>'xuezhao-weave-v21';
    function read(list,v){
      let i=1;while(i<list.length-1&&list[i][0]<v)i++;
      const a=list[i-1],b=list[i],q=clamp((v-a[0])/(b[0]-a[0]),0,1);
      const left=list[max(0,i-2)],right=list[min(i+1,list.length-1)];
      const r=[];
      for(let j=1;j<a.length;j++){
        const m=(b[j]-left[j])*(b[0]-a[0])/(b[0]-left[0]);
        const n=(right[j]-a[j])*(b[0]-a[0])/(right[0]-a[0]);
        r.push((a[j]*(1+2*q)+q*m)*(1-q)**2+(b[j]*(3-2*q)-(1-q)*n)*q*q);
      }
      return r;
    }
    const V=(...p)=>new T.Vector3(...p);
    function weave(node,name,design){
      const n=part++;
      if(warm>=0&&n!==warm)return;
      function wear(g){
        if(warm>=0)return;
        const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.receiveShadow=true;node.add(mesh);
      }
      if(patterns.has(name)){wear(patterns.get(name));return;}
      const pos=[],uv=[],key=[],col=[],index=[],far=[],c=new T.Color();
      function grid(n,m,curve,loop=false){
        const start=pos.length/3,width=n+(loop?0:1);
        window.baiyuCoarseGrid(far,start,n,m,loop);
        for(let j=0;j<=m;j++)for(let i=0;i<width;i++){
          const [x,y,d,u=x,v=y,u2=500,v2=410,f=0,light=1,kind=0,dye=0xffffff]=curve(i/n,j/m);
          const shift=node===torso;
          pos.push((516-x)*unit,.018+(876-y)*unit+(shift?.496:0),-d*unit-(shift?.017:0));
          uv.push(u/1024,1-v/1536);
          key.push(u2/(f<0?1536:1024),1-v2/(f<0?1024:1536),f,kind);
          c.set(dye);col.push(c.r*light,c.g*light,c.b*light);
          if(j===m||i===n)continue;
          const a=start+j*width+i,b=i===width-1?a-i:a+1;
          index.push(a,a+width,b,b,a+width,b+width);
        }
      }
      function color(x,y,z,tone,kind=.88,lux=1){
        return [x,y,z,-1024,1,1,1,0,lux,kind,tone];
      }
      function gem(x,y,d,w,h,r,tone,kind=.74,detail=14){
        grid(detail,9,(u,v)=>{
          const a=u*tau,b=(v-.5)*PI;
          return color(x+w*sin(a)*cos(b),y+h*sin(b),d+r*cos(a)*cos(b),tone,kind,.86+.27*cos(a)*cos(b)-.11*sin(b));
        },true);
      }
      function curve(points,radius,tone,kind=.86,rows=17,cols=6){
        const line=new T.CatmullRomCurve3(points.map(q=>V(...q)),false);
        const transport=line.computeFrenetFrames(rows,false),point=V();
        grid(cols,rows,(u,v)=>{
          const i=Math.round(v*rows),a=u*tau;
          const radiusAt=typeof radius==='number'?radius:radius(v);
          line.getPointAt(v,point).addScaledVector(transport.normals[i],sin(a)*radiusAt)
            .addScaledVector(transport.binormals[i],cos(a)*radiusAt);
          return typeof tone==='function'?tone(point.x,point.y,point.z,u,v):
            color(point.x,point.y,point.z,tone,kind,.775+.26*cos(a+.79));
        },true);
      }
      design(grid,curve,gem,color);
      const g=new T.BufferGeometry();
      g.setIndex(index);
      for(const [keyName,a,k] of [['position',pos,3],['uv',uv,2],['cameo',key,4],['color',col,3]]){
        g.setAttribute(keyName,new T.Float32BufferAttribute(a,k));
      }
      const chart=node===torso?'hero6':name.startsWith('霜华')?'hero2':'hero1';
      window.baiyuContact(T,g,chart,node===torso?.49:.53);
      g.computeVertexNormals();g.computeBoundingSphere();
      g.farIndex=new T.Uint16BufferAttribute(far,1);
      patterns.set(name,g);wear(g);
    }
    weave(head,'雪照 · 流云半束',(grid,curve,gem,color)=>{
      // Each roll opens at the hairline and continues all the way round.
      // The front and side plates overlap over the parietal ridge.
      const rolls=[
        [188,12,0,18,0,-31],[203,73,0,94,2,-121],[225,131,0,188,15,-184],
        [256,175,0,247,16,-234],[302,216,0,281,7,-275],[342,244,0,306,7,-308],
        [384,260,0,310,6,-323],[405,266,0,282,11,-329],[419,268,0,250,8,-334],
        [430,268,96,227,4,-338],[466,268,134,217,2,-340],[512,261,151,201,1,-343],
        [538,266,162,178,-1,-344],[553,254,169,147,-9,-338],
        [568,231,181,111,-38,-334],[604,223,192,71,-49,-327],
        [642,221,188,36,-61,-316],[683,216,171,-2,-83,-317],
        [711,211,149,-25,-102,-321],[789,201,131,-49,-128,-335]
      ];
      for(const s of [-1,1]){
        grid(45,49,(u,v)=>{
          const y=188+601*v;
          const [w,x0,edgeD,mid,back]=read(rolls,y);
          const open=Math.asin(clamp(x0/w,0,.98)),a=lerp(open,PI,u);
          const rib=pow(sin(u*PI),.58)*(.87*sin(58*u+6*v)+1.71*cos(31*u+9*v)+.85*sin(147*u-3*v));
          const x=min(w,w*sin(a));let xx=x+rib;
          let d=mid+cos(a)*(a<PI*.5?(edgeD-mid)/cos(open):mid-back)+rib;
          // Carve out the auricle instead of letting the swept roll bury it.
          const earBowl=step(y,536,580)*(1-step(y,634,717))*(1-step(abs(d+9),38,86));
          xx-=earBowl*66;
          const sideMix=step(a,.78,1.466);
          let fy=y,fx=min(x,250);
          if(y<307)fy=lerp(311-.14*fx,y,step(y,226,307));
          // The raw reference also contains the crown. Keep its highlights
          // on the metal itself by shifting the hidden roots beneath it.
          if(fx<33&&fy<309)fx=lerp(fx,37,1-step(fx,26,33));
          if(y>548)fy=lerp(fy,503+.09*(x-195),step(y,545,593));
          let px=clamp(498+d,244,739),py=clamp(y,332,531);
          if(a>1.54){
            const f=step(a,1.54,2.63);
            px=lerp(px,357+76*sin(2.4*a)+18*sin(2*v),f);
            py=max(343,py+9*sin(a*4.5+v*6));
          }
          if(y>509){px=min(px,614-84*step(y,545,633));py=lerp(py,461,step(y,509,650));}
          py+=sin(a*8+y*.021)*3.3;
          const dark=.93+.043*cos(y*.19+11*a)-.30*step(a,1.82,2.88);
          const fall=step(y,647,789);
          return [516+s*(xx-.12*x*fall),y+(32*sin(a*8)+46*step(a,1.46,2.89))*fall,
            d-38*fall,516+s*fx,fy,px,py,sideMix,dark,-1];
        });
        // The longer temple locks pass in front of the ear, detached from
        // the cheek. Each elliptical tuft has a taper and individual fibres.
        for(let j=0;j<5;j++){
          const odd=j%2,k=j*.19;
          const p=[[52+k*24,310,297],[112+k*19,354,287],[137+k*22,415,240],
            [140+k*33,503,216],[151+k*30,574,177],[169+k*38,639,145],
            [181+13*k,692+29*k,137],[168+24*k,778-48*k,153],[190+21*k,831-83*k,161]];
          const pts=p.map(([x,y,d],i)=>[516+s*(x+(.2+.42*i)*sin(i*2.14+j)),y+(s>0?i*1.33:0),d+2*j+sin(j*4.57+i)*3]);
          curve(pts,v=>(j===1?6.3:j===3?4.1:1.44)*(.35+sin(v*PI))*(1-.98*v**2.47),
            (x,y,z,u,v)=>[x,y,z,516+s*(136+4*j+2*cos(u*tau)),min(454,318+v*168),534,390,0,
              (.63+.46*cos(6.28*u+sin(v*PI)))*(odd?1.13:.81),-.79],-.91,25,7);
        }
        for(let j=0;j<10;j++){
          const k=j*.31,dx=3.62*sin(k*7),l=j%4;
          const pts=[[53+3*j,295+7*j,283],[113+5*j,327+5*cos(2*j),291],[144+4.36*j,395+dx,263],
            [143+5.15*j,486+dx,201],[145+4.8*j,545+5*j,199],
            [156+4.62*j,610-6*j,163],[176+5.3*j,675-j*7,142],[184+dx*j,724-j*5,124]]
            .map(([x,y,d],i)=>[516+s*(x+dx+4*sin(k+i)),y+6*cos(k+i*2+s),d+6*sin(l+2*i)]);
          curve(pts,v=>(1.23-.88*v*v)*(j%3?.68:1.11),j%4?0x221e29:0x403746,-.96,18,4);
        }
        // The hair below the ear leaves the skull in separate curved layers.
        // Let the last part of each tuft taper into the moving back hair.
        for(let j=0;j<7;j++){
          const k=j/6,z= -34-167*k,y=595+28*sin(j+.63);
          const bend=.86+.12*cos(2*j+s),x=(191+18*sin(k*2.2))*bend;
          const points=[
            [x-10,y,z],[x+9,663,z-2],[x+7,726,z-9],[x+19,801,z-33],
            [x+33,881,z-84],[x+51,955,z-142],[x+65,1047,z-218],[x+59,1168,z-328]
          ].map(([u,v,d],i)=>[516+s*(u+3.6*sin(j+i*1.27)),v+(i<4?0:58*sin(j*4.9)),d]);
          curve(points,v=>((j===0?18:25)+5*sin(3*j))*sin(.61+PI*v*.77)*(1-.99*v**2.8),
            (x,y,z,u,v)=>[x,y,z,719,722,353-80*k+29*cos(u*tau+.39)+12*sin(v*5+j),
              572+363*v,.992,.91+.25*cos(u*tau-.45)+.094*sin(v*11+j),-.85],-.85,18,7);
        }
        for(let j=0;j<7;j++){
          const xx=j*6;
          curve([[173,615,13],[173+xx*.42,665,14-xx],[188+xx*.64,746,-16-xx],
            [211+xx*.53,832,-87-xx],[224+xx,930,-158-xx],[251+xx*1.2,1055,-252-xx]]
            .map(([x,y,d],i)=>[516+s*(x+8*sin(i+j)),y+14*cos(s+i+j),d]),
            v=>(1.71+.7*sin(j))*(1-.98*v*v),j%3?0x211a24:0x292639,-1,17,4);
        }
        // Anatomical ears. The concha uses the side projection, the helix
        // has a separate rolled lip. A single long pendant echoes the crest.
        grid(28,22,(u,v)=>{
          const a=u*tau,b=(v-.5)*PI,ears=cos(b);
          const rim=.51+2.1*max(0,sin(a))**3;
          const x=201+ears*(36*sin(a)-8*cos(a)-rim*4.7)+16*sin(b);
          // The outer lip and recessed concha share their edge.
          const y=623-69*sin(b);
          const d=-6+ears*47*cos(a)-14*sin(b);
          const nx=clamp(516+s*x,s>0?703:283,s>0?753:323);
          const su=clamp(495+d,444,529),sv=clamp(629+1.026*(y-623),557,695);
          return [516+s*x,y,d,nx,clamp(y,572,678),su,sv,.86+.14*step(sin(a),.04,.36),.84+.11*ears];
        },true);


      }

      // The swept hair rests on top of the first few free sections at
      // the nape. Taper the tips in staggered groups so the bend blends
      // into the animated locks even when looking straight at the back.
      for(let i=-7;i<=7;i++){
        const t=i/7,side=t<0?-1:1,q=abs(t);
        grid(9,19,(u,v)=>{
          const a=tau*u,y=303+v*(576-108*q+58*sin(i*4.37));
          const [radius,,,mid,back]=read(rolls,min(780,y));
          const k=(1-.27*v)*t;
          const lateral=radius*k*(.81+.065*sin(v*7+i*1.06))+
            17*sin(v*6.8+i*.41)*(1-q)*v;
          const w=(24+7*sin(3.1*i+v*4.3))*(.36+.8*sin(PI*v*.88))*(1-.999*v**3.3);
          const depth=sqrt(max(0.,1-(lateral/radius)**2));
          const d=mid+(back-mid)*depth-8+21*(1-step(v,0,.24))-132*step(v,.37,1);
          const px=317+39*cos(a)+76*k+22*sin(5*v+side*.31);
          return [516+lateral+w*sin(a),y,d+w*.40*cos(a),748,631,px,503+366*v,.999,
            .96+.3*cos(a+2.63)+.28*sin(7.61*v+i)+.47*v,-.93];
        },true);
      }
      const bx=705;
      curve([[707,675,26],[709,688,27],[704,698,35],[bx,690,44]],2.8,edge,.69,12,6);
      gem(bx,689,44,4.5,5,4.5,edge);
      curve([[bx,687,43],[bx+1,704,47],[bx-3,713,51],[bx,731,54]],1.8,silver);
      for(let j=0;j<6;j++){
        const a=tau*j/6;
        gem(bx+8.5*cos(a),744+9*sin(a),55,5.1,6.8,3.8,edge,.65,9);
      }
      gem(bx,744,60,5,5,4,gold);
      for(let j=0;j<3;j++)gem(bx,761+j*11,57,j===2?6.6:3.1,5,4,j%2?gold:edge,.68,9);
      grid(18,13,(u,v)=>{
        const r=12*pow(sin(v*PI),.49)*(.29+v*.97),a=tau*u;
        return color(bx+r*sin(a),795+71*v,58+r*cos(a),jade,.41,.79+.36*cos(a)+.2*sin(PI*v));
      },true);
      gem(bx-4,837,67,1.3,7,1,pearl,.12,7);
      // Volumetric knot. The pin actually passes through the bun.
      grid(56,24,(u,v)=>{
        const b=(v-.5)*PI,a=tau*u,s=cos(b)*(1+.027*cos(a*14+b*1.6)+.013*sin(28*a+v*9));
        const x=133*sin(a)*s,y=179-137*sin(b),d=-145+143*s*cos(a)+38*sin(b);
        return [516+x,y,d,clamp(516+x*.75,440,599),clamp(131+y*.4,113,220),
          clamp(289+85*sin(a)*s+22*cos(a),212,365),clamp(156+64*sin(-b)+9*cos(3*a)*s,83,204),1,.88+.16*cos(26*a+b*5),-.98];
      },true);
    });
    weave(head,'霜华 · 镂银莲冠',(grid,curve,gem,color)=>{
      const front=(x,y)=>115+.63*(y-188)-.0031*(x-516)**2;
      function leaf(x1,y1,x2,y2,width,z0,z1,dye=pearl){
        const len=Math.hypot(x2-x1,y2-y1),dx=(y1-y2)/len,dy=(x2-x1)/len;
        function petal(u,v,lift=0){
          const a=u*tau,b=pow(max(0,sin(v*PI)),.88),w=b*width;
          const edgeP=cos(a)*w;
          return [lerp(x1,x2,v)+dx*edgeP,lerp(y1,y2,v)+dy*edgeP,
            lerp(z0,z1,v)+w*(sin(a)*.303+.326*(1-abs(cos(a))))+b*5+lift];
        }
        grid(10,14,(u,v)=>{
          const [x,y,z]=petal(u,v),light=.72+.32*sin(u*tau)+.192*v;
          return color(x,y,z,dye,.43,light);
        },true);
        curve([0,.28,.56,.84,1].map(v=>petal(.25,v,.71)),v=>.36+1.08*sin(PI*v),gold,.76,9,5);
      }
      for(const s of [-1,1]){
        const sides=[
          [[1,7],[21,30],[31,56],[20,79],[1,99]],
          [[2,25],[47,35],[71,66],[74,102],[61,148]],
          [[2,82],[27,55],[47,58],[38,72],[26,54],[34,43]],
          [[58,133],[75,89],[94,102],[90,128],[65,158]],
          [[12,190],[48,211],[81,194],[69,179],[53,190]],
          [[9,195],[45,216],[37,235],[24,228],[29,222]],
          [[41,189],[99,169],[119,156],[127,141],[137,157],[131,197]],
          [[37,169],[88,155],[110,180],[123,212],[144,240]],
          [[4,191],[62,192],[111,204],[145,245]],
          [[86,176],[107,163],[127,198],[149,229]]
        ];
        for(let j=0;j<sides.length;j++){
          const p=sides[j].map(([a,y])=>{
            const x=516+s*a;
            return [x,y,front(x,y)+(j%3)*3];
          });
          curve(p,t=>2.1+1.92*sin(t*PI),j===4||j===6?gold:silver,.84,17,7);
          if(j===1||j===7||j===8)curve(p.map(q=>[q[0],q[1]+3,q[2]+3]),1.14,edge,.84,16,4);
        }
        for(let i=0;i<5;i++){
          const a=i*.42;
          leaf(516+s*(5+14*i),185-6*sin(i),516+s*(26+25*i),110+i*13,14-i*.86,93-i*5,60+19*sin(a)-6*i,i%2?edge:silver);
        }
        leaf(516+s*12,186,516+s*80,133,15,112,93,edge);
        leaf(516+s*7,189,516+s*68,179,10,118,108,pearl);
        // Engraved cheeks of the crown wrap around the dark knot.
        for(let j=0;j<3;j++){
          const p=[[101,164,56],[133,198,27],[147,219,-39],[137,234,-116],
            [109,206,-228],[39,193,-272],[0,185,-292]]
            .map(([x,y,d],i)=>[516+s*(x+4*j),y+8*j+11*sin(i*1.7+j),d+2*j]);
          curve(p,t=>(3.55+.66*sin(PI*t*8))*(.93+.2*cos(t*PI)),j===1?gold:silver,.85,25,6);
        }
        for(let j=0;j<3;j++){
          leaf(516+s*(142+j*3),215+9*j,516+s*(168+j*3),165+22*j,7.89,-10-22*j,-23-41*j,j===1?edge:silver);
        }
        const xx=516+s*236;
        curve([[516,214,-99],[516+s*142,214,-104],[xx,214,-106],[516+s*303,214,-108]],3.22,edge,.84,12,8);
        for(let k=0;k<2;k++){
          const path=[[213,214],[238,206],[253,197],[273,204],[285,201],[304,214]]
            .map(([x,y])=>[516+s*x,k?428-y:y,-107+k*3]);
          curve(path,2.73,k?gold:silver,.8,15,6);
        }
        gem(516+s*251,214,-99,12,9,10,jade,.52);
        gem(516+s*276,214,-105,8,6,7,edge,.66);
        gem(516+s*303,214,-106,5,4,5,gold);
      }
      leaf(516,179,516,101,22,106,89,pearl);
      leaf(516,187,516,146,15,117,120,edge);
      gem(516,191,113,7,8,7,gold);
      gem(516,51,front(516,51)+3,6.3,11,5,jade,.55);
      grid(18,19,(u,v)=>{
        const a=u*tau,w=16*pow(sin(PI*v),.6)*(.54+.72*v);
        return color(516+w*sin(a),199+58*v,122+131*v+w*cos(a),jade,.41,.76+.33*cos(a)+.28*v);
      },true);
      gem(516,263,259,5,6,5,edge);
      gem(516,273,270,2.5,4,2.5,gold);
      curve([[516,250,238],[516,262,258],[516,273,270]],2.15,gold,.77,8,5);
      // Rear comb, set into the knot just above the freely moving ties.
      const nape=(x,y,lift=0)=>[516+x,y,-365+.0027*x*x+max(0,389-y)*.44-lift];
      for(const s of [-1,1]){
        for(let j=0;j<3;j++){
          const points=[[0,386],[33,380],[93,351],[140,356],[177,381],
            [140,383],[109,395],[67,417],[21,416],[0,398]];
          curve(points.map(([x,y],i)=>nape(s*x*(1-.134*j),
            y+6.26*j+3.24*sin(i*1.76+j),1.6*j)),v=>1.6+2.74*sin(v*PI),j===1?gold:silver,.76,31,6);
        }
        for(let j=0;j<3;j++){
          const points=[[4,400],[36,393],[72,370],[91,366],[77,390],[45,405],[4,400]];
          curve(points.map(([x,y],i)=>nape(s*(x-j*9*sin(PI*i/6)),y+9*j,7+j)),v=>1.7+4*sin(PI*v),j===1?gold:pearl,.52,16,6);
        }
        gem(...nape(s*122,381,6),10,9,7,jade,.51,9);
        curve([[47,415],[65,435],[49,467],[14,489],[2,513]].map(([x,y])=>nape(s*x,y,7)),2.7,edge,.74,13,5);
      }
      gem(...nape(0,399,7),33,37,12,gold,.74,16);
      gem(...nape(0,399,18),25,31,12,0x579f9e,.42,16);
      gem(...nape(-6,388,29),7,11,3,pearl,.58,9);
      gem(...nape(0,450,9),9,9,8,jade,.61,8);
      gem(...nape(0,510,9),11,17,7,gold,.66,8);
    });
    weave(torso,'月白 · 交领云纹与双股玉佩',(grid,curve,gem,color)=>{
      // Sections move continuously from the nape across the clavicles and
      // around the ribs. No separate rigid pieces over the shoulders.
      const body=[
        [572,143,125,-131],[644,157,138,-162],[702,159,147,-181],
        [768,149,146,-187],[826,142,140,-175],[868,139,132,-167],[906,149,119,-176],
        [948,171,124,-188],[996,233,151,-218],[1036,305,187,-255],
        [1074,396,217,-287],[1114,474,265,-300],[1154,547,282,-332],
        [1199,586,303,-350],[1245,600,318,-366],[1317,600,338,-372],
        [1390,571,352,-372],[1506,511,357,-365],[1617,495,347,-376],
        [1798,440,327,-351],[1993,397,312,-332],[2158,395,312,-320],[2350,423,307,-324]
      ];
      function garment(x,y,front,lift=0){
        const [width,dmax,dmin]=read(body,y);
        const c=sqrt(max(.0001,1-(x/width)**2))*(front?1:-1),a=Math.asin(clamp(x/width,-1,1));
        const wave=sin(13*a+.0021*y)+.38*cos(27*a-.0031*y)+.31*sin(34*a+.014*y);
        const pleat=step(y,985,1299)*(.57+.43*abs(x/width))*(10+9*step(y,1502,2047))*wave;
        const roll=pow(2,-(((abs(x)-161)/42)**2))*step(y,856,952)*(1-step(y,1030,1215));
        const silk=step(y,930,1390)*step(abs(x),120,294);
        const d=lerp(dmin,dmax,.5+.5*c)+pleat*c+(18*roll+lift)*(front?1:-1);
        const shadow=.92-.44*(1-step(y,812,958))+.047*wave*silk;
        const t=step(y,1388,1735);
        const fold=.105*step(abs(x),153,464)+.096*step(y,1483,2013);
        const garmentY=clamp((y-863)*.696,8,845);
        const widthScale=.728+.045*step(y,1150,1410)-.089*step(y,1599,2114);
        const frontU=768+x*widthScale;
        const radial=step(abs(x/width),.73,1);
        const backU=768+abs(x)*.496+218;
        // The robe has its own atlas, free of the silhouette of the hair.
        // Blend to the portrait only in the V at the base of the neck.
        const su=front?frontU:lerp(backU,768+abs(x)*widthScale,radial);
        const minY=clamp((abs(su-768)-85)*.466+8,9,220);
        const sv=front?max(garmentY,minY):max(garmentY,170+minY*(1-radial));
        const throat=front?1-step(abs(x)*widthScale-(105-.48*garmentY),-7,8):1-step(y,818,920);
        const exposed=(1-step(garmentY,210,231))*throat;
        const mixY=step(y,823,914);
        const fx=516+.67*x*clamp(1-.6*step(y,970,1180),.4,1);
        const fy=clamp(max(914,921+.71*(y-937)),916,1165);
        const mask=min(.9999,1-(1-exposed)*mixY);
        const shade=lerp((.98+.043*wave-.098*t)-.064*pow(abs(x/width),5.),shadow,mask);
        const shoulder=step(abs(x)/width,.56,.928)*step(y,1109,1210);
        const sideU=1024*(297-237*c)/1536;
        const sideV=1536*(238+.606*(y-1065)+29*c+.08*abs(abs(x)-300))/1024;
        // Between the portrait and the shoulder projections, f reaches -1
        // exactly. The other chart has zero influence over that whole seam.
        const outer=abs(x)/width>.39&&y>1063;
        return [516+x,y,d,outer?sideU:fx,outer?sideV:fy,su,sv,mask-1-shoulder,shade,.034];
      }
      grid(88,62,(u,v)=>{
        const y=572+(2350-572)*(v*.57+v*v*.43);
        const w=read(body,y)[0],a=u*tau;
        return garment(sin(a)*w,y,cos(a)>=0);
      },true);
      // Wrapped white silk edge along the neck. The throat below the chin
      // gets a real V-shaped shadow where the three lapels overlap.
      for(const s of [-1,1]){
        const neck=[[0,145,893,19],[.087,127,947,52],[.197,82,1055,74],
          [.315,45,1136,76],[.45,-14,1248,86],[.61,-122,1465,96],
          [.77,-163,1655,137],[1,-246,2087,178]];
        function lapel(u,v,hh=0){
          const [offset,y,width]=read(neck,v),x=(offset+u*width)*s;
          const yy=y+u*32*step(v,.16,.43);
          const a=PI*u,h=7+6*sin(a)+4*cos(6*a)+hh+(s>0?10:0);
          const p=garment(x,yy,true,h);
          p[5]=768+x*.736;
          p[6]=clamp((yy-863)*.696,13,845);
          p[7]=-1;p[8]*=.84+.17*sin(a)-.043*cos(9*a);
          return p;
        }
        grid(14,52,lapel);
        for(const u0 of [.017,.954]){
          grid(2,51,(u,v)=>{
            const p=lapel(u0+u*.015,v,2);
            return color(p[0],p[1],p[2],u0>.8?silver:pearl,.25,.94);
          });
        }
        // Outer brocade follows the sternum. The narrow shadow underneath is
        // a turn of cloth, visible in the side view as the shoulders roll.
        grid(18,42,(u,v)=>{
          const y=956+1134*v+35*u;
          const x=s*(154+57*sin(v*3.93)-78*step(v,.27,.83)+u*(38+58*sin(PI*v)));
          const p=garment(x,y,true,6+9*sin(PI*u)+2*cos(4*PI*u));
          p[7]=-1;p[8]*=.91+.098*sin(PI*u);
          return p;
        });
      }
      // Stand the back collar a little above the nape. This cut follows
      // the whole shoulder turn in arc length and does not crease at 90°.
      function facing(u,v,r=0){
        const a=lerp(.771,tau-.771,u),k=cos(a);
        const y=832+143*step(k,-.78,.741)+98*v;
        const [w,front,back]=read(body,y);
        const lip=9+3.4*cos(v*7*PI)+8*sin(v*PI)+r;
        const x=516+(w+lip)*sin(a),d=(front+back)*.5+k*((front-back)*.5+lip);
        return [x,y,d,488,557,298+64*v,335+386*u,-1,.8+.185*sin(PI*v),.09];
      }
      grid(58,9,facing,false);
      for(const h of [0,.115,.915]){
        grid(54,2,(u,v)=>{
          const q=facing(u,h+.028*v,2.7);
          return color(q[0],q[1],q[2],h===.115?gold:pearl,.44);
        });
      }
      function pin(x,y,lift){
        return garment(x,y,true,3+lift*.274).slice(0,3);
      }
      // The front lengths are rooted to the skull, slide over the outer
      // collar and follow the chest near the tips. -2 .. -3 encodes arclength.
      for(const s of [-1,1]){
        const n=s<0?11:3;
        for(let j=0;j<n;j++){
          const k=j/(n-1),loose=j<3||j>=n-2,back=s>0?34:0;
          const path=[
            [180+18*k,543,12],[187+20*k,643,-16],[189+39*k,752,18],
            [184+53*k+back,884,79],[207+63*k+back,976,157],
            [228+72*k+back,1047,201],[243+77*k+back,1131,270],
            [259+93*k+back,1207,292],[281+97*k+back,1317,318],
            [313+118*k+back,1460+58*k,341],[341+93*k,1648,286]
          ];
          const count=s<0?11-j%3:8+j%2,phase=5.31*j;
          const points=path.slice(0,count).map(([x,y,z],i)=>[
            516+s*(x+(5+i*.74)*sin(phase+.83*i)),y+(.6+i)*3.2*cos(j*2.4+i),
            z+6*cos(i*2.9+phase)+5*sin(i*1.6)-k*14]);
          const radius=s>0?1.63:loose?1.21:8.69+3.8*cos(phase);
          curve(points,v=>radius*(.69+.48*sin(v*4))*(1-.97*pow(v,3.4)),
            (x,y,z,u,v)=>[x,y,z,748,673,291+57*k+22*cos(tau*u+v)+14*sin(phase+v*6),
              606+276*v,1,.91+.22*cos(u*tau+.87)+.17*sin(11*v+phase),-2-v],-.93,28,loose?4:7);
        }
      }
      // The brooch and two pearl chains cast their own shallow relief on
      // the side facing the moon. Curves follow the cloth surface in depth.
      // This piece is cast as a single flower, canted to the tangent of
      // the shoulder. Only its short pin and the chains follow the folds.
      const x0=276,y0=1206;
      const [px,py,pz]=pin(x0,y0,66);
      const sx=(pin(x0+39,y0,66)[2]-pin(x0-39,y0,66)[2])/78;
      const sy=(pin(x0,y0+39,66)[2]-pin(x0,y0-39,66)[2])/78;
      const setting=(x,y,z)=>[px+x,py+y,pz+z+sx*x+sy*y];
      gem(px,py,pz-10,13,14,22,teal,.56);
      // A slim scalloped cup. A tangent frame keeps the inlay proud of
      // the gold, including from a three-quarter view.
      grid(48,9,(u,v)=>{
        const a=u*tau,b=(v-.5)*PI,r=cos(b)*(44.7+4.5*cos(8*a));
        return color(...setting(r*sin(a),r*cos(a),5+7*sin(b)),0x385c67,.62,.76+.17*sin(a-.7));
      },true);
      for(let j=0;j<8;j++){
        const a=tau*j/8,sa=sin(a),ca=cos(a);
        function petal(u,v,h=0){
          const b=u*tau,q=sin(PI*v),r=7+45*v;
          const w=12.6*cos(b)*pow(q,.66)+3.5*sin(v*3.5);
          const lift=14+2.2*v+q*(3+sin(b)*5.5)+3.2*cos(PI*v)+h;
          return setting(sa*r+ca*w,ca*r-sa*w,lift);
        }
        grid(9,10,(u,v)=>color(...petal(u,v),j%2?0x8dbfbf:0x72aaaa,.27,
          .53+.49*v+.32*sin(u*tau)-.1*cos(u*2*tau)),true);
        const rim=[];
        for(let i=0;i<13;i++){
          const v=1-abs(1-i/6);
          rim.push(petal(i<6?0:.5,v,1.3));
        }
        curve(rim,1.92,j%2?silver:0xe0b373,.88,17,5);
        gem(...setting(52*sa,52*ca,16),4.9,4.9,4.8,pearl,.52,7);
      }
      gem(...setting(0,0,23),17,17,8,gold,.82);
      gem(...setting(0,0,29),12,12.8,10,edge,.38);
      gem(...setting(-3,-4,38),3,3,2,pearl,.2,6);
      for(let j=0;j<2;j++){
        const pts=[];
        for(let i=0;i<=9;i++){
          const v=i/9;
          pts.push(pin(299+v*221,1242+78*v+(110+54*j)*sin(v*PI*.83),62-8*v));
        }
        curve(pts,2.41,gold,.95,28,6);
        for(let i=1;i<9;i++)gem(...pts[i],3.8,3.7,3.6,j?edge:gold,.78,6);
      }
      const p=[];
      for(let i=0;i<=8;i++){
        const a=pin(280+.05*37*i,1251+i*30,56);
        p.push(a);
        if(i>0)gem(...a,6+i*.9,7+i*.98,7,i%3?pearl:gold,.64,8);
      }
      curve(p,2.65,gold,.87,18,6);
      for(let j=-3;j<=3;j++)curve([p[8],pin(298+2*j,1544,40),pin(312+4*j,1610,36)],v=>2.91-1.9*v,j%2?edge:gold,.52,8,4);
    });
    return function breathe(t,turn){
      head.updateMatrix();pose.value.copy(head.matrix);
      clock.value=t;breeze.value=turn;
    };
  };
})();
