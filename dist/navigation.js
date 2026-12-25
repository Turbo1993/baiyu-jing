/* Guided flying, inertial exploration, and collision-aware flights between the five cities. */
(function () {
  window.createBaiyuNavigation = function (THREE, camera, world, onChange, reducedMotion) {
    const v = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
    const {clamp,smoothstep} = THREE.MathUtils;
    const curve = points => new THREE.CatmullRomCurve3(points,false,'centripetal');
    const homeEye = v(14,21,46), homeAim = v(0,18,-1);
    // Skim the channel east of Penglai, dive into the lower deck, then
    // rise past the bridge. The gaze takes a gentler arc than the eye.
    const passage=curve([[39,10,94],[36,4.5,78],[33,1.8,65],[29,2.25,53],
      [23,7.8,45],[15,17,39],[10.8,19.8,35]].map(p=>v(...p)));
    let gust=null;
    function rideAt(u){
      passage.getPointAt(u,camera.position);
      const rise=smoothstep(u,.16,.72),settle=smoothstep(u,.69,1);
      aim.set(camera.position.x-10.3-5.6*rise+3*settle,
        camera.position.y-2.85+10.3*rise-3.22*settle,camera.position.z-22);
      camera.lookAt(aim);
      directionFromCamera();
    }
    function visitEncounter(view){
      mode='fly';cityIndex=0;progress=0;previousTour=-1;bridgeStart=false;
      fallsPortrait=detailTarget=gust=null;
      if(view){
        blendTo(view.eye,view.look,true);directionFromCamera();
        detailEye=view.eye;
      }else{
        transition=detailEye=null;velocity.set(0,0,0);dolly=0;
        if(reducedMotion)rideAt(1);
        else {gust=0;rideAt(0);}
      }
      emit();
    }
    const routes = [
      [[15,21.4,54],[12.7,20.5,46],[6.4,16.6,41],[1.36,12.98,36],[-.68,11.8,29],[-.32,11.43,22],
       [.98,11.67,16],[.55,12.36,9],[.02,12.53,3],[-.20,12.58,-4],[0,12.85,-11],
       [0,12.35,-18],[-.45,12.7,-23],[-2.6,16.1,-30],[-3.1,18.1,-38]],
      [[-4,16,-48],[-4,17,-58],[2.25,18,-66],[10,23,-76],[-7,24,-86],[-20,22,-76],[-26,19,-55]],
      [[47,11,-2],[56,12,4],[66,12,14],[76,13,12],[80,15,2],[79,19,-17],[65,21,-25],[53,16,-17]],
      [[5,8,45],[-7,9,53],[-10,11,65],[3,12,79],[17,13,80],[23,14,63],[12,15,51]],
      [[-47,12,5],[-55,13,-7],[-66,15,-14],[-79,19,-5],[-80,16,10],[-68,12,22],[-51,12,20]]
    ].map(points => curve(points.map(p => v(...p))));
    const eyes=[[15,21.4,54],[-25,24,-42],[44,18,20],[28,15,89],[-90,20,30]];
    const vistas=[[0,13.5,16],[-28,15,20],[28,15,20],[-3,17,-46],[-27,17,-52],
      [18,17,-50],[49,13,9],[84,12,18],[-14,10,45],[26,9,83],[-85,13,16],[-42,14,24]];
    const focus=[[0,19.7,-4],[-5,24,-70],[64,19,-7],[2,15,61],[-67,19,1]];
    let mode = 'home', cityIndex = 0, progress = 0, transition = null, previousTour = -1;
    let desiredFov=60;
    let radius = 85, theta = .42, phi = 1.5, desiredRadius = radius, desiredTheta = theta, desiredPhi = phi;
    const orbitTarget = homeAim.clone(), aim = homeAim.clone();
    const velocity = v(), move = v(), forward = v(), right = v(), look = v();
    let bridgeStart=false,detailEye=null,detailTarget=null,dolly=0;
    // When examining a carving, follow its plane as the visitor edges closer.
    // A turn or a step away returns to deep focus without a second UI mode.
    const focusVector=v();
    camera.userData.closeLens=new THREE.Vector2();
    let yaw = 0, pitch = 0, lookYaw = 0, lookPitch = 0;
    camera.position.copy(homeEye); camera.lookAt(aim);
    let sword,footing;
    function land(city=null,tower=null){
      if(!footing)footing=window.createFooting(THREE,world,camera,{obstacles,reducedMotion});
      const fromSword=mode==='sword',homeStart=mode==='home';
      const previous=fromSword?sword.state.position.clone():camera.position.clone();
      camera.getWorldDirection(look);
      const heading=fromSword?sword.state.yaw:Math.atan2(look.x,-look.z);
      if(tower!==null){
        const place=world.landmarks[tower];
        const entry=(place.basePosition||place.position).clone();
        entry.z+=tower===0?14:6.8*(place.size||1);
        footing.land(entry,0);
      }else if(city!==null)footing.city(city);
      else if(homeStart)footing.land();
      else footing.land(previous,heading);
      const ground=footing.state;
      ground.descent=fromSword&&ground.moved<1.8?clamp(previous.y-ground.position.y,0,2.2):0;
      ground.relocated=!homeStart&&city===null&&tower===null&&ground.moved>3;
      transition=gust=detailEye=detailTarget=fallsPortrait=null;
      velocity.set(0,0,0);dolly=progress=0;bridgeStart=false;
      mode='walk';cityIndex=ground.cityIndex;previousTour=-1;
      camera.userData.closeLens.set(0,0);
      emit();return ground;
    }
    function emit() {
      if(mode!=='sword'&&sword?.state.active)sword.dismount();
      onChange({ mode, cityIndex, progress, touring: mode === 'tour' });
    }
    function airspace(){
      if(!sword)sword=window.createSwordFlight(THREE,world,camera,{obstacles,reducedMotion});
      return sword;
    }
    function mountSword(here=false,trial=null){
      if(!sword)sword=window.createSwordFlight(THREE,world,camera,{obstacles,reducedMotion});
      if(mode==='walk'){
        if(!trial&&!footing.takeoff(sword.clear))return false;
        here=true;
      }
      transition=gust=detailEye=detailTarget=fallsPortrait=null;
      velocity.set(0,0,0);dolly=0;bridgeStart=false;
      mode='sword';cityIndex=0;sword.mount(here&&!trial);
      if(trial)sword.enterStorm(trial);
      emit();return true;
    }
    function leaveSword(){
      if(mode!=='sword')return;
      sword.dismount();directionFromCamera();mode='fly';emit();
    }
    function directionFromCamera() { camera.getWorldDirection(look); yaw = lookYaw = Math.atan2(look.x, -look.z); pitch = lookPitch = Math.asin(clamp(look.y,-1,1)); }
    // The roof tiles extend well beyond the column and wall colliders.
    const obstacles = [...(world.solids||[])];
    function envelope(x,z,low,high,w,d) {
      obstacles.push({min:v(x-w,low,z-d),max:v(x+w,high,z+d)});
    }
    envelope(0,-4,18.5,22.6,16.7,8.3);
    for(const side of [-1,1]){
      envelope(0,-4+side*4.71,22.55,23.96,10.82,.17);
      envelope(side*10.74,-4,22.55,23.96,.17,4.76);
    }
    envelope(0,-4,27.7,31,13.8,6.8);
    envelope(0,-4,34.8,41.95,10.5,6);
    envelope(0,22,20,27.3,8,3);
    envelope(0,-19,15,18.9,5,1.4);
    for(const x of [-8,8]) envelope(x,22,15,18.8,4,2);
    for(const [x,z,h,w,d] of [[-24,-30,25,9,5],[24,-31,28,10,6],[-45,-41,49.2,13,7],
      [49,-45,57,15,9],[-72,-31,36,9,5],[77,-37,34.75,10,6],[-62,-76,67,13,7],
      [37,-85,65.9,12,7],[82,-91,56,10,6],[-32,-103,70.2,10,6]]) envelope(x,z,-15,h,w,d);
    for(const tower of world.landmarks.slice(1)) {
      const {x,y,z}=tower.basePosition;
      let floor=y-.25;
      for(let n=0;n<tower.tiers;n++) {
        const scale=tower.size*Math.pow(.84,n);
        const roof=floor+(n===0?4.15:3.7)*tower.size;
        envelope(x,z,roof-.28,roof+2.7*scale,5.85*scale,5.85*scale);
        floor=roof+2.7*.68*scale;
      }
      envelope(x,z,floor,floor+4.7*tower.size,.44,.44);
    }
    function blocked(p) {
      if(world.terrainHeight && p.y<world.terrainHeight(p.x,p.z)+.42)return true;
      return obstacles.some(s=>p.x>s.min.x-.36&&p.x<s.max.x+.36&&p.y>s.min.y-.3&&p.y<s.max.y+.3&&p.z>s.min.z-.36&&p.z<s.max.z+.36);
    }
    function clearPath(path) {
      const count=Math.ceil(path.getLength()/.28), sample=v();
      for(let i=1;i<=count;i++) if(blocked(path.getPointAt(i/count,sample))) return false;
      return true;
    }
    function flight(start,end) {
      const distance = start.distanceTo(end);
      if(distance<.01) return new THREE.LineCurve3(start,end);
      const mid=start.clone().lerp(end,.5);
      const short=distance<24;
      mid.y+=short?distance*.05:Math.min(35,distance*.38);
      const arch=curve([start,mid,end]);
      if(clearPath(arch)) return arch;
      // When starting beneath a roof, leave via an open bay before climbing.
      function takeoff(p,height) {
        const up=p.clone().setY(height);
        if(clearPath(new THREE.LineCurve3(p,up)))return [up];
        for(const r of [4,9,15,23])for(let i=0;i<12;i++) {
          const q=p.clone().add(v(Math.sin(i*Math.PI/6)*r,0,Math.cos(i*Math.PI/6)*r));
          const above=q.clone().setY(height);
          if(clearPath(new THREE.LineCurve3(p,q))&&clearPath(new THREE.LineCurve3(q,above))) return [q,above];
        }
        return [up];
      }
      for(const h of [48,74]) {
        const high=Math.max(h,start.y+6,end.y+6);
        const a=takeoff(start,high),b=takeoff(end,high);
        const via=a.at(-1).clone().lerp(b.at(-1),.5).setY(high+6);
        const path=curve([start,...a,via,...b.reverse(),end]);
        if(clearPath(path))return path;
      }
      // Very tight passages need a straight exit before the overhead arc.
      const high=Math.max(74,start.y+6,end.y+6), path=new THREE.CurvePath();
      const points=[start,...takeoff(start,high),...takeoff(end,high).reverse(),end];
      for(let i=1;i<points.length;i++)path.add(new THREE.LineCurve3(points[i-1],points[i]));
      return path;
    }
    function blendTo(eye,target,instant=false) {
      gust=null;
      const start=camera.position.clone();
      velocity.set(0,0,0);dolly=0;detailEye=null;
      if(instant||reducedMotion||start.distanceTo(eye)<.01) {
        transition=null;camera.position.copy(eye);aim.copy(target);camera.lookAt(aim);return;
      }
      const path=flight(start,eye);
      // Interpolate heading and pitch independently so a passing focal point never flips the camera.
      const a=camera.getWorldDirection(v()),b=target.clone().sub(eye).normalize();
      const heading=Math.atan2(a.x,-a.z),angle=Math.atan2(b.x,-b.z)-heading;
      transition={path,heading,turn:Math.atan2(Math.sin(angle),Math.cos(angle)),pitch:Math.asin(clamp(a.y,-1,1)),
        endPitch:Math.asin(clamp(b.y,-1,1)),toAim:target.clone(),time:0,duration:clamp(1.85+path.getLength()*.04,2.4,8)};
    }
    function tourAim(eye) {
      if(cityIndex!==0) {
        const target=v(...focus[cityIndex]);
        // Keep the near towers in frame as their balconies pass the viewer.
        target.y=eye.y+clamp((target.y-eye.y)*.74,0,eye.distanceTo(target)*.35);
        return target;
      }
      const z=eye.z, step=(a,b)=>smoothstep(z,a,b);
      const gate=step(22,31)*(1-step(31,43));
      const hall=step(3,14)*(1-step(16,26));
      const rise=step(-3,7);
      const lift=.055-.15*step(35,55)+.125*step(31,44)+.315*gate+.37*hall+.135*rise-.12*step(23,28)-.153*step(14,20)*(1-step(20,25));
      const depth=14+25*step(33,46)+13*step(46,59);
      const x=eye.x*(1-step(29,37))-.06*depth*(1-step(-30,-16));
      // Open on the same moon / gate / palace arrangement as the scroll,
      // then progressively face the arch before passing beneath it.
      const opening=step(36,53);
      const slope=innerWidth<innerHeight?.016:.119;
      return v(THREE.MathUtils.lerp(x,eye.x-.541*depth,opening),
        eye.y+depth*THREE.MathUtils.lerp(lift,slope,opening),z-depth);
    }
    function startTour(index=cityIndex,resume=false) {
      const instant=mode==='home';
      cityIndex=index; progress=resume&&previousTour===index?progress:0; previousTour=-1;
      mode='tour';
      const eye=routes[index].getPointAt(progress);
      blendTo(eye,tourAim(eye),instant); emit();
    }
    function pauseTour() {
      if(mode!=='tour')return;
      bridgeStart=false;previousTour=cityIndex;mode='fly';transition=null;directionFromCamera();emit();
    }
    const bridgeEye=v(-1.36,11.84,35.3),bridgeAim=v(.02,16.82,0);
    const closeViews=[
      ['近观莲雕',v(-2.1,16.84,29.65),v(0,19.06,22.93)],
      ['玉檐流光',v(-9.75,22.6,6.1),v(-1.5,20.94,2.9)],
      ['廊下观云',v(-13.46,11.8,14.11),v(-15.55,12.21,11.17)],
      ['仰观藻井',v(.52,14.04,-1.18),v(0,18.43,-3.98)],
      ['莲灯照玉',v(-4.08,12.57,35.12),v(-2.62,12.14,32.875)],
      ['檐下拾光',v(-4.60,18.56,27),v(-2.83,19.91,23.29)],
      ['千峰望月',v(-40.5,32.6,4.5),v(-64.1,35.56,-25.5)],
      ['玉栏临风',v(-7.34,23.76,2.24),v(-9.86,23.36,.78)],
      ['云涧观瀑',v(-68.4,18.2,-6.4),v(-68.5,21.7,-30)],
      ['松下听泉',v(-76.24,18.52,-17.45),v(-78.03,21.31,-26.4)],
      ['移步花间',v(5.30,12.29,16),v(7.4,13.5,13.6)],
      ['移步檐下',v(0,12.35,23),v(1,17,21)],
      ['灯下望阙',v(0,11.69,21.2),v(.3,12.27,4)],
      ['移步殿前',v(.42,12.73,7.55),v(0,15.98,-3)],
      ['入殿观玉',v(.1,12.54,3.34),v(0,11.51,-6.9)],
      ['临池照影',v(-9.27,10.93,19.87),v(-4.62,5.89,-4.5)],
      ['移步玉栏',v(-1.25,11.98,34.4),v(-3.38,11.31,32.78)],
      ['回到桥头',bridgeEye,bridgeAim]
    ];
    let closeIndex=0,fallsPortrait=null;
    const fallsAim=v(-75.4,22.15,-30);
    function nextView(){return closeViews[closeIndex][0];}
    function visitDetail(index=closeIndex){
      if(!Number.isInteger(index)||!closeViews[index])return;
      closeIndex=index;
      const [,eye,target]=closeViews[index];
      const portrait=innerWidth<innerHeight;
      let t=target;
      if(portrait&&index===4)t=v(-3.33,12.02,32.875);
      fallsPortrait=index===8?portrait:null;
      if(fallsPortrait)t=fallsAim;
      const p=portrait&&index===0?v(-1.85,16.57,32.7):eye;
      bridgeStart=eye===bridgeEye;
      closeIndex=(closeIndex+1)%closeViews.length;
      cityIndex=0;previousTour=-1;mode='fly';progress=0;
      blendTo(p,t,true);detailEye=bridgeStart?null:p;
      detailTarget=[0,1,4,5,7,9,10,13,16].includes(index)?t:null;
      directionFromCamera();emit();
    }
    function fly(fromCurrent=false) {
      if(mode==='tour'){pauseTour();return;}
      bridgeStart=!fromCurrent&&mode==='home';
      if(bridgeStart){closeIndex=0;blendTo(bridgeEye,bridgeAim,true);}
      transition=null;directionFromCamera();mode='fly';emit();
    }
    function visit(nextMode,eye,target) {
      const instant=mode==='home';mode=nextMode;previousTour=-1;progress=0;
      setOrbit(eye,target);blendTo(eye,target,instant);emit();
    }
    function visitCity(index) {
      cityIndex=index;
      const eye=v(...eyes[index]);
      visit('visit',eye,index===0?tourAim(eye):v(...focus[index]));
    }
    function visitLandmark(index) {
      const landmark=world.landmarks[index];cityIndex=landmark.cityIndex;
      const base=landmark.basePosition||landmark.position.clone().setY(world.cities[cityIndex].floorY||9);
      const target=index===0?v(0,19,-4):base.clone().add(v(0,landmark.tiers>2?8:4,0));
      visit('landmark',v(...vistas[index]),target);
    }
    function setOrbit(eye,target) {
      orbitTarget.copy(target);const s=new THREE.Spherical().setFromVector3(eye.clone().sub(target));
      radius=desiredRadius=s.radius;theta=desiredTheta=s.theta;phi=desiredPhi=s.phi;
    }
    function home() {
      mode='home';cityIndex=0;progress=0;previousTour=-1;blendTo(homeEye,homeAim,true);emit();
    }
    function overview() {visit('overview',v(100,100,143),v(0,15,-10));}
    function cancelTransition() { if(!transition)return;if(mode==='fly')directionFromCamera();else setOrbit(camera.position,aim);transition=null; }
    function drag(dx,dy) {
      if(mode==='walk')return footing.look(dx,dy);
      if(mode==='sword')return sword.controls(dx,dy);
      gust=null;
      fallsPortrait=null;
      if(mode==='tour') pauseTour();
      if(mode==='home') { mode='visit';setOrbit(camera.position,aim);emit(); }
      cancelTransition();
      if(mode==='fly') {bridgeStart=false;lookYaw-=dx*.0031;lookPitch=THREE.MathUtils.clamp(lookPitch-dy*.0028,-1.37,1.37);}
      else {desiredTheta-=dx*.003;desiredPhi=THREE.MathUtils.clamp(desiredPhi-dy*.0025,.3,1.9);}
    }
    function zoom(delta) {
      if(mode==='walk')return footing.zoom(delta);
      if(mode==='sword')return sword.rollZoom(delta);
      gust=null;
      if(mode==='tour')pauseTour();
      if(mode==='home'){mode='visit';setOrbit(camera.position,aim);emit();}
      cancelTransition();
      if(mode==='fly'){
        bridgeStart=false;
        const scale=nearDetail()?.0038:.0072;
        if(reducedMotion){camera.getWorldDirection(look);moveSafe(look.multiplyScalar(-delta*scale));}
        else dolly=clamp(dolly-delta*scale,-3.8,3.8);
      }else desiredRadius=clamp(desiredRadius*Math.exp(delta*.0008),8,400);
    }
    function nearDetail(){return detailEye!==null&&camera.position.distanceToSquared(detailEye)<12.25;}
    function moveSafe(displacement) { const count=Math.max(1,Math.ceil(displacement.length()/.22));const step=displacement.clone().multiplyScalar(1/count);for(let i=0;i<count;i++)moveStep(step); }
    function moveStep(displacement) {
      const next=camera.position.clone().add(displacement);
      next.x=THREE.MathUtils.clamp(next.x,-220,220);next.z=THREE.MathUtils.clamp(next.z,-220,220);next.y=THREE.MathUtils.clamp(next.y,-8,150);
      for(const city of world.cities){const c=city.position;if(Math.hypot(next.x-c.x,next.z-c.z)<(city.radius||19)*.95&&next.y>(city.floorY||0)-2)next.y=Math.max(next.y,(city.floorY||0)+2.05);}
      if(next.z>=3&&next.z<=51) {
        const t=clamp((next.z-22)/29,0,1);
        const lane=4*smoothstep(t,.35,1);
        const deck=next.z<22?9+1.59*smoothstep(20-next.z,0,15):9-5*smoothstep(t,0,1)+3.05*Math.sin(t*Math.PI);
        if(Math.abs(next.x-lane)<3.65&&next.y>deck-2)next.y=Math.max(next.y,deck+1.9);
      }
      if(Math.abs(next.x)<14&&next.z>=-11&&next.z<=3&&next.y>8)next.y=Math.max(next.y,12.45);
      if(!blocked(next))camera.position.copy(next);else {for(const axis of ['x','z','y']){const slide=camera.position.clone();slide[axis]=next[axis];if(!blocked(slide))camera.position.copy(slide);}velocity.multiplyScalar(.4);}
    }
    function update(delta,time,keys) {
      if(mode==='walk'){
        footing.update(delta,keys);
        cityIndex=footing.state.cityIndex;
        return;
      }
      if(mode==='sword')return sword.update(delta,keys);
      camera.userData.closeLens.set(0,0);
      const smooth=reducedMotion?1:1-Math.exp(-delta*3.5);
      desiredFov=mode==='overview'?49:mode==='tour'&&cityIndex===0?59+10*(1-smoothstep(camera.position.z,7,35)):62;
      if(cityIndex===0&&(mode==='tour'||mode==='visit')){
        desiredFov=THREE.MathUtils.lerp(desiredFov,54,smoothstep(camera.position.z,39,53));
      }
      if(gust!==null && keys.size)gust=null;
      if(gust!==null)desiredFov+=8*Math.sin(gust*Math.PI);
      if(innerWidth<innerHeight)desiredFov+=mode==='overview'?Math.min(51,25*(innerHeight/innerWidth-1)+12):12;
      camera.fov+=(desiredFov-camera.fov)*smooth;camera.updateProjectionMatrix();
      if(gust!==null){
        gust=Math.min(1,gust+delta/7.6);
        rideAt(gust*gust*(3-2*gust));
        if(gust===1)gust=null;
        return;
      }
      if(transition) {
        const t=transition; t.time+=delta;
        const u=clamp(t.time/t.duration,0,1),e=u*u*(3-2*u);
        t.path.getPointAt(e,camera.position);
        const h=t.heading+t.turn*e,p=t.pitch+(t.endPitch-t.pitch)*e;
        aim.set(Math.sin(h)*Math.cos(p),Math.sin(p),-Math.cos(h)*Math.cos(p)).multiplyScalar(18).add(camera.position);
        if(u>=1){aim.copy(t.toAim);transition=null;}
        camera.lookAt(aim);return;
      }
      if(mode==='home')return;
      if(mode==='tour') {
        progress=Math.min(1,progress+delta/(cityIndex===0?52:40));
        routes[cityIndex].getPointAt(progress,camera.position);
        if(!reducedMotion)camera.position.y+=.054*Math.sin(progress*Math.PI*12)*Math.sin(progress*Math.PI);
        aim.copy(tourAim(camera.position));camera.lookAt(aim);
        if(progress>=1)startTour((cityIndex+1)%5);
      }else if(mode==='fly'){
        // Reframe the falls on rotation only while the visitor is still at rest.
        if(fallsPortrait!==null){
          if(detailEye!==closeViews[8][1]||camera.position.distanceToSquared(detailEye)>.0001)fallsPortrait=null;
          else if(fallsPortrait!==(innerWidth<innerHeight)){
            fallsPortrait=innerWidth<innerHeight;
            camera.lookAt(fallsPortrait?fallsAim:closeViews[8][2]);
            directionFromCamera();
          }
        }
        // Look up to frame the gate at rest, then level off to pass below the lintel.
        if(bridgeStart&&(keys.has('w')||keys.has('arrowup'))){lookPitch=0;if(Math.abs(pitch)<.001)bridgeStart=false;}
        yaw+=(lookYaw-yaw)*(1-Math.exp(-delta*12));pitch+=(lookPitch-pitch)*(1-Math.exp(-delta*(bridgeStart?4:12)));
        forward.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));right.set(Math.cos(yaw),0,Math.sin(yaw));move.set(0,0,0);
        if(keys.has('w')||keys.has('arrowup'))move.add(forward);if(keys.has('s')||keys.has('arrowdown'))move.sub(forward);if(keys.has('d')||keys.has('arrowright'))move.add(right);if(keys.has('a')||keys.has('arrowleft'))move.sub(right);if(keys.has('e'))move.y+=1;if(keys.has('q'))move.y-=1;
        if(detailEye&&!nearDetail())detailEye=null;
        if(move.lengthSq()>0)move.normalize().multiplyScalar(keys.has("shift")?14:detailEye?2.1:5.2);
        if(Math.abs(dolly)>.0004){
          const step=dolly*(1-Math.exp(-delta*15));dolly-=step;
          moveSafe(forward.clone().multiplyScalar(step));
        }
        velocity.lerp(move,1-Math.exp(-delta*5));moveSafe(velocity.clone().multiplyScalar(delta));
        aim.copy(camera.position).add(forward);camera.lookAt(aim);
        if(detailEye&&detailTarget){
          focusVector.subVectors(detailTarget,camera.position);
          const depth=focusVector.dot(forward);
          const front=depth/Math.max(.01,focusVector.length());
          const moved=camera.position.distanceTo(detailEye);
          const weight=smoothstep(front,.83,.988)*(1-smoothstep(moved,.48,2.60));
          if(depth>.5)camera.userData.closeLens.set(depth,weight);
        }
      }else{
        theta+=(desiredTheta-theta)*smooth;phi+=(desiredPhi-phi)*smooth;radius+=(desiredRadius-radius)*smooth;
        const destination=v().setFromSpherical(new THREE.Spherical(radius,phi,theta)).add(orbitTarget);moveSafe(destination.sub(camera.position));aim.copy(orbitTarget);camera.lookAt(aim);
      }
    }
    return {update,home,overview,fly,nextView,visitDetail,visitEncounter,visitCity,visitLandmark,startTour,pauseTour,drag,zoom,
      land,airspace,walking:()=>mode==='walk',get footing(){return footing;},
      mountSword,leaveSword,get sword(){return sword;},
      riding:()=>gust!==null||mode==='sword',
      isBlocked:blocked, obstacleCount:obstacles.length,
      getState:()=>({mode,cityIndex,progress,touring:mode==='tour',transitioning:!!transition}),
      getHeading:()=>mode==='fly'?yaw:Math.atan2(camera.position.x-aim.x,camera.position.z-aim.z)};
  };
})();
