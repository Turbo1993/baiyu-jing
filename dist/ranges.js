/* 千嶂远岫 · Three unequal depths of broken mountain spines.
   Keep the seams, ledges and their dwarf pines fixed in the same local space. */
(function () {
  'use strict';
  window.createInkRanges = function (T, scene, skyUniforms) {
    const ranges = new T.Group();
    ranges.name = '云外千嶂';
    scene.add(ranges);
    const {sin, cos, PI} = Math;
    let seed = 163748;
    function rand(a=0,b=1) {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return a+(b-a)*seed/4294967296;
    }
    const clock={value:0};
    // Bearing from north, distance, summit elevation, half width of the massif.
    // Leave open sky above the north-west pass and across the southern valley.
    const groups=[
      [[-65,228,57,64],[-47,266,32,40],[8,241,41,57],[35,199,51,42],
       [77,255,64,72],[102,214,27,40],[139,248,38,52],[176,227,56,60],
       [-145,266,34,57],[-111,216,49,69],
       // The lunar pass has a high crown, then a lower, nearer shoulder.
       // Optional scale of the summit pavilion.
       [-56,235,85,56,1.02],[-64,193,55,34,.91],
       [12,252,67,48,.88],[121,227,53,45,1.04]],
      [[-84,332,66,76],[-57,374,91,87],[-27,334,39,58],[-7,395,62,98],
       [24,342,89,88],[48,404,55,102],[67,346,59,82],[92,326,75,84],
       [122,405,98,103],[165,355,65,79],[-158,390,94,105],[-129,338,51,98],
       [-105,375,76,76],[-49,313,87,49,.86],[-71,362,59,52,.91],
       [42,368,103,64,1.06],[-137,380,85,71,1.14]],
      [[-79,570,141,131],[-63,472,87,140],[-43,526,70,126],[-18,560,58,139],
       [2,496,107,149],[30,539,132,129],[58,488,96,143],[80,569,138,147],
       [109,511,88,137],[133,549,105,174],[153,506,119,145],[-178,573,118,148],
       [-143,540,106,182],[-118,474,115,125],[-96,546,127,129]]
    ];
    // Each skyline has its own section. Heights are measured between the
    // gallery floor and the lip of the eave, not scaled copies of a storey.
    // Sides, radii, wall heights, rise of crown, length of spire, open bay.
    const plans={
      '-56':[6,[5.95,5.11,4.89,4.17,3.82],[4.04,2.21,2.35,1.84,2.55],3.13,6.21,0],
      '-64':[4,[7.63,6.22,4.17],[4.75,1.18,3.62],4.12,2.18,2],
      '-49':[8,[4.84,4.13,3.48,3.09],[4.83,2.96,2.38,3.13],3.66,7.08,1],
      '-71':[4,[8.68,6.9],[4.4,1.6],4.77,2.56,-1],
      '12':[8,[6.74,5.21,4.18,3.26],[4.6,2.71,2.01,1.62],3.97,4.21,0],
      '121':[6,[6.61,5.56,5.27],[5.18,2.25,3.48],2.12,2.95,2],
      '42':[8,[5.46,4.91,4.19,3.72,3.41],[4.15,3.85,2.62,2.03,1.82],2.96,5.75,1],
      '-137':[4,[6.81,5.62,4.76,4.5],[3.9,1.61,3.52,1.67],2.88,3.51,2]
    };
    // Cross-sections of different fault systems. The long shelf under the
    // moon has its own run of descending buttresses; the pass immediately
    // in front of it is a pair of flanking stacks and a narrow cleft.
    const scarps={
      moon:[[0,0,1,.235,2],[-.24,.075,.78,.146,2],[-.39,.16,.59,.174,1],
        [-.51,.105,.42,.21,3],[.175,.19,.65,.192,2],[.36,.12,.54,.26,3],[.63,.09,.39,.39,3]],
      pass:[[0,0,1,.34,2],[.29,-.16,.8,.176,1],[.44,.1,.7,.16,2],
        [-.55,.16,.41,.27,3],[-.28,-.04,.59,.111,1]],
      comb:[[0,0,1,.149,1],[-.21,.13,.87,.102,1],[-.41,0,.65,.078,2],
        [-.54,.24,.56,.117,1],[.21,-.14,.51,.128,1],[.51,.08,.72,.146,2],[.72,.16,.4,.2,3]],
      saddle:[[0,0,1,.302,2],[-.28,.17,.65,.25,2],[-.47,.11,.41,.47,3],
        [-.78,.23,.33,.33,2],[.26,-.13,.78,.31,3],[.54,.05,.54,.23,3]],
      wall:[[0,0,1,.34,3],[-.39,.03,.81,.24,2],[.43,-.04,.86,.23,2],
        [.65,-.13,.77,.19,2],[.83,.12,.33,.27,3]],
      isolated:[[0,0,1,.19,1],[.22,.14,.59,.24,3],[-.45,-.09,.32,.15,1],[.61,-.04,.31,.27,3]]
    };
    const scarpAt=bearing=>{
      if(bearing===-56)return scarps.moon;
      if(bearing===-64)return scarps.pass;
      if([-84,-47,35,-111,48,-7,-129,-43,80,133].includes(bearing))return scarps.comb;
      if([12,-71,77,-145,176,92,165,-105,30,-118,-178].includes(bearing))return scarps.wall;
      if([-49,42,-137,-65,121,24,139,-158,-79,109,153,2].includes(bearing))return scarps.saddle;
      return scarps.isolated;
    };
    // Along the skyline a single tree can cover just 3-12 pixels. A small,
    // mipmapped sheet preserves the fine branches at every viewing distance.
    // Each silhouette is rooted in a real ledge, never in screen coordinates.
    function groveAtlas(){
      const tile=64,size=tile*4,data=new Uint8Array(size*size*4);
      for(let n=0;n<16;n++){
        const ox=n%4*tile,oy=(n>>2)*tile;
        function dab(x,y,w,h){
          for(let j=Math.max(2,Math.floor(y-h));j<=Math.min(tile-3,y+h);j++){
            const v=(j-y)/h;
            for(let i=Math.max(2,Math.floor(x-w));i<=Math.min(tile-3,x+w);i++){
              const u=(i-x)/w;
              if(u*u+v*v<1)data[4*((oy+j)*size+ox+i)]=255;
            }
          }
        }
        function stroke(x,y,u,v,r){
          const count=Math.ceil(Math.hypot(u-x,v-y));
          for(let i=0;i<=count;i++){
            const t=i/count,w=r*(1-.43*t);
            dab(x+(u-x)*t,y+(v-y)*t,w,w);
          }
        }
        const lean=rand(-13,13),bend=rand(-5,5);
        const stem=t=>32+lean*t+bend*sin(5*t);
        for(let j=0;j<5;j++)stroke(stem(j*.2),3+10*j,stem(j*.2+.2),13+10*j,2.2-j*.34);
        const tiers=4+n%4;
        for(let j=0;j<tiers;j++){
          const t=(j+rand(.22,.7))/tiers;
          const height=.16+.74*t, x=stem(height), y=3+50*height;
          const sign=(j+n)%2===0?1:-1;
          const len=rand(13,21)*(1-.64*t),end=x+len*sign;
          const top=y+rand(5,10);
          stroke(x,y,end,top,1.45);
          for(let i=0;i<11;i++){
            const t=i*.1,bx=x+(end-x)*t,by=top+rand(-.5,2.7)-7*(t-.64)**2;
            dab(bx,by,rand(3,7),rand(1.5,3.7));
            for(let k=0;k<5;k++)dab(bx+rand(-5,5),by+rand(-2,4),rand(.57,2.5),rand(.8,2.8));
          }
        }
        for(let i=0;i<26;i++)dab(stem(1)+rand(-7,7),rand(52,57),rand(1,4),rand(.9,3));
      }
      const texture=new T.DataTexture(data,size,size,T.RGBAFormat);
      texture.generateMipmaps=true;
      texture.minFilter=T.LinearMipmapLinearFilter;
      texture.magFilter=T.LinearFilter;
      texture.needsUpdate=true;
      return texture;
    }
    const grove={value:groveAtlas()};
    const vertexShader=`
      attribute vec4 strata;
      varying vec3 vPoint, vNormal, vEye;
      varying vec4 vWash;
      void main(){
        vPoint=position; vNormal=normal; vWash=strata;
        vec4 world=modelMatrix*vec4(position,1.);
        vEye=world.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`;
    const fragmentShader=`
      varying vec3 vPoint, vNormal, vEye;
      varying vec4 vWash;
      uniform sampler2D uGrain, uGrove;
      uniform vec3 uMoon, keyDirection;
      uniform float uNight, uTime, uLayer;
      void main(){
        vec3 view=normalize(vEye);
        float incident=dot(view,uMoon);
        float reach=length(vEye);
        float alpha=1.;
        bool pine=vWash.z>0.;
        bool tower=vWash.z<0.;
        if(pine){
          alpha=smoothstep(.095,.79,texture2D(uGrove,vWash.zw).r);
          if(alpha<.025)discard;
        }
        // Broad seams persist through the whole face. Fine splits follow
        // their bends and fade before falling below the pixel footprint.
        vec2 uvRock=vec2(vPoint.x-vPoint.z*.81,vPoint.z+vPoint.x*.79);
        vec3 field=texture2D(uGrain,uvRock*.0021+vPoint.y*vec2(.00042,-.00018)).rgb;
        vec3 ink=texture2D(uGrain,uvRock*.0075+field.rg*.028+vPoint.y*.00086).rgb;
        vec3 n=normalize(vNormal+vec3(ink.r-.5,0.,ink.g-.5)*1.16);
        float seam=smoothstep(.45,.83,field.b*.52+ink.g*.48);
        float exposed=clamp(.48+vWash.y*.44+.26*(ink.b-.5)-seam*.25,.08,1.);
        float direct=smoothstep(-.22,.9,dot(n,keyDirection));
        float green=smoothstep(.29,.85,n.y)*smoothstep(.18,.61,field.r);
        float rim=pow(1.-clamp(dot(-view,n),0.,1.),3.)*max(dot(n,keyDirection),0.);
        float value=(.18+direct*.84+rim*.42)*exposed*(1.-green*.72);
        vec3 shadow=mix(vec3(.026,.077,.104),vec3(.002,.008,.025),uNight);
        vec3 stone=mix(vec3(.52,.579,.56),vec3(.065,.158,.242),uNight);
        vec3 col=mix(shadow,stone,value);
        col*=1.-green*vec3(.23,.015,.23);
        if(pine)col=shadow*vec3(.68,1.08,.86)*(.78+.7*field.g);
        // Luminous vapour pools in the gorges, falling away toward the zenith.
        float sheen=pow(clamp(incident,0.,1.),9.);
        // Light grazing the high ledges separates the luminous stone from
        // pine-covered saddles. Tower colours interpolate across each eave.
        float crown=smoothstep(.54,1.03,vWash.x);
        // The west face is in shadow. A second, diffuse blue bounce from
        // the sea picks out the ribs on the unlit side of a high rock.
        float shoulder=smoothstep(.43,.95,-view.x)*smoothstep(.03,.53,-view.z);
        float uplight=smoothstep(-.65,.78,dot(n,vec3(.14,.72,.65)));
        if(!pine){
          col+=vec3(.089,.171,.215)*sheen*crown*exposed*(.5+1.4*direct+.73*rim);
          col+=vec3(.144,.223,.272)*uNight*shoulder*exposed*(.28+1.46*uplight)*(.42+crown)*(.59+.63*field.g);
        }else{
          float edgeLight=.35*ink.g+.65*vWash.y;
          col+=mix(vec3(.057,.103,.048),vec3(.024,.067,.048),uNight)*(.38+edgeLight);
          col+=vec3(.105,.121,.055)*edgeLight*edgeLight*(.37+.77*sheen);
        }
        if(!pine&&!tower&&uLayer<.8){
          // Gneiss: narrow light veins run down the steep face. Roots and
          // damp seams break that direction on the more horizontal beds.
          vec2 face=vec2(vPoint.x*.63-vPoint.z*.78,vPoint.y+vPoint.z*.21);
          vec3 grain=texture2D(uGrain,face*vec2(.025,.0051)+ink.rg*.026).rgb;
          float crack=1.-smoothstep(.015,.09,abs(grain.r-.4));
          float mica=smoothstep(.38,.74,.49*grain.b+.51*ink.r);
          float bank=smoothstep(.29,.74,n.y*.54+field.g*.41+grain.g*.33);
          col*=.81+.37*mica-.26*crack;
          col+=vec3(.088,.104,.128)*mica*mica*exposed*(.3+uplight);
          col=mix(col,col*vec3(.33,.61,.42)+vec3(.009,.03,.019)*field.g,bank*.84);
        }
        if(tower){
          float lamp=max(0.,vWash.w);
          float celadon=max(0.,-vWash.w);
          vec3 porcelain=mix(vec3(.96,.97,1.),vec3(.39,.77,.84),celadon);
          col=porcelain*vWash.y*(.71+.33*max(dot(normalize(vNormal),keyDirection),0.)+.24*sheen);
          col+=vec3(1.34,1.01,.57)*lamp*(.54+.87*uNight);
        }
        float sky=smoothstep(.015,.32,view.y);
        vec3 air=mix(mix(vec3(.50,.675,.80),vec3(.38,.59,.74),sky),
                     mix(vec3(.06,.144,.266),vec3(.014,.048,.126),sky),uNight);
        air+=sheen*mix(vec3(.34,.245,.15),vec3(.04,.068,.114),uNight);
        vec2 flow=vPoint.xz*.00082+vec2(uTime*.000087,uTime*.000043);
        vec2 fog=texture2D(uGrain,flow).rg;
        float height=vWash.x+.21*(fog.x-.5)+.11*(field.g-.5);
        float level=(vPoint.y-6.)/(52.+72.*uLayer)+.38*(fog.y-.5);
        float belt=1.-smoothstep(.01,.147,abs(level-.42-.18*fog.x));
        float veil=1.-smoothstep(-.06,.86,mix(height,level,.57));
        float haze=.036+.31*uLayer+.135*smoothstep(130.,570.,reach)+
                   .49*veil+(.075+.3*fog.x)*belt+.07*sheen;
        // Rain ribbons follow the high rock wall, not the image horizon.
        float line=level-.87-.34*(fog.x-.5)-.19*(ink.g-.5);
        float ribbon=exp2(-63.*line*line)*smoothstep(.14,.86,fog.y)*sheen;
        haze+=ribbon*.32;
        air+=vec3(.093,.17,.20)*ribbon;
        if(tower)haze+=.10+.38*smoothstep(160.,418.,reach);
        col=mix(col,air,clamp(haze,0.,1.));
        alpha*=(.968-.16*uLayer)*smoothstep(-.09,.41,height);
        alpha*=smoothstep(48.,114.,reach)*(1.-uNight*smoothstep(.974,.985,incident));
        if(tower)alpha=min(1.,alpha*1.05);
        if(alpha<.007)discard;
        gl_FragColor=vec4(col,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;
    // Lofts share tilted beds of rock, but each sandstone needle, granite
    // pillar and broad ridge has its own taper, notches and broken shoulders.
    // Each successive row is (height, needle, pillar, ridge) in local units.
    const beds=[
      [-.48,2.39,2.27,2.51],[.04,1.76,1.69,1.94],[.27,1.37,1.4,1.57],
      [.41,1.05,1.22,1.44],[.49,.93,.98,1.22],[.55,.84,.96,1.23],
      [.575,.77,1.03,1.01],[.684,.72,.987,.95],[.731,.65,.84,.71],
      [.789,.48,.86,.66],[.807,.51,.91,.59],[.863,.46,.85,.49],
      [.91,.405,.82,.42],[.931,.33,.72,.44],[.966,.3,.736,.39],
      [.987,.2,.63,.32],[1,.115,.511,.16]
    ];
    const detail=[
      beds,
      beds.filter((_,i)=>![3,6,9,12].includes(i)),
      beds.filter((_,i)=>![3,5,7,9,11,14].includes(i)),
      beds.filter((_,i)=>[0,1,4,7,10,13,15,16].includes(i))
    ];
    const arcs=[];
    groups.forEach((clusters,layer)=>{
      const material=new T.ShaderMaterial({
        transparent:true,depthWrite:true,vertexShader,fragmentShader,
        uniforms:{uTime:clock,uLayer:{value:layer*.5},uNight:skyUniforms.uNight,
                  uMoon:skyUniforms.uMoon,keyDirection:skyUniforms.keyDirection,
                  uGrain:skyUniforms.uGrain,uGrove:grove}
      });
      // Each arc has its own bounds so most of the mountains are culled
      // before the vertex stage in a normal forward flight.
      const positions=[],wash=[],indices=[],spans=[];
      function finishArc(sector){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        g.setAttribute('strata',new T.Float32BufferAttribute(wash,4));
        g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
        const mesh=new T.Mesh(g,material);
        mesh.name=['千松峰','云屏嶂','天际岫'][layer]+(sector?' · '+sector:'');
        mesh.renderOrder=-12-layer;
        arcs.push({mesh,spans:spans.splice(0)});
        ranges.add(mesh);
        positions.length=wash.length=indices.length=0;
      }
      function vertex(x,y,z,h,rib,u=0,v=0){
        const k=positions.length/3;
        positions.push(x,y,z); wash.push(y/h,rib,u,v);
        return k;
      }
      function pine(k,h,s,fan=1,sun=0){
        const x=positions[k*3],y=positions[k*3+1],z=positions[k*3+2];
        const az=Math.atan2(x,-z)+rand(-.31,.31),w=s*rand(.74,1.33)*fan;
        const dx=cos(az)*w,dz=sin(az)*w,tile=Math.floor(rand(0,16));
        const at=(u,v)=>vertex(x+dx*(u-.5),y+(v-.13)*s,z+dz*(u-.5),h,sun*v,
          (tile%4+.016+.968*u)*.25,((tile>>2)+.016+.968*v)*.25);
        const a=at(0,0),b=at(1,0),c=at(1,1),d=at(0,1);
        indices.push(a,b,c,c,d,a);
      }
      // A wind-twisted pine needs an overhanging arm. Only the last sprays
      // use the atlas. The woody fork has real depth against the bright sky.
      function cragPine(k,h,length,arm){
        const x=positions[k*3],y=positions[k*3+1],z=positions[k*3+2];
        const a=Math.atan2(x,-z),dx=cos(a),dz=sin(a);
        let last;
        for(const [t,rise,lean,r] of [[0,-.11,0,.049],[.12,.23,.073,.042],
          [.37,.46,.021,.033],[.71,.55,.15,.023],[1,.72,.22,.013]]){
          const px=x+length*(dx*arm*t-dz*lean);
          const pz=z+length*(dz*arm*t+dx*lean);
          const ring=positions.length/3;
          for(let j=0;j<5;j++){
            const angle=j*PI*.4;
            const id=vertex(px+cos(angle)*r*length,y+rise*length,pz+sin(angle)*r*length,h,-1.6);
            if(last!==undefined){
              const prev=last+j,next=(j+1)%5;
              indices.push(prev,id,ring+next,ring+next,last+next,prev);
            }
          }
          last=ring;
          if(t>.3){
            pine(ring,h,length*rand(.31,.48),1.82,rand(.46,.78));
            pine(ring+2,h,length*rand(.25,.34),2.24,.36);
          }
        }
      }
      // A continuous hexagonal roof sweep with lifted tips, recessed
      // windows, a second drip edge and a ringed finial. These share the
      // peak's vertex buffer, visibility range and motion at the map edge.
      function summit(x,z,h,az,design,scale){
        const [sides,radii,levels,spire,needle,open]=design;
        const steps=sides===4?12:6;
        const corners=Array.from({length:sides},(_,i)=>{
          const a=az+2*PI*i/sides+(sides===4?PI*.25:0);
          return [cos(a),sin(a)];
        });
        function band(profile,detail=steps,pier=0){
          const n=detail*sides;
          for(const [row,[y,r,light,glaze,tip=0,panes=false]] of profile.entries()){
            const first=positions.length/3;
            for(let i=0;i<n;i++){
              const s=Math.floor(i/detail),u=(i%detail)/detail;
              const a=corners[s],b=corners[(s+1)%sides];
              const corner=Math.abs(2*u-1)**4;
              const radius=scale*(r+tip*.25*corner);
              const frame=panes&&(i%3===0);
              const k=vertex(x+radius*(a[0]+u*(b[0]-a[0])),h+scale*(y+tip*corner),
                z+radius*(a[1]+u*(b[1]-a[1])),h,frame?.56:light,-1,frame?-.24:glaze);
              if(row&&(!pier||i%detail===0||i%detail===detail-1)){
                const next=first+(i+1)%n;
                indices.push(k-n,k,next,next,next-n,k-n);
              }
            }
          }
        }
        band([[-3,3.13,.041,-.4],[-.48,3.93,.19,-.42],[.15,4.1,.39,-.19],
          [.38,4.43,1.15,0],[.69,4.24,.77,0],[.74,2.9,.5,0]],1);
        let floor=.74;
        for(const [i,r] of radii.entries()){
          const cap=i===radii.length-1,wall=r*(sides===4?.635:.56);
          const e=floor+levels[i],top=e+(cap?spire:1.18+.13*r);
          const lift=(cap?1.12:.76)*(sides===4?1.19:1.);
          const charge=.43+.48*Math.sin(az*2.1+i*1.7)**2;
          band([[floor,wall+.47,.57,-.32],[floor+.23,wall+.39,1.28,0],[floor+.28,wall,.77,0]]);
          if(open===i){
            // Recess the lantern core behind a ring of free columns. The
            // sky is visible through the gallery from an oblique angle.
            band([[floor+.25,wall,.79,0],[e-.36,wall,.97,0]],12,1);
            band([[floor+.26,wall,.56,-.11],[floor+.26,wall*.49,.43,-.3],
              [floor+.58,wall*.39,.32,.48],[e-.82,wall*.33,.41,1.36],
              [e-.36,wall*.52,.35,-.16],[e-.36,wall+.12,.29,-.22]]);
          }else band([[floor+.28,wall,.78,0],[floor+.36,wall,.45,charge*.71,0,true],
            [e-.56,wall,.21,charge,0,true],[e-.36,wall+.12,.28,-.22]]);
          band([[e-.36,wall+.12,.28,-.22],[e-.15,r-.72,.35,-.39,.21],
            [e-.05,r,.85,-.12,.83*lift],[e+.19,r,1.61,0,lift],
            [e+.31,r-.25,1.11,-.27,.79*lift],[e+.47,r-.84,.55,-.86,.37*lift],
            [e+.79,r-1.4,.48,-.9,.11*lift],[top,cap?.43:radii[i+1]*.63,.81,-.45]]);
          floor=top-.05;
        }
        band([[floor,.52,.77,0],[floor+.32,.94,1.55,0],[floor+.88,.47,.7,.1],
          [floor+1.18,.64,1.2,0],[floor+1.56,.29,.65,0],[floor+2.15,.53,1.42,.09],
          [floor+2.43,.25,1.01,0],[floor+Math.max(needle,2.62),.02,1.47,0]],1);
      }
      function crag(x,z,h,width,depth,az,type,rank,lean,design,scale=1){
        const base=positions.length/3;
        const dx=cos(az),dz=sin(az);
        const sides=[30,24,19,11][rank],rows=detail[rank];
        const slope=rand(-.31,.3),phase=rand(0,2*PI);
        const cut=rand(.05,.2),tilt=rand(-.15,.15);
        const terrace=rand(-.08,.09),groves=rand(.43,1.22);
        const ribs=Array.from({length:sides},(_,i)=>{
          const a=2*PI*(i+rand(-.19,.19))/sides;
          const rib=rand(-.24,.21)+.109*sin(6*a+phase);
          const radius=1+rib+.144*sin(3*a+phase)+.075*cos(5*a-phase);
          return {u:cos(a)*radius,v:sin(a)*radius,rib,
                  fault:rand(-.046,.036)+.039*cos(3*a+phase),crack:rand(-.05,.03)};
        });
        rows.forEach((bed,row)=>{
          const t=bed[0],radius=bed[type];
          const shelf=sin(t*PI),bend=.066*sin(t*7+phase),neck=.06*cos(t*9+phase);
          const offset=rand(-.024,.024),chip=Math.min(.009,.22*(t-(rows[row-1]?.[0]??-1)));
          for(let j=0;j<sides;j++){
            const {u,v,rib,fault,crack}=ribs[j];
            const f=radius*(1+rand(-.074,.072)+offset+.067*sin(15*t+phase+6*rib));
            const du=width*(u*f+lean*t+bend);
            const dv=depth*(v*f+slope*t+neck);
            const a=x+dx*du-dz*dv, b=z+dz*du+dx*dv;
            // Ripples in the erosion line are coherent down each stone rib.
            // The crest falls away asymmetrically, revealing a fluted flank.
            const brokenTop=t*t*t*(crack+tilt*u*.52-cut*Math.abs(v));
            let y=h*(t+fault+brokenTop+terrace*shelf+rand(-chip,chip));
            if(design){
              const dist=Math.hypot(du-width*(lean+.066*sin(7+phase)),dv-depth*(slope+.06*cos(9+phase)));
              const ledge=T.MathUtils.smoothstep(dist,3.6*scale,10.3*scale);
              // Seat the plinth on a level shelf, leaving the outer rim
              // ragged. Do not cut a large level plane across the summit.
              const top=h+(.81*rand()-.30)*scale-ledge*(1.2+3.3*(1+fault*10));
              y=row===rows.length-1?T.MathUtils.lerp(top,Math.min(y,top),ledge):Math.min(y,top-.66);
            }
            const k=vertex(a,y,b,h,rib*2.7+rand(-.15,.15));
            if(row){
              const nxt=base+row*sides+(j+1)%sides;
              indices.push(k-sides,k,nxt,nxt,nxt-sides,k-sides);
            }
          }
        });
        const tx=width*(lean+.066*sin(7+phase)),tz=depth*(slope+.06*cos(9+phase));
        const crown=vertex(x+dx*tx-dz*tz,h,z+dz*tx+dx*tz,h,.07);
        for(let j=0;j<sides;j++)indices.push(crown,crown-sides+(j+1)%sides,crown-sides+j);
        if(design)summit(positions[crown*3],positions[crown*3+2],h,az,design,scale);
        // Broken stands, with some exposed rock between the groups. Smaller
        // trees spill down selected buttresses instead of encircling every peak.
        const counts=[8,5,3,2],size=[3.2,3.45,3.65,2.68][rank];
        for(let i=0;i<counts[rank]*groves;i++){
          const rim=rand()<.59;
          const row=rim?rows.length-1:Math.floor(rand(.43,.92)*rows.length);
          const start=Math.floor(rand(0,sides)),length=Math.floor(rand(2,rim?7:5));
          for(let j=0;j<length;j++){
            const k=base+row*sides+(start+j)%sides;
            if(design&&positions[k*3+1]>h-5&&Math.hypot(positions[k*3]-positions[crown*3],positions[k*3+2]-positions[crown*3+2])<5*scale)continue;
            const s=size*rand(.55,1.28)*(j===0&&rim?1.44:1)*(design?1.22:1);
            pine(k,h,s);
          }
        }
        if(layer===0&&rank<2&&h>29){
          // Work in an independent sequence so changing one copse never
          // moves the next peak or its pavilion.
          const returnSeed=seed;
          const shoulder=rows.length-(design?3:4);
          const edge=base+shoulder*sides;
          if(design){
            const sign=design===plans[-56]?-1:1;
            cragPine(edge+Math.round(sides*(sign<0?.414:.086)),h,width*.24+3.1,sign);
            cragPine(edge-sides+Math.round(sides*(sign<0?.11:.375)),h,width*.17+1.91,-sign);
          }
          for(let q=0;q<(design?5:3);q++){
            const row=shoulder-Math.floor(rand(0,Math.min(8,shoulder-1)));
            const j0=Math.floor(rand(.01,.44)*sides);
            const count=Math.floor(rand(2,6));
            for(let j=0;j<count;j++){
              pine(base+row*sides+(j0+j)%sides,h,rand(1.7,3.6),rand(1.18,1.71),rand(.13,.61));
            }
          }
          seed=returnSeed;
        }
      }
      for(const [id,[bearing,d,h,w,scale]] of clusters.entries()){
        const start=positions.length,first=indices.length;
        seed=163748+layer*5281+(bearing+180)*981337;
        const a=bearing*PI/180,spine=a+rand(-.49,.49);
        const x=sin(a)*d,z=-cos(a)*d;
        const across=rand()<.5&&bearing!==-56?-1:1;
        const lean=rand(-.43,.42),dx=cos(spine),dz=sin(spine);
        // Relief runs along a fault: a distinct peak, a tight broken spur
        // and an asymmetric sequence of low rock shelves on the other side.
        const outcrops=scarpAt(bearing);
        for(const [u,v,e,b,type] of outcrops){
          const t=w*across*(u+rand(-.061,.061)),s=w*(v+rand(-.076,.076));
          const cx=x+dx*t-dz*s,cz=z+dz*t+dx*s;
          const elevation=h*e*(e===1?rand(.955,1.053):rand(.75,1.14));
          const width=w*b*rand(.76,1.13),depth=w*b*rand(.54,.91);
          const rank=e<.6?Math.min(2,layer+1):layer;
          const rake=lean+rand(-.25,.25);
          const watch=plans[bearing]&&e===1;
          crag(cx,cz,elevation,width,depth,spine,watch?2:type,rank,watch?rake*.4:rake,watch?plans[bearing]:null,scale);
          if(e<.65)continue;
          const count=e===1?3:2;
          for(let i=0;i<count;i++){
            const side=i%2?1:-1;
            const along=width*(side*rand(.49,.93)+rake*.46);
            const front=depth*rand(-.21,.87);
            crag(cx+dx*along-dz*front,cz+dz*along+dx*front,elevation*rand(.47,watch?.79:.934),
                 width*rand(.13,.36),depth*rand(.29,.58),spine,2,3,rake*.6);
          }
        }
        const bounds=new T.Box3().setFromArray(positions.slice(start));
        spans.push({bounds,first,end:indices.length});
        if((id+1)%3===0||id===clusters.length-1)finishArc(Math.floor(id/3));
      }
    });
    const seen=new T.Frustum(),clip=new T.Matrix4(),offset=new T.Matrix4();
    return {
      setNight() { /* Uses the atmosphere's continuously interpolated night fraction. */ },
      update(time,delta,camera) {
        clock.value=time;
        if(!camera)return;
        // Full parallax in the cities. Ease into a second scale beyond the inhabited peaks
        // so even a flight to a corner of the map cannot pass through the distant scenery.
        const {x,z}=camera.position, d=Math.hypot(x,z);
        const drift=d<=70?0:(d-70-51*Math.tanh((d-70)/51))/d;
        ranges.position.set(x*drift,0,z*drift);
        // The sphere of a curved range includes a lot of empty sky. Test its
        // constituent peaks in local space and draw just the visible span.
        camera.updateMatrixWorld();
        offset.makeTranslation(x*drift,0,z*drift);
        seen.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(offset));
        for(const {mesh,spans} of arcs){
          let start=Infinity,stop=0;
          for(const {bounds,first,end} of spans)if(seen.intersectsBox(bounds)){
            start=Math.min(start,first);stop=end;
          }
          mesh.visible=stop>0;
          if(stop)(mesh.userData.originalArc||mesh.geometry).setDrawRange(start,stop-start);
        }
      }
    };
  };
})();
