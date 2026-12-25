/* 星野历 · one three-and-a-half minute omen within every five minutes.
   The next occurrence belongs to the save slot. Visiting a room or
   reopening a journal cannot reroll the sky or repeat a reward. */
(function(){
  'use strict';
  const names=['星陨坠玉','丹霞灵潮','心魔侵袭'];
  const gates=[[.1,12.16,12.8],[-3.5,19.5,-47.5],[48,15,14],[25,11,88],[-85,18,21]];
  const minute=60000,cycle=5*minute,span=210000;
  window.createOmenCalendar=function(practice){
    const m=practice.state,bus=practice.bus;
    let current=null;
    function reset(){current=null;}
    bus.on('restored',reset);
    function check(){
      if(!m.playing||!m.initiated)return null;
      const now=practice.now();
      if(!m.weatherNext||m.weatherNext>now+cycle){
        m.weatherNext=now+30000;practice.commit();
      }
      if(now<m.weatherNext)return null;
      if(now>=m.weatherNext+span){
        m.weatherNext+=Math.ceil((now+1-m.weatherNext-span)/cycle)*cycle;
        practice.commit();current=null;
        if(now<m.weatherNext)return null;
      }
      if(!current||current.stamp!==m.weatherNext){
        const h=m.weatherNext,rand=n=>{const k=Math.sin(n*.0000197+h%76387)*19287.832;return k-Math.floor(k)};
        const city=Math.floor(rand(h)*5),kind=Math.floor(rand(h+175519)*3);
        current={stamp:h,city,kind,name:names[kind],progress:0,arrived:false,until:h+span};
        bus.emit('omen',current);
      }
      return current;
    }
    function success(){
      const e=current;
      if(!e||!m.playing||practice.now()>=e.until||e.stamp!==m.weatherNext)return false;
      current=null;m.weatherNext=e.stamp+cycle;m.weatherWins++;
      const stones=86+m.level*14,plant=e.city;
      const b=m.bag;m.stones+=stones;m.stars+=2;m.notes++;
      const bonus=Math.min(999-b.plants[plant],3);
      b.plants[plant]+=bonus;b.seen|=1<<plant;
      if(m.met&(1<<plant))practice.bond(plant,5);
      practice.bless(75);
      const qi=practice.earnScaled(24,.14);
      practice.commit();
      bus.emit('omenWon',{name:e.name,stones,qi,bonus,plant});
      return true;
    }
    bus.on('foe',kind=>{
      if(current?.kind===2&&current.arrived&&kind==='wraith'&&current.city===m.city)success();
    });
    function visit(city,flying,sitting,dt,inRing){
      if(!current||current.city!==city)return;
      const e=current;
      if(!e.arrived){
        e.arrived=true;
        if(e.kind===2){m.demon=true;practice.commit();bus.emit('invade',e);}
      }
      if(e.kind===0&&flying&&inRing){
        if(++e.progress>=3)return success();
        bus.emit('jade',e);
      }else if(e.kind===1&&sitting&&!flying){
        e.progress+=Math.max(0,Math.min(.25,dt));
        if(e.progress>=6)return success();
      }
    }
    return {check,visit,reset,get event(){return current;}};
  };

  // The field of stars is a single transparent plane with two orbiting
  // constellations. The material and mote pool are allocated once.
  window.createMoonOmen=function(T,world,nav,practice,quiet){
    const m=practice.state,calendar=window.createOmenCalendar(practice);
    const plane=new T.PlaneGeometry(1,1),time={value:0},rank={value:0},tint={value:new T.Color()};
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      blending:T.AdditiveBlending,uniforms:{time,rank,tint},
      vertexShader:'varying vec2 loc;void main(){loc=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 loc;uniform float time,rank;uniform vec3 tint;
        float rim(float a,float w){return 1.-smoothstep(w*.1,w,abs(a));}
        void main(){
          float r=length(loc),a=atan(loc.y,loc.x),p=a+time*.13;
          float petal=.64+.072*cos(8.*p);
          float w=.68*rim(r-.84,.006)+.49*rim(r-.869,.004)+.6*rim(r-petal,.007);
          w+=rim(r-.788,.04)*pow(max(0.,cos(96.*p)),9.);
          float s=length(vec2(sin(p*6.)*.121,r-.836));
          float star=rim(s,.022)+.44*rim(s-.03,.004);
          if(rank>4.5){
            float q=a-time*.21;
            w+=.46*rim(r-(.46+.086*sin(q*12.)),.007)+rim(r-.962,.005);
            star+=.84*rim(length(vec2(cos(8.*q)*.16,r-.554)),.023);
          }
          float glow=.15*exp(-9.*abs(.81-r));
          gl_FragColor=vec4(mix(tint,vec3(1.,.81,.43),min(star,1.)),min(1.,w+star+glow));
        }`});
    const circle=new T.Mesh(plane,mat);circle.rotation.x=-Math.PI/2;circle.visible=false;circle.name='聚灵玉阵 · 星宿';world.scene.add(circle);
    const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xffe1a7}),quiet?12:36);
    sparks.visible=false;sparks.frustumCulled=false;sparks.name='云海天象 · 流光';world.scene.add(sparks);
    const stamp=new T.Object3D(),target=new T.Vector3(),point=new T.Vector3();
    const button=document.getElementById('city-omen'),word=button.querySelector('span'),hint=button.querySelector('small');
    let delay=0,prev=null,previousStep=-1;
    function locate(e){
      target.set(...gates[e.city]);
      if(e.kind===0)target.add(point.set([0,4.2,-1.3][e.progress],4+e.progress*2.15,-e.progress*4.1));
      // All three stars must sit in open, navigable air.
      if(nav.sword)for(let j=0;j<30&&!nav.sword.clear(target);j++)target.y+=1.82;
      return target;
    }
    function guide(){
      const e=calendar.check();
      if(!e)return;
      const label=e.name+' · '+window.BaiyuChronicle.cities[e.city][0];
      return {city:e.city,kind:e.kind,label,p:locate(e)};
    }
    function hide(){
      sparks.visible=circle.visible=false;
      button.hidden=true;prev=null;delay=0;
    }
    function update(dt,p,f,s){
      const e=calendar.check();
      const meditating=!f&&s.sitting;
      const matrix=meditating&&m.home[0]>=3&&s.cityIndex===0;
      if(!quiet)time.value+=dt;
      if(e){
        if(prev!==e||previousStep!==e.progress&&e.kind===0){locate(e);prev=e;previousStep=e.progress;delay=0;}
        const city=world.cities[e.city],d=Math.hypot(p.x-city.position.x,p.z-city.position.z);
        const near=d<=city.radius+6||p.distanceToSquared(target)<36;
        if(near){
          if(e.kind===2&&!e.arrived&&m.city!==e.city)practice.visit(e.city,m.night);
          calendar.visit(e.city,!!f,meditating,dt,p.distanceToSquared(target)<5.76);
        }
        if(!calendar.event){hide();return;}
        button.hidden=false;
        if((delay-=dt)<=0){
          delay=.23;
          const seconds=Math.ceil((e.until-practice.now())/1000);
          word.textContent=e.name+' · '+city.name.replace('白玉京','玉京');
          hint.textContent=(e.kind===0?'御剑拾玉 '+e.progress+'/3':e.kind===1?'入定 '+Math.floor(e.progress)+'/6 秒':e.arrived?'击败魔影':'前往镇魔')+' · '+Math.max(0,seconds)+'秒';
        }
        if(e.kind===0||!near){
          sparks.visible=true;
          sparks.position.copy(target);
          const t=time.value;
          for(let i=0;i<sparks.count;i++){
            const h=(i*.618+t*.23)%1,a=i*2.399+t*.61,r=i?1.42+.42*Math.sin(h*3.14):0;
            stamp.position.set(Math.cos(a)*r,i?5*h-1.5:Math.sin(t*2)*.17,Math.sin(a)*r);
            stamp.scale.set(i?.045:.28,i?.13:.65,i?.045:.28);
            stamp.rotation.set(.2,i+t,0);stamp.updateMatrix();sparks.setMatrixAt(i,stamp.matrix);
          }
          sparks.instanceMatrix.needsUpdate=true;
        }else sparks.visible=false;
      }else{prev=null;sparks.visible=false;button.hidden=true;}
      const tide=e?.kind===1&&meditating&&s.cityIndex===e.city;
      circle.visible=matrix||tide;
      if(circle.visible){
        rank.value=matrix?m.home[0]:3;
        tint.value.set(tide?0xffac70:0x68efda);
        circle.position.copy(p);circle.position.y+=.055;
        circle.scale.setScalar((rank.value===5?4.94:3.88)*(.78+.22*(s.sit||0)));
      }
    }
    return {calendar,guide,hide,update};
  };
})();
