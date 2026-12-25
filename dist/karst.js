/* 云根 · folded stone ribs supporting the five cities and outer shrines.
   All surfaces use world coordinates. The horizontal lookup indexes upward triangles
   for precise ground planting and a conservative floor for free flight. */
(function(){
  'use strict';
  window.createKarst=function(T,world){
    const {sin,cos,abs,min,max,floor,PI}=Math, tau=PI*2;
    let seed=632117;
    function random(){ return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296; }
    const range=(a,b)=>a+(b-a)*random();
    const clamp=x=>min(1,max(x,0)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
    const night={value:0};
    // Repeatable multi-scale granular field. Channels encode diffusive breakup,
    // mineral seams, lichen distribution and granular height respectively.
    function stoneAtlas(){
      const side=256, bytes=new Uint8Array(side*side*4);
      const grid=Float32Array.from({length:side*side},random);
      function f(x,y,n){
        x*=n;y*=n;
        const ix=floor(x),iy=floor(y),a=ix&(n-1),b=(ix+1)&(n-1);
        const j=(iy&(n-1))*side,k=((iy+1)&(n-1))*side,u=smooth(x-ix),v=smooth(y-iy);
        return (grid[j+a]*(1-u)+grid[j+b]*u)*(1-v)+(grid[k+a]*(1-u)+grid[k+b]*u)*v;
      }
      for(let j=0;j<side;j++)for(let i=0;i<side;i++){
        const x=i/side,y=j/side,k=4*(i+side*j);
        const a=f(x,y,4),b=f(x,y,8),c=f(x,y,16),d=f(x,y,32),e=f(x,y,64),g=f(x,y,128);
        const u=x+.025*(b-.5)+.008*(d-.5)+.004*(g-.5);
        const v=y+.08*(a-.5)+.011*(e-.5);
        const seam=abs(f(u,v,8)*.77+f(u,v,16)*.23-.49);
        const vein=1-smooth((seam-.005)/.053);
        const m=a*.31+b*.18+c*.18+d*.13+e*.09+g*.055+grid[k>>2]*.055;
        bytes[k]=255*clamp(.5+(m-.5)*1.75);
        bytes[k+1]=255*clamp(.18+.7*vein+.16*(1-e));
        bytes[k+2]=255*clamp(.5+((b+c+d+e+g)*.2-.5)*1.7);
        bytes[k+3]=255*clamp(.55+(e*.53+g*.26+grid[k>>2]*.21-.5)*.95-.24*vein);
      }
      const t=new T.DataTexture(bytes,side,side);
      t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
      t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;
      return t;
    }
    const grain=stoneAtlas();
    const stone=new T.MeshStandardMaterial({roughness:.91});
    stone.name='苍岩与苔衣';
    stone.onBeforeCompile=shader=>{
      shader.uniforms.kAtlas={value:grain};shader.uniforms.kNight=night;
      const vary='varying vec3 kPoint,kAxis; varying vec4 kTint;\n';
      shader.vertexShader=vary+'attribute vec4 mineral;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nkPoint=position;kAxis=normal;kTint=mineral;');
      shader.fragmentShader=vary+`
        uniform sampler2D kAtlas;
        uniform float kNight;
        vec4 granite(vec3 uv,vec3 w){
          return texture2D(kAtlas,uv.yz)*w.x+texture2D(kAtlas,uv.zx)*w.y+texture2D(kAtlas,uv.xy)*w.z;
        }
        `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          vec3 weights=abs(kAxis);
          weights*=weights;weights*=weights;
          weights/=max(.0001,weights.x+weights.y+weights.z);
          // Coherent bedding across neighbouring buttresses. Warp the fine
          // projections in stone space so one period never runs up a cliff.
          vec3 loc=kPoint;
          float schist=kTint.w;
          vec4 strata=granite(kPoint*vec3(.0127,.0088,.0113),weights);
          loc.xz+=loc.y*mix(vec2(-.158,.082),vec2(.187,-.122),schist)
            +1.7*(strata.rb-.5);
          vec4 outcrop=granite(loc*vec3(.071,.028,.071),weights);
          loc.y+=loc.x*.22+loc.z*.13+.18*outcrop.b+1.02*(strata.b-.5);
          vec4 folds=granite(loc*vec3(.15,.25,.15),weights);
          // Schist splits across the vertical joint system. Mica on the high
          // side catches light; the recessed side holds water and soil.
          float nearStone=1.-smoothstep(25.,62.,length(vViewPosition));
          vec4 chips=granite(loc*.87+.03*folds.bra,weights);
          vec3 splitPoint=loc*vec3(.098,.35,.098)+.018*(folds.rab-.5);
          vec4 splitField=granite(splitPoint,weights);
          float split=nearStone*(.21+.79*smoothstep(.36,.69,strata.r*.52+outcrop.r*.48));
          float cleft=smoothstep(.44,.82,splitField.g+.29*(outcrop.b-.5));
          float ledge=smoothstep(.34,.65,splitField.a+.41*splitField.r-.15);
          float stain=clamp(outcrop.r*.81+folds.b*.5+chips.r*.24-.23,.0,1.);
          float fissure=smoothstep(.39,.79,outcrop.g*.75+.47*strata.g+.21*folds.g);
          float shade=1.-split*(.33*cleft+.22*fissure+.18*(1.-ledge));
          float seep=smoothstep(.31,.75,.60*outcrop.g+.52*folds.r+.26*cleft);
          float wet=clamp(.74*seep+.62*kTint.z,0.,1.);
          float growth=kAxis.y*.48+kTint.y*.38+stain*.46+chips.b*.29+.21*fissure+.13*kTint.z;
          float moss=smoothstep(.78,1.06,growth+.18*(splitField.b-.46));
          vec3 graniteColor=mix(vec3(.049,.078,.10),vec3(.34,.37,.37),stain);
          graniteColor*=mix(vec3(.8,.99,1.12),vec3(1.18,1.02,.86),schist);
          graniteColor*=max(.18,1.11-.22*wet-.34*folds.g-.26*outcrop.g-.34*fissure);
          graniteColor+=vec3(.078,.076,.061)*smoothstep(.62,.8,folds.r);
          float quartz=smoothstep(.58,.84,.53*strata.r+.28*outcrop.b+.19*folds.a);
          graniteColor+=quartz*vec3(.114,.143,.152)*(1.-wet*.6);
          float felspar=split*ledge*(1.-cleft)*smoothstep(.51,.83,.61*splitField.r+.39*chips.a);
          graniteColor+=vec3(.15,.15,.133)*felspar;
          vec3 mossColor=mix(vec3(.012,.041,.042),vec3(.137,.249,.092),
              smoothstep(.29,.77,.48*folds.r+.34*chips.b+.18*splitField.b));
          float lichen=smoothstep(.59,.77,dot(chips.rba,vec3(.42,.35,.23))+.13*(splitField.b-.5));
          mossColor+=vec3(.039,.062,.04)*kTint.y+vec3(.135,.128,.06)*lichen;
          diffuseColor.rgb=mix(graniteColor,mossColor,moss)*kTint.x*(.58+.82*chips.a)*shade;
          diffuseColor.rgb*=mix(vec3(1.),vec3(.79,.97,1.04),kNight);
          float relief=.21*outcrop.r-.063*outcrop.g+.103*folds.r-.045*folds.g+.015*chips.a;
          relief+=split*(.024*ledge-.019*cleft+.009*splitField.a)+nearStone*.01*chips.r;
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
          vec3 bv=cross(dy,normal),bu=cross(normal,dx);
          float det=dot(dx,bv);
          vec3 grad=sign(det)*(dFdx(relief)*bv+dFdy(relief)*bu);
          // Limit slopes at grazing angles. Keep the fine fissures on the
          // moonlit silhouette from aliasing as the camera passes the wall.
          vec3 slope=grad*(1.-.45*moss)/max(abs(det),1.e-7);
          normal=normalize(normal-slope*inversesqrt(1.+.69*dot(slope,slope)));
          // Narrow wet faces beneath the falls catch the sky. Across
          // the ridge, quiet blue fill leaves occluded seams and lichen dark.
          float spray=kTint.z*(.43+.57*wet)*(1.-.74*moss);
          roughnessFactor=mix(roughnessFactor,.25+.22*chips.a,spray);
          vec3 flank=normalize(kAxis);
          float sideLight=smoothstep(-.45,.94,dot(flank,vec3(-.78,.51,.36)));
          float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          float bounce=(.22+.8*sideLight+.41*rim)*(.62+.76*strata.r)*(1.-.75*fissure);
          vec3 fill=vec3(.115,.227,.298)*bounce+vec3(.05,.102,.146);
          vec3 bent=normalize(vec3(vec4(normal,0.)*viewMatrix));
          float catchLight=smoothstep(.06,.93,dot(bent,vec3(-.67,.67,.31)));
          float moonEdge=catchLight*(.59+.41*splitField.a)*shade;
          totalEmissiveRadiance+=diffuseColor.rgb*(fill+vec3(.21,.35,.48)*moonEdge)*kNight;
          totalEmissiveRadiance+=vec3(.123,.201,.25)*spray*shade*(.11+.49*rim+.64*moonEdge);
        `);
    };
    stone.customProgramCacheKey=()=> 'Karst-v14';
    const group=new T.Group();group.name='云根千叠';world.scene.add(group);
    const cells=new Map(),ledges=[],candidates=[];
    world.ledges=ledges;
    const cell=(x,z)=>x+1024*z;
    function cacheTriangle(a,b,c){
      const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2];
      const det=ux*vz-uz*vx;
      if(det>-.0001)return;
      const x0=floor(min(a[0],b[0],c[0])/2),x1=floor(max(a[0],b[0],c[0])/2);
      const z0=floor(min(a[2],b[2],c[2])/2),z1=floor(max(a[2],b[2],c[2])/2);
      if(max(a[1],b[1],c[1]) < -10)return;
      const v=[a[0],a[2],a[1],vz/det,-vx/det,-uz/det,ux/det,b[1]-a[1],c[1]-a[1]];
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
        const key=cell(x,z);
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(v);
      }
    }
    function height(x,z){
      let y=-Infinity;
      const list=cells.get(cell(floor(x/2),floor(z/2)));
      if(list)for(const v of list){
        const rx=x-v[0],rz=z-v[1],u=v[3]*rx+v[4]*rz,w=v[5]*rx+v[6]*rz;
        if(u>=-1e-5&&w>=-1e-5&&u+w<=1.00001)y=max(y,v[2]+u*v[7]+w*v[8]);
      }
      return y;
    }
    world.terrainHeight=height;
    // Small plates embedded in the exposed breaks under the bell court.
    // Each group follows the dip of its own shelf; the back of each plate
    // returns into the rock. Only the thin green top is open to the sky.
    function shale(loft){
      const saved=seed;
      seed=8519117;
      const profile=[[.29,.055],[.76,0],[1,-.14],[.94,-.35],[.69,-.53],[.85,-.59],[.71,-.82],[.17,-1]];
      for(const [x,y,z,w,h,dip] of [
        // A shingled shoulder buries the cut lower edge of the marble dais.
        [-77.76,19.38,-27.57,.79,1.84,-.2],[-76.39,19.2,-27.41,.96,1.79,.17],
        [-74.87,19.38,-27.24,.74,1.44,-.28],[-74.03,18.91,-27.05,.85,2.27,.19],
        [-72.86,19.43,-27.22,.92,2.46,-.25],[-71.09,19.22,-27.43,.97,2.19,-.16],
        [-70.06,19.35,-27.41,.82,2.27,.07],[-68.57,19.12,-27.62,1.21,3.41,.1],
        [-79.75,17.17,-25.49,.77,1.21,.31],[-78.75,15.18,-24.2,.51,1.42,-.18],
        [-75.34,18.34,-26.54,.64,.87,.35],[-74.75,17.87,-26.98,.71,1.25,.17],
        [-73.35,16.87,-24.56,.52,1.85,-.26],[-72.08,16.18,-22.8,.48,1.3,.16],
        [-70.92,17.03,-23.38,.38,1.93,-.28],[-69.58,15.28,-23.89,.33,1.05,-.09],
        [-67.71,14.37,-26.45,.76,1.96,.14],[-66.83,12.5,-23.48,.74,1.74,.19],
        [-66.5,16.76,-26.54,.59,1.83,-.32],[-65.09,16.49,-28.73,.66,1.36,-.28],
        [-62.56,17.14,-30.14,.82,2.44,.23],[-60.33,16.41,-29.14,.84,1.61,-.28],
        [-59.73,14.34,-28.59,.59,1.62,-.31],[-58.36,13.06,-29.47,.75,2.18,-.33]
      ]){
        for(const side of [0,-1,1]){
          const size=side===0?1:range(.29,.69),width=w*size,deep=width*.58+.25;
          const xx=x+w*side*.83,yy=y+dip*(xx-x)-abs(side)*h*range(.07,.49);
          const drift=range(.29,.57)*h;
          const phase=range(0,tau),radii=Array.from({length:9},()=>range(.79,1.19));
          loft([xx,yy,z],9,profile.length,(a,j,i)=>{
            const [radius,f]=profile[j],r=radius*radii[i];
            const dx=r*width*cos(a+phase)+f*width*.34;
            const dz=r*deep*sin(a+phase)-f*drift*.65-.31*f*f;
            return [xx+dx,yy+f*h*size+dip*dx-.19*dz+range(-.043,.043),z+dz,
              (j===4?.45:1+.39*f)*range(.87,1.14),j<3?.96:j===5?.58:.11];
          });
        }
      }
      seed=saved;
    }
    // Subdivide long, exposed edges at the wet lips and in the pass. Adjacent
    // faces share the same new vertex even at a change in resolution. Keep the
    // original survey used for tree roots, bridge footings and collision tests.
    function erode(vertices,tints,idx,normals) {
      const base=vertices.length,midpoints=new Map(),faces=[];
      const n=normals.array;
      function split(i,j){
        const a=vertices[i],b=vertices[j],y=(a[1]+b[1])*.5;
        if(y<3.5)return -1;
        const x=(a[0]+b[0])*.5,z=(a[2]+b[2])*.5;
        const pass=x< -42&&x> -88&&z> -35&&z< -20;
        const wet=max(tints[i*4+2],tints[j*4+2]);
        const stoneGarden=x*x+z*z<720&&y>7;
        if(!pass&&!stoneGarden&&wet<.27)return -1;
        const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
        const len2=dx*dx+dy*dy+dz*dz;
        if(len2<(pass ? .42 : wet>.27 ? .84 : 1.58))return -1;
        const u=i*3,v=j*3;
        const nx=n[u]+n[v],ny=n[u+1]+n[v+1],nz=n[u+2]+n[v+2];
        if(ny>1.65||ny< -1.45||(pass&&nz<-.11&&wet<.15))return -1;
        const key=min(i,j)*base+max(i,j);
        if(midpoints.has(key))return midpoints.get(key);
        const bend=.114*(dx*(n[v]-n[u])+dy*(n[v+1]-n[u+1])+dz*(n[v+2]-n[u+2]));
        const notch=.055*sin(4.27*x-2.61*z+.73*y)*cos(.84*x+2.13*y+.48*z);
        const span=min(.125,.095*Math.sqrt(len2));
        const rise=max(-span,min(span,bend+notch));
        const index=vertices.length;
        vertices.push([x+.5*nx*rise,y+.26*ny*rise,z+.5*nz*rise]);
        for(let k=0;k<4;k++){
          const val=(tints[4*i+k]+tints[4*j+k])*.5;
          tints.push(k===0?val*(1.+1.25*rise):val);
        }
        midpoints.set(key,index);
        return index;
      }
      function fan(a,b,c,ab,bc){
        faces.push(a,ab,c);
        if(bc<0)faces.push(ab,b,c);
        else faces.push(ab,b,bc,ab,bc,c);
      }
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i],b=idx[i+1],c=idx[i+2];
        const ab=split(a,b),bc=split(b,c),ca=split(c,a);
        if(ab<0&&bc<0&&ca<0)faces.push(a,b,c);
        else if(ab>=0&&ca<0)fan(a,b,c,ab,bc);
        else if(bc>=0&&ab<0)fan(b,c,a,bc,ca);
        else if(ca>=0&&bc<0)fan(c,a,b,ca,ab);
        else faces.push(a,ab,ca,ab,b,bc,bc,c,ca,ca,ab,bc);
      }
      return faces;
    }
    function batch(streams=[]){
      const vertices=[],tints=[],idx=[];
      let survey=true;
      const tri=(a,b,c)=>{idx.push(a,b,c);if(survey)cacheTriangle(vertices[a],vertices[b],vertices[c]);};
      function point(x,y,z,ao,grass){
        let moisture=0;
        for(const [cx,cz,r] of streams){
          const d=Math.hypot(x-cx,z-cz);
          moisture=max(moisture,1-smooth((d-r*.61)/(r*.62+1.8)));
        }
        const grain=.5+.21*cos(.069*x+.037*z)+.167*sin(.093*z+.03*y)+.112*sin(.088*x+.061*y-.073*z);
        vertices.push([x,y,z]);tints.push(ao,grass,moisture,grain);
      }
      function loft(start,n,levels,formula){
        const center=vertices.length;
        point(...start,1,1);
        for(let j=0;j<levels;j++){
          const offset=vertices.length;
          for(let i=0;i<n;i++){
            const [x,y,z,ao,grass]=formula(tau*i/n,j,i);
            point(x,y,z,ao,grass);
          }
          for(let i=0;i<n;i++){
            const k=offset+i,q=offset+(i+1)%n;
            if(!j)tri(center,q,k);
            else if(i%2){tri(k-n,q-n,k);tri(k,q-n,q);}
            else {tri(k-n,q-n,q);tri(k-n,q,k);}
          }
        }
      }
      function finish(name,detail){
        if(detail){survey=false;detail(loft);}
        const g=new T.BufferGeometry();
        function surface(index){
          const coords=new Float32Array(vertices.length*3);
          vertices.forEach((p,i)=>coords.set(p,i*3));
          g.setAttribute('position',new T.BufferAttribute(coords,3));
          g.setIndex(index);g.deleteAttribute('normal');g.computeVertexNormals();
        }
        surface(idx);
        const faces=erode(vertices,tints,idx,g.attributes.normal);
        if(faces.length!==idx.length)surface(faces);
        g.setAttribute('mineral',new T.Float32BufferAttribute(tints,4));
        const obj=new T.Mesh(g,stone);obj.castShadow=obj.receiveShadow=true;obj.name=name;group.add(obj);
      }
      return {loft,finish};
    }
    // Supplement the continuous massif with asymmetric tongues of granite.
    // The split roof of a buttress is end-grain rock, often supporting a pine.
    const ledgeProfile=[[.29,.02],[.64,0],[.78,-.037],[.866,-.09],[.89,-.165],[.8,-.2],
      [.97,-.235],[1,-.36],[1.12,-.54],[1.04,-.62],[1.26,-.68],[1.41,-.83],[1.74,-1]];
    function spur(mesh,x,y,z,a,wide,deep,bottom,sites,small=false){
      const phase=range(-PI,PI),h=y-bottom;
      const yaw=a+range(-.56,.56),ca=cos(yaw),sa=sin(yaw);
      const lean=range(-.59,.3),off=range(-.31,.37),n=small?10:16;
      const split=range(.08,.164),slope=range(-.43,.37);
      const shape=Array.from({length:n},()=>range(.88,1.08));
      const cap=min(2.5,deep,wide);
      const lip=range(.4,.86);
      mesh.loft([x,y,z],n,ledgeProfile.length,(angle,j,i)=>{
        const [radius,f]=ledgeProfile[j],t=-f;
        const r=radius*shape[i]*(1+.099*cos(angle*3+phase)+split*sin(angle*5-4*t)
                  +.093*sin(4*angle+phase+3*t)+range(-.041,.041));
        const u=(r*cos(angle)+lean*t+sin(t*9)*.095)*deep;
        const v=(r*sin(angle)+off*t+sin(t*7)*.07)*wide;
        const lift=r*(slope*sin(angle)-lip*max(0,cos(angle)-.29)+.135*sin(4*angle+phase));
        const delta=cap*lift+(j<3?range(-.055,.055):range(-.024,.024)*h);
        const recess=j===5||j===9;
        return [x+u*ca-v*sa,y-t*h+delta,z+u*sa+v*ca,
          (.69+.29*shape[i]+.109*sin(angle*5-4*t))*(recess?.69:1)*(.99-.24*t),
          j<=2?.89:j<5?.48:recess?.55:.07];
      });
      if(sites)candidates.push({x,y,z,a,s:range(.39,.68)});
    }
    const falls=world.falls=[[[1.03,5.9],[2.29,7.3],[-2.47,4.5]],[[1.08,5.1]],[[2.44,7.3]],[[-.84,6.2]],[[.48,5.6],[1.1,3.1]]];
    // Each shoreline has its own strike, cliff type and broken shelves.
    // The shelf tuples give bearing, angular width, reach and depth below
    // the garden. Keep the actual spillways on their original courses.
    const shores=[
      // Central court: shoulders on the two sides of the entrance bridge.
      [5.4,1.1,1.24,[[.61,.43,4.2,5.7],[2.7,.42,5.6,3.5],[-1.19,.33,2.8,6.2]]],
      // Kunlun: fluted, almost vertical north face.
      [2.2,1.58,.63,[[-2.12,.57,5.6,10],[.65,.31,4.7,3.4],[2.36,.28,3.7,7.7]]],
      // Fusang: broad, outward-dipping east fault.
      [7.1,.96,.91,[[-.66,.73,7.4,3.95],[.78,.39,4.7,6.3],[2.83,.29,2.7,4]]],
      // Penglai: low benches and shallow steps under the long south shore.
      [8.6,.62,1.54,[[.57,.58,7.9,2.85],[2.04,.72,6,4.1],[-2.39,.35,5.1,4.9]]],
      // Yaotai: a slanting buttress outside the western cascade.
      [3.4,1.29,.8,[[1.48,.31,4.6,3.3],[2.56,.47,7.3,4.5],[-2.16,.58,6.1,6.15],[-.77,.43,4.9,4.5]]]
    ];
    const sector=(a,axis,width)=>1-smooth(2*abs(sin((a-axis)*.5))/width);
    for(const [ci,city] of world.cities.entries()){
      const x=city.position.x,z=city.position.z,y=city.floorY-.35,r=city.radius;
      const [flare,fluting,bedding,shelves]=shores[ci];
      const edge=a=>r*(.96+.055*sin(a*3+x)+.045*sin(a*7));
      const mesh=batch(falls[ci].map(([a,w])=>[x+(edge(a)+2)*cos(a),z+(edge(a)+2)*sin(a),w*.59]));
      const approach=a=>{
        let space=1;
        for(const [aa,w] of falls[ci]||[])space=min(space,smooth((2*r*abs(sin(.5*(aa-a)))-w*.51-1)/2.8));
        return space;
      };
      const clearance=a=>smooth((r*min(abs(cos(a)),abs(sin(a)))-4.8)*.38);
      const wave=range(-PI,PI),shift=range(-PI,PI);
      const apron=ci===0?14:11,wall=ci===0?25:21;
      const n=ci===0?172:116;
      const jagged=Array.from({length:n},()=>range(-.39,.4));
      // Broad planted gardens roll into a broken lip. Fissures cut vertically
      // through successive slightly overhanging strata, then widen at cloud level.
      mesh.loft([x,y,z],n,apron+wall,(a,j,i)=>{
        const comp=clearance(a),rim=edge(a);
        const space=approach(a);
        const ridge=.43+.27*cos(6*a+wave)+.17*sin(14*a-shift)+.13*cos(23*a+shift);
        const top=comp*space*(ridge*1.77-.25);
        const xx=cos(a),zz=sin(a);
        if(j<apron){
          const f=1-Math.pow(1-(j+1)/apron,1.23);
          const d=f*(rim+.36+.14*sin(a*24+shift)+jagged[i]*.29);
          const u=xx*d,v=zz*d;
          const root=smooth((f-.84)*6.25);
          const away=smooth((min(abs(u),abs(v))-2.45)*.86);
          const undulation=.055*sin(u*1.3)*sin(v*1.75)+.074*cos(u*.69+shift)*sin(v*.53);
          const pad=ci===0?1-smooth(min(13-abs(u),2.91-abs(v-22))*2.):1;
          const elev=(top*root+undulation*away+root*jagged[i]*.29*comp)*pad;
          const tint=.92+.086*sin(u*.69+v*.89)+range(-.065,.065);
          return [x+u,y+elev,z+v,tint*(.87+.13*away),1-.27*root];
        }
        const f=(j-apron+1)/wall;
        const dist=(y+25)*Math.pow(f,1.49);
        const t=dist/(y+25);
        const k=smooth(dist*.31);
        const phi=a+sin(wave+t*8)*.036;
        const broad=1.61*sin(4*phi+wave)+1.31*cos(8*phi+shift);
        const groove=1.38*sin(17*phi+shift)+.86*cos(33*phi+wave)+jagged[i];
        const bed=sin(dist*(.87+.39*bedding)+3*a+sin(6*a+wave)*1.21);
        const layer=(bed*.23+Math.atan(bed*7)*.39)*bedding;
        let bench=0,root=0,cut=0;
        for(const [axis,width,reach,drop] of shelves){
          const lobe=sector(a,axis,width);
          const ledge=dist-drop-1.15*sin(6*a+wave)-.45*cos(a*17+shift);
          bench+=lobe*reach*(.13+.87*smooth((ledge+1.31)*.44));
          root+=lobe*(1-smooth(abs(ledge)*.42));
          cut+=lobe*(1-smooth(abs(ledge-2.2)*.61));
        }
        const shiftRadius=broad+fluting*groove+layer+flare*t+2.09*ridge+bench-.83*cut;
        const shoulder=smooth(dist/.84)*(.36+.56*ridge);
        const d=rim+.16+jagged[i]*.47+shoulder+k*(space*shiftRadius+(1-space)*(.69*groove+2*t))+range(-.21,.21);
        const offset=range(-.41,.41)*k+sin(.37*dist+6*a)*min(dist*.14,.82);
        const vein=.89+.072*groove+.11*layer+range(-.056,.06);
        return [x+d*xx,y+top*(1-k)-dist+offset,z+d*zz,
          vein*(.98-.21*t-.31*cut*space),clamp((.7-k*.82)+.29*layer+.15*groove+root*space)];
      });
      // Broken groups, with intervals of bare wall between outcrops.
      const groups=ci===0?18:13;
      for(let j=0;j<groups;j++){
        const a=wave+tau*(j+random()*.7)/groups;
        const near=clearance(a),space=approach(a);
        if(near<.5||space<.75)continue;
        const d=edge(a)+range(.93,3.86);
        const top=y+range(-2.5,1.97)*near;
        const deep=range(2.05,4.44),wide=range(1.93,4.55);
        spur(mesh,x+d*cos(a),top,z+d*sin(a),a,wide,deep,-22,true);
        const split=a+range(-.08,.136),step=d+range(1.7,4.36);
        spur(mesh,x+step*cos(split),top-range(1.49,6.47),z+step*sin(split),split,wide*.68,deep*.72,-22,false,true);
      }
      for(const [a,w] of falls[ci]||[]){
        const d=edge(a)+1.6;
        for(const s of [-1,1]){
          const u=s*w*.57;
          spur(mesh,x+d*cos(a)-u*sin(a),y+.78,z+d*sin(a)+u*cos(a),a,1.44,2.56,-21,false);
        }
      }
      // Outlying fractured ends of each broad shelf. Keep these draws on
      // a separate sequence so moving one shelf cannot reshape other cities.
      const coastSeed=seed;
      seed=62431+ci*18337;
      for(const [axis,width,reach,drop] of shelves){
        if(approach(axis)<.72||clearance(axis)<.52)continue;
        const d=edge(axis)+reach*.95+1.9;
        const depth=2.6+reach*.17;
        const wide=min(width*r*.51,4.7);
        spur(mesh,x+d*cos(axis),y-drop+.86,z+d*sin(axis),axis,wide,depth,-26,true);
        const a=axis+width*.33;
        if(approach(a)>.73)spur(mesh,x+(d+2.39)*cos(a),y-drop-2.12,z+(d+2.39)*sin(a),
          a,wide*.59,depth*.71,-26,false,true);
      }
      seed=coastSeed;
      mesh.finish(city.name+' · 连峰叠嶂');
      city.edge=(a)=>{
        const r0=edge(a),xx=x+r0*cos(a),zz=z+r0*sin(a);
        const h=height(xx,zz);
        return {x:xx,y:Number.isFinite(h)?h:y,z:zz,r:r0};
      };
    }
    // Each court sits on a different fault. The first six values are dip
    // direction, horizontal lean, widening, channel relief, bed thickness
    // and depth of the first break. The last group is a survey of exposed
    // crags as (east, south, drop from paving, half-width, half-depth).
    const faults=[
      [2.66,3.6,.91,.71,4.7,5.5,[[-9,3.4,5.1,3.3,3.9],[-11,-1,8.3,4.5,3.9]]],
      [-.48,2.6,.51,1.22,8.2,4.1,[[10,-3,2.4,2.9,2.7],[9,4.8,6.7,2.5,4.2]]],
      // Across the pass a long shelf sweeps south-east below the upper hall.
      [.75,7.45,.83,.86,6.8,7.5,[[12.4,5.4,3.8,3.8,3.5],[8.7,9,7.4,3.9,4.8],
        [13.81,9.6,13.5,4.8,4.1],[-6,7.4,3.8,2.7,3.7],[2.2,9.7,9.2,2.3,4.1]]],
      [-2.35,4.3,.49,1.28,10.2,12.6,[[-14,-6,6.4,5.8,3.7],[-9,9,9,3,3.1],[8.1,8,3.9,3.4,2.9]]],
      // Three steep teeth and a low saddle carrying the west pines.
      [2.67,6.9,.39,1.46,9.1,5.8,[[-8.7,3.1,3.8,3.7,3.7],[-13.4,2.3,1.56,2.4,2.7],
        [-14.7,6,6.85,3.3,3.4],[-18.2,6.4,11.6,3.6,4.3],[.1,6.7,4.7,2.6,2.7],[4.5,6.8,9.5,2.2,2.8]]],
      [-.21,6.1,.91,.89,4.95,5.9,[[10,1.2,5,4.3,5.2],[13.6,-3,9,4.3,4.2]]],
      [-2.9,8.3,.59,1.17,11.8,9.9,[[-15,-2,3.9,4.2,3.1],[-19,1.6,8,3.2,4.2],
        [-6.9,8.5,5.7,2.8,3.4],[6.8,7.7,11.2,3.6,4.2]]],
      [.19,5.6,1.18,.78,5.3,13.1,[[10.7,4.4,5.1,3.7,4.2],[14.7,7.1,12.7,6.6,5.1],[-5.4,6.8,7.2,3.4,4.8]]],
      [-1.11,6.1,.34,1.35,11.1,14.7,[[5,-6,3.9,2.6,3.1],[10.7,-3.8,12.9,2.1,3.2]]],
      [-2.52,7.49,.81,1.07,8.6,10.2,[[-7.5,-6.7,7.2,3.2,3.6],[-12,-6.9,11.4,3.8,4.7],
        [-8.6,5.2,5.1,2.9,3.8],[5.4,6.9,10.7,4.3,3.8]]]
    ];
    // The runnels on the four cliff faces wet the stone even behind the water.
    // x,y,z mark the buried source. Lip, drift and drop follow the local fault.
    const springs=world.springs=[
      {x:-76.9,y:18.12,z:-26.8,width:3.75,lip:2.48,drift:3.3,drop:31,bands:7},
      {x:-70.15,y:16.84,z:-25.25,width:.88,lip:2.03,drift:2.9,drop:21,bands:3},
      {x:-47,y:20.06,z:-34.65,width:4.2,lip:3.15,drift:5.9,drop:34,bands:8},
      {x:-68.7,y:31.1,z:-67.5,width:3.18,lip:2.58,drift:3.6,drop:41,bands:5},
      {x:80.4,y:33.97,z:-85.45,width:2.02,lip:2.78,drift:3.1,drop:36,bands:4}
    ];
    const damp=springs.map(({x,z,width,lip})=>[x,z+lip*.84,width*.64]);
    const clusters=[batch(damp),batch(damp),batch(damp)];
    for(const [k,[x,y,z,w,d]] of (world.terraces||[]).entries()){
      const mesh=clusters[k<4?0:k<7?1:2];
      const [axis,run,flare,relief,bed,drop,crags]=faults[k];
      const phase=range(-PI,PI),yaw=range(-.17,.17);
      const n=58,levels=25;
      const skew=range(-.17,.22),jag=Array.from({length:n},()=>range(-.104,.116));
      mesh.loft([x,y-1.45,z],n,levels,(a,j,i)=>{
        const h=(y+21)*Math.pow(j/(levels-1),1.21);
        const f=h/(y+21),lip=smooth(h*.36);
        const th=a+yaw*f;
        const flutes=.144*sin(6*a+phase+2*f)+.11*cos(11*a+phase)+.07*sin(17*a-3*f)+jag[i];
        const transverse=sin(a-axis);
        const level=h-drop-1.23*transverse-.62*sin(4*a+phase);
        const shelf=sector(a,axis,1.68)*smooth((level+1.88)/2.91);
        const lipShade=shelf*(1-smooth(abs(level-2.2)*.47));
        const step=.078*Math.atan(3.2*sin(tau*level/bed+phase))+.056*cos(.18*h+phase);
        const r=.98+lip*(flutes*relief+step+flare*f+.11*sin(a*3+phase)+.31*shelf-.13*lipShade);
        const slide=run*lip*(.72*f+.35*smooth(h*.087));
        const xw=cos(th)*(w*.49)*r+(.073*sin(5*f+phase)+skew*.45)*w*f+slide*cos(axis);
        const zw=sin(th)*(d*.48)*r+sin(9*f+phase)*f*1.37+slide*sin(axis);
        const v=.68*sin(6*a+phase)*lip+range(-.45,.45)*lip;
        return [x+xw,y-1.45-h+v,z+zw,
          max(.38,.84+.63*flutes+.71*step-f*.17-.32*lipShade),
          clamp(.24+.29*sin(a*9+phase)+step+.73*shelf*(1-smooth(abs(level)*.37)))];
      });
      for(let j=0;j<5;j++){
        const a=phase+j*2.4;
        const u=x+cos(a)*(.54*w+range(-.37,2.2)),v=z+sin(a)*(.54*d+range(-.37,2.2));
        const h=y-range(3.1,min(14,y*.66));
        const wide=range(1.72,4.03);
        spur(mesh,u,h,v,a,wide,range(2.1,4.36),-25,j%2===0,true);
      }
      const cragSeed=seed;
      seed=7623+17557*k;
      for(const [dx,dz,cut,wide,deep] of crags){
        const a=Math.atan2(dz,dx);
        spur(mesh,x+dx,y-cut,z+dz,a,wide,deep,-24,cut>2.9);
        // Thin split-off blades along strike rather than a concentric skirt.
        const gap=wide*range(.63,.97),u=dx+cos(axis)*gap,v=dz+sin(axis)*gap;
        spur(mesh,x+u,y-cut-range(1.9,6.7),z+v,axis,wide*.43,deep*.6,-23,false,true);
      }
      if(k===4){
        // Broad shelter behind the flowering tree, notched shelves below the lip.
        spur(mesh,-66.3,16.4,-26.8,1.4,1.62,1.2,-19,false);
        spur(mesh,-63.1,10.2,-27.9,.43,2.4,2.95,-21,false);
        spur(mesh,-73.56,14.13,-24.7,1.83,1.17,1.36,-23,false);
        spur(mesh,-79.79,14.8,-24.25,2.21,1.82,2.58,-20,false);
      }
      seed=cragSeed;
    }

    // Stone needles below the tallest jade spans. Leave a break in the central pass.
    const gardenRock=batch();
    for(const [k,[x,y,z,yaw]] of world.bridgeFeet.entries()){
      if(Math.abs(x)<13&&z>-87)continue;
      const a=-yaw+PI*.5;
      const wide=range(2.,3.78);
      spur(gardenRock,x,y+.43,z,a,wide,.84*wide,-26,false,true);
      if(k%3!==1){
        const s=range(-2.5,2.5);
        spur(gardenRock,x+3.3*cos(a)+s*sin(a),y-range(3.4,9),z+3.3*sin(a)-s*cos(a),a,wide*.92,wide*.79,-25,true,true);
      }
    }
    // Smaller, sunk groups of stones form the edge of planting beds.
    const gardens=world.beds=[];
    for(const [ci,c] of world.cities.entries()){
      const cx=c.position.x,cz=c.position.z,r=c.radius;
      for(let j=0;j<53;j++){
        const a=j*2.4+range(-.32,.32),d=range(.45,.88)*r;
        let x=cx+cos(a)*d,z=cz+sin(a)*d;
        if(Math.min(abs(x-cx),abs(z-cz))<3.98)continue;
        if(ci===0&&((abs(x)<13.3&&abs(z-22)<4.15)||(abs(x)<14&&z<4)||(abs(x+9)<4.8&&abs(z-14)<4.8)))continue;
        if(world.landmarks.some(l=>Math.hypot(x-l.position.x,z-l.position.z)<l.size*6.25))continue;
        if(gardens.some(l=>Math.hypot(x-l.x,z-l.z)<3.9))continue;
        const y=height(x,z);
        if(!Number.isFinite(y)||abs(y-c.floorY)>1.1)continue;
        const size=range(.44,1.03);
        gardens.push({x,y,z,a,s:size});
        spur(gardenRock,x,y+size*.7,z,a,size*1.39,size,y-.43,false,true);
        spur(gardenRock,x+cos(a+1.4)*size,y+size*.33,z+sin(a+1.4)*size,a+.2,size*.81,size*.88,y-.51,false,true);
      }
    }
    // The two feet of the foreground arch meet natural stone abutments.
    for(const s of [-1,1]){
      spur(gardenRock,s*3.1,6.57,25.3,1.57,1.73,2.78,-22,false,true);
      spur(gardenRock,4+s*3.1,2.46,48.45,-1.57,1.95,3.51,-19,false,true);
    }
    gardenRock.finish('云桥石根与庭前点石');
    for(const [i,m] of clusters.entries())if((world.terraces||[]).length>[0,4,7][i])m.finish('天柱石林 '+(i+1),i===1?shale:null);
    for(const p of candidates){
      const y=height(p.x,p.z);
      if(!Number.isFinite(y)||y<p.y-.57||y>p.y+.66||y<.25)continue;
      if(ledges.some(v=>Math.hypot(v.x-p.x,v.z-p.z)<5.86))continue;
      ledges.push({...p,y});
    }
    return {setNight(value){night.value=value?1:0;},update(){}};
  };
})();
