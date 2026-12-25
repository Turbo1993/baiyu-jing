/* 四境 · Direct manipulation of objects in the same world as the tour. */
(function(){
  'use strict';
  window.bindWorldGestures=function(sceneElement,pointers,encounters,navigation,closeDrawer){
    let pinchDistance=0;
    // Commit a tap only on release. A pinch permanently disqualifies both
    // contacts, even if the last finger comes back to its starting point.
    sceneElement.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      closeDrawer();
      sceneElement.setPointerCapture(e.pointerId);
      const x=e.clientX,y=e.clientY;
      pointers.set(e.pointerId,{x,y,ox:x,oy:y,moved:false,slop:e.pointerType==='touch'?10:5});
      encounters.leave();
      if(pointers.size>=2){
        for(const p of pointers.values())p.moved=true;
        const [a,b]=pointers.values();pinchDistance=Math.hypot(a.x-b.x,a.y-b.y);
      }
    });
    sceneElement.addEventListener('pointermove',e=>{
      const p=pointers.get(e.pointerId),x=e.clientX,y=e.clientY;
      if(!p){if(e.pointerType!=='touch')encounters.hover(x,y);return;}
      if(!p.moved&&Math.hypot(x-p.ox,y-p.oy)<p.slop)return;
      p.moved=true;sceneElement.classList.add('dragging');
      const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
      if(pointers.size===2){
        const [a,b]=pointers.values(),d=Math.hypot(a.x-b.x,a.y-b.y);
        if(pinchDistance>0)navigation.zoom((pinchDistance-d)*3);
        pinchDistance=d;
      }else if(pointers.size===1)navigation.drag(dx,dy);
    });
    sceneElement.addEventListener('pointerleave',encounters.leave);
    function endPointer(e){
      const p=pointers.get(e.pointerId);
      if(!p)return;
      pointers.delete(e.pointerId);pinchDistance=0;
      if(!pointers.size)sceneElement.classList.remove('dragging');
      if(e.type==='pointerup'&&!p.moved&&Math.hypot(e.clientX-p.ox,e.clientY-p.oy)<p.slop){
        encounters.tap(e.clientX,e.clientY);
      }
    }
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>sceneElement.addEventListener(type,endPointer));
  };
  window.createCloudWake=function(T,world,{reducedMotion}){
    const stream=world.slipstream=new T.Vector4(0,0,-1,0);
    const lee=world.windShadow=new T.Vector4(0,0,0,0);
    const rider=new T.Vector3();
    const past=new T.Vector3(),behind=new T.Vector3(),velocity=new T.Vector3(),axis=new T.Vector3(0,0,-1);
    // Sunlit motes keep their positions in the air as the eye passes them.
    const count=176,g=new T.BufferGeometry(),coords=[],glow=[];
    for(let i=0;i<count;i++){
      const phi=i*2.399963, r=1.9+8.8*Math.sqrt((i*.6961)%1);
      coords.push(r*Math.sin(phi),r*Math.cos(phi),19*((i*.25831)%1));
      glow.push(.16+.8*((i*.269)%1));
    }
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setAttribute('weight',new T.Float32BufferAttribute(glow,1));
    const uniforms={distanceFlown:{value:0}, strength:{value:0}};
    const sparks=new T.Points(g,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
      vertexShader:`
        uniform float strength,distanceFlown;
        attribute float weight;
        varying float shine;
        void main(){
          float z=mod(position.z-distanceFlown,19.);
          vec2 xy=position.xy;
          float spread=1.-smoothstep(0.,9.,z);
          float turn=spread*.33*sign(xy.x);
          xy+=vec2(-xy.y,xy.x)*turn;
          xy*=1.+spread*.5;
          vec4 pos=modelViewMatrix*vec4(xy,-z,1.);
          gl_Position=projectionMatrix*pos;
          gl_PointSize=clamp((12.+weight*31.)/max(.5,-pos.z),1.,8.);
          shine=strength*weight*smoothstep(1.,4.,z)*(1.-smoothstep(10.,19.,z));
        }`,
      fragmentShader:`
        varying float shine;
        void main(){
          vec2 p=gl_PointCoord*2.-1.;
          float r=dot(p,p);
          gl_FragColor=vec4(1.32,1.17,.74,shine*(.29*exp(-3.3*r)+1.35*exp(-20.*r)));
        }`
    }));
    sparks.frustumCulled=false;sparks.visible=false;sparks.name='云隙浮金';world.scene.add(sparks);
    let first=true,mounted=false;
    function reset(){first=true;stream.w=lee.w=0;sparks.visible=false;}
    function update(dt,camera,fly,state){
      // Follow the rider's chest. Zoom, head turns and camera collisions
      // must neither kick up vapour nor change the direction of the wake.
      const onSword=!!state;
      if(onSword!==mounted){reset();mounted=onSword;}
      const p=onSword?rider.copy(state.position):camera.position;
      if(onSword)p.y+=.86;
      velocity.subVectors(p,past);past.copy(p);
      if(reducedMotion||!fly||first||velocity.lengthSq()>(onSword?30:12)){
        reset();first=false;behind.copy(p);return;
      }
      const speed=velocity.length()/Math.max(.001,dt);
      const power=T.MathUtils.smoothstep(speed,2.6,onSword?17:12.8);
      const step=1-Math.exp(-dt*6);
      if(speed>1){
        velocity.normalize();axis.lerp(velocity,stream.w<.025?1:step).normalize();
        behind.lerp(p,1-Math.exp(-dt*1.75));
      }
      stream.set(axis.x,axis.y,axis.z,T.MathUtils.lerp(stream.w,power,step));
      lee.set(behind.x,behind.y,behind.z,Math.max(stream.w,lee.w*Math.exp(-dt*1.35)));
      sparks.visible=stream.w>.09;
      if(sparks.visible){
        sparks.position.copy(p);sparks.quaternion.setFromUnitVectors(forward,axis);
        uniforms.distanceFlown.value+=speed*dt;
        uniforms.strength.value=stream.w*(onSword?.58:.91);
      }
    }
    const forward=new T.Vector3(0,0,-1);
    return {update,reset};
  };

  window.createEncounters=function(T,world,camera,navigation,{reducedMotion,play,focus,allow,hideHint,onTouch,onMiss}){
    const bell=window.createResonance(T,world,{reducedMotion});
    const water=window.createPondPlay(T,world,{reducedMotion});
    const flowers=window.createBlossomPlay(T,world,{reducedMotion});
    const scenes={bell,water,flowers};
    const names={bell:'叩钟',water:'点水',flowers:'拂花'};
    const scene=document.getElementById('scene'),mark=document.getElementById('touch-mark');
    const buttons=Array.from(document.querySelectorAll('[data-encounter]'));
    const coord=new T.Vector2(),pointer=new T.Vector2(),projection=new T.Vector3();
    const cast=new T.Raycaster();
    let selected=null,hovered=false,shy=0,cranes=0,prevTime=-1,pointed=null;
    const cooldown={bell:0,water:0,flowers:0};
    function select(name){
      selected=name;
      for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.encounter===name));
    }
    function clear(){
      select(null);pointed=null;hovered=false;mark.hidden=true;
      scene.classList.remove('touchable');
    }
    function reset(){
      clear();cranes=0;shy=0;
      for(const key in scenes){scenes[key].reset();cooldown[key]=0;}
    }
    // Compare hits along the same ray, e.g. a low blossom can hang over a pool.
    function pick(x,y){
      camera.updateMatrixWorld();
      cast.setFromCamera(coord.set(x/innerWidth*2-1,1-y/innerHeight*2),camera);
      let nearest=Infinity,result=null;
      for(const key in scenes){
        const p=scenes[key].hit(cast.ray);
        if(!p)continue;
        const d=camera.position.distanceToSquared(p);
        if(d<nearest){nearest=d;result={key,point:p};}
      }
      return result;
    }
    function touch(key,point){
      if(cooldown[key]>0)return;
      const target=scenes[key];
      if(!target)return;
      if(target.trigger(point)===false)return;
      cooldown[key]=key==='bell'?1.25:key==='water'?.12:.55;
      if(key==='bell')cranes=.43;
      if(key==='flowers')cranes=0;
      play(key,point);onTouch?.(key,point);
      shy=key==='water'?1.65:3.8;
      mark.hidden=true;
    }
    function visit(key){
      const here=key===selected&&scenes[key]&&camera.position.distanceToSquared(scenes[key].view.eye)<.01;
      if(here&&camera.getWorldDirection(projection).dot(coord3.subVectors(scenes[key].view.look,camera.position).normalize())>.9999){
        touch(key,scenes[key].anchor);return;
      }
      focus();cranes=0;
      const target=scenes[key];
      navigation.visitEncounter(target?.view);
      select(key);hovered=false;mark.hidden=true;
      if(target){touch(key,target.anchor);}
      else {shy=0;play('wind');}
    }
    const coord3=new T.Vector3();
    buttons.forEach(b=>b.addEventListener('click',()=>visit(b.dataset.encounter)));
    function hover(x,y){pointer.set(x,y);hovered=true;prevTime=-1;}
    function leave(e){if(e&&mark.contains(e.relatedTarget))return;hovered=false;scene.classList.remove('touchable');}
    function tap(x,y){
      if(!allow()){onMiss?.(x,y);return;}
      const hit=pick(x,y);if(!hit)onMiss?.(x,y);
      if(hit)touch(hit.key,hit.point);
    }
    function repeat(){
      if(!allow())return;
      const hit=hovered&&pick(pointer.x,pointer.y)||pick(innerWidth*.5,innerHeight*.5)||pointed;
      if(hit)touch(hit.key,hit.point);
    }
    mark.addEventListener('click',()=>{
      if(!allow()||!pointed)return;
      touch(pointed.key,pointed.point);scene.focus({preventScroll:true});
    });
    function update(dt,now){
      for(const key in scenes){
        cooldown[key]=Math.max(0,cooldown[key]-dt);
        scenes[key].update(dt,camera);
      }
      if(cranes>0&&(cranes-=dt)<=0)flowers.startle(bell.anchor);
      shy-=dt;
      if(selected==='wind'&&!navigation.riding()&&shy<=0)select(null);
      if(selected&&scenes[selected]&&camera.position.distanceToSquared(scenes[selected].view.eye)>100)select(null);
      if(!allow()||hideHint()){
        scene.classList.remove('touchable');mark.hidden=true;pointed=null;return;
      }
      if(prevTime<0||now-prevTime>80){
        prevTime=now;
        const over=hovered?pick(pointer.x,pointer.y):null;
        scene.classList.toggle('touchable',!!over);
        pointed=over;
        if(!pointed&&selected&&scenes[selected]){
          const s=scenes[selected];
          if(camera.position.distanceToSquared(s.view.eye)<8)pointed={key:selected,point:s.anchor};
        }
        if(!pointed)pointed=pick(innerWidth*.5,innerHeight*.5);
      }
      if(!pointed||shy>0||navigation.riding()){mark.hidden=true;return;}
      projection.copy(pointed.point).project(camera);
      if(Math.abs(projection.x)>.81||Math.abs(projection.y)>.68||Math.abs(projection.z)>1){
        mark.hidden=true;return;
      }
      const x=(projection.x*.5+.5)*innerWidth,y=(.5-projection.y*.5)*innerHeight;
      mark.hidden=false;
      if(mark.dataset.kind!==pointed.key){
        mark.dataset.kind=pointed.key;
        mark.querySelector('span').textContent=names[pointed.key];
      }
      const inset=pointed.key==='bell'&&selected==='bell'?Math.min(114,innerWidth*.135):24;
      mark.style.left=Math.round(Math.min(innerWidth-88,x+inset))+'px';
      mark.style.setProperty('--touch-y',Math.round(y-16)+'px');
    }
    return {tap,hover,leave,repeat,clear,reset,update,visit,invoke(key){if(scenes[key])touch(key,scenes[key].anchor);else play('wind');}};
  };
})();
