/* 五方仙灵 · One material atlas, one tailored robe and five sets of regalia.
   Both the dialogue portrait and the curved face use the original atlas.
   No canvas copy, second skeleton, or per-frame cloth upload is required. */
(function(){
  'use strict';
  window.BaiyuPortraits='art/immortals.webp';
  const {sin,cos,PI,abs,pow}=Math,tau=2*PI;
  const silk=0xfffbef,sky=0xd0e5e4,gold=0xe5b665,wire=0xffebbb,jade=0x82dfd5,
    flesh=0xe4b598,ink=0x101624,blue=0x19364b;
  function seamstress(T){
    const coords=[],colors=[],trim=[],tri=[],charts=[],color=new T.Color(),signs=[1,-1],distant=[];
    // Each cut keeps its UV even when the hem sways. The material index
    // selects a region of the shared portrait, silk or moon-crane plate.
    function cloth(n,m,paint,map,closed=true,kind=0){
      const stride=closed?n:n+1,first=coords.length/3;
      window.baiyuCoarseGrid(distant,first,n,m,closed,true);
      for(let j=0;j<=m;j++)for(let i=0;i<stride;i++){
        const u=i/n,v=j/m;
        const [x,y,z,arm=0,weight=0]=map(u,v);coords.push(x,y,z);
        const [rgb,strength=1,dyed=0,hair=0]=typeof paint==='function'?paint(u,v):paint;
        color.set(rgb).multiplyScalar(strength);
        colors.push(color.r,color.g,color.b);trim.push(dyed,hair,arm,weight);
        charts.push(u,v,kind);
        if(i<n&&j<m){
          const a=first+j*stride+i,b=i+1===stride?a+1-stride:a+1;
          tri.push(a,b,a+stride,b,b+stride,a+stride);
        }
      }
    }
    function oval(x,y,z,w,h,d,paint,n=12,m=8,kind=0){
      cloth(n,m,paint,(u,v)=>{
        const a=tau*u,b=(v-.5)*PI;
        return [x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b)];
      },true,kind);
    }
    function stroke(points,w,paint,n=13,kind=0){
      const path=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)));
      const frame=path.computeFrenetFrames(n,false),q=new T.Vector3();
      cloth(6,n,paint,(u,v)=>{
        const i=Math.round(n*v),r=typeof w==='number'?w:w(v);
        path.getPointAt(v,q).addScaledVector(frame.normals[i],r*sin(u*tau))
          .addScaledVector(frame.binormals[i],r*cos(u*tau));
        return [q.x,q.y,q.z];
      },true,kind);
    }
    const hair=[ink,.88,0,1],hem=[silk,.81,1],pale=[silk,.91,.54],bright=[wire,1],thread=[gold,1.0];
    const cuts=[[.034,.296,.256,-.072],[.16,.276,.248,-.055],[.47,.213,.19,-.032],
      [.855,.155,.136,-.009],[1.034,.136,.117,-.006],[1.201,.165,.132,.006],
      [1.302,.191,.128,.001],[1.351,.205,.112,-.003],[1.382,.191,.094,-.005],
      [1.409,.148,.076,-.003],[1.431,.095,.069,-.002],[1.446,.061,.054,.003],
      [1.463,.049,.05,.004],[1.48,.048,.052,.006],[1.538,.055,.057,.006]];
    function wrap(a,y,extra=0){
      let j=1;
      while(j<cuts.length-1&&cuts[j][0]<y)j++;
      const l=cuts[j-1],r=cuts[j],h=(y-l[0])/(r[0]-l[0]),g=1-h;
      const p=cuts[Math.max(0,j-2)],q=cuts[Math.min(cuts.length-1,j+1)];
      function curve(d){
        return g*g*((1+2*h)*l[d]+(y-l[0])*(r[d]-p[d])/(r[0]-p[0]))+
          h*h*((1+2*g)*r[d]-(r[0]-y)*(q[d]-l[d])/(q[0]-l[0]));
      }
      const fan=1-T.MathUtils.smoothstep(y,.1,1.07);
      const folds=extra+(.003+.019*fan)*(.67*sin(12*a+1.33*y)+.36*cos(21*a-1.4*y));
      const w=curve(1)+folds,d=curve(2)+folds;
      return [w*sin(a),y+.013*fan**3*cos(8*a+.41),d*cos(a)+curve(3)];
    }
    cloth(72,65,(u,v)=>{
      const k=.79+.16*cos(u*tau*12+v*1.77)+.06*cos(u*tau*23);
      return [silk,k,v<.03?1:.42+.24*sin(v*5.27)];
    },(u,v)=>{
      const a=tau*u;
      return wrap(a,.036+1.502*(1.64*v-.64*v*v));
    },true,1);
    const band=(y,h,p,g=.004)=>cloth(68,2,p,(u,v)=>wrap(tau*u,y+v*h,g));
    band(.054,.012,bright);band(.071,.019,hem);band(.091,.006,thread);
    cloth(68,7,[silk,.58,.88],(u,v)=>wrap(tau*u,.988+.099*v,.021+.003*cos(v*PI*3)),true,8);
    band(.995,.006,bright,.026);band(1.069,.004,thread,.025);
    for(const s of signs){
      // Open overskirt and moving ribbons.
      const skirt=(u,v,lift=0)=>wrap(s*(.633-.58*v+u*2.56),.087+.94*v,.015+lift);
      cloth(32,22,(u,v)=>[silk,.81+.17*sin(31*u-v),.08+.3*v],skirt,false,2);
      for(const [x,w,p] of [[0,.026,hem],[.029,.003,bright],[.04,.005,thread]]){
        cloth(2,23,p,(u,v)=>skirt(x+u*w,v,.004),false);
      }
      cloth(46,2,thread,(u,v)=>skirt(u,.031+.012*sin(8*tau*u)+v*.009,.004),false);
      cloth(12,21,(u,v)=>u<.058||u>.94?bright:pale,(u,v)=>{
        const k=1-v;
        const w=(u-.5)*(.015+.067*(1-k**8));
        return [s*(.119+.296*k+.048*sin(8*v+s*.45)+w*cos(4*v)),1.033-.875*k+.084*k*sin(5*v+s*.53),
          -.08-.41*k+.042*sin(v*7+s)+w*sin(4*v)];
      },false,4);
      // Double cross collar and the piping on the standing neck.
      const collar=(u,v,h=0)=>{
        const a=s*(-.78+1.68*v+.446*(u-.5)+.116*Math.sin(PI*v));
        return wrap(a,1.063+.405*v-.017*u,(s===1?.015:.008)+.003*sin(u*PI)+h);
      };
      cloth(14,31,u=>u<.15?[sky]:hem,collar,false,3);
      for(const x of [.039,.942])cloth(1,31,[gold,.68],(u,v)=>collar(x+.024*u,v,.0013),false);
      const facing=(u,v)=>wrap(s*(-.173+.914*v+(u-.6)*.179),1.256+.204*v+.014*u,.008);
      cloth(6,20,u=>u<.23?[silk,.77,.47]:[silk,.87],facing,false);
      // Shoulders flow into folded sleeves. Hands meet in front of the belt.
      const arm=new T.CatmullRomCurve3([[.113,1.18+s*.022,.216],[.184,1.147+s*.014,.143],
        [.212,1.118,.068],[.216,1.176,.019],[.206,1.293,-.012],[.177,1.348,-.012],[.126,1.363,0]]
        .map(([x,y,z])=>new T.Vector3(s*x,y,z)));
      const first=new T.Vector3(),along=new T.Vector3(),wide=new T.Vector3(),up=new T.Vector3();
      const sleeve=(u,v,h=0)=>{
        const a=tau*u,drape=.304*(1-T.MathUtils.smoothstep(v,.08,.56)),drop=pow(.5-.5*cos(a),1.68);
        arm.getPoint(v,first);arm.getTangent(v,along);
        wide.set(s*(.73+.27*v),0,.667*(1-.59*v));up.crossVectors(wide,along).normalize().multiplyScalar(s);
        wide.crossVectors(along,up).normalize().multiplyScalar(s);
        const fold=1+.076*cos(7*a+1.8*v)+.038*cos(13*a-v*2)+.024*cos(17*a+4*v);
        const round=1-.89*T.MathUtils.smoothstep(v,.714,1);
        const roll=((.07+.0093*sin(PI*v)-.011*(1-T.MathUtils.smoothstep(v,.01,.26)))*fold+h)*round;
        first.addScaledVector(up,roll*cos(a)).addScaledVector(wide,.965*roll*sin(a));
        return [first.x+s*drop*drape*(.158+.08*sin(a)),first.y-drape*drop,
          first.z-drop*drape*(.32+.09*cos(4*a)*sin(PI*v*2)),s,1-T.MathUtils.smoothstep(v,.01,.47)];
      };
      cloth(40,30,(u,v)=>[silk,.91+.094*cos(tau*7*u+v*3)+.056*cos(tau*5*u-v),.08+.28*(1-v)],sleeve,true,5);
      for(const [start,w,p] of [[0,.011,thread],[.024,.114,hem],[.144,.009,bright]]){
        cloth(40,3,p,(u,v)=>sleeve(u,start+w*v,.0032));
      }
      cloth(40,9,(u,v)=>[0x72909a,.43-.19*v,.75],(u,v)=>{
        const q=sleeve(u,0);
        return [q[0]*(1-v)+s*.144*v,q[1]*(1-v)+(1.18+s*.022)*v,q[2]*(1-v)+.147*v,s,1];
      });
      cloth(96,2,[0xd0ad71,.69],(u,v)=>sleeve(u,.081+.026*sin(7*tau*u)+.006*v,.0046));
      // Hanging silk braid and luminous crescent on the sash.
      stroke([[s*.028,1.044,.149],[s*.082,1.014,.124],
        [s*.107,.927,.121],[s*.117,.834+s*.035,.136]],.0024,[0x92643f]);
      for(let i=0;i<5;i++){
        const y=.839+.012*i+s*.035;
        oval(s*(.117-i*.001),y,.135,.005,.006,.005,[i%2?0x95baa9:0xad895d],8,6);
      }
      oval(s*.117,.815+s*.035,.134,.008,.021,.007,[0x73a096,.97],12,9);
      for(let n=0;n<5;n++){
        const h=.792+s*.035,w=(n-2)*.0024;
        stroke([[s*.117,h+.016,.134],[s*.117+w,h-.034,.143],
          [s*.112+w+.008*sin(n+.64),h-.11+.011*cos(n*4),.163]],v=>.0023*(1.-.93*v*v),hem,12,4);
      }
      for(let i=0;i<2;i++){
        const h=1.036+i*.017;
        stroke([[s*.019,h,.156],[s*.053,h-.009,.15],[s*.074,h+.003,.139],
          [s*.049,h-.009,.149],[s*.033,h+.008,.154]],.0019,[0xd0aa6c],15);
      }
    }
    oval(0,1.034,.147,.037,.038,.012,[0x70472a],22,13);
    oval(0,1.034,.151,.031,.032,.012,[0x1f393e],22,13);
    oval(0,1.034,.155,.015,.021,.012,[0x5b9991],18,11);
    for(let j=0;j<2;j++){
      const path=[];
      for(let i=0;i<=16;i++){
        const a=tau*i/16,r=j?.019+.004*cos(a*4):.036+.004*cos(a*8);
        path.push([r*sin(a),1.034+r*cos(a),j?.163:.158]);
      }
      stroke(path,j?.00165:.0027,[0xd5b478],43);
    }
    // The jaw and eyes are supplied by the projected Blender surface.
    for(const s of signs){
      oval(s*.069,1.571,.004,.011,.022,.015,[flesh,.71],16,12,7);
      stroke([[s*.025,1.669,.061],[s*.053,1.649,.078],[s*.079,1.6,.048],
        [s*.079,1.52,.055],[s*.083,1.434,.089],[s*.097,1.307,.156]],v=>.009*(1-v**2)+.0003,hair,18);
      for(let i=0;i<5;i++){
        const k=.0038*i;
        stroke([[s*.016,1.698,.04],[s*(.045+k),1.659,.081-k],[s*(.074+k),1.603,.054-k],
          [s*(.078+k),1.527,.041],[s*(.072+k),1.493,.062+k],[s*(.091+k),1.398+.039*cos(i),.105]],
          v=>(.005-.0007*i)*(1-v*v),[ink,1.12,0,1],16);
      }
      for(let i=0;i<7;i++){
        const k=i*.013;
        stroke([[s*.04,1.64,-.043],[s*(.069-k),1.517,-.066-k],
          [s*(.108-k),1.413,-.089-k],[s*(.086-k),1.24,-.153-k],[s*(.15-k*.9),.732+.154*sin(i*1.71),-.212-k]],
          v=>.033*(1-v**2)*(.54+.56*sin(4*v))+.001,hair,19,6);
      }
    }
    cloth(64,29,(u,v)=>[ink,.86+.29*sin(21*tau*u+v),0,1],(u,v)=>{
      const a=tau*u,front=Math.max(0,cos(a));
      const b=T.MathUtils.lerp(.99+1.19*front**1.68-.084*pow(front,30),PI,v);
      const rib=sin(b)*(1+.019*sin(21*a+3*v)+.01*cos(13*a-4.7*v));
      return [.096*sin(a)*rib,1.589-.151*cos(b),-.008+.128*cos(a)*rib];
    },true,9);
    oval(0,1.71,-.036,.062,.065,.066,hair,24,13,6);
    // A separate tapered beard follows the jaw and falls onto the robe.
    // The atlas row for the elder provides the strand pattern.
    cloth(27,16,[0xc3c9cd],(u,v)=>{
      const x=u*2-1,w=(.048+.003*sin(7*u+v))*(1-.93*v*v);
      return [x*w,1.513-v*(.221+.015*sin(u*24)),.071+.106*v-.039*x*x*(1-v)+.022*sin(PI*v)+.003*sin(14*PI*u+v)];
    },false,10);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('embroidery',new T.Float32BufferAttribute(trim,4));
    g.setAttribute('chart',new T.Float32BufferAttribute(charts,3));
    window.baiyuContact(T,g,'coat',0,4);
    g.setIndex(tri);g.farIndex=new T.Uint16BufferAttribute(distant,1);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }

  const originals=new WeakMap();
  function cutToMeasure(T){
    // The mirror has its own instance matrices and colour rows, but not a
    // second copy of every strand, seam, index and texture.
    if(!originals.has(T)){
      const atlas=typeof Image==='undefined'?null:new T.TextureLoader().load(window.BaiyuPortraits);
      if(atlas){atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=2;}
      originals.set(T,{cloth:seamstress(T),atlas});
    }
    const {cloth,atlas}=originals.get(T),silkSurface=new T.BufferGeometry();
    silkSurface.setIndex(cloth.index);
    for(const key in cloth.attributes)silkSurface.setAttribute(key,cloth.attributes[key]);
    silkSurface.boundingSphere=cloth.boundingSphere;
    return {silkSurface,atlas,coarse:cloth.farIndex};
  }
  window.prepareBaiyuSpirits=T=>{if(!originals.has(T))cutToMeasure(T);};
  window.createBaiyuSpirits=function(T,clock,pooled){
    const {silkSurface,atlas,coarse}=cutToMeasure(T);
    const thread=new T.MeshStandardMaterial({roughness:.53,metalness:.06,side:T.DoubleSide,vertexColors:true});
    const dye=new T.InstancedBufferAttribute(new Float32Array(5*4),4);
    const landmarks=new T.InstancedBufferAttribute(new Float32Array(5*4),4);
    const wrists=[0,1].map(()=>new T.InstancedBufferAttribute(new Float32Array(5*3),3));
    silkSurface.setAttribute('sleeveLeft',wrists[0]);silkSurface.setAttribute('sleeveRight',wrists[1]);
    const swatch=window.baiyuSilkSources(T);
    silkSurface.setAttribute('dye',dye);
    silkSurface.setAttribute('atlasPose',landmarks);
    thread.onBeforeCompile=s=>{
      s.uniforms.moment=clock;
      s.uniforms.motifs={value:swatch.motifs};
      s.uniforms.gallery={value:atlas};s.uniforms.linen={value:swatch.weave};
      s.uniforms.river={value:swatch.silk};s.uniforms.hairInk={value:swatch.side};
      const data='varying float cover;varying vec3 loom;varying vec3 cutPoint;varying vec4 motif;varying vec4 threadDye;\n';
      s.vertexShader=data+'uniform float moment;attribute vec4 contact,embroidery,dye,atlasPose;attribute vec3 chart,sleeveLeft,sleeveRight;\n'+s.vertexShader
        .replace('#include <color_vertex>',[
          '#include <color_vertex>',
          'vColor.rgb*=mix(vec3(1.),dye.rgb,embroidery.x);',
          'loom=chart;cutPoint=position;motif=atlasPose;threadDye=dye;',
          'cover=atlasPose.x<390.?contact.r:atlasPose.x<840.?contact.g:atlasPose.x<1400.?contact.b:contact.a;',
          'if(embroidery.y>.5 && chart.z<.5)loom.z=6.;'
        ].join('\n'))
        .replace('#include <begin_vertex>',[
          '#include <begin_vertex>',
          'float breeze=1.-smoothstep(.05,1.09,position.y);',
          'transformed.x+=breeze*.038*sin(moment*1.4+position.y*3.9);',
          'transformed.z+=breeze*.027*cos(moment*1.08+position.x*4.7);',
          'float broad=step(390.,atlasPose.x)*(1.-step(1750.,atlasPose.x));',
          'float cut=mix(.866,1.,broad+.14*(1.-broad)*smoothstep(1.43,1.55,position.y));',
          'transformed.x*=cut;',
          'vec3 hand=(embroidery.z<0.)?sleeveLeft:sleeveRight;',
          'vec3 cuff=vec3(embroidery.z*.113*cut,1.18+embroidery.z*.022,.216);',
          'transformed.xyz+=embroidery.w*(hand-cuff);',
          'float chest=smoothstep(1.12,1.36,position.y)*(1.-smoothstep(1.36,1.453,position.y));',
          'transformed.z+=.0027*chest*sin(moment*1.47+atlasPose.x*.021)*(1.-embroidery.w);',
          'float floating=step(.5,embroidery.y)*(1.-smoothstep(.94,1.564,position.y));',
          'transformed.x+=floating*.015*sin(1.335*moment+position.y*4.73+position.x*15.);',
          'transformed.z+=floating*.009*cos(1.62*moment-5.74*position.y);',
          'if(chart.z==10. && dye.a<.7)transformed=vec3(0.,1.44,0.);'
        ].join('\n'));
      s.fragmentShader=data+window.baiyuJacquard+`
        uniform sampler2D gallery,linen,river,hairInk;
        vec3 panel(vec2 uv){return texture2D(linen,vec2(uv.x/1536.,1.-uv.y/1024.)).rgb;}
        vec3 sampleSelf(vec2 xy){
          xy.x=clamp(xy.x,motif.x-193.,motif.x+193.);
          return texture2D(gallery,vec2(xy.x/2098.,1.-clamp(xy.y,5.,744.)/749.)).rgb;
        }
      `+s.fragmentShader;
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float kind=floor(loom.z+.5),a=6.283185*loom.x,v=loom.y;
        float y=cutPoint.y;
        vec3 tint=threadDye.rgb;
        float maiden=1.-step(390.,motif.x)+step(1750.,motif.x);
        float chapter=motif.x<390.?2.:(motif.x>1750.?3.:(motif.x<840.?1.:2.));
        vec2 src=motif.xy+vec2(cutPoint.x,1.584-y)*motif.zw*1000.;
        vec3 ink=diffuseColor.rgb;
        if(kind==1.){
          vec2 st=vec2(.5+1.8*cutPoint.x,.51+.48*cos(y*7.+.8*sin(a)));
          vec3 base=mix(tint,vec3(.73,.792,.81),maiden*.69+.068);
          ink=scrollwork(0.,st,base,.16)*(.54+.28*ink.r);
          if(cutPoint.z>.015&&y>1.22){
            vec2 place=vec2(motif.x+clamp(cutPoint.x*1110.,-191.,191.),max(669.-(y-1.318)*1280.,462.+850.*abs(cutPoint.x)));
            vec3 portrait=sampleSelf(place);
            float embroidery=smoothstep(1.258,1.336,y-.023*sin(40.*cutPoint.x))*smoothstep(.015,.051,cutPoint.z)*
              (1.-smoothstep(.092,.131,abs(cutPoint.x)));
            ink=mix(ink,portrait,.94*embroidery);
          }
          vec3 warm=sampleSelf(motif.xy+vec2(61.,53.));
          float jaw=smoothstep(1.388,1.462,y);
          float throat=smoothstep(1.40,1.462,y-.58*abs(cutPoint.x));
          float shadow=(.86-.31*jaw)*(.91+.13*clamp(cutPoint.z/.053,-1.,1.));
          ink=mix(ink,warm*shadow,max(throat,smoothstep(1.418,1.456,y)));
        }else if(kind==2.){
          vec2 uv=vec2(.96*loom.x,.989-.965*v);
          vec3 coat=mix(tint,vec3(.88,.89,.91),.048+.694*maiden);
          ink=scrollwork(chapter,uv,coat,.88)*ink;
          ink*=1.-.38*smoothstep(.73,.99,v);
        }else if(kind==3.){
          float x=111.+79.*loom.x+8.*sin(v*7.);
          vec3 border=sampleSelf(vec2(motif.x+x,733.-129.*v));
          ink=mix(ink,border,.89*smoothstep(.02,.25,loom.x));
        }else if(kind==4.){
          vec3 brocade=panel(vec2(947.+76.*sin(v*3.63)+96.*(loom.x-.5),107.+703.*v));
          ink*=brocade*1.12+.078;
        }else if(kind==5.){
          vec2 uv=vec2(.5+.491*sin(a),.981-.962*v);
          vec3 dye=mix(tint,vec3(.912,.916,.928),.038+.753*maiden);
          ink*=scrollwork(chapter,uv,dye,.92);
          ink*=.83+.15*cos(7.*a+2.*v)+.081*cos(13.*a-5.*v);
          ink*=1.-.153*smoothstep(.408,.796,v)*(1.-smoothstep(.69,.99,v));
        }else if(kind==6.||kind==9.){
          vec2 loc=vec2(.32+.069*cos(a)+.049*sin(4.*v),.62-.224*v);
          vec3 hair=texture2D(hairInk,loc).rgb;
          ink=ink*.311+hair*.971+vec3(.003,.002,.003)*cos(14.*a+v);
          vec3 white=vec3(.54,.62,.74)*(.61+.1*cos(14.*a+v)+hair.r*3.2);
          ink=mix(ink,white,threadDye.a);
          if(kind==9.){
            float height=clamp((y-1.658)/.076,0.,1.);
            float lockSpread=smoothstep(.035,.089,abs(cutPoint.x));
            float h=motif.y-129.-height*(72.-threadDye.a*29.)+lockSpread*(111.-36.*height);
            float x=clamp((src.x-motif.x)*(1.-.49*height*height),-139.,139.);
            vec3 top=sampleSelf(vec2(motif.x+x,max(h+5.*cos(93.*cutPoint.x+.41*height),90.)));
            ink=mix(ink,top,.96*smoothstep(.01,.067,cutPoint.z)*(1.-.79*smoothstep(.71,1.,height)));
          }
        }else if(kind==7.){
          // Skin colours are taken from each character's cheek. The jaw
          // casts a soft, directional contact shadow onto the throat.
          vec3 skin=sampleSelf(motif.xy+vec2(61.,53.));
          float neck=step(1.271,y)*(1.-step(1.542,y));
          float ao=1.-.48*smoothstep(1.386,1.497,y)*neck;
          ink=skin*(.76+.18*clamp(cutPoint.z/.054,-1.,1.))*ao;
        }else if(kind==8.){
          ink=mix(ink,panel(vec2(768.+301.*sin(a),951.-80.*v)),.58);
        }else if(kind==10.){
          ink=sampleSelf(vec2(638.+(loom.x-.5)*(128.-79.*v),458.+188.*v));
          ink*=.927+.126*cos(a*26.+v*4.);
        }
        diffuseColor.rgb=max(vec3(.001),ink);
      `).replace('#include <opaque_fragment>',`
        float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
        float lock=(kind==9.||kind==6.)?1.:0.;
        float fabric=step(.5,kind);
        outgoingLight=outgoingLight*mix(.69,.39,fabric)+diffuseColor.rgb*mix(.24,.56,fabric)+vec3(.11,.171,.214)*rim*(1.-.74*lock);
        outgoingLight*=mix(1.,cover,.73);
        #include <opaque_fragment>
      `);
    };
    thread.customProgramCacheKey=()=>'five-robes-21';
    const body=pooled(silkSurface,thread,5,'五方仙灵 · 锦袍');
    // Each row is [midline, eye line, horizontal scale, vertical scale].
    // A single pair of per-instance landmarks also handles the different
    // proportions of the elder and the two women.
    const faces=[[212,314,1.59,1.66],[641,283,1.68,1.74],[1055,297,1.66,1.724],
      [1469,290,1.68,1.704],[1897,315,1.612,1.675]];
    const robes=[0x65999c,0x385183,0x922b2d,0x468180,0xd695a8].map(n=>new T.Color(n));
    const silver=[0,.89,0,.061,0];
    const field=window.baiyuHeadSurface(T),profile=new T.BufferGeometry();
    profile.setIndex(field.index);
    for(const a of ['position','normal','uv'])profile.setAttribute(a,field.getAttribute(a));
    const eyes=new T.InstancedBufferAttribute(new Float32Array(5*4),4);
    profile.setAttribute('portrait',eyes);
    window.baiyuContact(T,profile,'face',0,4);
    const skin=new T.MeshStandardMaterial({map:atlas,roughness:.72});
    skin.onBeforeCompile=s=>{
      s.uniforms.moment=clock;
      s.vertexShader='attribute vec4 portrait,contact;varying vec2 centre;varying float cover;\n'+s.vertexShader
        .replace('#include <uv_vertex>',[
          '#include <uv_vertex>',
          'centre=portrait.xy;',
          'cover=portrait.x<390.?contact.r:portrait.x<840.?contact.g:portrait.x<1400.?contact.b:contact.a;',
          '#ifdef USE_MAP',
          'vec2 coord=vec2(-position.x, .129-position.y)*portrait.zw*1000.;',
          'float side=smoothstep(-.047,.011,position.z);',
          'coord=mix(coord,vec2(sign(coord.x)*78.,24.),side);',
          'vMapUv=(portrait.xy+coord)/vec2(2098.,749.);vMapUv.y=1.-vMapUv.y;',
          '#endif'
        ].join('\n'))
        .replace('#include <begin_vertex>',[
          '#include <begin_vertex>',
          'float broad=step(390.,portrait.x)*(1.-step(1750.,portrait.x));',
          'transformed.x*=mix(.90,1.064,broad);transformed.z*=mix(.94,1.01,broad);',
          'transformed=vec3(-transformed.x,transformed.y+1.455,-transformed.z);'
        ].join('\n'))
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal.xz*=-1.;');
      s.fragmentShader='uniform float moment;varying vec2 centre;varying float cover;\n'+s.fragmentShader
        .replace('#include <map_fragment>',`
          vec2 page=vec2(2098.,749.),pixel=vec2(vMapUv.x,1.-vMapUv.y)*page;
          vec2 face=pixel-centre;
          float dx=abs(face.x)-52.,dy=face.y+.085*dx+.004*dx*dx;
          float phase=mod(moment+centre.x*.0035,4.87)-2.31;
          float closed=1.-smoothstep(.02,.135,abs(phase));
          float eye=1.-smoothstep(.67,1.,length(vec2(dx/35.,dy/18.)));
          vec2 look=pixel+eye*vec2(1.144*sin(moment*1.51),.55*cos(moment*1.07)-1.74*closed);
          vec3 paint=texture2D(map,vec2(look.x/page.x,1.-look.y/page.y)).rgb;
          if(eye>.001){
            vec3 lid=texture2D(map,vec2(vMapUv.x,1.-(centre.y+24.+.31*dy)/page.y)).rgb;
            float lash=1.-smoothstep(.67,2.2,abs(dy-4.+.002*dx*dx));
            paint=mix(paint,lid*(.74+.085*dy*.05)*(1.-.93*lash),closed*eye);
          }
          diffuseColor.rgb*=paint;
        `).replace('#include <opaque_fragment>',
        'outgoingLight=(outgoingLight*.49+diffuseColor.rgb*.54)*mix(1.,cover,.56);\n#include <opaque_fragment>');
    };
    const portrait=pooled(profile,skin,5,'五方仙灵 · 面容');
    function add(id,matrix,near){
      const i=body.count++,t=robes[id];
      body.setMatrixAt(i,matrix);
      dye.setXYZW(i,t.r,t.g,t.b,silver[id]);dye.needsUpdate=true;
      const f=faces[id];
      landmarks.setXYZW(i,f[0],f[1],f[2],f[3]);landmarks.needsUpdate=true;
      const reach=window.baiyuSleeves[id];
      for(let j=0;j<2;j++){
        const r=reach[j],w=wrists[j];w.setXYZ(i,r[0]*.001,r[1]*.001,r[2]*.001);w.needsUpdate=true;
      }
      if(near){
        const k=portrait.count++,q=faces[id];
        portrait.setMatrixAt(k,matrix);
        eyes.setXYZW(k,q[0],q[1],q[2],q[3]);eyes.needsUpdate=true;
      }
    }
    const detailed=silkSurface.index;
    function detail(near){
      silkSurface.setIndex(near?detailed:coarse);profile.setIndex(near?field.index:field.farIndex);
    }
    return {body,portrait,add,detail};
  };
})();
