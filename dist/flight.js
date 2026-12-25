/* 御剑 · The rider, camera and guide share a single navigable airspace. */
(function(){
  'use strict';
  window.createSwordFlight=function(T,world,camera,{obstacles,reducedMotion=false}){
    const {clamp,smoothstep,lerp}=T.MathUtils,{sin,cos,hypot,atan2,abs,min,max,PI}=Math;
    const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
    const ease=(rate,dt)=>1-Math.exp(-dt*rate);
    const angle=(a,b)=>atan2(sin(b-a),cos(b-a));
    const heading=(from,to)=>atan2(to.x-from.x,from.z-to.z);
    const lake=1.4;
    const s={
      position:v(),velocity:v(),yaw:0,pitch:0,bank:0,turn:0,climb:0,speed:0,time:0,
      boost:0,night:true,helm:0,throttle:0,cruise:false,first:false,near:false,
      water:0,height:0,route:'',remaining:0,location:'',stopped:false,active:false
    };
    // Acceleration, load and slip are separate. A bank into a turn should
    // move the shoulders before the tips of the ribbons catch up.
    const motion=s.motion={rush:0,drive:0,dive:0,pull:0,turn:0,brake:0,accel:0,flow:0,slip:0,
      contact:0,impact:0,shed:0,curve:0};
    let approach=0,wet=false;
    const p=s.position,vel=s.velocity;
    let command=0,drive=0,chase=0,roll=0,lensSpeed=0,orbit=0;
    const damp=(a,b,hz,dt)=>a+(b-a)*ease(hz,dt);
    // Bucket collision volumes in plan view. A fast pass along one roof need
    // only consider that roof's own eaves, not the other four cities.
    const cells=new Map(),cell=(x,z)=>Math.floor(x/8)+Math.floor(z/8)*256;
    function cache({min:a,max:b}){
      for(let i=Math.floor((a.x-1)/8);i<=Math.floor((b.x+1)/8);i++)
        for(let j=Math.floor((a.z-1)/8);j<=Math.floor((b.z+1)/8);j++){
          const k=i+256*j;
          if(!cells.has(k))cells.set(k,[]);
          cells.get(k).push({a,b});
        }
    }
    for(const item of obstacles)cache(item);
    const box=(x,y,z,w,h,d)=>cache({min:v(x-w,y-h,z-d),max:v(x+w,y+h,z+d)});
    for(const b of world.skyBridges){
      for(let d=b.start;d<b.end;d+=.8){
        const t=(d-b.start)/(b.end-b.start),height=lerp(b.from,b.to,t)+sin(t*PI)*4.5;
        const x=b.ux*d,z=b.uz*d;
        box(x,height,z,abs(b.uz)*2.2+.46,.4,abs(b.ux)*2.2+.46);
        for(const side of [-2,2])box(x+side*b.uz,height+.86,z-side*b.ux,.41,1.04,.41);
      }
    }
    const roadX=z=>4*smoothstep((z-22)/29,.35,1);
    for(let z=24;z<=50;z++){
      const x=roadX(z),h=world.roadLevel(z);
      box(x,h-.45,z,3.23,.55,.57);
      for(const side of [-1,1])box(x+side*2.72,h+.7,z,.22,1.06,.57);
    }
    for(const tower of world.landmarks.slice(1)){
      const base=tower.basePosition;
      box(base.x,base.y+1.35,base.z,2.75*tower.size,3.4,2.75*tower.size);
    }
    function waterAt(x,z){
      for(const c of world.cities){
        const dx=c.pool.x-x,dz=c.pool.z-z;
        if(dx*dx+dz*dz<c.poolRadius*c.poolRadius)return c.pool.y;
      }
      return lake;
    }
    function floorAt(x,z,y){
      let h=max(lake,world.terrainHeight(x,z));
      for(const c of world.cities){
        const dx=x-c.position.x,dz=z-c.position.z;
        if(dx*dx+dz*dz<c.radius*c.radius*.87)h=max(h,c.floorY+.1);
      }
      if(abs(x)<13.7&&z>=-11.2&&z<3.2)h=max(h,10.77);
      if(z>=3&&z<=51&&abs(x-roadX(z))<3.36){
        const deck=world.roadLevel(z);
        if(y>=deck-1)h=max(h,deck+.12);
      }
      return h;
    }
    function intersects(x,y,z,head=1.94,r=.55){
      const local=cells.get(cell(x,z));
      if(local)for(const {a,b} of local){
        if(y<b.y+.25&&y+head>a.y-.14&&x>a.x-r&&x<b.x+r&&z>a.z-r&&z<b.z+r)return true;
      }
      return false;
    }
    function clear(a){
      return abs(a.x)<=188&&abs(a.z)<=182&&a.y<=107&&a.y>=floorAt(a.x,a.z,a.y)+.41&&
        !intersects(a.x,a.y,a.z);
    }
    const probe=v();
    function freeLine(a,b){
      const n=Math.ceil(a.distanceTo(b)/.24);
      for(let i=1;i<=n;i++)if(!clear(probe.lerpVectors(a,b,i/n)))return false;
      return true;
    }
    // The guide follows checked curves. A tight corner is rounded only as
    // far as the available headroom allows. A manual input releases it.
    let guide=null,desiredYaw=0,tilt=0,camYaw=0,camPitch=0,zoom=6.25,boom=6.25;
    const opening=[[36,1.88,119],[35,1.85,97],[35,1.86,77],[32.5,2.25,64],
      [27,5.75,53],[17.6,12.9,44],[6.9,14.85,38.5],[1.42,13.4,33.5],
      [.02,12.36,27.6],[0,12.13,21.6],[.1,12.16,12.8]];
    // Roll over the cloud crest, fly down the east channel, then follow
    // the shore into a lifting turn. The last bend lines up with the gate.
    const plunge=[[30,48,9],[45,57,15],[53,62,27],[51,60,38],[43,49,47],[36,31,57],
      [34,15,68],[35,7,75],[38,2.9,82],[40,1.91,90],[37,1.88,100],[28,1.87,108],
      [13,1.93,112],[-4,2.3,107],[-18,6.6,93],[-23,14.3,73],[-18,19,56],
      [-10,17,42],[-2,13.45,33],[.02,12.35,26],[0,12.24,14]];
    const gates=[[.1,12.16,12.8],[-3.5,19.5,-47.5],[48,15,14],[25,11,88],[-85,18,21]];
    const facades=[[0,12.15,10],[-26,15.4,21],[25,15.4,20],[-4,20.25,-53],[-26,19,-51],
      [16,19,-51],[49,15,8],[84,13,19],[-10,12,47],[26,11,83],[-83,15,15],[-44,14,24]];
    function routeThrough(points){
      if(points.length<2)return null;
      const path=points.length===2?new T.LineCurve3(...points):new T.CatmullRomCurve3(points,false,'centripetal');
      const n=max(1,Math.ceil(path.getLength()/.15));
      for(let i=0;i<=n;i++)if(!clear(path.getPointAt(i/n,probe)))return null;
      return path;
    }
    function skyExit(a,h){
      const up=a.clone().setY(h);
      if(freeLine(a,up))return [up];
      // Prioritise open bays on the palace axis.
      for(const r of [4,7,11,15,21,28]){
        for(let i=0;i<16;i++){
          const b=v(a.x+r*sin(i*PI/8),a.y,a.z+r*cos(i*PI/8));
          const top=b.clone().setY(h);
          if(freeLine(a,b)&&freeLine(b,top))return [b,top];
        }
      }
      return null;
    }
    function connect(a,b){
      if(a.distanceToSquared(b)<.04)return [];
      const span=a.distanceTo(b);
      for(const lift of [min(span*.16,14),0,19,36,57]){
        const top=max(a.y,b.y)+lift;
        if(top>107)continue;
        const points=lift?[a,a.clone().lerp(b,.28).setY(top),a.clone().lerp(b,.72).setY(top),b]:[a,b];
        const c=routeThrough(points);
        if(c)return [c];
      }
      const h=min(107,max(a.y,b.y,78)+3);
      const start=skyExit(a,h),end=skyExit(b,h);
      if(!start||!end)return null;
      const path=[a,...start,...end.reverse(),b].filter((q,i,list)=>!i||list[i-1].distanceToSquared(q)>.001);
      const c=routeThrough(path);
      if(c)return [c];
      const lines=[];
      for(let i=1;i<path.length;i++){
        if(!freeLine(path[i-1],path[i]))return null;
        lines.push(new T.LineCurve3(path[i-1],path[i]));
      }
      return lines;
    }
    function setGuide(paths,look,label,pace){
      if(!paths||paths.some(q=>!q))return false;
      const length=paths.reduce((d,b)=>d+b.getLength(),0);
      s.cruise=false;s.remaining=length;s.route=label;tilt=0;
      guide={paths,travel:0,look,pace};
      return true;
    }
    function seekSpot(point,label){
      const dest=point.clone();
      if(!clear(dest))return false;
      const look=dest.clone();look.z-=3;
      return setGuide(connect(p.clone(),dest),look,label,Math.min(30,18*(s.speedFactor||1)));
    }
    function guideTo(kind,index){
      if(kind==='dive'){
        const points=plunge.map(a=>v(...a)),entry=connect(p.clone(),points[0]);
        if(!entry)return false;
        const path=routeThrough(points);
        if(!setGuide([...entry,path],v(0,17,-4),'踏浪回天',22))return false;
        guide.descent=path;
        return true;
      }
      if(kind==='lake'||kind==='cloud'){
        const skim=kind==='lake';
        const stations=skim?[[65,10,79],[65,6.3,89],[61,4,97],[54,2.4,105],[48,1.96,109],[40,1.86,112],[17,1.86,114],[-6,1.88,108],[-22,1.94,93],[-27,2.15,67]]:
          [[-39,22,32],[-47,32,16],[-46,39,-7],[-35,47,-26],[-19,56,-35],[.2,57,-33],[16,52,-23],[25,48,-9]];
        const pass=stations.map(a=>v(...a));
        const entry=connect(p.clone(),pass[0]);
        if(!entry)return false;
        return setGuide([...entry,routeThrough(pass)],skim?v(-19,11,15):v(-5,24,1),skim?'碧波掠影':'云海凌霄',skim?18:20);
      }
      const city=kind==='city',item=city?world.cities[index]:world.landmarks[index];
      const dest=v(...(city?gates:facades)[index]);
      const at=city?item.lookAt.clone():item.basePosition.clone();
      at.y=city?item.floorY+10.5:item.basePosition.y+5*item.size;
      if(!clear(dest))return false;
      return setGuide(connect(p.clone(),dest),at,item.name,19);
    }
    const next=v(),forward=v(),start=v(),unit=v(),from=v(),eye=v(),aim=v();
    function handoff(brake=false){
      if(guide){guide=null;s.route='';s.remaining=0;desiredYaw=s.yaw;tilt=0;}
      if(brake){vel.set(0,0,0);s.cruise=false;tilt=0;}
    }
    function follow(dt){
      const g=guide,path=g.paths[0];
      if(!path){
        const dest=heading(p,g.look);
        s.yaw+=clamp(angle(s.yaw,dest),-2.2*dt,2.2*dt);
        desiredYaw=s.yaw;
        if(abs(angle(s.yaw,dest))<.01)handoff(true);
        return;
      }
      const length=path.getLength(),left=length-g.travel;
      path.getPointAt(min(1,(g.travel+4.8)/length),next);
      const end=g.paths.length===1;
      const horiz=hypot(next.x-p.x,next.z-p.z);
      if(end)next.lerp(g.look,1-smoothstep(left,0,min(12,length)));
      if(horiz>.08||end)desiredYaw=s.yaw+angle(s.yaw,heading(p,next));
      const turn=angle(s.yaw,desiredYaw);
      s.yaw+=clamp(turn*ease(7,dt),-2.18*dt,2.18*dt);
      const gate=horiz>.08?1-smoothstep(abs(turn),.82,2.33):1;
      let cruiseSpeed=g.pace;
      if(path===g.descent){
        // Arc length controls the build-up. Slow for the crest, then
        // trade height for speed until the pull-out just over the lake.
        const u=g.travel/length;
        cruiseSpeed=15+25*smoothstep(u,.12,.33)-14*smoothstep(u,.39,.49)
          +5*smoothstep(u,.50,.59)-16*smoothstep(u,.64,.88);
        if(reducedMotion)cruiseSpeed*=.76;
        chase=smoothstep(u,0,.105)*(1-smoothstep(u,.68,.87));
      }
      command=clamp(turn*3.8,-1,1);
      drive=smoothstep(cruiseSpeed,21,36)*smoothstep(left,10,38);
      const speed=min(cruiseSpeed,Math.sqrt(2*(end?13:8)*left))*max(.05,gate);
      g.paceNow=lerp(g.paceNow??min(g.pace,s.speed),speed,ease(speed<(g.paceNow||0)?8:3.4,dt));
      const step=min(left,g.paceNow*dt);
      g.travel+=step;s.remaining=max(0,s.remaining-step);
      path.getPointAt(min(1,g.travel/length),p);
      if(step>=left-.00001){g.paths.shift();g.travel=0;g.paceNow=0;}
    }
    // Test the leading end separately, so the rider can still turn or
    // back away in a narrow arcade. Sliding sideways remains possible.
    function meetsWall(a,sign){
      const reach=sign>0?2.48:1.94;
      for(let d=.68;d<=reach+.14;d+=.29){
        const k=sign*min(d,reach);
        const x=a.x+sin(s.yaw)*k,z=a.z-cos(s.yaw)*k,y=a.y+sin(s.pitch)*k;
        const floor=floorAt(x,z,y);
        if((floor>lake&&y<floor+.07)||intersects(x,y,z,.08,.09))return true;
      }
      return false;
    }
    function move(dt,keys){
      const held=(a,b)=>Number(keys.has(a)||keys.has(b));
      const steer=clamp(held('d','arrowright')-held('a','arrowleft')+s.helm,-1,1);
      const vertical=Number(keys.has('e'))-Number(keys.has('q'));
      const throttle=clamp(held('w','arrowup')-held('s','arrowdown')+s.throttle,-1,1);
      if(guide&&(keys.size||abs(s.helm)+abs(s.throttle)>.01))handoff();
      if(guide){follow(dt);return;}
      const boost=keys.has('shift')&&s.dash!==false;
      if(throttle<0)s.cruise=false;
      const thrust=throttle||Number(s.cruise||boost&&vertical<=0);
      const diving=boost&&vertical<0&&thrust>0;
      const pace=thrust*(thrust<0?8:boost?34:13.5)*(s.elixir?1.25:1)*(s.speedFactor||1)*(boost&&s.swordZeal>0?1.16:1);
      const turn=steer*lerp(1.92,1.13,smoothstep(s.speed,9,33));
      desiredYaw+=turn*dt;
      const delta=angle(s.yaw,desiredYaw);
      command=clamp(steer*.7+delta*3.1,-1,1);
      drive=Number(boost&&thrust>0);
      s.yaw+=clamp(delta*ease(12,dt),-3.1*dt,3.1*dt);
      if(vertical)tilt*=Math.exp(-dt*6);
      // Round a powered descent into a skim. Keep the vertical controls
      // effective when simply hovering above a terrace.
      const altitude=p.y-floorAt(p.x,p.z,p.y)-.44;
      const flare=thrust>0?smoothstep(altitude,.14,10):1;
      const rawUp=vertical*(diving?29:boost?17:8.8)+sin(tilt)*pace;
      const up=rawUp<0?rawUp*(.08+.92*flare):rawUp;
      const forwardPace=cos(tilt)*pace*(diving?1-.215*flare:1);
      const a=ease(thrust?4.9:3.9,dt);
      vel.x=lerp(vel.x,sin(s.yaw)*forwardPace,a);
      vel.z=lerp(vel.z,-cos(s.yaw)*forwardPace,a);
      vel.y=lerp(vel.y,up,ease(rawUp<0&&flare<1?13:vertical?6:5,dt));
      const dist=vel.length()*dt;
      if(dist<.00002){vel.set(0,0,0);return;}
      const steps=max(1,Math.ceil(dist/.16));
      unit.copy(vel).multiplyScalar(dt/steps);
      for(let i=0;i<steps;i++){
        next.copy(p).add(unit);
        next.x=clamp(next.x,-188,188);next.z=clamp(next.z,-182,182);next.y=min(next.y,107);
        const floor=floorAt(next.x,next.z,next.y)+.44;
        if(floor<p.y+.28&&next.y<floor){next.y=floor;vel.y=unit.y=0;}
        if((unit.x||unit.z)&&thrust&&meetsWall(next,thrust>0?1:-1)){
          next.x=p.x;next.z=p.z;s.stopped=true;
          vel.x=vel.z=unit.x=unit.z=0;
        }
        if(clear(next)){p.copy(next);continue;}
        for(const k of ['y','x','z']){
          const tmp=p[k];p[k]=next[k];
          if(!clear(p)){p[k]=tmp;vel[k]=unit[k]=0;s.stopped=true;}
        }
      }
    }
    function controls(dx,dy){
      handoff();
      desiredYaw+=dx*.0052;tilt=clamp(tilt-dy*.0039,-.94,.94);
    }
    function rollZoom(d){zoom=clamp(zoom*Math.exp(.00074*d),4.2,8.8);}
    function cruise(){
      if(guide||s.cruise||vel.lengthSq()>2.25)handoff(true);
      else s.cruise=true;
    }
    function mount(here=false){
      const launch=opening.map(q=>v(...q));
      camera.getWorldDirection(forward);
      const current=camera.position.clone();
      s.race=null;s.active=true;s.time=0;s.first=false;s.boost=s.bank=s.pitch=s.speed=s.turn=s.climb=0;
      s.helm=s.throttle=command=drive=chase=roll=lensSpeed=orbit=0;
      for(const k in motion)motion[k]=0;
      approach=0;wet=false;
      s.near=s.stopped=false;
      handoff(true);
      if(here&&clear(current)){
        p.copy(current);s.yaw=atan2(forward.x,-forward.z);
      }else{
        p.copy(launch[0]);s.yaw=heading(p,launch[1]);
        if(!reducedMotion)setGuide([routeThrough(launch)],v(0,17,-4),'南天门',12.8);
      }
      desiredYaw=camYaw=s.yaw;camPitch=0;boom=zoom=6.25;
      s.height=p.y;s.water=waterAt(p.x,p.z);
      frame(0,true);
    }
    // The trial route crosses the gaps between the twelve roofs. The offset
    // is measured normal to the curve, in world metres, for fair telegraphs.
    let stormPath,stormLength=0;
    const centre=v(),tangent=v(),ahead=v();
    function stormPosition(){
      const q=s.trial;
      const n=stormPath.length-1,t=min(1,(q.flightTime*(q.quiet?10.6:14.5))/stormLength)*n;
      const i=min(n-1,Math.floor(t)),f=t-i;
      centre.lerpVectors(stormPath[i],stormPath[i+1],f);
      tangent.lerpVectors(stormPath[Math.max(0,i-1)],stormPath[i],f);
      ahead.lerpVectors(stormPath[i+1],stormPath[min(n,i+2)],f);
      tangent.subVectors(ahead,tangent).normalize();
      s.yaw=atan2(tangent.x,-tangent.z);
      const x=cos(s.yaw),z=sin(s.yaw);
      const lift=q.ended&&q.passed?smoothstep(q.finish,.4,3.4)*(q.official?11:5):0;
      p.set(centre.x+x*q.lane,centre.y+lift,centre.z+z*q.lane);
      command=clamp((q.steer*5.3-q.lane)*.67,-1,1);
      drive=abs(command);
    }
    function enterStorm(trial){
      if(!stormPath){
        const path=new T.CatmullRomCurve3([
          [-21,18,113],[-16,23,72],[-3,33,38],[23,34,7],[23,32,-28],
          [-6,31,-41],[-29,38,-24],[-40,33,14],[-2,32,36],[36,32,12],
          [32,39,-25],[6,40,-41],[-16,45,-12],[-36,51,54],[-4,56,94],[58,61,77],[84,59,16]
        ].map(t=>v(...t)));
        // Sample arc length once. Three's finite-difference getTangentAt()
        // allocates two points even when the caller provides an output.
        path.arcLengthDivisions=800;path.updateArcLengths();
        stormLength=path.getLength();
        stormPath=path.getSpacedPoints(Math.ceil(stormLength/.28));
      }
      handoff(true);s.first=s.near=false;s.trial=trial;
      stormPosition();
      desiredYaw=camYaw=s.yaw;
      s.speed=trial.quiet?10.6:14.5;s.water=waterAt(p.x,p.z);
      s.height=p.y;s.bank=0;frame(0,true);
    }
    function enterRace(race){
      handoff(true);s.race=race;s.first=s.near=false;race.place(s,0,null);
      desiredYaw=camYaw=s.yaw;camPitch=0;boom=zoom=6.35;
      s.speed=0;s.water=waterAt(p.x,p.z);s.height=p.y;s.bank=0;frame(0,true);
    }
    function leaveRace(){
      s.race=null;desiredYaw=camYaw=s.yaw;camPitch=0;boom=zoom=6.25;
      handoff(true);s.turn=s.speed=s.boost=0;
    }
    function leaveStorm(){
      if(!s.trial)return;
      s.trial=null;desiredYaw=camYaw=s.yaw;camPitch=0;boom=zoom=6.25;
      handoff(true);s.turn=s.speed=s.boost=0;
      frame(0,true);
    }
    function stormFrame(dt,immediate){
      const q=s.trial,portrait=camera.aspect<.84,quiet=q.quiet;
      const {lane,shield,glow,hurt,time}=q;
      const win=q.ended&&q.passed&&!quiet?smoothstep(q.finish,.28,3):0;
      const action=quiet?0:1;
      // Three-quarter tracking exposes the blade and robe in silhouette.
      // Ease back towards the flight axis just before a strike. A narrow
      // screen uses a smaller orbit to preserve both evasion lanes.
      const suspense=q.ended?0:smoothstep(q.charge,.4,.97);
      // The last bolt slows the tangent, not the input clock. Dolly towards
      // the rider as the five lights arrive, and ease out into the ascension.
      const close=action*(q.cinematic||0);
      const shoulder=portrait?.12:.29;
      const perspective=action*(win*(q.official?1.36:.51)+
        (1-win)*shoulder*(.32+.68*cos(time*.365))*(1-.7*suspense)*(1-.85*close));
      camYaw+=angle(camYaw,s.yaw)*(immediate?1:ease(9,dt));
      const a=camYaw+perspective,d=sin(a),c=cos(a);
      const radius=(portrait?6.44:6.14)+win*1.67-close*(portrait?1.11:1.6);
      const offset=lane*(portrait?min(.13,camera.aspect*.255):.36)*(1-.77*close);
      const rise=action*(.073*sin(time*2)+.064*hurt*cos(time*25))-.49*close;
      camera.position.set(p.x-d*radius-c*offset,p.y+2.31+rise-1.83*win,p.z+c*radius-d*offset);
      aim.set(p.x+1.62*d-c*offset,p.y+1.34+win*.21,p.z-1.62*c-d*offset);
      camera.lookAt(aim);
      if(!quiet)camera.rotateZ(.091*s.bank+.014*hurt*sin(time*29));
      camera.fov=(portrait?69:56)+action*(1.3*shield+2.1*glow+1.7*abs(s.motion.slip))-close*(portrait?4:5);
      camera.userData.closeLens.set(0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    }
    function frame(dt,immediate=false){
      if(s.race?.frame)return s.race.frame(camera,s,dt,immediate);
      if(s.trial){stormFrame(dt,immediate);return;}
      const {flow,rush,accel,dive,pull,turn,brake}=motion;
      const portrait=camera.aspect<.86,quiet=reducedMotion;
      const skim=flow*(1-smoothstep(p.y-s.water,.5,3.6));
      const action=quiet?0:1;
      // Follow the direction of travel, keeping enough room in the
      // frame to see where the sword is going on the exit of a turn.
      const glance=clamp(s.turn,-1.6,1.6)*(.075+.095*flow)*action;
      camYaw+=angle(camYaw,s.yaw+glance)*(immediate?1:ease(s.first?14:9,dt));
      const diving=guide||abs(tilt)<.035;
      const pitchTarget=diving?s.pitch*(quiet?.52:.76+.16*dive):tilt*.73+s.pitch*.27;
      camPitch=lerp(camPitch,pitchTarget,immediate?1:ease(8.2,dt));
      const sideArc=action*chase*(.21+.35*dive);
      orbit=lerp(orbit,sideArc,immediate?1:ease(3.5,dt));
      const shoulder=camYaw-orbit;
      const surge=action*(.39*accel-.19*brake+.18*pull);
      const span=zoom*(1-action*(.111*rush+.074*dive)) + surge;
      const side=(portrait?.38:1.31)+action*(portrait?.3:1)*(.52*flow-.65*turn);
      const offset=1-.62*smoothstep(abs(camPitch),.2,.9);
      // When tracking the dive from the side, stay shallower than the
      // sword. The tip falls visibly against the clouds and the far shore
      // enters the shot just before the pilot levels off.
      const elevation=.203-camPitch*.92-action*(.28*dive*orbit/.56+.045*skim+.035*pull);
      const distance=span*cos(elevation);
      const height=1.15+span*sin(elevation);
      const c=cos(camYaw),d=sin(camYaw);
      from.copy(p);from.y+=1.22;
      eye.set(p.x-sin(shoulder)*distance+c*side*offset,p.y+height,p.z+cos(shoulder)*distance+d*side*offset);
      eye.y=max(lake+.46,eye.y);
      const len=from.distanceTo(eye);
      let target=len;
      if(!s.first)for(let i=.28;i<len+.2;i+=.23){
        probe.lerpVectors(from,eye,min(1,i/len));
        if(probe.y<floorAt(probe.x,probe.z,probe.y)+.42||intersects(probe.x,probe.y,probe.z,.31,.37)){
          target=max(.18,i-.35);break;
        }
      }
      boom=min(target,lerp(boom,target,immediate?1:ease(6.4,dt)));
      s.near=s.first||boom<(s.near?3.05:2.48);
      if(s.near){
        camera.position.copy(p);camera.position.y+=1.48;
        const a=clamp(camPitch-.18+.042*rush*action,-1.23,1.10);
        aim.set(d*cos(a),sin(a),-c*cos(a)).add(camera.position);
      }else{
        camera.position.lerpVectors(from,eye,min(1,boom/len));
        const h=.89+sin(camPitch)*2.38+action*(.13*rush+.12*pull);
        const lead=(2.58+.26*flow)*cos(camPitch);
        const x=(portrait?.34:1)*(.62*turn+.26*sin(orbit))-.14;
        aim.set(p.x+lead*d+x*c,p.y+h,p.z-lead*c+x*d);
      }
      camera.lookAt(aim);
      roll=lerp(roll,s.bank*(s.near?.106:.193),immediate?1:ease(5,dt));
      if(!quiet)camera.rotateZ(roll);
      // A critically damped lens widens on the initial impulse and then
      // settles closer, keeping the figure legible at full speed.
      const base=(portrait?71:55.5)+(s.near?13:0);
      const fov=base+action*(3*flow+10.5*rush+4.1*max(0,accel)+1.9*dive);
      if(immediate){camera.fov=fov;lensSpeed=0;}
      else{
        const k=10.5,err=camera.fov-fov,slope=lensSpeed+k*err,decay=Math.exp(-dt*k);
        camera.fov=fov+(err+dt*slope)*decay;
        lensSpeed=(lensSpeed-dt*k*slope)*decay;
      }
      camera.userData.closeLens.set(0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    }
    function loads(dt,speed,climb,previousPitch){
      const m=motion,above=max(0,p.y-floorAt(p.x,p.z,p.y));
      const easeSpeed=clamp((s.speed-speed)/(dt*67),-1,1);
      const fall=smoothstep(-s.climb,3,23);
      const lifting=smoothstep((s.climb-climb)/dt,7,62)*smoothstep(-climb,2,14);
      // Extract lateral air speed in the local sword frame. When banking
      // right the previous path, and hence the loose cloth, trails left.
      const lateral=vel.x*cos(s.yaw)+vel.z*sin(s.yaw);
      const slip=clamp(lateral/12-.38*s.turn,-1,1);
      m.flow=damp(m.flow,smoothstep(s.speed,0,33)**.65,9,dt);
      m.turn=damp(m.turn,clamp(.58*command+.46*s.turn,-1,1),13,dt);
      m.drive=damp(m.drive,drive*(s.stopped?0:1),14,dt);
      m.accel=damp(m.accel,easeSpeed,11,dt);
      m.slip=damp(m.slip,slip,6.3,dt);
      m.dive=damp(m.dive,fall*smoothstep(s.speed,5,18),9,dt);
      m.rush=damp(m.rush,smoothstep(s.speed,14,35),7,dt);
      m.brake=damp(m.brake,max(0,-easeSpeed),easeSpeed<0?10:4,dt);
      const horizontal=hypot(vel.x,vel.z);
      const desired=atan2(s.climb,max(9,horizontal));
      const limit=lerp(.37,.79,smoothstep(horizontal,4,22));
      const fallLimit=min(limit,max(.035,(above-.27)/2.53));
      const riseLimit=min(.46,max(.04,(above-.23)/2.3));
      s.pitch=clamp(damp(previousPitch,desired,8.7,dt),-fallLimit,riseLimit);
      const flare=max(lifting,smoothstep((s.pitch-previousPitch)/dt,.32,1.35)*fall);
      m.pull=damp(m.pull,flare,flare>m.pull?13:3.5,dt);
      const bank=-.59*Math.tanh((s.turn+.21*m.turn)*s.speed*.062);
      s.bank=damp(s.bank,bank*(reducedMotion?.31:1),6.7,dt);
      // Keep the vertical impulse from the dive until the keel reaches
      // the surface. At that instant the pilot has already levelled out.
      const gap=p.y-s.water;
      const speedPower=smoothstep(horizontal,1,22);
      const contact=speedPower*(1-smoothstep(gap,.48,1.79));
      const descent=smoothstep(-s.climb,3,19)*speedPower;
      approach=max(approach*Math.exp(-dt*1.26),descent);
      m.curve=damp(m.curve,Math.tanh(s.turn*horizontal*.045),8.6,dt);
      m.impact*=Math.exp(-dt*4.7);
      m.shed*=Math.exp(-dt*4.1);
      if(!wet&&gap<1.18){
        wet=true;
        if(!reducedMotion)m.impact=clamp(1.44*approach+.36*speedPower*m.pull,0,1);
        approach=0;
      }else if(wet&&gap>1.52){
        wet=false;
        if(!reducedMotion)m.shed=speedPower*(.45+.55*smoothstep(s.climb,1,8));
      }
      m.contact=damp(m.contact,contact,contact>m.contact?17:9,dt);
    }
    function update(dt,keys){
      dt=clamp(dt,.0001,.125);s.time+=dt;s.stopped=false;
      const yaw=s.yaw,speed=s.speed,climb=s.climb,pitch=s.pitch;start.copy(p);
      command=drive=chase=0;
      const n=Math.ceil(dt/.017);
      if(s.race)s.race.place(s,dt,keys);
      else if(s.trial)stormPosition();
      else for(let i=0;i<n;i++)move(dt/n,keys);
      const actual=p.distanceTo(start)/dt;
      if(guide||s.trial||s.race)vel.subVectors(p,start).multiplyScalar(1/dt);
      s.water=waterAt(p.x,p.z);s.height=p.y;
      s.speed=lerp(s.speed,actual,ease(10,dt));
      s.turn=lerp(s.turn,angle(yaw,s.yaw)/dt,ease(7,dt));
      s.climb=lerp(s.climb,(p.y-start.y)/dt,ease(7.2,dt));
      s.boost=lerp(s.boost,smoothstep(actual,16,32),ease(4,dt));
      loads(dt,speed,climb,pitch);
      if(s.race){desiredYaw=s.yaw;s.bank=damp(s.bank,-s.race.roll*.43,9,dt);}
      if(s.trial)s.bank=damp(s.bank,-command*(reducedMotion?.078:.45),11,dt);
      let nearest=Infinity;
      for(const c of world.cities){
        const dist=hypot(p.x-c.position.x,p.z-c.position.z)-c.radius;
        if(dist<nearest){nearest=dist;s.location=c.name;}
      }
      if(nearest>11)s.location=p.y<6?'瑶海':p.y>32?'云霄':'云涧';
      frame(dt);
    }
    return {state:s,update,mount,enterRace,leaveRace,enterStorm,leaveStorm,guideTo,seekSpot,controls,rollZoom,handoff,cruise,clear,
      dismount(){s.race=null;s.trial=null;s.active=false;handoff(true);},
      cockpit(){s.first=!s.first;frame(0,true);}};
  };
})();
