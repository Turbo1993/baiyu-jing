/* 流苏与墨发 · motion lives in the deck frame, so a glance to the side
   carries the hair knot without rigidly rotating the entire ponytail. */
(function(){
  'use strict';
  window.createRiderSilk=function(T,{head,torso,root,reducedMotion=false,portable=false,wardrobe=false}){
    const {sin,cos,PI,abs,min,max,exp}=Math,{lerp,clamp,smoothstep}=T.MathUtils;
    const V=()=>new T.Vector3(),tau=PI*2,night={value:0};
    const atlas=window.baiyuSilkSources?.(T);
    const toDeck=new T.Matrix4(),crown=new T.Matrix4(),belt=new T.Matrix4();
    const span=9; // angular intervals per lock, from the binding to the tip
    let init=true,clock=0;
    function lock(x,y,z,length,width,seed,color,fan){
      return {anchor:V().set(x,y,z),at:V(),last:V(),jolt:V(),length,width,seed,color,fan,
        side:x<0?-1:1,rod:new Float32Array((span+1)*6)};
    }
    // The bundled inner hair carries the weight. A shallow second fan is
    // split into glancing edge strands, each with its own unequal taper.
    const locks=[];
    for(let i=0;i<7;i++){
      const u=i/3-1;
      locks.push(lock(.059*u,.164+.009*cos(4*i),.077-.014*u*u+.005*sin(1.64*i),
        1.09-.20*abs(u)+.085*cos(3.3*i),.032+.005*cos(4.1*i),i*2.38,
        [0x151929,0x1b2130,0x23273a][i%3],u*.13));
    }
    for(let i=0;i<18;i++){
      const s=i%2?1:-1,k=.5+.5*cos(2.73*i);
      locks.push(lock(s*(.021+.037*k),.148+.014*sin(i*3.7),.077+.013*cos(i*.68),
        .58+.39*k+.10*sin(i*2.32),i%3?.0042+.002*k:.0092,1.2+i*1.53,
        i%4?0x172039:0x303043,s*(.084+.125*k)));
    }
    // Looser lower tier rooted behind each ear. The longer flow and the
    // denser strand cluster at the nape move together while walking.
    const curtain=[];
    for(const s of [-1,1]){
      for(let j=0;j<4;j++){
        const f=lock(s*(.045+.0076*j),.122+.006*sin(j*1.5),.033+.012*(3-j),
          .80+.094*cos(j*1.27+s*.3),j<3?.0265:.0093,2.15*j+.37*s,0x1d1c2c,s*(.072+.033*j));
        f.loose=1;curtain.push(f);
      }
    }
    // At rest the outer wisps nest in the heavier locks. Grade the cut
    // towards the middle so the last visible tips belong to the core.
    for(const f of [...locks,...curtain]){
      f.lane=f.anchor.x/.059;
      const fine=f.width<.011;
      f.restLength=f.loose?f.length:.992-.119*f.lane*f.lane+.093*sin(f.seed*2.3)-(fine?.084:0);
      f.restWidth=fine?.0034+.27*f.width:.014+.66*f.width;
    }
    const sashes=[
      lock(-.116,.027,.102,1.60,.056,.62,0xd7f4eb,-.34),
      lock( .122,.027,.102,1.44,.061,3.13,0x7cc3c5,.43),
      lock(-.127,.025,.108,1.29,.026,2.96,0x52b8bc,-.53),
      lock( .115,.019,.101,1.64,.024,1.82,0xb2e5e6,.29)
    ];
    const knots=[
      lock(-.035,.224,.065,1.07,.014,1.91,0x9abbc5,-.26),
      lock( .033,.220,.068,.952,.012,3.82,0xa5cad2,.26)
    ];

    // The same centreline tangent that bends the geometry steers a broad
    // fibre highlight. A coloured secondary lobe is shifted along the hair.
    function makeFinish(ribbon,fine){
      const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,
        roughness:ribbon?.65:.81});
      if(ribbon||fine)Object.assign(m,{transparent:true,depthWrite:false,forceSinglePass:true,
        blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
        blendSrcAlpha:wardrobe?T.OneFactor:T.ZeroFactor,blendDstAlpha:wardrobe?T.OneMinusSrcAlphaFactor:T.OneFactor,blendEquationAlpha:T.AddEquation});
      m.onBeforeCompile=shader=>{
        shader.uniforms.threadNight=night;
        shader.uniforms.strandSilk={value:ribbon?atlas?.weave:atlas?.side};
        const vary='varying vec3 vThread; varying vec2 vLoom;\n';
        shader.vertexShader=vary+'attribute vec3 thread;\n'+shader.vertexShader
          .replace('#include <begin_vertex>',`
            #include <begin_vertex>
            vThread=normalMatrix*thread;
            vLoom=uv;
          `);
        shader.fragmentShader=vary+'uniform sampler2D strandSilk; uniform float threadNight;\n'+shader.fragmentShader
          .replace('#include <opaque_fragment>',`
            vec3 fibre=normalize(vThread);
            vec3 viewer=normalize(vViewPosition);
            vec3 source=normalize(mat3(viewMatrix)*mix(vec3(-.91,.66,.58),vec3(-.637,.425,-1.),threadNight));
            vec3 tint=mix(vec3(1.,.88,.71),vec3(.50,.81,1.),threadNight);
            float specAxis=dot(fibre,normalize(source+viewer));
            float grazing=1.-abs(dot(viewer,normal));
            float edge=grazing*grazing;
            ${ribbon?`
              float transverse=abs(vLoom.x*2.-1.);
              float hem=smoothstep(.84,.94,transverse);
              float t=.5-.5*cos(6.283*vLoom.y);
              vec2 xy=vec2(954.+58.*sin(t*3.75)-38.*t+108.*(vLoom.x-.5),96.+732.*t);
              vec3 silk=texture2D(strandSilk,vec2(xy.x/1536.,1.-xy.y/1024.)).rgb;
              float soft=exp2(-11.*specAxis*specAxis);
              vec3 shade=outgoingLight*.43+diffuseColor.rgb*.42;
              vec3 fill=shade*(.23+1.17*silk)+silk*.07;
              outgoingLight=fill+tint*(.019+.051*soft+.068*edge)+hem*vec3(.22,.119,.041);
              diffuseColor.a=(.54+.18*edge+.17*hem+.089*soft)*(1.-.87*smoothstep(.70,1.,vLoom.y));
            `:`
              float rib=sin(vLoom.x*31.416+sin(vLoom.y*9.)*.47);
              float lobe=exp2(-62.*pow(abs(specAxis-.14),2.));
              float glow=exp2(-21.*pow(abs(specAxis+.18),2.));
              float key=.36+.64*max(0.,dot(normal,source));
              float strands=sin(vLoom.x*107.3+vLoom.y*12.6+rib*.31);
              float brush=.5+.5*cos(vLoom.x*8.7-2.6*vLoom.y);
              // Blended direction changes the sampled fibres without
              // slipping the woven UVs when the head turns.
              vec2 card=vec2(.303+.053*cos(6.283*vLoom.x)+.023*sin(8.*vLoom.y),.59-.22*vLoom.y);
              vec3 locks=texture2D(strandSilk,card).rgb;
              outgoingLight*=.46+.12*rib+.092*strands;
              outgoingLight+=locks*(.56+.16*brush+.06*strands);
              outgoingLight+=vec3(.005,.005,.011)*(.52+.21*strands+.41*brush)*(.65+key);
              outgoingLight+=vec3(.002,.002,.005)+key*(tint*lobe*.074+vec3(.046,.039,.064)*glow);
              outgoingLight+=tint*(.021+.036*key)*edge*edge;
              vec3 bound=locks*(.751+.13*brush+.075*rib)+outgoingLight*.159+vec3(.002,.002,.004);
              outgoingLight=mix(bound,outgoingLight,smoothstep(.065,.42,vLoom.y));
              ${fine?`diffuseColor.a=.66*(1.-smoothstep(.49,1.,vLoom.y))*(1.-.52*edge);`:''}
            `}
            #include <opaque_fragment>
          `);
      };
      m.customProgramCacheKey=()=>ribbon?'silk-band-v21':fine?'fine-ink-v20':'hair-glint-v20';
      return m;
    }
    const xAxis=V(),up=V(),p=V(),tangent=V(),lhs=V(),rhs=V();
    function makeBundle(name,group,frame,ribbon,waist,fine=false){
      const cuts=[0,.036,.088,.18,.5,.82,.912,.964,1];
      const rows=portable?(ribbon?22:fine?12:19):ribbon?36:fine?19:26;
      const columns=ribbon?cuts.length:fine?5:portable?6:8,stride=rows*columns;
      const count=group.length*(rows+1)*columns,indices=[],col=[],uv=[],section=[];
      const gold=new T.Color(0xffd692),jade=new T.Color(0x36969e);
      // The ribbon has a concave fold, two woven borders and a narrow selvedge.
      for(let i=0;i<columns;i++){
        const a=tau*i/columns;
        section.push(ribbon?[2*cuts[i]-1,.175*sin(PI*cuts[i]),.26*cos(PI*cuts[i]),1]:
          [cos(a),.58*sin(a),cos(a),sin(a)/.58]);
      }
      for(const [index,f] of group.entries()){
        const dye=new T.Color(f.color),base=index*(stride+columns),ink=new T.Color();
        for(let j=0;j<=rows;j++){
          const v=j/rows;
          for(let i=0;i<columns;i++){
            const u=ribbon?cuts[i]:i/columns;
            ink.copy(dye);
            if(ribbon){
              const k=min(i,columns-i-1);
              if(k===1)ink.copy(gold);
              if(k===2)ink.lerp(jade,.6);
              ink.multiplyScalar(.89+.11*cos(v*17+f.seed));
            }else ink.multiplyScalar(.72+.21*sin(i*4.81+f.seed)+v*.24);
            col.push(ink.r,ink.g,ink.b);uv.push(u,v);
            if(j===rows||(ribbon&&i===columns-1))continue;
            const a=base+j*columns+i,b=i===columns-1?a-i:a+1;
            if(ribbon)indices.push(a,a+columns,b,b,a+columns,b+columns);
            else indices.push(a,b,a+columns,b,b+columns,a+columns);
          }
        }
      }
      const g=new T.BufferGeometry();
      g.setIndex(indices);
      g.setAttribute('color',new T.Float32BufferAttribute(col,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      function moving(label){
        const a=new T.BufferAttribute(new Float32Array(count*3),3);
        a.setUsage(T.DynamicDrawUsage);g.setAttribute(label,a);return a;
      }
      const position=moving('position'),normal=moving('normal'),thread=moving('thread');
      const mesh=new T.Mesh(g,makeFinish(ribbon,fine));
      mesh.name=name;g.boundingSphere=new T.Sphere(V().set(0,1,.60),2.5);
      root.add(mesh);
      return {group,frame,ribbon,waist,position,normal,thread,section,rows,columns};
    }
    const bundles=[
      makeBundle('墨发',locks.slice(0,7),crown,false,false),
      makeBundle('披发',curtain,crown,false,false),
      makeBundle('鬓边流丝',locks.slice(7),crown,false,false,true),
      makeBundle('云绦',sashes,belt,true,true),
      makeBundle('系玉',knots,crown,true,false)
    ];

    // Express the response as angular springs along the length, so rapid
    // changes in airflow propagate down the strand while every segment
    // retains its rest length. Each pair uses the exact damped solution.
    function spring(a,i,target,w,dt){
      if(init){a[i]=target;a[i+1]=0;return;}
      const x=a[i]-target,u=a[i+1],d=.72*w,b=.694*w;
      const decay=exp(-d*dt),c=decay*cos(b*dt),s=decay*sin(b*dt)/b;
      a[i]=target+c*x+s*(u+d*x);
      a[i+1]=c*u-s*(d*u+w*w*x);
    }
    function shape(f,b,dt,h){
      const {ribbon,waist,frame}=b,{flow,rush,dive,pull,drive,slip,turn,accel,brake}=h;
      const {seed,side,fan,rod,at,last,jolt}=f;
      at.copy(f.anchor).applyMatrix4(frame);
      // A tossed head or a roll of the hips pulls on the first links.
      if(init||reducedMotion)jolt.set(0,0,0);
      else if(dt>0){
        lhs.subVectors(last,at).multiplyScalar(1/dt).clampLength(0,1.85);
        jolt.lerp(lhs,1-exp(-dt*16));
      }
      last.copy(at);
      const loose=ribbon?1:f.width<.011?.75:.37;
      const t=clock+seed;
      const breeze=.075*sin(clock*.74)+.043*sin(clock*1.431+.73);
      const wind=clamp(flow+.064*drive+.055*max(0,accel),0,1);
      const flick=(.55+.45*wind)*loose;
      for(let j=0;j<=span;j++){
        const v=j/span,mid=smoothstep(v,.01,.68),tail=v*v,near=1-smoothstep(v,.02,.44);
        const nape=f.loose||0;
        if(h.walk&&!ribbon){
          // A common S-curve carries the mass of hair. Open over the
          // shoulders, then sweep the edges inward to join just above
          // the ends. The lighter locks drift a little along this arc.
          const {seat,swing,run,flare}=h.walk;
          const fall=smoothstep(v,.36,.93),tide=clock*.66-4.3*v;
          const outer=(.60*slip-.28*turn)*(.29+.71*wind);
          const gather=f.lane*(.243*near+.085-.236*fall+.066*nape*near)*(1-.61*wind-.20*seat);
          const lift=(.10*sin(t-6.7*v)+.056*cos(t*1.19-5*v))*(f.width<.011?1.22:.46);
          const sway=.39*sin(tide)+.132*cos(tide*1.64)+breeze;
          const yaw=gather+sway*(.23+.77*mid)+lift+outer*(.18+mid)+
            ((reducedMotion?0:.115+.086*run)*swing+.15*jolt.x)*mid;
          const dip=1.27-.27*near-.24*fall-.077*seat+.065*nape-.87*wind-.23*flare+
            .066*cos(tide+.84)+lift*.52-.105*jolt.y*mid;
          const w=32*(1-.68*v)*(1+.23*wind),k=j*6;
          spring(rod,k,clamp(yaw,-1.22,1.22),w,dt);
          spring(rod,k+2,clamp(dip,.085,1.44),w*.91,dt);
          spring(rod,k+4,.22*side+.34*sin(tide+seed),w*1.13,dt);
          continue;
        }
        const phase=t-v*(7.7+1.63*loose+.6*cos(seed));
        const wave=sin(phase)+.42*sin(phase*1.91+seed)+.17*sin(phase*3.34+2.5);
        const curl=cos(phase*.8+seed*.17)+.32*cos(phase*2.28-.63);
        // In a right bank the tips stream to port. Keep the bases of the
        // wide sashes clear of the back of the coat before catching the turn.
        const outer=(.60*slip-.28*turn)*(.29+.71*wind);
        let yaw=fan*(1.28-.32*wind+.12*sin(phase))+
          outer*(.13+.95*mid+.23*tail)+breeze*(.24+mid)+
          flick*(.116+.223*tail)*wave+jolt.x*(.08+.18*mid);
        const air=1-smoothstep(wind,.035,.61);
        if(!ribbon){
          const falling=smoothstep(v,.27,.77);
          const cross=.32+.45*sin(clock*.54-4.2*v)+.13*cos(clock*.93-v*6.9);
          const arch=f.lane*(.26*near+.066-.29*falling+.064*nape*near);
          const wake=outer*(.21+mid)+breeze*(.24+mid)+.121*sin(clock*.73-v*5.1);
          yaw=lerp(yaw,wake+fan*.73,.34)+air*(arch+.91*cross*(.21+mid)+.073*wave);
        }
        if(waist)yaw+=side*near*(.31+.09*wind);
        let dip;
        if(waist){
          dip=lerp(.73-.47*mid,.12-.16*mid,wind)+side*.075+.085*near;
        }else{
          const fall=ribbon?1.02:1.21+.044*nape;
          if(ribbon)yaw+=side*air*(.11+.117*sin(3*v+clock*.87));
          dip=lerp(fall-.13*mid,ribbon?.22:.30+.12*mid,wind)
            +.047*cos(seed)-near*(ribbon?.35:.24);
          if(!ribbon)dip-=air*(tail*.176+.101*sin(clock*.74-v*5.39));
        }
        dip+=flick*curl*(.165+.22*tail)+.18*brake*(.7+.30*mid)
          +(.12*pull-.115*dive-.093*max(0,accel))*(.45+.55*mid)
          -.13*jolt.y*mid-.05*rush;
        if(h.walk){
          const {seat,pace,run,swing,flare}=h.walk;
          const air=reducedMotion?0:1;
          // A footfall first swings the knot then sends a smaller wave
          // towards its end. The longer belt ties curl around the lap.
          yaw+=air*(.116+.112*run)*swing*mid+.11*side*seat*mid;
          if(waist){
            // In meditation let the ties fall behind the hip before
            // curling on the floor. A gust should lift just the ends.
            yaw+=.13*side*near;
            yaw=lerp(yaw,side*(.54+.24*mid+1.34*tail+.26*sin(7*v+seed))+.12*wave*tail,seat);
            dip=lerp(dip+.30*(1-wind),.88-.51*mid-.22*tail+.096*curl-.09*sin(6*v+.5*seed),seat);
          }else dip-=seat*(.08+.11*mid);
          dip-=flare*(.31+.23*mid);
          dip+=air*.065*pace*sin(2*h.walk.phase-3.7*v);
        }
        if(!waist)dip=max(.085,dip);
        const twist=ribbon?.53*side+.98*sin(.74*phase+side*.57)+.34*curl+.86*outer*mid:
          .21*side+.39*sin(.63*phase)+.12*outer;
        const w=(ribbon?39:32)*(1-.70*v)*(1+.23*wind+.057*sin(seed));
        const k=j*6;
        const limit=h.walk&&waist?1.22+.91*h.walk.seat:1.22;
        spring(rod,k,clamp(yaw,-limit,limit),w,dt);
        spring(rod,k+2,clamp(dip,-.58,1.44),w*.91,dt);
        spring(rod,k+4,twist,w*1.13,dt);
      }
    }

    // A monotone march in arc length keeps the ties on the comb even when
    // the deck pitches through a dive. Lateral and up form a frame normal
    // to the tangent so silk edges don't narrow when the ribbon twists.
    function draw(b,dt,h){
      const {ribbon,waist,rows,columns,position,normal,thread,section}=b;
      const gathered=h.walk&&!ribbon;
      let k=0;
      for(const f of b.group){
        shape(f,b,dt,h);
        const {rod,at,width,length}=f;
        const settle=waist&&h.walk?h.walk.seat:0;
        const segment=(gathered?f.restLength*(1-.096*h.walk.seat):length*(1-.29*settle))/rows;
        p.copy(at);
        for(let j=0;j<=rows;j++){
          const v=j/rows,q=v*span,n=min(span-1,Math.floor(q)),a=6*n,t=q-n;
          const yaw=lerp(rod[a],rod[a+6],t),roll=lerp(rod[a+4],rod[a+10],t);
          const cy=cos(yaw),sy=sin(yaw);
          let dip=lerp(rod[a+2],rod[a+8],t);
          // As the belt settles, the updraft off the blade meets the hem
          // and rolls it back. No clipped vertices or stretched intervals.
          if(h.walk){
            const {seat,slope,across}=h.walk;
            const gap=p.y-p.x*across+p.z*slope;
            const floor=waist?.107+.022*seat:.048;
            if(gap<floor+.17){
              const down=Math.atan(slope*cy-across*sy);
              dip=lerp(min(dip,down-.024),dip,smoothstep(gap,floor,floor+.17));
            }
          }else if(waist)dip=lerp(min(dip,-.08),dip,smoothstep(p.y,.17,.39));
          const cd=cos(dip),sd=sin(dip),cr=cos(roll),sr=sin(roll);
          tangent.set(sy*cd,-sd,cy*cd);
          if(j)p.addScaledVector(tangent,segment);
          xAxis.set(cy,0,-sy);up.crossVectors(tangent,xAxis);
          lhs.copy(xAxis).multiplyScalar(cr).addScaledVector(up,sr);
          rhs.copy(up).multiplyScalar(cr).addScaledVector(xAxis,-sr);
          const w=gathered?f.restWidth*(.85+.29*sin(PI*v))*(1-.997*v**3.34):
            width*(ribbon?(.47+.53*smoothstep(v,0,.36))*(1-.91*v**6)*(1-.19*settle):
            (.83+.33*sin(PI*v))*(1-.996*v**2.94));
          for(let i=0;i<columns;i++){
            const [x,y,nx,ny]=section[i];
            const tail=ribbon?(.026*abs(x)-.026)*v**14:0;
            position.setXYZ(k,p.x+w*(x*lhs.x+y*rhs.x)+tail*tangent.x,
              p.y+w*(x*lhs.y+y*rhs.y)+tail*tangent.y,
              p.z+w*(x*lhs.z+y*rhs.z)+tail*tangent.z);
            const m=ribbon?-nx:nx;
            normal.setXYZ(k,m*lhs.x+ny*rhs.x,m*lhs.y+ny*rhs.y,m*lhs.z+ny*rhs.z);
            thread.setXYZ(k++,tangent.x,tangent.y,tangent.z);
          }
        }
      }
      position.needsUpdate=normal.needsUpdate=thread.needsUpdate=true;
    }
    const h={};
    function reset(){init=true;clock=0;}
    function update(dt,s={},walk=null){
      const m=s.motion||{},drive=reducedMotion?0:1;
      dt=clamp(dt,0,.125);
      h.walk=walk;
      h.flow=drive*clamp(m.flow??((s.speed||0)/29),0,1);
      h.turn=drive*clamp(m.turn??((s.turn||0)*.78),-1,1);
      h.slip=drive*clamp(m.slip??-h.turn,-1,1);
      h.rush=drive*clamp(m.rush??(s.boost||0),0,1);
      h.dive=drive*clamp(m.dive??(-(s.climb||0)/16),0,1);
      h.pull=drive*clamp(m.pull??((s.climb||0)/16),0,1);
      h.drive=drive*(m.drive||0);h.accel=drive*(m.accel||0);h.brake=drive*(m.brake||0);
      if(walk){
        h.flow=drive*(.13*walk.pace+.34*walk.run+.41*walk.flare);
        h.turn=walk.turn;h.slip=-.46*walk.turn;
        h.rush=h.dive=h.pull=h.drive=h.accel=h.brake=0;
      }
      night.value=s.night?1:0;
      clock+=drive*dt*(2.36+4.8*h.flow+1.95*h.rush);
      head.updateWorldMatrix(true,false);
      toDeck.copy(root.matrixWorld).invert();
      crown.multiplyMatrices(toDeck,head.matrixWorld);
      belt.multiplyMatrices(toDeck,torso.matrixWorld);
      for(const b of bundles)draw(b,dt,h);
      init=false;
    }
    update(0);
    return {update,reset};
  };
})();
