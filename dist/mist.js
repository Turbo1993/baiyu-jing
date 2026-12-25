/* 云壑 · Trilinear 3D wind field with sunward optical depth.
   The same volume is seen from the bridge, the cloud deck and the air. */
(function(){
  'use strict';
  function billows(T){
    const N=80, slice=N*N, count=N*slice;
    const shape=new Float32Array(count), voxels=new Uint8Array(count*4);
    let seed=512671;
    function random(){return (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;}
    const blend=(x,y,r)=>x+(y-x)*r;
    const toByte=x=>Math.round(Math.max(0,Math.min(1,x))*255);
    // Evaluate the tileable octaves in rows. No random noise generation in the draw loop.
    function octave(cells,gain){
      const grid=Float32Array.from({length:cells*cells*cells},random);
      const lo=[],hi=[],phase=[];
      for(let i=0;i<N;i++){
        const p=i*cells/N, f=p-Math.floor(p);
        lo[i]=Math.floor(p);hi[i]=(lo[i]+1)%cells;phase[i]=f*f*(3-2*f);
      }
      const row=new Float32Array(cells);
      for(let z=0,k=0;z<N;z++)for(let y=0;y<N;y++){
        const a=(lo[z]*cells+lo[y])*cells,b=(lo[z]*cells+hi[y])*cells;
        const c=(hi[z]*cells+lo[y])*cells,d=(hi[z]*cells+hi[y])*cells;
        for(let j=0;j<cells;j++)row[j]=blend(blend(grid[a+j],grid[b+j],phase[y]),blend(grid[c+j],grid[d+j],phase[y]),phase[z]);
        for(let x=0;x<N;x++)shape[k++]+=gain*blend(row[lo[x]],row[hi[x]],phase[x]);
      }
    }
    octave(5,.56);octave(10,.255);octave(20,.125);octave(40,.06);
    const at=(x,y,z)=>shape[(x+N)%N+(y+N)%N*N+(z+N)%N*slice];
    for(let z=0,k=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,k++){
      const n=shape[k],nd=at(x-1,y+2,z-2),nw=at(x-3,y+5,z-5);
      voxels[4*k]=toByte((n-.5)*1.54+.5);
      voxels[4*k+1]=toByte(.5+2.8*(n-nd));
      voxels[4*k+2]=toByte(.5+1.75*(n-nw));
      voxels[4*k+3]=toByte((at(x+33,y+21,z+51)-.5)*1.6+.5);
    }
    const map=new T.Data3DTexture(voxels,N,N,N);
    map.format=T.RGBAFormat;
    map.minFilter=map.magFilter=T.LinearFilter;
    map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping;
    map.needsUpdate=true;
    return map;
  }

  window.createCloudDepth=function(T,depth,sky,vertexShader,world){
    const buffer=new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
    const uniforms={depthMap:{value:depth},clouds:{value:billows(T)},clock:{value:0},night:sky.uNight,
      eye:{value:new T.Vector3()},toWorld:{value:new T.Matrix4()},nearFar:{value:new T.Vector2()},
      uMoon:sky.uMoon, samples:{value:32},
      flightFlow:{value:world?.swordFlow||new T.Vector4(0,0,0,0)},
      slipstream:{value:world?.slipstream||new T.Vector4(0,0,-1,0)},
      swordMotion:{value:world?.swordMotion||new T.Vector4(0,0,0,0)},
      lee:{value:world?.windShadow||new T.Vector4(0,0,0,0)},
      ridgeOffset:{value:world?.scene.getObjectByName('云外千嶂')?.position||new T.Vector3()},
      lanterns:sky.jadeLamps||{value:null},shadowSpace:{value:new T.Matrix4()},
      shadowField:{value:null},shadowAvailable:{value:0},keyDirection:sky.keyDirection||sky.uMoon,
      porchField:{value:null},porchSpace:{value:new T.Matrix4()},porchLight:{value:new T.Vector3()},
      hasPorch:{value:0},
      courts:{value:world?.cities.map(c=>new T.Vector4(c.position.x,c.position.z,c.floorY,c.radius))||
        Array.from({length:5},()=>new T.Vector4(0,0,8.8,28))}};
    const shader=new T.ShaderMaterial({uniforms,vertexShader,depthTest:false,depthWrite:false,toneMapped:false,
      fragmentShader:FRAGMENT});
    const softened=buffer.clone(),temp=buffer.clone();
    const kernel=new T.ShaderMaterial({vertexShader,fragmentShader:FILTER,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{nearFar:uniforms.nearFar,depthMap:uniforms.depthMap,field:{value:buffer.texture},stride:{value:new T.Vector2()}}});
    function soften(renderer,pass,camera,quad){
      quad.material=kernel;
      kernel.uniforms.field.value=buffer.texture;kernel.uniforms.stride.value.set(1/buffer.width,0);
      renderer.setRenderTarget(temp);renderer.render(pass,camera);
      kernel.uniforms.field.value=temp.texture;kernel.uniforms.stride.value.set(0,1/buffer.height);
      renderer.setRenderTarget(softened);renderer.render(pass,camera);
    }
    const compositeUniforms={mistImage:{value:softened.texture},mistSize:{value:new T.Vector2()},depthMap:uniforms.depthMap,nearFar:uniforms.nearFar};
    function resize(width,height){
      const q=world?.quality??2;
      const scale=Math.min([world?.software?.25:.36,.5,.5][q],Math.sqrt([52000,320000,320000][q]/(width*height)));
      const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
      buffer.setSize(w,h);softened.setSize(w,h);temp.setSize(w,h);
      compositeUniforms.mistSize.value.set(w,h);
      uniforms.samples.value=[10,19,32][q]; // 30 / 60 / 100 percent, nearest whole sample
    }
    function update(camera,time){
      const shadow=world?.sunLight?.shadow;
      uniforms.shadowAvailable.value=uniforms.hasPorch.value=0;
      if(world?.quality!==0&&shadow?.map){
        uniforms.shadowField.value=shadow.map.texture;
        uniforms.shadowSpace.value.copy(shadow.matrix);
        uniforms.shadowAvailable.value=1;
      }
      const rim=world?.rimLight;
      if(world?.quality!==0&&rim?.shadow.map){
        uniforms.porchField.value=rim.shadow.map.texture;
        uniforms.porchSpace.value.copy(rim.shadow.matrix);
        uniforms.porchLight.value.subVectors(rim.position,rim.target.position).normalize();
        uniforms.hasPorch.value=1;
      }
      uniforms.clock.value=time;
      uniforms.eye.value.copy(camera.position);
      uniforms.nearFar.value.set(camera.near,1-camera.near/camera.far);
      uniforms.toWorld.value.copy(camera.matrixWorld).setPosition(0,0,0).multiply(camera.projectionMatrixInverse);
    }
    return {shader,kernel,buffer,soften,resize,update,compositeUniforms,resolve:RESOLVE};
  };

  // A depth-aware filter removes sample grain without pulling fog over a nearby railing.
  const FILTER=`
    varying vec2 vUv;
    uniform sampler2D depthMap,field;
    uniform vec2 stride,nearFar;
    float depth(vec2 at){return min(300.,nearFar.x/(1.-nearFar.y*texture2D(depthMap,at).r));}
    void main(){
      float eyeDepth=depth(vUv),mass=1.;
      vec4 outColor=texture2D(field,vUv);
      for(int j=-2;j<=2;j++){
        if(j==0)continue;
        vec2 p=vUv+float(j)*stride;
        float d=(depth(p)-eyeDepth)/(.58+.095*eyeDepth);
        float weight=(abs(j)==1?.705:.264)/(1.+d*d);
        outColor+=texture2D(field,p)*weight;mass+=weight;
      }
      gl_FragColor=outColor/mass;
    }
  `;

  const FRAGMENT=`
    varying vec2 vUv;
    uniform highp sampler3D clouds;
    uniform sampler2D depthMap;
    uniform mat4 toWorld;
    uniform vec3 eye,uMoon,ridgeOffset;
    uniform vec4 slipstream,lee,swordMotion,flightFlow;
    uniform float clock,night;
    uniform vec2 nearFar;
    uniform int samples;
    #include <packing>
    uniform sampler2D shadowField,lanterns;
    uniform mat4 shadowSpace;
    uniform vec3 keyDirection;
    uniform vec4 courts[5];
    uniform float shadowAvailable;
    uniform sampler2D porchField;
    uniform mat4 porchSpace;
    uniform vec3 porchLight;
    uniform float hasPorch;
    // Rolled-up edges travel with the visitor. The hollow behind lingers
    // in world space when they stop, turn or look back into the channel.
    float partCloud(vec3 p,float eddy){
      if(lee.w<.01)return 1.;
      vec3 d=p-mix(eye,swordMotion.xyz+vec3(0.,.86,0.),swordMotion.w);
      if(dot(d,d)>625.)return 1.;
      float along=dot(d,slipstream.xyz);
      vec3 lateral=d-slipstream.xyz*along;
      vec3 old=lee.xyz-swordMotion.xyz;
      if(swordMotion.w>.5)lateral-=.34*(old-dot(old,slipstream.xyz)*slipstream.xyz)*smoothstep(.5,10.,-along);
      float r=length(lateral);
      float width=3.12+1.94*eddy-.17*clamp(along,-5.,14.)+.47*flightFlow.z;
      float curl=(r-width)/max(.5,.38*width);
      float channel=1.-smoothstep(-1.55,.15,curl);
      float bank=exp2(-curl*curl*2.45);
      float push=(1.-smoothstep(6.,14.,along))*smoothstep(-16.,-6.,along);
      float remnant=1.-smoothstep(1.,5.4,distance(p,lee.xyz));
      return max(.06,1.+slipstream.w*push*(.85*bank-.92*channel)-.75*lee.w*remnant);
    }
    // Paired vortices: keep the gaps between the two edges in the tangent
    // frame of the flight. At the back, the residual velocity bends around
    // the turn. Noise is sampled in world space, so gaps pass the camera.
    vec4 churn(vec3 ray,float limit,float jitter){
      float altitude=swordMotion.y;
      float band=smoothstep(18.,29.,altitude)*(1.-smoothstep(42.,51.,altitude));
      band*=1.-smoothstep(86.,143.,length(swordMotion.xz));
      float intensity=band*slipstream.w*(.58+.42*flightFlow.w);
      if(intensity<.024||limit<1.2)return vec4(0.);
      vec3 tangent=slipstream.xyz;
      vec3 right=normalize(vec3(-tangent.z+.0001,0.,tangent.x));
      vec3 vertical=cross(right,tangent);
      vec3 origin=swordMotion.xyz+vec3(0.,.81,0.);
      vec3 history=lee.xyz-origin;
      vec2 bend=clamp(vec2(dot(history,right),dot(history,vertical)),vec2(-3.5),vec2(3.5));
      float flare=flightFlow.z,dive=flightFlow.y,curve=flightFlow.x;
      vec3 silver=mix(vec3(1.32,1.31,1.22),vec3(.54,.79,1.15),night);
      vec3 hollow=mix(vec3(.35,.595,.82),vec3(.052,.145,.278),night);
      vec4 curl=vec4(0.);
      int count=samples<=12?3:(samples<=20?5:8);
      float stride=(min(16.,limit)-1.)/float(count);
      for(int i=0;i<8;i++){
        if(i>=count)break;
        float t=1.+(float(i)+jitter)*stride;
        vec3 p=eye+t*ray,d=p-origin;
        float f=dot(d,tangent);
        float age=clamp((2.-f)*.103,0.,1.);
        vec2 crossPlane=vec2(dot(d,right),dot(d,vertical))-bend*(.45*age*age);
        float s=crossPlane.x<0.?-1.:1.;
        float outer=clamp(.5-.5*s*curve,0.,1.);
        float width=1.12+age*(1.92+outer*.68+flare*.61)+.09*max(f,0.);
        vec2 q=vec2(abs(crossPlane.x)-width,crossPlane.y-.26+age*(.45+flare)-.34*s*curve);
        float influence=(1.-smoothstep(2.9,4.8,length(q)))*smoothstep(.57,1.85,abs(crossPlane.x));
        if(influence<.001)continue;
        vec4 field=textureLod(clouds,p*vec3(.046,.074,.052)+vec3(-.021*clock,.425,.018*clock),0.);
        q+=.96*(field.ar-.5);
        float radius=length(q);
        float spin=age*(4.5+1.63*dive+1.1*outer)-1.9*radius+field.r*2.+s*.66;
        vec2 folded=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q;
        vec4 wisp=textureLod(clouds,vec3(folded*.173,f*.032)+p*.031+field.rag*.085,0.);
        float edge=folded.y+.53*(wisp.r-.5);
        float billow=exp2(-1.08*radius*radius)*(.23+.91*field.a);
        float ribbon=exp2(-8.*edge*edge-.42*radius*radius)*smoothstep(-1.42,.45,folded.x);
        float density=(.17*billow+.24*ribbon)*smoothstep(.24,.69,.55*field.a+.45*wisp.r);
        density*=intensity*influence*(.76+.42*outer+.31*dive+.47*flare);
        density*=smoothstep(-11.,-6.,f)*(1.-smoothstep(.7,6.,f))*smoothstep(1.,2.8,t);
        float contribution=(1.-curl.a)*(1.-exp(-density*stride));
        float light=clamp(.33+.46*field.g+.16*q.y+.33*ribbon+.25*(wisp.b-.5),.02,1.);
        curl+=vec4(mix(hollow,silver,light),1.)*contribution;
      }
      return curl;
    }
    float skyOpening(vec3 at){
      float range=max(abs(at.x-.5),abs(at.y-.5));
      if(range>=.5||at.z<=0.||at.z>=1.||hasPorch<.5)return 0.;
      float z=unpackRGBAToDepth(texture2D(porchField,at.xy));
      return smoothstep(-.0007,.00054,z-at.z)*(1.-smoothstep(.415,.50,range));
    }
    // The same directional shadow map used by roofs and trees attenuates
    // in-scattering between them. No camera-facing planes for these shafts.
    float daylight(vec3 shadow){
      if(shadowAvailable<.5||any(lessThan(shadow,vec3(.001)))||any(greaterThan(shadow,vec3(.999))))return 1.;
      float roof=unpackRGBAToDepth(texture2D(shadowField,shadow.xy));
      return smoothstep(-.00068,.00038,roof-shadow.z);
    }
    float heat(vec3 p){
      vec3 g=(p+vec3(24.,-3.,25.))*2.;
      if(any(lessThan(g,vec3(0.)))||any(greaterThan(g,vec3(95.,63.,159.))))return 0.;
      vec2 uv=(g.xz+.5)/vec2(96.,160.);
      float h=floor(g.y);
      float a=texture2D(lanterns,(vec2(mod(h,8.),floor(h/8.))+uv)*.125).w;
      h+=1.;
      float b=texture2D(lanterns,(vec2(mod(h,8.),floor(h/8.))+uv)*.125).w;
      return pow(mix(a,b,fract(g.y)),2.)*2.5;
    }
    vec4 courtMist(vec3 dir,float limit,float jitter){
      vec2 heights=(vec2(2.,30.)-eye.y)/(abs(dir.y)<.0001?.0001:dir.y);
      float entry=max(.14,min(heights.x,heights.y));
      float end=min(min(46.,limit),max(heights.x,heights.y));
      if(end<=entry||eye.y>58.)return vec4(0.);
      // Choose one court by the midpoint, then follow its local height. The
      // raised road and the arch have a continuously differentiable profile.
      vec2 mid=eye.xz+dir.xz*mix(entry,end,.46);
      vec4 city=courts[0];
      float nearest=length(mid-city.xy);
      for(int i=1;i<5;i++){
        float d=length(mid-courts[i].xy);
        if(d<nearest){city=courts[i];nearest=d;}
      }
      if(nearest>59.)return vec4(0.);
      float phase=pow(max(0.,dot(dir,keyDirection)),5.);
      vec3 moon=mix(vec3(1.24,1.06,.735),vec3(.4,.68,1.08),night);
      vec3 blue=mix(vec3(.36,.561,.705),vec3(.123,.265,.435),night);
      vec3 gold=vec3(1.,.56,.205)*(.33+night*.96);
      vec3 shadowOrigin=(shadowSpace*vec4(eye,1.)).xyz;
      vec3 shadowDir=(shadowSpace*vec4(dir,0.)).xyz;
      vec3 portico=(porchSpace*vec4(eye,1.)).xyz;
      vec3 along=(porchSpace*vec4(dir,0.)).xyz;
      float beam=pow(max(0.,dot(dir,porchLight)),4.);
      vec4 result=vec4(0.);
      float count=samples<=12?5.:samples<=20?10.:samples==32?18.:13.;
      float stride=(end-entry)/count;
      for(int i=0;i<18;i++){
        if(float(i)>=count)break;
        float t=entry+(float(i)+jitter)*stride;
        vec3 p=eye+t*dir;
        float r=length(p.xz-city.xy);
        float arch=clamp((p.z-22.)/29.,0.,1.);
        float lane=p.x-4.*smoothstep(.35,1.,arch);
        float road=9.+1.59*(1.-smoothstep(5.,20.,p.z))-5.*smoothstep(0.,1.,arch)+3.05*sin(3.141593*arch);
        float onBridge=(1.-smoothstep(3.6,9.2,abs(lane)))*smoothstep(-16.,-7.,p.z)*(1.-smoothstep(44.,53.,p.z));
        float court=1.-smoothstep(city.w*.79,city.w*1.28,r);
        float coverage=max(court,onBridge);
        float floorY=mix(city.z,road,onBridge);
        float h=p.y-floorY;
        if(h<-.47||h>14.||coverage<.01)continue;
        vec3 windPos=p+vec3(-clock*.53,.028*clock,.163*clock);
        vec4 curl=textureLod(clouds,windPos*vec3(.025,.044,.04)+vec3(.644,.04,.25),0.);
        float light=daylight(shadowOrigin+t*shadowDir);
        float shaft=skyOpening(portico+t*along)*smoothstep(.2,1.65,h);
        float lightPool=h<8.5?heat(p):0.;
        float extinction=(.00084+.0045*light*(.53+.75*curl.a)+.0029*shaft)*(.45+.55*night);
        float low=0.,wisp=0.;
        if(h<3.95){
          vec3 flow=windPos+vec3(1.8*sin(.75*p.z+clock*.21)+2.*curl.g,0.,curl.b);
          vec4 eddy=textureLod(clouds,flow*vec3(.05,.15,.098)+.115*(curl.abr-.5),0.);
          float lift=.26+.97*(curl.r-.38)+.41*(eddy.r-.5);
          float dh=(h-lift)/(.21+.38*curl.r);
          low=exp2(-1.39*dh*dh)*smoothstep(.29,.7,.52*curl.a+.48*eddy.r);
          float band=h-1.14-(curl.r-.5)*2.76-(eddy.a-.5)*.66;
          wisp=exp2(-8.4*band*band)*smoothstep(.49,.78,.64*eddy.a+.36*curl.g);
        }
        float density=(low*.158+wisp*.102)*(.62+.38*night)*partCloud(p,curl.a);
        float w=(extinction+density)*coverage*smoothstep(.24,1.7,t)*(1.-smoothstep(29.,46.,t));
        vec3 color=blue*(.61+.27*curl.g)+moon*light*(.42+.91*phase+.36*curl.g);
        color+=vec3(.88,.852,.742)*shaft*(.39+.94*beam)*(.62+.53*curl.g);
        color+=gold*min(lightPool,1.7)*(1.25+1.54*night);
        color*=.91+.09*night;
        float da=(1.-result.a)*(1.-exp(-w*stride));
        result+=vec4(color,1.)*da;
      }
      return result;
    }

    // Long drifting strands of vapour caught just below the upper galleries.
    // Sample their own height interval so the main sea retains its step size.
    vec4 highCloud(vec3 ray,float limit,float jitter){
      float dz=abs(ray.z)<.0001?.0001:ray.z;
      float dy=abs(ray.y)<.0001?.0001:ray.y;
      vec2 zRange=(vec2(-128.,-11.)-eye.z)/dz;
      vec2 yRange=(vec2(10.,54.)-eye.y)/dy;
      float begin=max(1.,max(min(zRange.x,zRange.y),min(yRange.x,yRange.y)));
      float end=min(limit,min(max(zRange.x,zRange.y),max(yRange.x,yRange.y)));
      if(end-begin<.25)return vec4(0.);
      float steps=samples<=12?4.:samples<=20?7.:12.;
      float stride=(end-begin)/steps;
      float dusk=pow(max(0.,dot(ray,keyDirection)),5.);
      vec3 haze=mix(vec3(.64,.886,.982),vec3(.115,.23,.433),night);
      vec3 rim=mix(vec3(1.2,1.127,.982),vec3(.36,.56,.845),night);
      vec3 color=vec3(0.);
      float alpha=0.;
      for(int i=0;i<12;i++){
        if(float(i)>=steps)break;
        float t=begin+(float(i)+jitter)*stride;
        vec3 p=eye+ray*t;
        float envelope=smoothstep(13.,29.,-p.z)*(1.-smoothstep(96.,128.,-p.z))*
                        (1.-smoothstep(70.,101.,abs(p.x)));
        float ridge=10.+.315*(-p.z-14.)+7.*smoothstep(4.,51.,abs(p.x));
        float h=p.y-ridge;
        if(abs(h)>16.||envelope<.002)continue;
        vec3 q=p+clock*vec3(-.46,.012,.147);
        vec4 bank=textureLod(clouds,q*vec3(.009,.021,.013)+.518,0.);
        vec4 scallop=textureLod(clouds,q*vec3(.024,.082,.033)+.215*(bank.arg-.5),0.);
        float line=h-10.*(bank.a-.49)-4.1*(scallop.r-.5);
        float strand=exp2(-.102*line*line)*smoothstep(.27,.69,.62*bank.r+.38*scallop.a);
        float v=line+7.+(scallop.g-.42)*4.8;
        strand+=.38*exp2(-.19*v*v)*smoothstep(.33,.79,bank.a*.7+scallop.r*.3);
        float valley=.15+.85*smoothstep(6.,24.,abs(p.x+5.));
        float mass=(.0031*exp2(-.017*h*h)+.058*strand)*envelope*valley*smoothstep(4.,24.,t);
        mass*=partCloud(p,scallop.r);
        float da=(1.-alpha)*(1.-exp(-mass*stride));
        color+=mix(haze,rim,clamp(.2+.45*scallop.b+.24*dusk+.024*line,0.,1.))*da;
        alpha+=da;
      }
      return vec4(color,alpha);
    }

    // Above the highest galleries the west wind folds a bank of cloud
    // over the northern ridge. Follow the same volume from either side,
    // through its cool underside and out above the sunlit caps.
    vec4 upperBank(vec3 ray,float limit,float jitter){
      float approach=smoothstep(15.,30.,swordMotion.y);
      if(approach<=0.)return vec4(0.);
      float dy=abs(ray.y)<.0001?.0001:ray.y;
      vec2 slab=(vec2(22.,56.)-eye.y)/dy;
      float a=max(1.,min(slab.x,slab.y)),b=min(min(limit,99.),max(slab.x,slab.y));
      if(b<=a)return vec4(0.);
      float steps=samples<=12?4.:samples<=20?7.:12.;
      float stride=(b-a)/steps;
      float phase=pow(max(0.,dot(ray,keyDirection)),5.);
      vec3 base=mix(vec3(.31,.55,.76),vec3(.043,.108,.212),night);
      vec3 rim=mix(vec3(1.39,1.26,1.05),vec3(.45,.725,1.02),night);
      vec3 drift=clock*vec3(-.78,.016,.24);
      vec4 fog=vec4(0.);
      for(int i=0;i<12;i++){
        if(float(i)>=steps)break;
        float t=a+(float(i)+jitter)*stride;
        vec3 p=eye+ray*t;
        float fringe=1.-smoothstep(87.,142.,length(p.xz));
        if(fringe<=0.)continue;
        float h=p.y-36.5-3.2*sin(.064*p.x-.026*p.z)+.089*p.z;
        vec3 q=p+drift;
        vec4 swell=textureLod(clouds,q*vec3(.007,.013,.009)+vec3(.61,.38,.03),0.);
        vec4 curl=textureLod(clouds,(q+.27*drift)*vec3(.029,.046,.032)+.116*(swell.arg-.5),0.);
        float top=h-12.*(swell.r-.48)-4.5*(curl.a-.5);
        float mainBank=exp2(-.069*top*top)*(.22+.78*smoothstep(.24,.73,.66*swell.a+.34*curl.r));
        float crest=top-6.8+3.5*(curl.r-.5);
        float caps=exp2(-.18*crest*crest)*smoothstep(.42,.8,.76*swell.r+.24*curl.a);
        float mass=(.07*mainBank+.048*caps)*approach*fringe*partCloud(p,curl.r);
        mass*=smoothstep(2.,6.,t)*(1.-smoothstep(49.,99.,t))*smoothstep(22.,28.,p.y)*(1.-smoothstep(51.,56.,p.y));
        float light=clamp(.47+.052*top+.31*(swell.g-.5)+.31*(curl.b-.5)+.23*phase,.02,1.);
        float da=(1.-fog.a)*(1.-exp(-mass*stride));
        fog+=vec4(mix(base,rim,light),1.)*da;
      }
      return fog;
    }

    // A second, higher inversion slips between the distant summits.
    // Intersect the height interval and the inner edge of the ring first.
    // The limit comes from the depth buffer, including the summit roofs.
    vec4 ridgeCloud(vec3 ray,float limit,float jitter){
      vec3 origin=eye-ridgeOffset;
      float dy=abs(ray.y)<.0001?.0001:ray.y;
      vec2 slab=(vec2(21.,85.)-eye.y)/dy;
      float a=max(1.,min(slab.x,slab.y)),b=min(limit,max(slab.x,slab.y));
      float side=dot(origin.xz,ray.xz),slope=max(.00001,dot(ray.xz,ray.xz));
      a=max(a,(sqrt(max(0.,side*side+slope*(132.*132.-dot(origin.xz,origin.xz))))-side)/slope);
      if(a>=b)return vec4(0.);
      float steps=samples<=12?3.:samples<=20?6.:10.;
      float stride=(b-a)/steps;
      float phase=pow(max(0.,dot(ray,keyDirection)),4.);
      vec3 base=mix(vec3(.43,.64,.82),vec3(.053,.121,.219),night);
      vec3 sun=mix(vec3(1.26,1.17,.94),vec3(.35,.56,.78),night);
      vec4 fog=vec4(0.);
      for(int i=0;i<10;i++){
        if(float(i)>=steps)break;
        float d=a+(float(i)+jitter)*stride;
        vec3 p=origin+ray*d;
        float r=length(p.xz);
        float h=p.y-(35.+.127*(r-145.)+4.75*sin(.077*p.x-.014*p.z));
        if(h < -17. || h>30.)continue;
        vec3 wind=p+vec3(-.67,.027,.16)*clock;
        vec4 curl=textureLod(clouds,wind*vec3(.009,.013,.011)+.621,0.);
        vec4 puffs=textureLod(clouds,wind*vec3(.032,.055,.027)+.126*(curl.gba-.5),0.);
        float dy=h-17.*(curl.a-.5)-6.5*(puffs.r-.5);
        float high=dy-16.2+8.*(puffs.a-.5);
        float strand=exp2(-.024*dy*dy)*smoothstep(.22,.70,curl.r*.58+puffs.a*.42);
        strand+=.67*exp2(-.052*high*high)*smoothstep(.43,.79,curl.a*.64+puffs.r*.36);
        float density=strand*.024*smoothstep(132.,171.,r)*(1.-smoothstep(249.,316.,r))*
          smoothstep(21.,29.,p.y)*(1.-smoothstep(73.,85.,p.y))*(1.-smoothstep(216.,278.,d));
        float light=clamp(.11+.51*phase+.27*(curl.g-.5)+.37*(puffs.g-.5)+.018*dy,0.,1.);
        float da=(1.-fog.a)*(1.-exp(-density*stride));
        fog+=vec4(mix(base,sun,light),1.)*da;
      }
      return fog;
    }

    void main(){
      vec3 ray=(toWorld*vec4(vUv*2.-1.,1.,1.)).xyz;
      float z=nearFar.x/(1.-texture2D(depthMap,vUv).r*nearFar.y);
      float distanceEnd=min(278.,z*length(ray));
      ray=normalize(ray);
      float dy=abs(ray.y)<.0001?.0001:ray.y;
      vec2 bounds=(vec2(-23.,33.)-eye.y)/dy;
      float a=max(.4,min(bounds.x,bounds.y)),b=min(distanceEnd,max(bounds.x,bounds.y));
      vec3 hash=fract(gl_FragCoord.xyx*vec3(.1031,.103,.0973));
      hash+=dot(hash,hash.yzx+33.33);
      float jitter=mix(.08,.92,fract((hash.x+hash.y)*hash.z));
      // Protect the rider and the nearest blade in either camera mode.
      float clearView=1.;
      float skim=swordMotion.w*(1.-smoothstep(3.,12.,swordMotion.y));
      if(swordMotion.w>.5){
        float boom=distance(eye,swordMotion.xyz);
        clearView=smoothstep(boom+1.2,boom+4.1,distanceEnd);
        if(clearView<=0.){gl_FragColor=vec4(0.);return;}
      }
      vec4 highVeil=highCloud(ray,distanceEnd,jitter);
      highVeil+=ridgeCloud(ray,distanceEnd,jitter)*(1.-highVeil.a);
      if(swordMotion.w>.5){
        vec4 crest=upperBank(ray,distanceEnd,jitter);
        highVeil=crest+highVeil*(1.-crest.a);
        vec4 rolls=churn(ray,distanceEnd,jitter);
        highVeil=rolls+highVeil*(1.-rolls.a);
      }
      if(b<=a){gl_FragColor=highVeil*clearView;return;}
      // Slightly shorter steps near the viewer. Each contribution is integrated in metres.
      float stride=(b-a)/float(samples);
      float phase=pow(max(0.,dot(ray,uMoon)),6.);
      vec3 shade=mix(vec3(.119,.235,.36),vec3(.018,.049,.105),night);
      vec3 light=mix(vec3(1.38,1.44,1.43),vec3(.40,.62,.87),night);
      vec3 haze=mix(vec3(.50,.79,.96),vec3(.087,.178,.295),night);
      vec3 wind=vec3(-.32,.012,.094)*clock;
      vec4 fog=vec4(0.);
      for(int i=0;i<32;i++){
        if(i>=samples||fog.a>.994)break;
        float q=(float(i)+jitter)/float(samples);
        float t=a+(b-a)*q*(.58+.42*q);
        float stepLength=stride*(.58+.84*q);
        vec3 p=eye+ray*t;
        float above=p.y;
        // The upper layer breaks into horizontal streamers. High ridges catch more vapour.
        float farBank=smoothstep(74.,145.,length(p.xz));
        float h=above-4.2*farBank;
        if(h>27.5)continue;
        vec3 coord=p+wind;
        vec4 macro=textureLod(clouds,coord*vec3(.0051,.009,.0051)+vec3(.22,.46,.71),0.);
        vec3 base=coord*vec3(.014,.021,.014)+vec3(.56,.767,.322);
        vec4 cell=textureLod(clouds,base+.076*(macro.arg-.5),0.);
        vec4 fine=textureLod(clouds,(coord+.28*wind)*vec3(.047,.062,.047)+.108*(cell.arg-.5),0.);
        // Scale changes and lateral erosion break up the flat top of a uniform layer.
        float n=.56*cell.r+.28*macro.a+.16*fine.r;
        float top=(n-.47)*36.-.22;
        float volume=smoothstep(-2.2,3.2,top-h)*(1.-smoothstep(6.2,14.,h));
        float streak=(macro.a-.5)*9.4+(cell.a-.5)*3.5+1.54*(fine.r-.5);
        float veil=smoothstep(.48,.83,macro.r*.59+cell.a*.41)*exp2(-.20*pow(abs(h-7.6-streak),2.));
        float wisps=exp2(-.058*pow(abs(h-19.-streak),2.))*smoothstep(.56,.83,.5*macro.a+.32*cell.r+.18*fine.a);
        float weight=volume*.204+veil*.026+wisps*.017+smoothstep(.5,16.,-h)*.066;
        if(skim>0.){
          // At lake level preserve the reflected moon and wake. Thin,
          // low ribbons still break around the sword before the far bank.
          float returnFog=.038+.20*smoothstep(14.,56.,t)+.762*smoothstep(55.,108.,t);
          float band=above-2.93-2.41*(cell.r-.5)-1.08*(fine.a-.5);
          float drift=exp2(-1.78*band*band)*smoothstep(.39,.76,.6*macro.a+.4*fine.r);
          weight=mix(weight,weight*returnFog+.023*drift,skim);
        }
        if(lee.w>.01&&t<24.){
          float curl=smoothstep(.29,.75,fine.a*.67+cell.r*.33);
          float stream=exp2(-.54*pow(abs(h-3.8+(fine.r-.46)*5.3),2.));
          weight=(weight+mix(.2,.036,skim)*curl*stream*slipstream.w*(1.-smoothstep(16.,24.,t)))*partCloud(p,fine.a);
        }
        if(weight<.0007)continue;
        weight*=smoothstep(.8,8.,t)*(1.-smoothstep(203.,298.,t));
        float shadow=(cell.g-.5)*.52+(cell.b-.5)*.51+(fine.g-.5)*.33+(macro.b-.5)*.18;
        float rim=1.-smoothstep(-1.,7.2,top-h);
        float brightness=clamp(.255+.032*min(8.,h)+shadow+.21*rim+.055*veil-.18*wisps,.06,1.);
        vec3 scattering=mix(shade,light,brightness*brightness);
        scattering+=light*(.14+.35*rim)*phase*(.36+.64*brightness);
        scattering=mix(scattering,haze,.81*smoothstep(60.,254.,t));
        float da=(1.-fog.a)*(1.-exp(-weight*stepLength));
        fog+=vec4(scattering,1.)*da;
      }
      vec4 low=courtMist(ray,distanceEnd,jitter);
      // When looking down from a peak the gallery mist is in front of the sea.
      float over=smoothstep(10.,22.,eye.y);
      vec4 banks=mix(fog+highVeil*(1.-fog.a),highVeil+fog*(1.-highVeil.a),over);
      gl_FragColor=(low+banks*(1.-low.a))*clearView;
    }
  `;
  // Premultiplied in-scattering, reconstructed against the full resolution depth.
  const RESOLVE=`
    uniform sampler2D mistImage,depthMap;
    uniform vec2 nearFar,mistSize;
    float atDepth(vec2 pos){
      return min(300.,nearFar.x/(1.-texture2D(depthMap,pos).r*nearFar.y));
    }
    vec4 cloudAt(vec2 pos){
      vec2 grid=pos*mistSize-.5;
      vec2 center=(floor(grid)+.5)/mistSize;
      vec2 f=fract(grid);
      float z=atDepth(pos);
      vec4 sum=vec4(0.);
      float weight=0.;
      for(int j=0;j<2;j++)for(int i=0;i<2;i++){
        vec2 corner=vec2(float(i),float(j)),p=center+corner/mistSize;
        vec2 w=mix(1.-f,f,corner);
        float d=(z-atDepth(p))/(.65+.087*z);
        float k=(w.x*w.y+.0625)/(1.+d*d);
        sum+=k*texture2D(mistImage,p);weight+=k;
      }
      return sum/max(weight,.012);
    }
  `;
})();
