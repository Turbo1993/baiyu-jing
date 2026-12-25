/* 羊脂白玉 · two depths of silky inclusions, wrapped transmission and wax polish. */
(function(){
  'use strict';

  // Stack 64 horizontal slices in an 8x8 atlas so the same lamp field works in
  // WebGL 1 and 2. RGB stores the irradiance-weighted direction, A the energy.
  function lampAtlas(T,lamps){
    const width=96,height=160,cols=8,depth=64;
    const total=width*height*depth*4,field=new Float32Array(total);
    let used=0;
    for(const [x,y,z,power] of lamps){
      const x0=(x+24)*2,y0=(y-3)*2,z0=(z+25)*2;
      if(x0<-9||x0>=width+9||z0<-9||z0>=height+9)continue;
      used++;
      for(let h=Math.max(0,Math.ceil(y0-9));h<=Math.min(depth-1,y0+9);h++)
      for(let j=Math.max(0,Math.ceil(z0-9));j<=Math.min(height-1,z0+9);j++)
      for(let i=Math.max(0,Math.ceil(x0-9));i<=Math.min(width-1,x0+9);i++){
        const dx=x0-i,dy=y0-h,dz=z0-j,r=dx*dx+dy*dy+dz*dz;
        if(r>=81)continue;
        const energy=power*power*(1-r/81)**2/(.64+.25*r);
        const index=((Math.floor(h/cols)*height+j)*width*cols+(h%cols)*width+i)*4;
        const w=energy/Math.sqrt(.16+r);
        field[index]+=dx*w;field[index+1]+=dy*w;field[index+2]+=dz*w;field[index+3]+=energy;
      }
    }
    const pixels=new Uint8Array(total);
    for(let i=0;i<total;i+=4){
      const power=field[i+3],f=127/Math.max(.0001,power);
      for(let j=0;j<3;j++)pixels[i+j]=Math.round(128+f*field[i+j]);
      pixels[i+3]=Math.round(255*Math.sqrt(Math.min(1,power/2.5)));
    }
    const map=new T.DataTexture(pixels,width*cols,height*cols,T.RGBAFormat);
    map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
    return {map,used};
  }

  // Diffuse bounce from the actual silk screens and the solid angle cut
  // out of the sky by the projecting eaves. Bake once before instance culling.
  // R is the flux, GB its horizontal first moment, A the overhead shelter.
  function courtField(T,world){
    const w=192,d=208,h=64,tiles=8;
    const bytes=new Uint8Array(w*d*h*4);
    const sat=x=>Math.max(0,Math.min(1,x));
    const soft=t=>{t=sat(t);return t*t*(3-2*t);};
    const addr=(x,y,z)=>4*(x+96+(y%tiles)*w+(z+118+(y>>3)*d)*w*tiles);
    for(const [cx,cy,cz,a,b,curve] of world.eaveShelters){
      const depth=Math.min(10,1.18*b+1.4);
      for(let z=Math.max(-118,Math.floor(cz-b-2));z<=Math.min(89,cz+b+2);z++)
      for(let x=Math.max(-96,Math.floor(cx-a-2));x<=Math.min(95,cx+a+2);x++){
        const dx=Math.abs(x-cx)/a,dz=Math.abs(z-cz)/b;
        const lip=(1-Math.max(dx,dz)*(1-curve)-Math.sqrt(dx*dx+dz*dz)*curve)*Math.min(a,b);
        const roof=cy+.25+Math.pow(Math.min(dx,dz,1),5)*.92;
        for(let j=Math.max(0,Math.floor(roof-5-depth));j<=Math.min(h-1,roof-4);j++){
          const gap=roof-(5+j);
          const solidAngle=soft((gap+.82)/1.34)*(1-soft((gap-.3)/depth))*soft(.52+lip/(2.3+.58*gap));
          const k=addr(x,j,z)+3;
          bytes[k]=Math.max(bytes[k],Math.round(255*solidAngle));
        }
      }
    }
    const matrix=new T.Matrix4();
    let count=0;
    world.scene.traverse(o=>{
      const gain=o.material?.userData.lightSpread;
      if(!o.isInstancedMesh||!gain)return;
      o.updateWorldMatrix(true,false);
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld);
        const e=matrix.elements,cx=e[12],cy=e[13],cz=e[14];
        const span=Math.hypot(e[0],e[2]),tall=Math.abs(e[5]);
        if(span<.06||tall<.06)continue;
        count++;
        const ux=e[0]/span,uz=e[2]/span,r=4.8+span*.5;
        const power=gain*Math.min(1,span*tall*.69)*(.86+.14*Math.sin(1.52*cx+2.72*cy+.53*cz));
        for(let z=Math.max(-118,Math.ceil(cz-r));z<=Math.min(89,cz+r);z++)
        for(let x=Math.max(-96,Math.ceil(cx-r));x<=Math.min(95,cx+r);x++){
          const dx=cx-x,dz=cz-z,u=dx*ux+dz*uz,v=dz*ux-dx*uz;
          const along=u-Math.max(-span*.38,Math.min(span*.38,u));
          const radial=v*v+.98*along*along;
          if(radial>=23)continue;
          for(let j=Math.max(0,Math.ceil(cy-9.8-tall*.5));j<=Math.min(h-1,cy-.2+tall*.5);j++){
            const dy=Math.max(0,Math.abs(cy-5-j)-tall*.39);
            const dist=radial+1.48*dy*dy;
            if(dist>=23)continue;
            const k=addr(x,j,z);
            const flux=power*(1-dist/23)**2/(1+dist*.68);
            const inv=1/Math.sqrt(.53+dist);
            // Signed moments use the same flux units as R, with a zero of
            // exactly zero in empty texels to keep the field linearly filterable.
            const mx=(along*ux-v*uz)*inv,mz=(v*ux+along*uz)*inv;
            bytes[k]=Math.min(255,bytes[k]+Math.round(115*flux));
            bytes[k+1]=Math.min(255,bytes[k+1]+Math.round(57.5*flux*(1+mx)));
            bytes[k+2]=Math.min(255,bytes[k+2]+Math.round(57.5*flux*(1+mz)));
          }
        }
      }
    });
    const map=new T.DataTexture(bytes,w*tiles,d*tiles,T.RGBAFormat);
    map.name='檐影与窗光';map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
    return {map,count};
  }

  // A small periodic material field. R is a cloudy band, G carries finer
  // twisted strands, B holds flecks below the surface and A is polish.
  // These four channels use the same warp so their fine detail follows
  // the veins rather than sitting on top like screen grain.
  function nephriteGrain(T){
    const n=512,data=new Uint8Array(n*n*4),grid=new Float32Array(256*256);
    let seed=17547;
    for(let i=0;i<grid.length;i++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      grid[i]=seed/4294967296;
    }
    function grain(x,y,w,h,k){
      x*=w;y*=h;
      const a=Math.floor(x),b=Math.floor(y);
      let u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v);
      const i=(a&(w-1)),j=(a+1)&(w-1),f=((b&(h-1))<<8)+k,g=(((b+1)&(h-1))<<8)+k;
      const p=grid[(f+i)&65535],q=grid[(g+i)&65535];
      return (1-v)*(p+u*(grid[(f+j)&65535]-p))+v*(q+u*(grid[(g+j)&65535]-q));
    }
    const byte=x=>Math.round(Math.max(0,Math.min(1,x))*255);
    for(let y=0,j=0;y<n;y++)for(let x=0;x<n;x++,j+=4){
      const u=x/n,v=y/n;
      const w=grain(u,v,4,4,31)-.5,s=grain(u,v,8,8,700)-.5;
      const a=u+.13*w+.027*s,b=v+.087*w-.023*s+.008*(grain(u,v,16,32,771)-.5);
      const haze=grain(a,b,4,16,513),milk=grain(a,b,8,32,1653);
      const jet=grain(a,b+.008*milk,16,128,363),silk=grain(a,b,32,256,799);
      const fleck=grain(u,v,128,128,98),pore=grain(u,v,256,256,1483);
      const reed=grain(a+.016*w,b+.007*milk,8,64,411);
      const thread=Math.exp(-Math.pow((reed-.49)*22,2))*Math.max(0,2*milk-.35);
      data[j]=byte(.66*haze+.34*milk);
      data[j+1]=byte(.45*jet+.28*silk+.17*milk+.22*thread);
      data[j+2]=byte((.53*fleck+.27*pore+.2*milk-.55)*3);
      data[j+3]=byte(.26*silk+.36*fleck+.38*pore);
    }
    const map=new T.DataTexture(data,n,n);
    map.name='白玉 · 絮脉';
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    map.generateMipmaps=true;map.needsUpdate=true;
    return map;
  }

  window.createNephrite=function(T,world,atmosphere){
    const unique=new Set(),fittings=new Set(),sky=atmosphere.skyUniforms;
    const lamps=lampAtlas(T,world.jadeLamps||[]);
    const courts=courtField(T,world);
    sky.jadeLamps={value:lamps.map};
    const shared={
      jBell:world.bell?.wave||{value:new T.Vector4(0,0,0,-1)},
      jSilk:{value:nephriteGrain(T)},
      jCourt:{value:courts.map},
      jFast:{get value(){return world.quality===0?1:0;}},
      jTime:atmosphere.cloudUniforms.uTime,
      jNight:sky.uNight,jCloud:sky.uGrain,jSky:sky.uPanorama,jMoon:sky.keyDirection||sky.uMoon,jLamps:{value:lamps.map}
    };
    const vary=`
      varying vec3 vJade;
      varying float vSpan;
      varying vec2 vTileUV;
      uniform float jCut,jGlaze;
      #if defined(USE_INSTANCING)
        varying vec4 vMargins;
        varying vec3 vAcross;
      #endif
    `;
    const added=vary+`
      uniform sampler2D jCloud,jSky,jLamps,jSilk,jCourt;
      uniform vec2 jGrid;
      uniform float jDensity,jNight,jFloor,jBarrel,jTime,jFast;
      uniform vec3 jMoon;
      uniform vec4 jBell;
      // As the bell sounds, a grazing light travels along the actual
      // stone and metalwork. The room behind the silk stays warm longer.
      vec3 bellReturn(vec3 face,vec3 tint,float trim){
        if(jBell.w<0.)return vec3(0.);
        vec3 toBell=jBell.xyz-vJade;
        float span=length(toBell.xz);
        float age=jBell.w-.048*span-.52*(1.-exp(-.29*span));
        if(age<-.16||age>4.6)return vec3(0.);
        float direct=max(0.,dot(face,toBell)/max(.02,length(toBell)));
        float corona=smoothstep(-.16,.05,age)*(1.-smoothstep(.08,.83,age));
        float amber=smoothstep(.04,.49,age)*(1.-smoothstep(.62,4.6,age));
        float nearBell=1./(1.+.057*dot(toBell,toBell));
        float beam=corona*(.094+.31*trim+nearBell*.88)+amber*(.05+.21*trim+nearBell*.42);
        return vec3(1.,.532,.163)*tint*beam*(.33+direct+.48*trim);
      }
      vec4 courtSlice(vec2 xz,float layer){
        return texture2D(jCourt,(xz+vec2(mod(layer,8.),floor(layer/8.)))*.125);
      }
      vec4 courtAt(vec3 p){
        vec3 uv=p+vec3(96.,-5.,118.);
        vec3 margin=min(uv,vec3(191.,63.,207.)-uv);
        float edgeDist=min(margin.x,min(margin.y,margin.z));
        if(edgeDist<=0.)return vec4(0.);
        float h=floor(uv.y);
        vec2 xz=(uv.xz+.5)/vec2(192.,208.);
        vec4 tap=mix(courtSlice(xz,h),courtSlice(xz,h+1.),uv.y-h);
        return vec4(tap.r,2.*tap.gb-tap.rr,tap.a)*smoothstep(0.,1.6,edgeDist);
      }
      vec3 reflectedPaper(vec4 field,vec3 n,vec3 r){
        float diffuse=max(0.,.47*field.r+.79*dot(n.xz,field.gb));
        float facing=clamp(dot(r.xz,field.gb)/max(field.r,.016),0.,1.);
        float spark=pow(facing,8.)*field.r;
        return (vec3(1.,.56,.227)*diffuse+vec3(1.,.81,.52)*spark*1.58)*
          (.32+2.04*jNight)*(.69+.48*field.a);
      }
      vec3 skyGleam(vec3 v){
        float az=atan(v.x,-v.z)/3.14159265+.51;
        float alt=.47+asin(clamp(v.y,-1.,1.))*.82;
        vec3 reflected=texture2D(jSky,vec2(1.-abs(mod(az,2.)-1.),clamp(alt,.125,.94)),3.3).rgb;
        reflected*=mix(vec3(.96,.98,1.),vec3(.32,.42,.59),jNight);
        float lunar=dot(v,jMoon);
        return reflected+vec3(.88,.98,1.)*(.5*smoothstep(.85,.998,lunar)+1.45*smoothstep(.976,1.,lunar));
      }
      vec4 lampSample(vec2 p,float h){
        vec2 tile=vec2(mod(h,8.),floor(h/8.));
        return texture2D(jLamps,(tile+p)*.125);
      }
      vec4 lampField(vec3 pos){
        vec3 uv=(pos+vec3(24.,-3.,25.))*2.;
        vec3 edgeDist=min(uv,vec3(95.,63.,159.)-uv);
        float border=min(edgeDist.x,min(edgeDist.y,edgeDist.z));
        if(border<=0.)return vec4(0.);
        vec2 xz=(uv.xz+.5)/vec2(96.,160.);
        float h=floor(uv.y);
        vec4 l=mix(lampSample(xz,h),lampSample(xz,h+1.),uv.y-h);
        return vec4((l.xyz*255.-128.)/127.,l.w*l.w*2.5*smoothstep(0.,3.,border));
      }
      vec2 rockPlane(vec3 p){
        return vec2(dot(p,vec3(.91,.36,.28)),dot(p,vec3(-.24,1.,.79)));
      }
      // Light caught by the rolled edge of a moulding. The broad lobe comes
      // from the cloud deck and the narrow one from the moonlit window line.
      float gallery(vec3 r,float width){
        float elevation=r.y-.132+.066*r.x;
        float line=exp(-elevation*elevation*width);
        return line*(.58+.42*r.z*r.z)+.57*exp(-18.*(r.y+.29)*(r.y+.29));
      }
      // The three banks of silk windows on the hall, in world space. Trace
      // a reflected ray to the appropriate reveal and convolve the mullions
      // over the polish cone. The reflected pattern moves with the observer.
      vec3 silkenWindows(vec3 p,vec3 r,float cone){
        vec3 q=p-vec3(0.,0.,-4.);
        float side=sign(q.z);
        float height=q.y;
        float dz=-r.z*side;
        if(dz<.065||height>38.||abs(q.x)>25.||abs(q.z)>34.)return vec3(0.);
        vec4 bay=height<19.4 ? vec4(4.39,14.33,3.53,2.90) :
          (height<28. ? vec4(3.60,25.01,3.956,1.93) : vec4(2.58,32.71,2.622,1.51));
        float t=(abs(q.z)-bay.x)/dz;
        if(t<=0.||t>32.)return vec3(0.);
        vec2 hit=q.xy+t*r.xy;
        float blur=min(2.,.034+t*cone);
        float extent=height<19.4 ? 12.24 : bay.z*2.46;
        vec2 dist=vec2(abs(hit.x)-extent,abs(hit.y-bay.y)-bay.w);
        float mask=1.-smoothstep(-blur,blur,max(dist.x,dist.y));
        if(height<19.4)mask*=smoothstep(1.95-blur,1.95+blur,abs(hit.x));
        vec2 grid=abs(fract(vec2(hit.x/bay.z,(hit.y-bay.y)/bay.w*1.5)+.5)-.5);
        float bars=1.-smoothstep(.35-.12*blur,.48+.12*blur,grid.x);
        float fret=smoothstep(.0,.075+.175*blur,grid.x)*smoothstep(.0,.13+.28*blur,grid.y);
        float linen=mix((.16+.84*bars)*(.48+.52*fret),.69,smoothstep(.11,1.2,blur));
        return vec3(1.,.76,.43)*linen*mask*(.36+.96*jNight)/(1.+.054*t);
      }
    `;
    // An area of bright sky on the front of the hall. Estimate the size of
    // the penumbra from the gap to nearby blockers. A petal against its
    // backing stays sharp while a column well below an eave gets soft light.
    const porch=`
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
      float skyAperture(sampler2D field,vec4 projected,vec2 size,float bias,out float trans){
        vec3 p=projected.xyz/projected.w;
        trans=0.;
        float bound=max(abs(p.x-.5),abs(p.y-.5));
        if(bound>=.50||p.z<.0||p.z>=1.)return 1.;
        float w=1.-smoothstep(.42,.50,bound);
        float depth=p.z+bias;
        vec2 texel=1./size;
        float centre=unpackRGBAToDepth(texture2D(field,p.xy));
        float behind=max(0.,(p.z-centre)*174.);
        trans=w*smoothstep(.016,.059,behind)*(1.-smoothstep(.055,.38,behind));
        if(jFast>.5){
          // The diffuse porch shadow is already band-limited at this scale.
          // Include the centre and two diagonal taps for separated overhangs.
          vec2 stepUV=texel*vec2(1.12,.72);
          vec3 z=vec3(centre,unpackRGBAToDepth(texture2D(field,p.xy+stepUV)),
            unpackRGBAToDepth(texture2D(field,p.xy-stepUV)));
          return mix(1.,dot(smoothstep(vec3(-.00018),vec3(.00022),z-depth),vec3(.46,.27,.27)),w);
        }
        vec2 delta=texel*2.8;
        vec4 gaps=depth-vec4(
          unpackRGBAToDepth(texture2D(field,p.xy+delta)),
          unpackRGBAToDepth(texture2D(field,p.xy-delta)),
          unpackRGBAToDepth(texture2D(field,p.xy+vec2(delta.x,-delta.y))),
          unpackRGBAToDepth(texture2D(field,p.xy+vec2(-delta.x,delta.y))));
        gaps=clamp(gaps*174.,0.,8.);
        float span=dot(gaps,vec4(.25));
        float radius=.88+min(4.,span*.85);
        float sum=0.;
        vec2 axis=vec2(.46,.13);
        for(int tap=0;tap<9;tap++){
          vec2 uv=p.xy+texel*axis*radius;
          float z=unpackRGBAToDepth(texture2D(field,uv));
          sum+=smoothstep(-.000095,.000114,z-depth+.000045*radius);
          axis=mat2(-.73737,.67549,-.67549,-.73737)*axis*1.103;
        }
        return mix(1.,sum/9.,w);
      }
      #endif
    `;
    const directional=T.ShaderChunk.lights_fragment_begin.replace(
      /directLight\.color \*= [^;]*getShadow\( directionalShadowMap[^;]*;/,
      `
        #if UNROLLED_LOOP_INDEX == 1
          if(receiveShadow){
            jAperture=skyAperture(directionalShadowMap[ i ],vDirectionalShadowCoord[ i ],
              directionalLightShadow.shadowMapSize,directionalLightShadow.shadowBias,jTransmission);
            directLight.color*=.14+.86*jAperture;
          }
        #else
          jDirect=receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize,
            directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.;
          directLight.color*=jDirect;
        #endif
      `);
    // Round the shading normals of square-cut stone before physical lighting.
    // The rim is measured in scene units even for a long, thin lintel.
    const finish=`
      float jadeEdge=0.;
      float nearFinish=1.-smoothstep(9.,29.-12.*jFast,length(vViewPosition));
      #ifdef USE_INSTANCING
        if(vMargins.z>0.&&nearFinish>0.){
          vec2 border=vMargins.zw-abs(vMargins.xy);
          float radius=clamp(.128*vSpan,.004,.039);
          vec2 curve=(1.-smoothstep(vec2(0.),vec2(radius),border))*nearFinish;
          vec2 slope=sign(vMargins.xy)*curve;
          jadeEdge=max(curve.x,curve.y);
          normal=normalize(normal+.86*(vAcross*slope.x+cross(normal,vAcross)*slope.y));
        }
      #endif
      vec4 silk=vec4(.5,.5,.2,.5);
      float enamel=0.,resolvedRib=1.;
      if(jGlaze>0.){
        // Resolve the barrel and the rolled lower edge of each course in
        // its UV frame, even where the eaves turn sharply up at a corner.
        vec2 cells=vTileUV*jGrid;
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec2 a=dFdx(cells),b=dFdy(cells);
        vec2 footprint=abs(a)+abs(b);
        vec2 mask=(1.-smoothstep(vec2(.10),vec2(.48),footprint))*nearFinish;
        float orient=sign(a.x*b.y-b.x*a.y);
        vec3 u=dx*b.y-dy*a.y;
        vec3 v=dy*a.x-dx*b.x;
        u*=orient*inversesqrt(max(1e-14,dot(u,u)));
        v*=orient*inversesqrt(max(1e-14,dot(v,v)));
        vec2 phase=fract(cells+vec2(jGrid.x==1. ? .5 : .64,.5))-.5;
        float roll=phase.x*5.1*exp(-15.2*phase.x*phase.x)*mask.x;
        roll-=.145*sin(6.283185*phase.x)*mask.x;
        float seam=(1.-smoothstep(.012,.09+footprint.y,abs(phase.y)))*mask.y;
        normal=normalize(normal+(u*roll-v*(.24*seam))*(1.-.79*jBarrel));
        resolvedRib=1.-smoothstep(.065,.36,footprint.x);
        enamel=mask.x*(.68+.32*cos(6.2831853*phase.x));
        float pool=texture2D(jSilk,rockPlane(vJade)*.62).r-.5;
        diffuseColor.rgb*=1.-.25*seam+mask.x*(.23*pool-.08);
        roughnessFactor=mix(roughnessFactor,.184+.066*seam+.09*pool,mask.x);
        roughnessFactor+=jBarrel*.192*(1.-resolvedRib);
      }else if(nearFinish>0.){
        silk=texture2D(jSilk,rockPlane(vJade)*vec2(.51,.56));
        // Minute polishing undulations disturb the reflected light alone.
        // Keep the scale constant in object space as the camera moves.
        vec3 grainDir=(vec3(silk.a,silk.g,silk.r)-.5)*vec3(.027,.021,.035);
        vec3 tooth=mat3(viewMatrix)*grainDir;
        normal=normalize(normal+nearFinish*(tooth-normal*dot(normal,tooth))*(1.-.88*jFloor));
        roughnessFactor*=1.+nearFinish*(.34*(silk.a-.5)-.145-.19*jadeEdge);
      }
    `;
    const body=`
      vec3 jN=inverseTransformDirection(normal,viewMatrix);
      vec3 jV=normalize(cameraPosition-vJade);
      float jNV=clamp(dot(jN,jV),0.,1.);
      float edge=pow(1.-jNV,2.8);
      float distanceJ=length(cameraPosition-vJade);
      float closeUp=1.-smoothstep(8.,40.,distanceJ);
      float bodyWeight=smoothstep(.47,.98,jDensity);
      float thin=exp(-2.65*vSpan);
      vec3 refraction=refract(-jV,jN,.625);
      vec2 outer=rockPlane(vJade);
      vec2 deep=rockPlane(vJade+refraction*min(.088,vSpan*.52));
      vec3 warp=texture2D(jCloud,outer*.012).rgb;
      vec2 swirled=deep+.31*(warp.rg-.5);
      vec3 core=texture2D(jCloud,swirled*vec2(.019,.052)).rgb;
      vec3 husk=texture2D(jCloud,vec2(outer.x-.36*outer.y,outer.y)*vec2(.046,.113)+.015*core.rg).rgb;
      float mineral=clamp(.32*warp.r+.46*core.g+.22*husk.r,0.,1.);
      float vein=1.-smoothstep(.004,.057,abs(.535-(.72*core.r+.22*warp.g+.06*husk.b)));
      float fibres=0.,cloudlet=0.,floss=0.;
      if(distanceJ<18.-11.*jFast&&jGlaze==0.){
        // The second, embedded layer slides beneath the polished surface.
        vec4 thread=texture2D(jSilk,vec2(.42*deep.x-.085*deep.y,.35*deep.y)+.13*core.gr);
        float detail=1.-smoothstep(5.,18.,distanceJ);
        vec2 backPlane=vec2(dot(vJade,vec3(.09,.31,.57)),dot(vJade,vec3(.34,-.52,.16)));
        vec4 strand=texture2D(jSilk,backPlane+.025*refraction.xz+.061*thread.rg);
        fibres=(.49*(silk.g-.46)+.31*(thread.g-.46)+.17*(strand.b-.2))*detail;
        cloudlet=(.32*silk.r+.49*thread.r+.19*strand.r-.5)*detail;
        floss=detail*smoothstep(.58,.82,.6*strand.g+.4*silk.g)*(.48+.52*thread.r);
      }
      float rich=smoothstep(.18,.82,mineral+fibres*.157+cloudlet*.39);
      float weight=jDensity*(.19+.70*closeUp);
      vec3 milk=mix(vec3(.49,.738,.695),vec3(1.28,1.151,.972),rich);
      milk+=vec3(.13,.117,.102)*vein+vec3(.51,.43,.35)*fibres+vec3(.245,.215,.165)*floss;
      vec3 cream=vec3(1.233,1.043,.885);
      vec3 baseStone=mix(vec3(1.),cream,bodyWeight*(.76+.14*jNight));
      outgoingLight*=mix(1.,.84,bodyWeight*closeUp)*baseStone*mix(vec3(1.),milk,weight);
      vec3 albedoJ=sqrt(max(vec3(0.),diffuseColor.rgb));
      vec4 court=courtAt(vJade+jN*.19);
      float shelter=court.a*(1.-.83*jGlaze);
      float keyAccess=.16+.84*jDirect;
      float back=pow(max(0.,dot(-jN,jMoon)),1.5);
      float forward=pow(max(0.,dot(-jV,jMoon)),4.);
      vec3 wax=mix(vec3(.62,.87,.78),vec3(1.,.934,.78),rich);
      float wrap=(.033+.083*thin+.064*back+.14*forward)*(.39+.81*mineral);
      float radial=pow(max(0.,dot(-jV,normalize(jMoon-jN*.4))),7.);
      wrap+=radial*(.12+.19*thin)*(.53+vein*.35);
      wrap*=mix(1.,.44+.56*keyAccess,shelter);
      wrap+=jadeEdge*(.048+.21*back+.095*thin)*(.87+fibres);
      // Oblique fibres are visible beneath a smoother surface film.
      float polish=mix(.041,.095,smoothstep(.15,.76,husk.g));
      vec3 jR=reflect(-jV,jN);
      vec3 mirror=skyGleam(jR);
      outgoingLight+=jDensity*(albedoJ*wax*wrap+mirror*(polish+.31*edge)+
        vec3(.68,1.,.91)*edge*(.09+.15*back+.154*thin));
      // Only the diffuse centre cools in the shade. Thin edges and reflections
      // continue to pick up the lanterns below the roofline.
      float recess=(1.-jAperture)*(.41+.59*closeUp);
      vec3 silkLight=vec3(0.);
      if(nearFinish>0.){
        silkLight=silkenWindows(vJade,jR,.026+.32*roughnessFactor*roughnessFactor)*nearFinish;
      }
      outgoingLight*=mix(vec3(1.),vec3(.68,.777,.864),recess*(.58+.42*bodyWeight));
      outgoingLight+=vec3(.96,.92,.77)*albedoJ*jTransmission*nearFinish*(.061+.105*thin);
      // Moonlit celadon reflects a pale cloud bank towards the curved lip.
      // The ribs retain their own colour, normal maps and individual shadows.
      if(jGlaze>0.){
        float lip=1.-smoothstep(.0,.74,vTileUV.y);
        float facing=clamp(.55+.45*dot(jN,jMoon),.06,1.);
        float luster=pow(clamp(dot(jR,jMoon),0.,1.),6.);
        float glazeLight=(.11+1.21*lip+.32*facing+.63*luster)*(.46+.54*keyAccess);
        vec3 celadon=albedoJ*vec3(.52,1.04,.99)+vec3(.051,.126,.126);
        outgoingLight+=celadon*glazeLight*(.135+.75*jNight)*jGlaze;
        // Broad, pearl-white reflection where the rolled tiles turn to sky.
        float horizon=gallery(jR,65.)*lip*(.39+.61*resolvedRib);
        outgoingLight+=vec3(.63,1.,.94)*(.19+.51*keyAccess)*horizon*jGlaze*jNight;
        outgoingLight+=vec3(.45,1.,.984)*lip*lip*(.15+.45*edge)*jNight*jGlaze*(.53+.47*keyAccess);
        float reflectedBank=gallery(jR,230.);
        vec3 glass=mirror*(.21+.68*edge)+vec3(.70,.97,1.)*(.59*reflectedBank);
        glass+=vec3(1.,.93,.73)*pow(max(0.,dot(jR,vec3(.44,.38,.813))),44.)*.73;
        glass+=vec3(.76,.95,1.)*pow(max(0.,dot(jR,jMoon)),78.)*1.69*keyAccess;
        glass+=silkLight*vec3(.81,.96,1.)*(.25+.92*edge);
        outgoingLight*=1.-.178*nearFinish*jGlaze;
        outgoingLight+=jGlaze*enamel*mix(vec3(.114,.179,.185),glass,resolvedRib)*(1.-.48*recess);
      }else{
        // The court bounces warm light into tall columns and carved brackets.
        // Keep that bounce off the already polished paving and the mountains.
        float upright=1.-.78*max(jN.y,0.);
        float high=smoothstep(10.,23.,vJade.y);
        float relief=.38+.44*thin+.22*edge+.20*mineral;
        vec3 moonFill=mix(vec3(.63,.79,.91),vec3(1.,.946,.823),bodyWeight);
        outgoingLight+=jNight*albedoJ*moonFill*relief*(.061+.22*high)*upright*(.57+.43*jAperture);
        // Keep the warm centre but let a cool reflected light rake across
        // ridges, in particular on the shaded side below the projecting eave.
        float rake=clamp(dot(jN,vec3(-.68,.72,.136)),-1.,1.);
        float sheen=(.058+.16*edge+.21*jadeEdge)*(.77+.48*silk.a);
        float broad=gallery(jR,52.);
        float purl=pow(max(0.,dot(jR,vec3(.536,.615,.578))),57.);
        float line=gallery(jR,238.);
        vec3 glint=mirror*sheen+vec3(.79,.93,1.)*broad*(.068+.194*edge);
        glint+=vec3(1.,.957,.856)*(.224*line*line+.89*purl)*(.32+.68*jAperture);
        glint+=vec3(1.,.963,.912)*silkLight*(.245+.78*edge);
        glint+=vec3(.66,.93,1.)*jTransmission*(.098+.28*edge);
        float sculpt=nearFinish*bodyWeight*(.35+.65*upright);
        outgoingLight*=1.+sculpt*(-.156+.245*rake);
        outgoingLight+=sculpt*(glint+vec3(.86,1.,.96)*(.17*max(.0,rake)+.064*thin*back));
        // Broad warm irradiance from the two recessed window walls, with
        // an open central bay. Keep the engraved shafts lit on their returns.
        if(nearFinish>0.&&abs(vJade.x)<16.&&abs(vJade.z+4.)<13.){
          float lower=1.-smoothstep(17.5,20.,vJade.y);
          float wall=abs(vJade.z+4.)-mix(3.6,4.39,lower);
          float side=sign(vJade.z+4.);
          float height=mix(25.,14.35,lower);
          float xGap=max(0.,abs(vJade.x)-mix(9.67,12.25,lower))+lower*max(0.,2.05-abs(vJade.x));
          float yGap=max(0.,abs(vJade.y-height)-mix(1.92,2.88,lower));
          float coverage=1./(1.+wall*wall*.69+xGap*xGap*1.48+yGap*yGap*1.18);
          float toward=clamp(.36-.59*side*jN.z*sign(wall),.04,1.);
          vec3 lightWash=vec3(1.,.659,.302)*toward*coverage*(.086+.448*jNight);
          outgoingLight+=albedoJ*lightWash*nearFinish*(.58+.27*bodyWeight);
        }
      }
      // Project the high broken cloud layer in the direction of the key.
      // The light pools track the world, including when the eye is at rest.
      vec2 drift=vJade.xz-jMoon.xz*(vJade.y-22.)/max(.26,jMoon.y);
      float cover=texture2D(jCloud,drift*.00173+vec2(-jTime*.00048,.233)).g;
      float poolLight=smoothstep(.27,.73,cover)-.5;
      outgoingLight*=1.+(.084+.23*jAperture)*poolLight*(.39+.61*closeUp);
      // Recesses see less sky. A door lights its jambs and the lower
      // surface of the overhang, with very little spill onto the roof above.
      float exposed=clamp(.46+.54*dot(jN,jMoon),0.,1.);
      outgoingLight*=mix(vec3(1.),vec3(.50,.616,.74),shelter*(.97-.35*exposed*jDirect));
      // White marble paving returns a broad fill into the shaded carvings.
      float bounceFace=(.22+.78*smoothstep(-.83,.23,-jN.y))*(.5+.5*bodyWeight);
      outgoingLight+=vec3(.153,.159,.16)*bounceFace*albedoJ*shelter*(.56+.44*edge);
      outgoingLight+=reflectedPaper(court,jN,jR)*albedoJ*(1.-.9*jGlaze)*(.74+.26*bodyWeight);
      outgoingLight+=bellReturn(jN,albedoJ,0.);
      vec3 silver=vec3(.69,.935,1.)*jNight*keyAccess*(1.-shelter*.78);
      outgoingLight+=silver*(.095+.46*edge+.18*jadeEdge)*(.44+.56*thin)*exposed;
      // Soft illumination from the nearest actual lanterns under the polish.
      // In particular, a carved lotus lit from behind retains a jade-green edge.
      if(closeUp>0.){
        vec4 local=lampField(vJade+jN*.038);
        float lightCos=dot(jN,local.xyz);
        float facing=clamp(.32+.68*lightCos,0.,1.);
        float bounce=pow(clamp(dot(jR,local.xyz),0.,1.),22.);
        float through=(.15+.62*thin)*max(0.,-lightCos);
        vec3 peach=vec3(1.,.495,.174);
        vec3 lanternGlow=peach*albedoJ*(.048+facing*1.23)+vec3(1.,.812,.567)*bounce*2.45;
        lanternGlow+=through*albedoJ*vec3(.94,.8,.49)*(.7+.6*mineral);
        outgoingLight+=closeUp*local.w*(.36+.58*jNight)*jDensity*lanternGlow;
        if(jFloor>.5&&jN.y>.86){
          float h=2.04/max(jR.y,.14);
          float reflection=lampField(vJade+jR*min(14.,h)).a;
          outgoingLight+=closeUp*vec3(1.,.64,.345)*reflection*(.065+.125*jNight);
        }
      }
    `;
    // Pale gold and silver are a thin inlay. Give them sharper reflections
    // than the stone and no subsurface diffusion in the depth resolve.
    const inlay=`
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 v=normalize(cameraPosition-vJade);
      vec3 r=reflect(-v,n);
      float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
      float wash=gallery(r,184.);
      vec3 metalTint=sqrt(max(diffuseColor.rgb,vec3(0.)));
      float distanceJ=length(vViewPosition);
      float closeUp=1.-smoothstep(10.,36.,distanceJ);
      vec4 court=courtAt(vJade+.13*n);
      outgoingLight*=mix(vec3(1.),vec3(.53,.62,.71),court.a);
      outgoingLight+=metalTint*reflectedPaper(court,n,r)*.87;
      outgoingLight+=bellReturn(n,metalTint,1.);
      outgoingLight+=metalTint*vec3(.91,.95,1.)*(.16+.42*rim)*jDirect*jNight*(1.-.83*court.a);
      if(closeUp>0.){
        vec3 reflection=skyGleam(r)*(.28+.43*rim+.16*jadeEdge);
        reflection+=vec3(.94,.87,.76)*(.19*wash+.78*wash*wash+.12*rim)*(.46+.54*jAperture);
        reflection+=silkenWindows(vJade,r,.043)*1.21;
        reflection+=vec3(1.,.90,.73)*pow(max(0.,dot(r,vec3(.536,.615,.578))),72.)*1.25;
        vec4 fire=lampField(vJade);
        reflection+=vec3(1.,.68,.32)*fire.w*pow(clamp(dot(r,fire.xyz),0.,1.),16.)*2.6;
        outgoingLight*=1.+closeUp*(.28*(silk.g-.46)-.23+.12*n.y-.12*(1.-jAperture));
        outgoingLight+=metalTint*reflection*closeUp;
      }
    `;
    world.scene.traverse(obj=>{
      const m=obj.material;
      if(!m?.isMeshStandardMaterial||unique.has(m)||fittings.has(m))return;
      const metal=m.userData.inlay;
      if(metal)fittings.add(m);
      else if(m.userData.jade){
        unique.add(m);
        m.roughness=Math.max(.285,Math.min(.44,m.roughness));
        m.metalness=Math.min(.08,m.metalness);
      }else return;
      m.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,shared,{
          jGrid:{value:new T.Vector2(...(m.userData.tileGrid||[1,1]))},
          jFloor:{value:m.userData.jadeFloor||0},jCut:{value:m.userData.thickness||0},
          jDensity:{value:m.userData.jade||0},jGlaze:{value:m.userData.glaze||0},
          jBarrel:{value:m.userData.barrel||0}
        });
        shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          vec4 jadeVertex=vec4(transformed,1.);
          vTileUV=uv;
          vSpan=.46;
          #ifdef USE_INSTANCING
            jadeVertex=instanceMatrix*jadeVertex;
            vSpan=min(length(instanceMatrix[1].xyz),min(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz)));
            vAcross=vec3(0.);
            vMargins=vec4(0.);
            if(all(equal(abs(position),vec3(.5)))&&max(max(abs(normal.x),abs(normal.y)),abs(normal.z))>.999){
              vec3 along=vec3(normal.z+abs(normal.y),0.,-normal.x);
              mat3 basis=mat3(modelViewMatrix)*mat3(instanceMatrix);
              vec3 tx=basis*along;
              vec2 halfSize=.5*vec2(length(tx),length(basis*cross(normal,along)));
              vAcross=normalize(tx);
              vMargins=vec4((uv*2.-1.)*halfSize,halfSize);
            }
          #endif
          if(jCut>0.)vSpan=jCut;
          vJade=(modelMatrix*jadeVertex).xyz;
        `);
        // Opaque scene alpha is reserved for the depth-aware resolve, never for glass blending.
        shader.fragmentShader=added+shader.fragmentShader
          .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+porch)
          .replace('#include <lights_fragment_begin>','float jAperture=1.,jTransmission=0.,jDirect=1.;\n'+directional)
          .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+finish)
          .replace('#include <opaque_fragment>',metal?inlay+'\n#include <opaque_fragment>':body+`
          #include <opaque_fragment>
          gl_FragColor.a=1.-closeUp*bodyWeight*(.64+.25*thin);
          if(jFloor>.0&&jN.y>.86&&distanceJ<32.){
            float grade=abs(jN.x)>abs(jN.z)?jN.x:jN.z;
            gl_FragColor.a=.054+.088*clamp(grade,-.5,.5);
          }
        `);
      };
      m.customProgramCacheKey=()=>metal?'inlay-v15':'nephrite-v15';
    });
    return {materialCount:unique.size,inlayCount:fittings.size,lampCount:lamps.used,screenCount:courts.count};
  };
})();
