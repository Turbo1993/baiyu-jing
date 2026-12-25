/* 鹤引长风 · articulated birds and a passing sword immortal. Local forward is +Z. */
(function () {
  'use strict';
  window.createSkySpirits = function (T, world) {
    const sky = new T.Group(), TAU = Math.PI * 2, sides = [-1, 1];
    const {sin, cos, atan2, hypot} = Math;
    sky.name = '鹤引长风';
    world.scene.add(sky);
    const plumage = new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide});
    const brocade = new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.55});
    const ivory = '#faf8ee', pearl = '#d9e4e6', ink = '#152338', slate = '#314056';
    const gold = '#efbb66', jade = '#367988', black = '#121a26';
    const V = (x,y,z) => new T.Vector3(x,y,z);
    // Tessellate all surfaces of each rigid section into a single shared mesh.
    function section(draw) {
      const vertices = [], colors = [], indices = [];
      function surface(n,m,tint,point) {
        const first = vertices.length/3, color = new T.Color();
        for (let j=0;j<=m;j++) for (let i=0;i<=n;i++) {
          const u=i/n, v=j/m;
          vertices.push(...point(u,v));
          color.set(typeof tint==='function' ? tint(u,v) : tint);
          colors.push(color.r,color.g,color.b);
          if(i===n || j===m) continue;
          const a=first+j*(n+1)+i, b=a+n+1;
          indices.push(a,a+1,b, b,a+1,b+1);
        }
      }
      function oval(x,y,z,rx,ry,rz,tint) {
        surface(12,8,tint,(u,v)=>{
          const a=TAU*u, b=Math.PI*(v-.5);
          return [x+rx*cos(a)*cos(b), y+ry*sin(b), z+rz*sin(a)*cos(b)];
        });
      }
      function stem(p,q,r,s,tint) {
        const a=V(...p), delta=V(...q).sub(a);
        const axis=Math.abs(delta.x)<.9*delta.length() ? V(1,0,0) : V(0,1,0);
        const x=axis.cross(delta).normalize(), y=delta.clone().cross(x).normalize();
        surface(8,1,tint,(u,v)=>{
          const h=r+(s-r)*v;
          return a.clone().addScaledVector(delta,v).addScaledVector(x,h*cos(TAU*u))
            .addScaledVector(y,h*sin(TAU*u)).toArray();
        });
      }
      draw(surface,oval,stem);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    }
    const body=section((surface,oval,stem)=>{
      oval(0,0,-.08,.202,.182,.636,ivory);
      for (let i=-4;i<=4;i++) {
        const k=Math.abs(i)/4;
        stem([i*.027,.035,-.37],[i*.05,-.035,-.9+.14*k],.078,.006,k>.65?pearl:ivory);
      }
      // White nape, dark throat and an extended, shallow S curve in flight.
      const spine=new T.CatmullRomCurve3([
        V(0,.02,.325),V(0,.075,.55),V(0,.245,.69),
        V(0,.36,.78),V(0,.395,1.04),V(0,.445,1.25)
      ]);
      surface(14,24,(u,v)=>v>.29 && cos(TAU*u)<.38?black:ivory,(u,v)=>{
        const p=spine.getPoint(v), t=spine.getTangent(v);
        const r=.054+.074*(1-v)**4+.014*v;
        return [sin(TAU*u)*r,p.y+cos(TAU*u)*r*t.z,p.z-cos(TAU*u)*r*t.y];
      });
      oval(0,.445,1.27,.097,.097,.153,black);
      oval(0,.492,1.25,.094,.055,.12,ivory);
      oval(0,.533,1.276,.075,.031,.087,'#d32822');
      stem([0,.45,1.375],[0,.413,1.78],.061,.003,'#a28255');
      for(const s of sides) {
        oval(s*.091,.464,1.302,.012,.014,.014,gold);
        const ankle=[s*.081,-.103,-1.002], foot=[s*.113,-.123,-1.58];
        stem([s*.078,-.063,-.327],ankle,.041,.022,slate);
        oval(...ankle,.028,.029,.049,ink);
        stem(ankle,foot,.022,.014,black);
        for(let i=-1;i<=1;i++) stem(foot,[s*.12+i*.05,-.14,-1.8+.045*Math.abs(i)],.014,.003,black);
      }
    });
    // Shoulder and wrist are independent hinges. A convex folded vane gives each
    // feather a distinct edge in the backlight, even looking up from the bridge.
    function feather(surface,x,z,tx,tz,w,y,tint,bend) {
      const dx=tx-x,dz=tz-z,length=hypot(dx,dz);
      surface(4,8,tint,(u,v)=>{
        const d=(u*2-1)*w*(.45+.67*sin(v*Math.PI*.83))*(1-v**6);
        return [x+dx*v-d*dz/length, y+.018*sin(Math.PI*u)+.035*sin(Math.PI*v)+bend*v*v, z+dz*v+d*dx/length];
      });
    }
    const arm=section(surface=>{
      surface(12,4,ivory,(u,v)=>[
        .065+u*.965,.086*sin(Math.PI*u)+.064*sin(Math.PI*v),.28+.153*u-.632*v
      ]);
      for(let i=0;i<11;i++) {
        const f=i/10;
        feather(surface,.13+.835*f,.09+.08*f,.17+.92*f,-.724+.19*f,.09,.044*sin(Math.PI*f)-.012,i%2?ink:slate,-.053);
        feather(surface,.13+.835*f,.184+.105*f,.16+.93*f,-.402+.127*f,.094,.063*sin(Math.PI*f)+.024,i%3?ivory:pearl,-.032);
      }
    });
    const hand=section(surface=>{
      surface(12,4,ivory,(u,v)=>[u*.64,.042*sin(Math.PI*v)-.05*u*u,.433-.18*u*u-(.634-.38*u)*v]);
      for(let i=0;i<10;i++) {
        const f=i/9;
        feather(surface,.026+.42*f,.125+.125*f,.066+1.024*sin(1.68*f),-.551+.692*f*f,
          .098-.031*f,-.012-.029*f,i%2?ink:slate,-.058-.104*f);
      }
      for(let i=0;i<8;i++) {
        const f=i/7;
        feather(surface,.02+.44*f,.282+.04*f,.039+.656*sin(1.45*f),-.278+.395*f*f,
          .106,.026-.02*f,i%3?ivory:pearl,-.059);
      }
    });
    const flock=[];
    function assembleCrane(size,feathers) {
      const bird=new T.Mesh(body,feathers), wings=[];
      bird.name='丹顶鹤';
      bird.scale.setScalar(size);
      for(const side of sides) {
        const shoulder=new T.Mesh(arm,feathers), wrist=new T.Mesh(hand,feathers);
        shoulder.position.set(side*.051,.061,0);
        shoulder.scale.x=side;
        wrist.position.set(1.026,0,0);
        shoulder.add(wrist); bird.add(shoulder);
        wings.push({shoulder,wrist,side});
      }
      sky.add(bird);
      return {bird,wings};
    }
    function crane(far,lag,row,phase,size) {
      flock.push({far,lag,row,phase,...assembleCrane(size,plumage)});
    }
    crane(false,0,0,0,1);
    crane(false,4.2,-1,1.7,.91);
    crane(false,5.1,1,3.2,.96);
    crane(false,9.8,2,4.6,.87);
    crane(true,0,0,2,1.09);
    crane(true,5.9,-1,1,1.02);
    crane(true,6.3,1,0,1.04);
    crane(true,12.4,-2,3.4,.94);
    crane(true,13.1,2,4.5,.96);
    function pose(group,dx,dy,dz,roll) {
      group.rotation.set(-atan2(dy,hypot(dx,dz)),atan2(dx,dz),roll,'YXZ');
    }
    function fly(b,t) {
      const {far,lag,row,phase,bird,wings}=b;
      const rx=(far?117:74)+row*3.25, rz=(far?89:49)+row*2.8;
      const dir=far?-1:1, a=(far?.41:-.144)+dir*((far?.058:.083)*t-lag/(far?117:74));
      const lift=far?14:21.5, h=far?67:51;
      const climb=far?0:2.55*(1-cos(a))**2;
      const flap=t*(5.68+.06*phase)+phase;
      const beat=.065+.935*Math.max(0,Math.min(1,.5+1.4*sin(t*.78+phase*.41+.1)));
      bird.position.set(rx*sin(a),h-lift*cos(a)+7*sin(a)**2+climb+row*.73+.7*sin(t*.61+phase)-.056*beat*sin(flap),
        (far?-41:-37)+rz*cos(a));
      pose(bird,dir*rx*cos(a),dir*(lift+14*cos(a)+(far?0:5.1*(1-cos(a))))*sin(a)+3.1*cos(t*.61+phase),
        -dir*rz*sin(a),dir*(-.14-.069*sin(a*2))+.07*sin(t*.84+phase));
      beatWings(wings,flap,beat,sin(.83*t+phase));
    }
    function beatWings(wings,flap,beat,trim){
      for(const {shoulder,wrist,side} of wings) {
        shoulder.rotation.z=side*(.132+beat*.555*sin(flap)+.049*trim);
        wrist.rotation.z=-.144+beat*(.43*sin(flap-1.19)-.095);
        wrist.rotation.x=.071*beat*cos(flap);
      }
    }

    // The garden birds borrow the full sky crane's joints and geometry.
    // Each fades independently as it passes through the canopy or mist.
    world.makeGardenCrane=()=>{
      const feathers=plumage.clone();
      feathers.transparent=true;
      feathers.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          vec3 dir=normalize(vViewPosition);
          float edge=1.-abs(dot(normal,dir));
          // A cool silver lining on the contour of backlit primary feathers.
          float facing=dot(dir,mat3(viewMatrix)*normalize(vec3(.637,-.425,1.)));
          float back=smoothstep(.28,.95,facing);
          totalEmissiveRadiance+=back*(.17*diffuseColor.rgb+
            vec3(.18,.236,.276)*edge*edge*edge);
        `);
      };
      const {bird,wings}=assembleCrane(1,feathers);
      bird.name='闻声起鹤';
      bird.visible=false;
      return {
        hide(){bird.visible=false;},
        fly(p,velocity,roll,flap,beat,size,opacity){
          bird.visible=opacity>.015;
          if(!bird.visible)return;
          feathers.opacity=opacity;
          feathers.emissive.copy(plumage.emissive);
          bird.position.copy(p);
          bird.scale.setScalar(size);
          pose(bird,velocity.x,velocity.y,velocity.z,roll);
          beatWings(wings,flap,beat,sin(flap*.17));
        }
      };
    };

    const pilgrim=new T.Mesh(section((surface,oval,stem)=>{
      // Ridged blade, guard and wrapped grip.
      surface(4,4,(u,v)=>u===.5?jade:'#d7f5f2',(u,v)=>{
        const w=.115*(1-v**6);
        return [(u*2-1)*w,.035*sin(Math.PI*u),-.95+2.64*v];
      });
      stem([-.25,0,-.94],[.25,0,-.94],.045,.045,gold);
      stem([0,0,-.94],[0,0,-1.38],.037,.032,ink);
      oval(0,0,-1.39,.053,.045,.083,gold);
      for(const s of sides) oval(s*.058,.081,s*.24,.068,.063,.149,ink);
      // Horizontal elliptical folds: [height, width, depth, centre Z].
      function silk(rows,tint,pleats=0) {
        surface(32,rows.length-1,tint,(u,v)=>{
          const [y,w,d,z]=rows[Math.round(v*(rows.length-1))], a=TAU*u;
          const p=1+pleats*sin(a*8)*(1-v);
          return [w*cos(a)*p,y+pleats*(1-v)*sin(3*a),z+d*sin(a)*p];
        });
      }
      silk([[.108,.266,.48,-.122],[.49,.212,.332,-.073],[.96,.138,.11,0]],jade,.056);
      silk([[.186,.356,.649,-.336],[.27,.345,.55,-.235],[.71,.193,.275,-.075],[.99,.159,.131,0]],
        (u,v)=>v===0?gold:ivory,.088);
      silk([[.93,.154,.127,0],[1.16,.174,.13,.036],[1.373,.22,.128,.086],[1.45,.085,.079,.105]],pearl);
      silk([[.915,.176,.155,-.008],[1.008,.159,.139,.018]],gold);
      stem([-.14,1.388,.172],[.104,1.017,.134],.039,.024,jade);
      stem([.165,1.391,.164],[-.007,1.156,.159],.039,.024,jade);
      for(const s of sides) {
        const shoulder=[s*.17,1.338,.079], elbow=[s*.293,1.145,-.078], hand=[s*.353,1.004,-.32];
        stem(shoulder,elbow,.113,.142,ivory);
        oval(...shoulder,.119,.11,.114,ivory);
        stem(elbow,hand,.132,.182,ivory);
        stem(hand,[s*.362,.995,-.345],.184,.186,gold);
        oval(s*.364,1.07,-.383,.043,.049,.099,'#e9bca0');
      }
      const skin='#e7b89c';
      stem([0,1.368,.098],[0,1.543,.129],.076,.062,skin);
      oval(0,1.588,.139,.106,.14,.113,skin);
      oval(0,1.637,.111,.117,.124,.127,ink);
      oval(0,1.785,.067,.064,.062,.063,black);
      stem([-.119,1.745,.075],[.113,1.795,.075],.011,.008,gold);
      stem([0,1.637,.02],[0,1.353,-.725],.085,.015,ink);
    }),brocade);
    pilgrim.name='御剑云游';
    pilgrim.scale.setScalar(1.29);
    sky.add(pilgrim);
    // Shared translucent streamers, each side twisted independently in the wind.
    const gauze=new T.MeshBasicMaterial({color:'#b2f4f1',transparent:true,opacity:.68,depthWrite:false,side:T.DoubleSide});
    const scarves=sides.map(side=>{
      const g=new T.PlaneGeometry(1,1,1,28);
      const mesh=new T.Mesh(g,gauze);
      mesh.frustumCulled=false;
      pilgrim.add(mesh);
      return {side,pos:g.attributes.position};
    });
    const sparks=new T.BufferGeometry(), count=67, sparkPos=new T.BufferAttribute(new Float32Array(count*3),3);
    sparks.setAttribute('position',sparkPos.setUsage(T.DynamicDrawUsage));
    const energy=new T.BufferAttribute(new Float32Array(count*3),3);
    sparks.setAttribute('color',energy.setUsage(T.DynamicDrawUsage));
    const light=new T.PointsMaterial({color:'#ffda85',size:.148,vertexColors:true,transparent:true,opacity:.74,depthWrite:false,blending:T.AdditiveBlending});
    const trail=new T.Points(sparks,light);
    trail.frustumCulled=false;
    sky.add(trail);
    function route(t,out) {
      const a=t*.116+.69;
      return out.set(113*sin(a),68+14*cos(a)+4*sin(3*a),-32-110*cos(a));
    }
    const temp=V(0,0,0);
    function drift(t,camera) {
      route(t,pilgrim.position);
      route(t+.03,temp).sub(pilgrim.position);
      pose(pilgrim,temp.x,temp.y,temp.z,-.112+.11*sin(.53*t));
      const show=!camera||!camera.position||camera.position.distanceTo(pilgrim.position)>9;
      pilgrim.visible=trail.visible=show;
      if(!show)return;
      for(const {side,pos} of scarves) {
        for(let i=0;i<=28;i++){
          const u=i/28, f=u*9-4*t+side*1.1, w=.076*(1-u**5);
          const x=side*(.16+u*.32)+.195*u*cos(f), y=1.415+u*(.212*sin(f)-.28);
          const z=.048-u*(side===1?2.36:2.91);
          pos.setXYZ(2*i,x+w*sin(f),y+w*cos(f),z);
          pos.setXYZ(2*i+1,x-w*sin(f),y-w*cos(f),z);
        }
        pos.needsUpdate=true;
      }
      for(let i=0;i<count;i++) {
        const age=(i/count+1.12*t)%1;
        route(t-.128-age*age*.79,temp);
        const width=.036+age*.215, glow=(1-age*age)*(.86+.14*cos(i*21+t*6));
        energy.setXYZ(i,glow,glow,glow);
        sparkPos.setXYZ(i,temp.x+width*cos(i*62),temp.y+width*sin(i*74)-age*age*.28,temp.z+width*sin(i*33));
      }
      sparkPos.needsUpdate=energy.needsUpdate=true;
    }
    function setNight(night) {
      plumage.emissive.set(night?'#13202c':'#080806');
      brocade.emissive.set(night?'#172c35':'#070905');
      light.opacity=night?.91:.53;
      gauze.opacity=night?.73:.57;
    }
    function update(time,delta,camera) {
      for(const bird of flock) fly(bird,time);
      drift(time,camera);
    }
    setNight(false); update(0,0);
    return {setNight,update};
  };
})();
