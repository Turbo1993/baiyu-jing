/* A single Blender-authored head, shared by the walk / flight rig and the
   dressing mirror. Its indexed surface, UVs and albedo are loaded only once. */
(function(){
  'use strict';
  let surface,atlas;
  const shading=new Map();
  // Ambient contact shadowing is baked from the same 3D surfaces in
  // Blender, with a 12 cm falloff. Geometry may be rebuilt for the mirror.
  // Decode once per chart, keep moving silks free of pose-specific shadows.
  window.baiyuContact=function(T,g,key,amount=0,channels=1){
    const src=window.BaiyuAmbient?.[key];
    const n=g.attributes.position.count;
    let bytes=shading.get(key);
    if(!bytes){
      const raw=src?atob(src):'';
      bytes=new Uint8Array(n*channels);
      if(raw.length===bytes.length)for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
      else bytes.fill(255);
      shading.set(key,bytes);
    }
    if(amount){
      const col=g.attributes.color.array;
      for(let i=0;i<n;i++){
        const f=1-amount*(1-bytes[i]/255);
        col[3*i]*=f;col[3*i+1]*=f;col[3*i+2]*=f;
      }
    }else g.setAttribute('contact',new T.BufferAttribute(bytes,channels,true));
  };
  // Both levels use the original seam vertices, UVs and full-resolution
  // normals. Only the index order changes as the camera pulls back.
  window.baiyuCoarseGrid=function(out,start,n,m,wrap,reverse=false){
    const nx=Math.min(n,Math.max(wrap?3:1,Math.round(n*(n>24?.394:.53))));
    const ny=Math.min(m,Math.max(1,Math.round(m*(m>22?.397:.52))));
    const w=n+(wrap?0:1);
    for(let j=0;j<ny;j++){
      const row=start+w*Math.round(j*m/ny),next=start+w*Math.round((j+1)*m/ny);
      for(let i=0;i<nx;i++){
        const u=Math.round(i*n/nx),v=wrap&&i===nx-1?0:Math.round((i+1)*n/nx);
        const a=row+u,b=row+v,c=next+u,d=next+v;
        if(reverse)out.push(a,b,c,b,d,c);else out.push(a,c,b,b,c,d);
      }
    }
  };
  function geometry(T){
    if(surface)return surface;
    const raw=atob(window.BaiyuVisage),arr=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)arr[i]=raw.charCodeAt(i);
    const view=new DataView(arr.buffer),n=view.getUint16(0,true),tri=view.getUint16(2,true);
    const xyz=new Float32Array(n*3),uv=new Float32Array(n*2);
    for(let i=0,k=4;i<n;i++,k+=10){
      for(let c=0;c<3;c++)xyz[i*3+c]=view.getInt16(k+2*c,true)*.00001;
      uv[i*2]=view.getUint16(k+6,true)/65535;uv[i*2+1]=view.getUint16(k+8,true)/65535;
    }
    const g=surface=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    window.baiyuContact(T,g,'hero0');
    g.setIndex(new T.BufferAttribute(new Uint16Array(arr.buffer,4+n*10,tri*3),1));
    g.computeVertexNormals();g.computeBoundingSphere();
    const far=[];
    window.baiyuCoarseGrid(far,0,96,n/96-1,true,true);
    g.farIndex=new T.Uint16BufferAttribute(far,1);
    return g;
  }
  window.baiyuHeadSurface=geometry;
  // Pale undyed cloth. A narrow warm-colour key preserves the gilt stitches
  // when a role calls for deep indigo, bronze or red silk.
  window.baiyuJacquard=`
    uniform sampler2D motifs;
    vec3 scrollwork(float slot,vec2 st,vec3 dye,float relief){
      vec2 tc=vec2(.25*(slot+clamp(st.x,.018,.982)),1.-clamp(st.y,.015,.985));
      vec3 swatch=texture2D(motifs,tc).rgb;
      float mass=dot(swatch,vec3(.235,.644,.121));
      float t=smoothstep(.040,.224,swatch.r-swatch.b);
      float silver=1.-smoothstep(.25,.63,mass);
      vec3 silk=dye*clamp(1.+(mass-.789)*1.68,.29,1.22);
      vec3 gilding=vec3(.69,.408,.143)*(.42+.79*mass);
      return mix(mix(silk,vec3(.69,.76,.78)*(.18+mass),silver*.56*relief),gilding,t*relief);
    }
  `;
  window.baiyuSilkSources=function(T){
    if(atlas)return atlas;
    function image(path){
      if(typeof Image==='undefined')return null;
      const map=new T.TextureLoader().load(path);
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      return map;
    }
    return atlas={
      face:image('art/pearl-hero.webp'),
      side:image('art/pearl-profile.webp'),
      motifs:image('art/silk-motifs.webp'),
      silk:image('art/cloud-crane.webp'),
      weave:image('art/pearl-weave.webp')
    };
  };
  window.createBaiyuFace=function(T,head,night){
    const close={value:0},gaze={value:new T.Vector2()},breath={value:0};
    const mat=new T.MeshStandardMaterial({
      map:window.baiyuSilkSources(T).face,roughness:.71,metalness:0
    });
    mat.onBeforeCompile=shader=>{
      shader.uniforms.closeEyes=close;shader.uniforms.nightFace=night;
      shader.uniforms.gaze=gaze;shader.uniforms.breathing=breath;
      shader.vertexShader='attribute float contact;varying float cover;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\ncover=contact;');
      shader.fragmentShader='varying float cover;uniform float closeEyes,nightFace,breathing;uniform vec2 gaze;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`
          vec2 px=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1024.,1536.);
          float s=px.x>516.?1.:-1.;
          float ex=s*(px.x-(516.3+s*87.9));
          float h=px.y-566.+.124*ex+.003*ex*ex;
          float corner=1.-smoothstep(29.,45.,abs(ex));
          float socket=1.-smoothstep(.65,1.,length(vec2(ex/53.,h/26.)));
          // The iris follows a slow fixation and the upper lid sweeps down over
          // the cornea. Preserve the outer corners as they disappear into skin.
          vec2 look=px-gaze*socket;
          look.y-=closeEyes*socket*5.;
          float mouth=smoothstep(22.,58.,abs(px.x-519.))*
            (1.-smoothstep(.63,1.,length(vec2((px.x-519.)/92.,(px.y-757.)/33.))));
          look.y+=mouth*(1.48+1.37*breathing);
          vec3 albedo=texture2D(map,vec2(look.x/1024.,1.-look.y/1536.)).rgb;
          float crease=h-8.+.0015*ex*ex;
          float cap=1.-smoothstep(.53,1.,length(vec2(ex/57.,(h-1.)/31.)));
          float lash=1.-smoothstep(1.1,3.7,abs(crease));
          vec3 eyelid=texture2D(map,vec2(vMapUv.x,1.-(612.+h*.29)/1536.)).rgb;
          eyelid*=mix(vec3(.47,.365,.357),vec3(.93,.824,.80),smoothstep(-18.,17.,h));
          eyelid*=1.-.94*lash*(1.-smoothstep(30.,46.,abs(ex)));
          eyelid*=1.-.24*(1.-smoothstep(1.,11.,abs(crease)))*corner;
          albedo=mix(albedo,eyelid,cap*smoothstep(.0,.88,closeEyes));
          float gloss=length((look-vec2(516.3+87.9*s,565.)+vec2(4.,3.))/vec2(2.1,1.66));
          albedo+=vec3(.55,.66,.71)*(1.-smoothstep(.04,1.,gloss))*(1.-closeEyes);
          diffuseColor.rgb*=albedo;
        `)
        .replace('#include <opaque_fragment>',`
          float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          vec3 fill=mix(vec3(.70,.671,.663),vec3(.602,.604,.681),nightFace);
          vec3 key=outgoingLight*.305+diffuseColor.rgb*(fill+vec3(.112,.194,.33)*fres);
          outgoingLight=key+vec3(.089,.053,.064)*fres*clamp(normal.x,0.,1.);
          outgoingLight*=mix(1.,cover,.51);
          #include <opaque_fragment>
        `);
    };
    mat.customProgramCacheKey=()=>'snow-lotus-face-21';
    const face=new T.Mesh(geometry(T),mat);
    face.name='归云 · 玉容';head.add(face);
    function update(time,meditation){
      const t=(time+Math.sin(time*.643)*.64)%5.34;
      close.value=Math.max(meditation,T.MathUtils.smoothstep(.137-Math.abs(2.72-t),0,.126));
      const glimmer=Math.sin(time*.907);
      gaze.value.set(1.32*Math.sin(time*.681)+.91*Math.tanh(6*glimmer),.73*Math.cos(time*1.17));
      breath.value=Math.sin(1.2*time);
    }
    return {face,update};
  };
})();
