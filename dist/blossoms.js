/* 桃花惊鹤 · Each touch releases petals from live branch tips. */
(function () {
  'use strict';
  window.createBlossomPlay=function(T,world,{reducedMotion=false}={}){
    const vec=(x,y,z)=>new T.Vector3(x,y,z);
    const {sin,cos,PI}=Math,{smoothstep,clamp}=T.MathUtils;
    const {twigs,shape,flowerPulse}=world.blossomGarden;
    const view={eye:vec(-2.77,13.15,19.85),look:vec(-5.56,14.7,13.7)};
    const focus=vec(-5.31,14.88,14.28);
    const anchor=twigs.reduce((p,{q})=>q.distanceToSquared(focus)<p.distanceToSquared(focus)?q:p,twigs[0].q).clone();
    const point=vec();
    // Test small overlapping volumes centred on real buds. In particular,
    // the empty sky between two widely spread arms is not a target.
    function hit(ray){
      let nearest=null,score=25;
      for(const {q,size} of twigs){
        point.copy(q);point.y+=.17*size;
        if(ray.origin.distanceToSquared(point)>625)continue;
        const along=point.sub(ray.origin).dot(ray.direction);
        if(along<.12||along>score)continue;
        const cross=Math.max(0,point.lengthSq()-along*along);
        const radius=clamp(.98*size+.125,.37,1.24);
        if(cross>radius*radius)continue;
        const value=along+1.35*cross/(radius*radius);
        if(value<score){nearest=q;score=value;}
      }
      if(!nearest)return null;
      const stop=ray.origin.distanceTo(nearest)-.29;
      for(const solid of world.solids){
        if(ray.intersectBox(solid,point)&&point.distanceTo(ray.origin)<stop)return null;
      }
      return nearest.clone();
    }

    const count=reducedMotion?25:142;
    const slots=reducedMotion?1:3;
    const silk=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x692b38});
    silk.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float margin=1.-abs(dot(normalize(vViewPosition),normal));
        totalEmissiveRadiance+=diffuseColor.rgb*(.29+.49*margin*margin);
      `);
    };
    const petals=new T.InstancedMesh(shape,silk,count*slots),vane=new T.Object3D();
    petals.instanceMatrix.setUsage(T.DynamicDrawUsage);
    petals.name='春风拂花';petals.visible=false;petals.frustumCulled=false;
    world.scene.add(petals);
    let seed=52721;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const tones=[0xffd4d1,0xffbdc7,0xff93ac,0xffe8d9,0xffb6c1];
    const pool=Array.from({length:slots},()=>({
      active:false,wind:vec(),age:0,
      leaves:Array.from({length:count},(_,i)=>({
        source:vec(),tint:new T.Color(tones[i%tones.length]).multiplyScalar(.96+.74*rnd())
      }))
    }));
    petals.setColorAt(0,pool[0].leaves[0].tint);
    petals.instanceColor.setUsage(T.DynamicDrawUsage);
    const birds=Array.from({length:reducedMotion?1:3},()=>world.makeGardenCrane());
    const direction=vec(),right=vec(),next=vec(),p=vec();
    let cursor=0,release=null,flight=null;
    function localAxes(site,camera){
      direction.subVectors(site,camera.position);direction.y=0;
      if(direction.lengthSq()<.01)direction.set(0,0,-1);
      direction.normalize();
      right.set(-direction.z,0,direction.x);
    }
    function trigger(site=anchor){
      release=site.clone();
      if(!reducedMotion)flowerPulse.value.set(site.x,site.y,site.z,0);
    }
    function shed(site,camera){
      localAxes(site,camera);
      const burst=pool[cursor++%slots];
      burst.age=0;burst.active=true;
      // A gust pulls the nearest tips first. Carry the petals out of the
      // crown, then let the prevailing breeze curve them across the view.
      burst.wind.copy(direction).multiplyScalar(-1);
      const nearby=twigs.filter(({q})=>q.distanceToSquared(site)<5.25);
      const reach=clamp(site.distanceTo(camera.position)*.62,.3,3.95);
      for(let i=0;i<burst.leaves.length;i++){
        const leaf=burst.leaves[i],sprig=nearby[Math.floor(rnd()*nearby.length)];
        const source=i%4&&sprig?sprig.q:site;
        leaf.source.copy(source);
        const phase=leaf.phase=2*PI*rnd(),r=.12+.44*rnd();
        leaf.source.x+=r*cos(phase);leaf.source.z+=r*sin(phase);
        leaf.source.y+=r*(rnd()+.09);
        leaf.delay=source.distanceTo(site)*.111+.76*rnd()**2;
        leaf.turn=.87+1.7*rnd();leaf.size=(.065+.082*rnd()**1.48);
        leaf.spread=reducedMotion?.26*rnd():2.75*(rnd()-.43)+.9*cos(phase);
        leaf.toward=reach*(.27+.88*rnd())*(reducedMotion?.15:1);
        leaf.lift=(.21+1.62*rnd())*(reducedMotion?.19:1);
        leaf.fall=.81+.83*rnd();
        leaf.life=reducedMotion?1.67:4.95+2.51*rnd();
      }
      if(!flight||flight.age>4.1||site.distanceToSquared(flight.site)>225)launch(site,false,camera);
    }
    function scatter(dt,camera){
      let total=0;
      for(const burst of pool){
        if(!burst.active)continue;
        burst.age+=dt;
        const wind=burst.wind;
        let remain=false;
        for(const leaf of burst.leaves){
          const t=burst.age-leaf.delay;
          if(t>=leaf.life)continue;
          remain=true;
          if(t<=0)continue;
          const {source,phase,turn}=leaf;
          const v=1-Math.exp(-1.43*t),s=t*turn+phase;
          const reach=v*leaf.toward+.32*v*(sin(s)-sin(phase));
          const side=v*leaf.spread+v*(.34*sin(s*1.48)+.66*cos(s*.58))+.16*t;
          const swell=leaf.lift*(1-Math.exp(-3.4*t));
          const drop=leaf.fall*(t-v*.61);
          const y=source.y+swell-drop+v*(.18*cos(2.28*s)+.13*sin(.73*s));
          vane.position.set(source.x+reach*wind.x+side*wind.z,y,source.z+reach*wind.z-side*wind.x);
          // The canopy may overhang a cliff, terrace, pool or causeway.
          // Only ask for a contact height close to the end of the fall.
          if(y<source.y-1.08){
            const {x,z}=vane.position;
            let ground=world.terrainHeight(x,z);
            if(Math.abs(x)<3.1&&z>5&&z<20)ground=Math.max(ground,world.roadLevel(z));
            if(y<=ground+.027){leaf.life=t;continue;}
          }
          const scale=leaf.size*smoothstep(t,0,.114)*(1-smoothstep(t,leaf.life-.88,leaf.life))
                      *smoothstep(vane.position.distanceToSquared(camera.position),.13,1.27);
          if(scale<.001)continue;
          vane.rotation.set(.37+sin(s*2.23),phase+t*1.51,.95*cos(s*1.34)+t*turn*.43,'YXZ');
          vane.scale.setScalar(scale);vane.updateMatrix();
          // Compact the live list, carrying each tint with its petal.
          petals.setColorAt(total,leaf.tint);
          petals.setMatrixAt(total++,vane.matrix);
        }
        if(!remain)burst.active=false;
      }
      petals.count=total;petals.visible=total>0;
      if(total){
        petals.instanceMatrix.clearUpdateRanges();
        petals.instanceMatrix.addUpdateRange(0,total*16);
        petals.instanceMatrix.needsUpdate=true;
        petals.instanceColor.needsUpdate=true;
      }
    }
    // The bell lies in a narrow open bay. The birds skim the outer parapet
    // above the strike, then climb into the pass. Blossoms use a separate
    // rising arc behind the branches, oriented once at the time of touch.
    function launch(site,bell,camera){
      if(!bell)localAxes(site,camera);
      const locus=(x,y,z)=>{
        const q=site.clone();
        if(bell){q.x+=x;q.z+=z;}
        else q.addScaledVector(right,x).addScaledVector(direction,z);
        q.y+=y;
        return q;
      };
      const paths=birds.map((crane,i)=>{
        const row=[0,1,-1][i];
        const knots=bell?[
          locus(10.2,-3.16,7.41),locus(5.9,-.58,4.74+.35*row),
          locus(1.9,.96+.35*row,4.28+.38*row),locus(-3.5,2.8+.92*row,5.48+.77*row),
          locus(-9.2,6+row,8.37+row),locus(-25.1,13+row*2,11)
        ]:[
          locus(1.36,-.43,2.84+.48*row),locus(.53,1.51+.38*row,2.28+.7*row),
          locus(-1.26,2.84+.51*row,2.11+.79*row),locus(-5.41,4.04+.89*row,1.81+.94*row),
          locus(-11.4,5.65+row,2.28+row),locus(-17.65,9.85+row*2,5.9+row)
        ];
        const route=new T.CatmullRomCurve3(knots,false,'centripetal');
        return {crane,route,delay:.19+i*(bell?.63:.83),duration:route.getLength()/(bell?5.4:4.25),
          size:(bell?.45:.62)-i*.039,phase:i*2.18};
      });
      flight={paths,age:0,site:site.clone()};
    }
    function startle(site){
      launch(site,true);
    }
    function soar(dt,camera){
      if(!flight)return;
      flight.age+=dt;
      let remain=false;
      for(const {crane,route,delay,duration,size,phase} of flight.paths){
        const t=flight.age-delay,u=t/duration;
        if(u<1)remain=true;
        if(u<=0||u>=1){crane.hide();continue;}
        route.getPointAt(u,p);
        route.getPointAt(Math.min(1,u+.002),next).sub(p);
        const flap=t*(7.51+.13*phase)+phase;
        const effort=1.24-.95*smoothstep(u,.19,.47)+.42*sin(t*1.52+phase)**2;
        p.y-=.063*effort*sin(flap);
        const opacity=smoothstep(t,0,.58)*(1-smoothstep(u,.78,1))
                      *smoothstep(p.distanceToSquared(camera.position),1.01,4.24);
        crane.fly(p,next,.12*sin(1.23*t+phase)-.23,flap,effort,size,opacity);
      }
      if(!remain)flight=null;
    }
    function update(dt,camera){
      const pulse=flowerPulse.value;
      if(pulse.w>=0&&(pulse.w+=dt)>3.12)pulse.w=-1;
      if(release){shed(release,camera);release=null;}
      scatter(dt,camera);
      soar(dt,camera);
    }
    function reset(){
      release=flight=null;flowerPulse.value.w=-1;
      petals.visible=false;petals.count=0;
      for(const burst of pool)burst.active=false;
      for(const crane of birds)crane.hide();
    }
    reset();
    return {anchor,view,hit,trigger,startle,update,reset};
  };
})();
