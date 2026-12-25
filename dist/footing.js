/* 玉阶行 · The foot and camera share the same city geometry. All tests use
   the authored decks, steps and terrain, never the current visual LOD. */
(function(){
  'use strict';
  window.createFooting=function(T,world,camera,{obstacles=world.solids,reducedMotion=false}={}){
    const {abs,sin,cos,min,max,atan2,hypot,PI,floor}=Math;
    const {clamp,lerp,smoothstep}=T.MathUtils;
    const v=()=>new T.Vector3(),ease=(hz,dt)=>1-Math.exp(-hz*dt);
    const angle=(a,b)=>atan2(sin(b-a),cos(b-a));
    const s={position:v(),velocity:v(),yaw:0,speed:0,turn:0,time:0,helm:0,strafe:0,
      throttle:0,location:'',cityIndex:0,place:'',sitting:false,sit:0,near:false,
      moved:0,gait:0,slope:0,crossSlope:0,groundNormal:v().set(0,1,0)};
    const p=s.position,velocity=s.velocity;
    const cities=world.cities,bridges=world.skyBridges;
    const voidY=-Infinity;
    const steps=[0,7,7,9,8,7,8,6,6,6,8,7];
    const buildings=world.landmarks.slice(1).map(({basePosition:q,size,name},i)=>({
      x:q.x,z:q.z,base:q.y-1.75,top:q.y-.25+.24*size+.009,
      radius:7.8*.57*size,width:7.8*.237*size,size,steps:steps[i+1],name
    }));
    const roadX=z=>4*smoothstep((z-22)/29,.35,1);
    // Leave room for the lantern pedestals along the curving southern rail.
    const roadLimit=2.60;
    // Index colliders once. A camera ray within a gate need not visit every
    // roof and every plant in the other cities.
    const grid=new Map(),tile=(x,z)=>floor(x/4)+256*floor(z/4);
    function put(x,z,w,d,low,high,round=false,cameraOnly=false){
      const shape={x,z,w,d,low,high,round,cameraOnly};
      for(let i=floor((x-w-1)/4);i<=floor((x+w+1)/4);i++){
        for(let j=floor((z-d-1)/4);j<=floor((z+d+1)/4);j++){
          const key=i+j*256;
          if(!grid.has(key))grid.set(key,[]);
          grid.get(key).push(shape);
        }
      }
    }
    function pillar(x,z,r,y,h){put(x,z,r,r,y,y+h,true);}
    for(const {min:a,max:b} of obstacles||[]){
      if(a.y>23||b.y<2.5)continue;
      put((a.x+b.x)*.5,(a.z+b.z)*.5,(b.x-a.x)*.5,(b.z-a.z)*.5,a.y,b.y);
    }
    for(const [x,y,z,r] of world.jadeLamps||[]){
      if(y<16)pillar(x,z,r*.365,y-3.85,4.1);
    }
    // The lens has to clear the wide lotus shell even if the walker can
    // pass below the petal tips next to the much thinner lamp foot.
    for(const [x,y,z,k=1] of world.lotusBases||[]){
      put(x,z,.92*k,.92*k,y+.79*k,y+2.12*k,true,true);
      put(x,z,.51*k,.51*k,y-.07,y+.8*k,true,true);
    }
    // Match the sixteen curved parapet spans in gate.js. Follow the
    // changing height and offset instead of using a long rectangular wall.
    for(let i=0;i<16;i++){
      const z=22+(i+.5)*29/16,y=world.roadLevel(z);
      const dx=Math.abs(roadX(z+29/32)-roadX(z-29/32))*.5;
      for(const side of [-1,1]){
        put(roadX(z)+side*3.36,z,.21+dx,29/32,y-.76,y+1.49,false,true);
      }
    }
    for(const [trunk,r] of world.mirrorBoughs||[]){
      for(let j=1;j<min(trunk.length,5);j++){
        const a=trunk[j-1],b=trunk[j];
        if(b.y<2.5||a.y>17)continue;
        const n=max(1,Math.ceil(hypot(a.x-b.x,a.z-b.z)/.34));
        for(let k=0;k<n;k++){
          const t=(k+.5)/n;
          pillar(lerp(a.x,b.x,t),lerp(a.z,b.z,t),r*.9,min(a.y,b.y),abs(b.y-a.y)+.04);
        }
      }
    }
    // Columns, knee walls and lantern stalks are physically wider than an
    // aerial camera. Keep a clear approach down the axis of the great hall.
    for(const sign of [-1,1]){
      for(const side of [-1,1]){
        put(side*8.81,-4+sign*6.81,4.66,.11,10.5,11.65);
        put(side*3.57,-4+sign*9.28,.235,2.14,8.7,11.07);
      }
      pillar(20+sign*2.1,3,.24,9.3,5);
    }
    for(const t of buildings){
      const mid=t.radius+1.09;
      for(const a of [-1,1])for(const b of [-1,1]){
        const side=t.width*a,run=mid*b;
        put(t.x+side,t.z+run,.17*t.size,1.17,t.base-.2,t.top+.45);
        put(t.x+run,t.z+side,1.17,.17*t.size,t.base-.2,t.top+.45);
      }
    }
    const paths=[],landings=[];
    function panel(x,y,z,w,d){paths.push({x,y,z,w,d});}
    for(const [i,c] of cities.entries()){
      const {x,z}=c.position,y=c.floorY;
      if(c.forecourt)paths.push(c.forecourt);
      const gate=x+c.radius*.62,gz=i?z-c.radius*.35:-15;
      for(const sign of [-1,1])put(gate+sign*2.93,gz,1.38,.39,y-.3,y+3.85);
      panel(gate,y+.175,gz,2.65,.75);
      for(let j=0;j<6;j++){
        const t=(j+.5)*PI/3,dx=c.radius*.86*cos(t);
        if(abs(dx)>=3.2)pillar(x+dx,z+.86*c.radius*sin(t),.39,y-.5,2.65);
      }
      if(!c.walks)continue;
      for(const [side,walk] of c.walks.entries()){
        const east=side%2===0,h=y+.025+side*.015;
        for(const q of walk){
          const r=q.width*.5;
          panel(q.x,h,q.z,east?.67:r,east?r:.67);
        }
        if(side===[-1,1,2,3,0][i])continue;
        const a=side*PI*.5,m=walk.at(-1),n=walk.at(-2);
        const cx=m.x+(m.x-n.x)*.5,cz=m.z+(m.z-n.z)*.5;
        landings.push({x:cx,z:cz,y:y+.135});
        for(let j=0;j<=24;j++){
          const f=a-1.93+j*3.86/24;
          pillar(cx+cos(f)*2.32,cz+sin(f)*2.32,.105,y+.04,1.41);
        }
      }
    }
    // Sparse local lookup also supports the walkways that curve into a
    // round lookout. The path tops follow the original tile heights.
    const paving=new Map();
    for(const q of paths){
      for(let i=floor((q.x-q.w)/4);i<=floor((q.x+q.w)/4);i++)
        for(let j=floor((q.z-q.d)/4);j<=floor((q.z+q.d)/4);j++){
          const key=i+j*256;
          if(!paving.has(key))paving.set(key,[]);
          paving.get(key).push(q);
        }
    }
    function blocked(x,y,z,r,h,lens=false){
      const list=grid.get(tile(x,z));
      if(list)for(const b of list){
        if(b.cameraOnly&&!lens)continue;
        if(y+h<=b.low||y>=b.high)continue;
        const dx=abs(x-b.x),dz=abs(z-b.z);
        if(dx>b.w+r||dz>b.d+r)continue;
        if(b.round){if(dx*dx+dz*dz<(b.w+r)**2)return true;}
        else if(max(0,dx-b.w)**2+max(0,dz-b.d)**2<r*r)return true;
      }
      return false;
    }
    function towerHeight(x,z,h){
      for(const t of buildings){
        const dx=abs(x-t.x),dz=abs(z-t.z),r=max(dx,dz)-t.radius;
        if(r>2.58)continue;
        if(r<=0)return t.top;
        if(min(dx,dz)>t.width)continue;
        if(r>2.184)return t.base+.044;
        // Follow a continuous tread centreline between the visible nosings.
        return lerp(t.top,t.base,clamp((r*t.steps/2.184+.5)/(t.steps+1),0,1))+.026;
      }
      return h;
    }
    function ground(x,z){
      const ax=abs(x),az=abs(z+4);
      if(ax<13.58&&az<=7.06)return 10.59;
      if(ax<=3.39&&z< -11.05&&z>=-15.17)
        return 10.583-1.66*smoothRamp(-z-11.3,3.61);
      if(z>=3.05&&z<=51&&abs(x-roadX(z))<3.65)return world.roadLevel(z);
      let lipY=voidY;
      for(const b of bridges){
        const u=x*b.ux+z*b.uz;
        if(u<b.start-.75||u>b.end+.75||abs(x*b.uz-z*b.ux)>2.15)continue;
        // The skewed bridge can end on the lower ground beside the last
        // paving stone. Ease the last step there without raising the cliff limit.
        if(u<b.start||u>b.end){
          lipY=(u<b.start?b.from:b.to)+.14-max(b.start-u,u-b.end);
          break;
        }
        const t=(u-b.start)/(b.end-b.start);
        const slope=(b.to-b.from+4.5*PI*cos(PI*t))/(b.end-b.start);
        return lerp(b.from,b.to,t)+4.5*sin(PI*t)+.24*Math.sqrt(1+slope*slope);
      }
      let h=voidY;
      for(let i=0;i<cities.length;i++){
        const c=cities[i],dx=abs(x-c.position.x),dz=abs(z-c.position.z);
        if(dx*dx+dz*dz>(c.radius*.93)**2)continue;
        if(!i){
          if(ax<14.85&&az<8.12)return voidY;
          if(abs(x-20)<2.5&&abs(z+5)<8.15)return 9.335;
          if((dx<=2.56&&dz<=24.5)||(dz<=2.56&&dx<=24.5))h=8.8;
        }
        if(h===voidY){
          h=world.terrainHeight(x,z);
          if(h<c.floorY-1.04)h=voidY;
        }
        break;
      }
      const list=paving.get(tile(x,z));
      if(list)for(const q of list)if(abs(x-q.x)<=q.w&&abs(z-q.z)<=q.d)h=max(h,q.y);
      for(const q of landings)if((x-q.x)**2+(z-q.z)**2<2.35**2)h=max(h,q.y);
      return towerHeight(x,z,h===voidY?h:max(h,lipY));
    }
    function smoothRamp(d,L){return clamp(d/L,0,1);}
    function surface(x,z){
      if(z>22&&z<51){
        const offset=abs(x-roadX(z));
        if(offset>roadLimit&&offset<3.98)return voidY;
      }
      for(const b of bridges){
        const u=x*b.ux+z*b.uz,offset=abs(x*b.uz-z*b.ux);
        if(u>b.start-.1&&u<b.end+.1&&offset>1.59&&offset<2.6)return voidY;
      }
      for(const c of cities){
        if((x-c.pool.x)**2+(z-c.pool.z)**2<(c.poolRadius+.16)**2)return voidY;
      }
      const y=ground(x,z);
      if(y===voidY||blocked(x,y+.06,z,.344,1.87))return voidY;
      return y;
    }
    let heading=0,targetHeading=0,elevation=.142,targetElevation=.142;
    // Occupants belong to the active game, never to the stone height field.
    // A collected tablet immediately ceases to obstruct the way.
    let occupied=null;
    function occupants(check){occupied=check;}
    let zoomDistance=4.28,targetZoom=4.28,boom=4.28,orbitLift=0;
    const pivot=v(),eye=v(),probe=v(),aim=v(),start=v(),camDirection=v(),launch=v();
    function look(dx,dy){
      targetHeading+=dx*.005;
      targetElevation=clamp(targetElevation+dy*.0035,-.54,1.22);
    }
    function zoom(delta){targetZoom=clamp(targetZoom*Math.exp(.0008*delta),2.1,7.5);}
    function obstruction(len){
      for(let d=.21;d<len+.19;d+=.19){
        probe.lerpVectors(pivot,eye,min(1,d/len));
        const {x,y,z}=probe;
        if(blocked(x,y-.25,z,.35,.59,true)||ground(x,z)>y-.29)return max(.16,d-.24);
      }
      return len;
    }
    function frame(dt,instant=false){
      const dilate=reducedMotion?0:smoothstep(s.speed,2.1,5.9);
      const sit=s.sit,portrait=camera.aspect<.88;
      const expand=instant?1:ease(10,dt),response=instant?1:ease(17,dt);
      heading+=angle(heading,targetHeading)*response;
      elevation=lerp(elevation,targetElevation,response);
      zoomDistance=lerp(zoomDistance,targetZoom,expand);
      const width=zoomDistance*(1-.055*sit+.061*dilate);
      const d=sin(heading),c=cos(heading);
      const horizontal=portrait?.14:.42;
      const side=horizontal*(1-sit)*min(1,width*.25);
      const focus=lerp(1.39,portrait?.81:.69,sit);
      pivot.copy(p);pivot.y+=focus;
      // Sweep the short boom, retracting immediately at a post and expanding
      // more slowly after it passes. Lift over a low baluster before retracting.
      function view(rise){
        const a=elevation+rise+.052*sit,depth=width*cos(a);
        eye.set(p.x-d*depth+c*side,pivot.y+width*sin(a),p.z+c*depth+d*side);
        return obstruction(width);
      }
      const initial=view(0);
      const lift=initial<width*.8&&elevation<.22&&view(.22)>initial+.5?.22:0;
      orbitLift=lerp(orbitLift,lift,expand);
      const reach=orbitLift>.001?view(orbitLift):initial;
      if(orbitLift<=.001&&initial<width*.8&&elevation<.22)view(0);
      boom=min(reach,lerp(boom,reach,expand));
      s.near=boom<(s.near?1.02:.74);
      if(s.near){
        camera.position.copy(p);camera.position.y+=lerp(1.61,.94,sit);
        aim.set(d*cos(elevation),-sin(elevation),-c*cos(elevation)).add(camera.position);
      }else{
        camera.position.lerpVectors(pivot,eye,boom/width);
        const offset=side*min(1,boom/3);
        aim.set(p.x+offset*c,pivot.y,p.z+offset*d);
      }
      camera.lookAt(aim);
      const fov=54+13*Number(portrait)+2.6*dilate-4.7*sit+13*(1-smoothstep(boom,1.4,3.35));
      const before=camera.fov;
      camera.fov=lerp(before,fov,expand);
      if(abs(before-camera.fov)>.00001||instant)camera.updateProjectionMatrix();
      camera.userData.closeLens?.set(0,0);camera.updateMatrixWorld();
    }
    function identify(){
      let best=Infinity,idx=0;
      for(const [i,c] of cities.entries()){
        const r=(p.x-c.position.x)**2+(p.z-c.position.z)**2;
        if(r<best){idx=i;best=r;}
      }
      s.cityIndex=idx;s.place=s.location=cities[idx].name;
      if(abs(p.x)<13.6&&abs(p.z+4)<7.1)s.place='凌霄楼';
      else if(p.z>=22&&p.z<=51&&abs(p.x-roadX(p.z))<3.65)s.place='凌云桥';
      else if(abs(p.x)<6.5&&abs(p.z-22)<3.5)s.place='南天门';
      else if(abs(p.x)<3.7&&p.z>3.05&&p.z<20)s.place='玉阶';
      else{
        for(const b of bridges){
          const u=p.x*b.ux+p.z*b.uz;
          if(u>=b.start&&u<=b.end&&abs(p.x*b.uz-p.z*b.ux)<=2.15)s.place='云桥';
        }
        for(const t of buildings)if(max(abs(p.x-t.x),abs(p.z-t.z))<t.radius+.2)s.place=t.name;
        for(const q of landings)if((q.x-p.x)**2+(q.z-p.z)**2<5.6)s.place='望云台';
      }
    }
    function normals(){
      const delta=(dx,dz)=>{
        let plus=ground(p.x+dx,p.z+dz)-p.y,minus=p.y-ground(p.x-dx,p.z-dz);
        if(abs(plus)>.365)plus=0;
        if(abs(minus)>.365)minus=0;
        return clamp((plus+minus)/.66,-.78,.78);
      };
      const a=delta(.33,0),b=delta(0,.33);
      s.groundNormal.set(-a,1,-b).normalize();
      s.slope=sin(s.yaw)*a-cos(s.yaw)*b;
      s.crossSlope=cos(s.yaw)*a+sin(s.yaw)*b;
    }
    function stop(){
      s.helm=s.throttle=s.strafe=s.speed=s.turn=0;
      velocity.set(0,0,0);
    }
    function sit(value=!s.sitting){
      s.sitting=!!value;
      if(s.sitting)stop();
      if(reducedMotion)s.sit=+s.sitting;
      return s.sitting;
    }
    // A horizontally unobstructed tile takes precedence over the closest
    // city. Out over open water use the nearest known arrival on a safe path.
    // Face the open stair between the cheeks on the arrival landing.
    const arrivals=[[0,31.25,0],[-5,-56.7,0],[53.46,-6.7,PI/2],[2.1,51.45,PI],[-56.9,1,-PI/2]];
    const anchors=arrivals.map(([x,z])=>[x,z]);
    for(const q of landings)anchors.push([q.x,q.z]);
    for(const b of bridges)for(let i=0;i<=8;i++){
      const r=lerp(b.start,b.end,i/8);
      anchors.push([b.ux*r,b.uz*r]);
    }
    for(let z=-20;z<52;z+=2.5)anchors.push([roadX(z),z]);
    for(const t of buildings)anchors.push([t.x,t.z]);
    const found=v();
    function canStand(x,z){
      const y=surface(x,z);
      if(!Number.isFinite(y)||occupied?.(x,y,z))return false;
      found.set(x,y,z);return true;
    }
    function nearby(x,z,test,limit){
      if(test(x,z))return true;
      for(let j=1;j<=limit;j++){
        const r=j*.48,n=j<5?12:24;
        for(let k=0;k<n;k++){
          const a=k*2*PI/n;
          if(test(x+r*sin(a),z-r*cos(a)))return true;
        }
      }
      return false;
    }
    function land(position,yaw){
      const x=position?.x??arrivals[0][0],z=position?.z??arrivals[0][1];
      if(!nearby(x,z,canStand,14)){
        let best=Infinity;
        for(const [ax,az] of anchors){
          const d=(ax-x)**2+(az-z)**2;
          if(d<best&&canStand(ax,az))best=d;
        }
        if(!Number.isFinite(best))canStand(...arrivals[0]);
      }
      p.copy(found);stop();s.sitting=false;
      s.moved=hypot(x-p.x,z-p.z);
      s.time=s.sit=s.gait=orbitLift=0;
      if(yaw==null&&position){
        camera.getWorldDirection(camDirection);
        yaw=atan2(camDirection.x,-camDirection.z);
      }
      heading=targetHeading=s.yaw=yaw??0;
      elevation=targetElevation=.142;
      zoomDistance=targetZoom=4.28;
      identify();normals();frame(0,true);
      return s;
    }
    function city(i){
      const [x,z,yaw]=arrivals[i]||arrivals[0];
      return land({x,z},yaw);
    }
    function takeoff(clear){
      const check=(x,z)=>{
        const h=surface(x,z);
        if(!Number.isFinite(h))return false;
        for(const height of [.91,1.38,1.93]){
          launch.set(x,h+height,z);
          if(clear(launch)&&!blocked(x,launch.y,z,.46,1.97))return true;
        }
        return false;
      };
      if(!nearby(p.x,p.z,check,19))return false;
      camera.position.copy(launch);
      aim.set(sin(heading),0,-cos(heading)).add(launch);
      camera.lookAt(aim);camera.updateMatrixWorld();
      s.moved=hypot(p.x-launch.x,p.z-launch.z);
      return true;
    }
    function step(x,z){
      const y=surface(x,z);
      if(abs(y-p.y)>.71||occupied?.(x,y,z))return false;
      p.set(x,y,z);return true;
    }
    // Keep the steering component along a sloping balustrade. In particular
    // the north bridge is slightly askew relative to the avenue leading to it.
    function advance(dx,dz){
      const x=p.x+dx,z=p.z+dz;
      if(step(x,z))return;
      for(const b of bridges){
        const along=x*b.ux+z*b.uz,side=x*b.uz-z*b.ux;
        if(along<b.start-.4||along>b.end+.4||abs(side)<1.59||abs(side)>2.18)continue;
        const q=clamp(side,-1.58,1.58);
        if(step(along*b.ux+q*b.uz,along*b.uz-q*b.ux))return;
      }
      if(z>=22&&z<51&&abs(x-roadX(z))>roadLimit&&abs(x-roadX(z))<roadLimit+.18){
        if(step(roadX(z)+clamp(x-roadX(z),.01-roadLimit,roadLimit-.01),z))return;
      }
      const a=abs(dx)>.000001&&step(x,p.z);
      const b=abs(dz)>.000001&&step(p.x,z);
      if(!a)velocity.x=0;
      if(!b)velocity.z=0;
    }
    function update(dt,keys){
      dt=clamp(dt,.0001,.125);s.time+=dt;
      const pressed=(a,b)=>+(keys.has(a)||keys.has(b));
      const fw=clamp(pressed('w','arrowup')-pressed('s','arrowdown')+s.throttle,-1,1);
      const rt=clamp(pressed('d','arrowright')-pressed('a','arrowleft')+s.strafe+s.helm,-1,1);
      const moving=abs(fw)+abs(rt)>.001;
      if(moving&&s.sitting)sit(false);
      const remaining=+s.sitting-s.sit;
      s.sit+=clamp(remaining,-dt/.54,dt/.72);
      const pace=(s.sit>.08?0:keys.has('shift')?5.9:2.35)/max(1,hypot(fw,rt));
      const cs=cos(heading),sn=sin(heading),rate=ease(moving?11.5:17,dt);
      velocity.x=lerp(velocity.x,pace*(fw*sn+rt*cs),rate);
      velocity.z=lerp(velocity.z,pace*(rt*sn-fw*cs),rate);
      if(!moving&&velocity.lengthSq()<.00036)velocity.set(0,0,0);
      start.copy(p);
      if(velocity.lengthSq()>.00001){
        const count=Math.ceil(dt*velocity.length()/.116);
        for(let i=0;i<count;i++)advance(velocity.x*dt/count,velocity.z*dt/count);
      }
      const dx=p.x-start.x,dz=p.z-start.z,dist=hypot(dx,dz);
      const yaw=s.yaw,actual=dist/dt;
      s.speed=lerp(s.speed,actual,ease(16,dt));
      if(s.speed<.006)s.speed=0;
      if(actual>.07){
        const target=atan2(dx,-dz);
        s.yaw+=angle(yaw,target)*ease(14,dt);
        s.gait+=dist*PI/lerp(.835,1.5,smoothstep(s.speed,2.35,5.90));
      }
      s.turn=lerp(s.turn,clamp((s.yaw-yaw)/dt,-4,4),ease(12,dt));
      if(dist>.000001){identify();normals();}
      frame(dt);
      return s;
    }
    return {state:s,land,city,update,look,zoom,sit,stop,takeoff,surface,occupants};
  };
})();
