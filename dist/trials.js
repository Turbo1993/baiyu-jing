/* 云海逐风 · The sword follows the tangent of a world-space route. The rider
   controls lateral and vertical displacement, thrust and swordsmanship.
   Contacts are swept over arc length, not screen pixels or animation frames. */
(function(){
  'use strict';
  const {ranks,blades,has,clamp}=window.BaiyuChronicle;
  const routes=[
    ['五城云海','北上昆仑，掠过五城的飞檐。',15,[
      [8,47,38],[41,39,24],[69,48,-5],[53,76,-41],[13,61,-65],[-16,65,-64],
      [-52,75,-43],[-65,50,1],[-47,39,44],[-7,43,68],[16,42,56],[18,48,13],[0,54,-12]]],
    ['瑶海掠影','压低剑身，在碧波与白浪间穿环。',10,[
      [76,8,71],[67,4.2,86],[58,2.6,99],[44,2.1,110],[18,2.07,114],[-6,2.25,108],
      [-27,2.36,94],[-36,2.36,74],[-41,2.46,52],[-33,5.3,37]]],
    ['穿越南天门','俯冲入水，沿凌云桥穿过南天门。',12,[
      [30,48,9],[45,57,15],[53,62,27],[51,60,38],[43,49,47],[36,31,57],[34,15,68],
      [35,7,75],[38,2.9,82],[40,1.91,90],[37,1.88,100],[28,1.87,108],[13,1.93,112],
      [-4,2.3,107],[-18,6.6,93],[-23,14.3,73],[-18,19,56],[-10,17,42],[-2,13.45,33],
      [.02,12.35,26],[0,12.24,14]]]
  ];
  const choices=[-1,0,1,1,0,-1,1,0,-1,-1,0,1,-1,0,1];
  window.createSwordTrials=function(T,world,nav,practice,{reducedMotion=false}={}){
    const m=practice.state,bus=practice.bus;
    const newV=()=>new T.Vector3();
    const centre=newV(),tangent=newV(),edge=newV(),probe=newV(),anchor=newV();
    const views=[];
    let controller,track,wait=0;
    const state={active:false,pause:false,finished:false,roll:0,place,steer:0,ascend:0,boost:false};
    const r=state;
    const local=new T.Group();local.name='逐风 · 青玉灵环';local.visible=false;world.scene.add(local);
    const dummy=new T.Object3D(),tint=new T.Color(),unit=newV().set(0,0,1);
    const material=new T.MeshStandardMaterial({color:0xf3fffa,emissive:0x1b657a,roughness:.25,metalness:.21});
    const core=new T.InstancedMesh(new T.TorusGeometry(1,.037,8,64),material,15);
    const gold=new T.InstancedMesh(new T.TorusGeometry(1.11,.009,5,64),
      new T.MeshBasicMaterial({color:0xffd995,transparent:true,opacity:.94}),15);
    const sheen=new T.InstancedMesh(new T.RingGeometry(.78,1.18,60),new T.ShaderMaterial({
      side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0}},
      vertexShader:'varying vec2 loc;void main(){loc=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 loc;uniform float t;void main(){float a=atan(loc.y,loc.x);float k=abs(length(loc)-1.);float thread=pow(max(0.,sin(a*15.-t*2.)),7.);float light=(.57+.23*cos(a*3.+t)+thread)*exp(-11.*k);gl_FragColor=vec4(.48+thread,.96,.89,light);}'
    }),15);
    const gem=new T.InstancedMesh(new T.OctahedronGeometry(.205),
      new T.MeshBasicMaterial({color:0xffedb1}),15);
    const glints=new T.InstancedMesh(new T.OctahedronGeometry(.051),new T.MeshBasicMaterial({color:0xa2ffed}),40);
    const hoops=[core,gold,sheen,gem];
    for(const o of [...hoops,glints]){o.frustumCulled=false;local.add(o);}
    const sparks=Array.from({length:40},(_,i)=>({age:1,p:newV(),v:newV(),a:i*Math.PI/20}));
    function build(i){
      if(views[i])return views[i];
      const [name,verse,n,points]=routes[i];
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal');
      curve.arcLengthDivisions=1700;curve.updateArcLengths();
      const length=curve.getLength(),intervals=Math.ceil(length/.32);
      const table=Array.from({length:intervals+1},(_,j)=>curve.getPointAt(j/intervals));
      const rings=[];
      for(let j=0;j<n;j++){
        const distance=length*(.074+.888*j/(n-1));
        const target=curve.getPointAt(distance/length),axis=curve.getTangentAt(distance/length).normalize();
        const gate=i===2&&distance>length-37;
        const lane=gate?0:choices[(i*3+j)%15]*(i===1?2.96:3.22);
        const height=i===0&&j%5===3?2.04:0;
        const center=target.clone();center.y+=.91+height;
        const across=new T.Vector3(-axis.z,0,axis.x).normalize();
        center.addScaledVector(across,lane);
        rings.push({j,distance,target,axis,center,lane,height,radius:gate?1.61:2.21});
      }
      const speed=reducedMotion?10.75:13.9;
      const limit=Math.ceil(length/(speed*1.069)*(i===1?1.25:1)*10)/10;
      return views[i]={name,verse,n,rings,table,intervals,length,speed,limit,pass:Math.ceil(n/2),gold:Math.ceil(.86*n)};
    }
    function draw(){
      let j=0;
      for(let i=r.current;i<track.n;i++,j++){
        const ring=track.rings[i];
        dummy.position.copy(ring.center);dummy.quaternion.setFromUnitVectors(unit,ring.axis);
        dummy.scale.setScalar(ring.radius);dummy.updateMatrix();
        core.setMatrixAt(j,dummy.matrix);gold.setMatrixAt(j,dummy.matrix);sheen.setMatrixAt(j,dummy.matrix);
        core.setColorAt(j,tint.set(i===r.current?0xe4ffec:0x5fc4c5));
        anchor.set(0,ring.radius*1.11,0).applyQuaternion(dummy.quaternion);
        dummy.position.add(anchor);dummy.scale.set(1,1.57,1);dummy.updateMatrix();gem.setMatrixAt(j,dummy.matrix);
      }
      for(const obj of hoops){obj.count=j;obj.instanceMatrix.needsUpdate=true;}
      if(core.instanceColor)core.instanceColor.needsUpdate=true;
    }
    function start(i){
      if(r.active||!m.playing||!m.canRide||!routes[i])return false;
      if(!nav.mountSword(false))return false;
      controller=nav.sword;track=build(i);wait=0;
      Object.assign(r,{active:true,pause:false,finished:false,roll:0,steer:0,ascend:0,boost:false,index:i,combo:0,
        best:0,current:0,hits:0,cut:0,distance:0,elapsed:0,time:track.limit,lead:reducedMotion?.8:2.4,
        speed:0,side:0,rise:0,points:0,label:'',after:0,rank:0,loot:'',bonus:0});
      glints.count=0;for(const s of sparks)s.age=1;local.visible=true;draw();
      controller.enterRace(state);bus.emit('raceStart',r);return true;
    }
    function leave(){
      if(!r.active)return;
      r.active=r.pause=false;local.visible=false;controller.leaveRace();bus.emit('raceLeave',r);
    }
    function win(){
      if(r.finished)return;
      r.finished=true;
      const ratio=r.hits/track.n;
      r.rank=r.current<track.n||r.hits<track.pass?0:ratio===1&&r.time>track.limit*.085?4:r.hits>=track.gold?3:ratio>=.7?2:1;
      if(r.rank){
        const reward=14*r.rank+Math.floor(r.points/280);
        m.wins++;m.stones+=reward;
        m.best[r.index]=Math.max(m.best[r.index],r.rank);m.starsBest=Math.max(m.starsBest,r.rank);
        r.loot='灵石 +'+reward;
        if(practice.learn('relic',3))r.loot+=' · 引风铃';
        if(r.rank>=2&&practice.learn('blade',1))r.loot+=' · 太白霜华';
        if(r.rank>=3&&practice.learn('book',6))r.loot+=' · 云外御风章';
        if(r.rank===4&&practice.learn('blade',2))r.loot+=' · 紫微星陨';
        const qi=practice.earnScaled(20*r.rank+r.best*3,.08+.062*r.rank);
        if(qi)r.loot+=' · 道行 +'+Math.ceil(qi);
        practice.commit();
      }else r.loot='时限内通过至少半数灵环。提前半息转向，金石亮起时松开方向。';
      bus.emit('raceResult',r);
    }
    function cross(gate,x,y){
      const a=x-gate.lane,b=y-gate.height;
      const ok=a*a+b*b<gate.radius*gate.radius;
      r.current++;
      if(ok){
        r.hits++;r.combo++;r.best=Math.max(r.combo,r.best);r.points+=100+25*(r.combo-1);
        r.label='穿环 · '+r.combo+' 连';r.bonus=1;
        if(!reducedMotion)for(const s of sparks){
          const sine=Math.sin(s.a),cosine=Math.cos(s.a);
          s.age=0;s.p.set(-gate.axis.z*cosine,sine,gate.axis.x*cosine).multiplyScalar(gate.radius).add(gate.center);
          s.v.copy(s.p).sub(gate.center).multiplyScalar(.65).addScaledVector(gate.axis,6);
        }
      }else{r.combo=0;r.label='错过一环';}
      r.after=.58;draw();bus.emit('ring',ok,r);
    }
    function place(s,dt,keys){
      if(r.pause||r.finished||!r.active)return;
      const last=r.distance,oldX=r.side,oldY=r.rise;
      if(r.lead>0)r.lead=Math.max(0,r.lead-dt);
      else{
        r.elapsed+=dt;r.time=Math.max(0,track.limit-r.elapsed);r.after=Math.max(0,r.after-dt);
        r.bonus=Math.max(0,r.bonus-dt*1.9);
        const boost=r.boost||keys?.has('shift')||keys?.has(' ');
        const acceleration=1+Math.min(.56,.068*r.combo)+(boost?.24:0)+Math.min(.12,(m.stats.speed-1)*.18);
        r.speed+=((track.speed*acceleration)-r.speed)*(1-Math.exp(-dt*6));
        r.distance=Math.min(track.length,last+dt*r.speed);
      }
      let horiz=r.steer,vert=r.ascend;
      if(keys){
        if(keys.has('a')||keys.has('arrowleft'))horiz--;
        if(keys.has('d')||keys.has('arrowright'))horiz++;
        if(keys.has('w')||keys.has('arrowup'))vert++;
        if(keys.has('s')||keys.has('arrowdown'))vert--;
      }
      const ratio=r.distance/track.length*track.intervals;
      const i=Math.min(Math.floor(ratio),track.intervals-1);
      centre.lerpVectors(track.table[i],track.table[i+1],ratio-i);
      tangent.subVectors(track.table[Math.min(track.intervals,i+6)],track.table[Math.max(0,i-5)]).normalize();
      edge.set(-tangent.z,0,tangent.x).normalize();
      const gate=r.index===2?T.MathUtils.smoothstep(track.length-r.distance,34,55):1;
      const ease=1-Math.exp(-dt*5.7);
      r.side+=(3.26*clamp(horiz,-1,1)-r.side)*ease;
      r.rise+=(2.33*clamp(vert,-1,1)-r.rise)*ease;
      r.side=clamp(r.side,-3.32*gate,3.32*gate);r.rise=clamp(r.rise,(1.93-centre.y)*gate,2.38*gate);
      probe.copy(centre).addScaledVector(edge,r.side);probe.y+=r.rise;
      // At the last arch the safe aperture narrows. Retract any optional
      // dodge before the player or a wing of the sword enters stone.
      for(let j=0;j<7&&!controller.clear(probe);j++){
        r.side*=.55;r.rise*=.55;probe.lerp(centre,.45);
      }
      s.position.copy(probe);s.yaw=Math.atan2(tangent.x,-tangent.z);
      r.roll=clamp(.29*(3.26*horiz-r.side),-1,1);
      if(r.current<track.n&&r.distance>=track.rings[r.current].distance){
        const ring=track.rings[r.current],u=(ring.distance-last)/(r.distance-last||1);
        cross(ring,oldX+u*(r.side-oldX),oldY+u*(r.rise-oldY));
      }
      if(r.time<=0||r.current===track.n)win();
    }
    function update(dt){
      if(!r.active||r.pause||r.finished)return;
      if(!reducedMotion)sheen.material.uniforms.t.value+=dt*1.52;
      let n=0;
      for(const a of sparks)if(a.age<.82){
        a.age+=dt;a.p.addScaledVector(a.v,dt);
        dummy.position.copy(a.p);dummy.scale.setScalar(Math.max(.001,1.2-a.age*1.47));dummy.updateMatrix();
        glints.setMatrixAt(n++,dummy.matrix);
      }
      glints.count=n;if(n)glints.instanceMatrix.needsUpdate=true;
      if((wait-=dt)<=0){wait=.064;bus.emit('raceFrame',r,track.rings[r.current]);}
    }
    return {routes,start,leave,update,build,state:r,get ring(){return track?.rings[r.current];}};
  };
})();
