/* 青莲剑诀 · A fixed pool of wisps, crystal hearts, travelling crescents and
   sparks. Contact is computed against the same world positions used to draw. */
(function(){
  'use strict';
  const {blades}=window.BaiyuChronicle;
  window.createJadeCombat=function(T,world,camera,nav,practice,story,race,options={}){
    const {reducedMotion=false,keys=new Set(),play=()=>{},toast=()=>{},onBossLeave}=options;
    const {sin,cos,max,min,abs,PI,hypot}=Math,clamp=T.MathUtils.clamp,TAU=PI*2;
    const m=practice.state,bus=practice.bus;
    const root=new T.Group();root.name='剑气化形';world.scene.add(root);root.visible=false;
    const V=()=>new T.Vector3(),actor=V(),aim=V(),forward=V(),side=V(),hit=V(),tip=V(),probe=V(),origin=V();
    const tint=new T.Color(),stamp=new T.Object3D();
    const time={value:0},ink={value:new T.Color()};
    const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true};
    function batch(geo,mat,n,name){
      const group=new T.InstancedMesh(geo,mat,n);group.name=name;group.count=0;group.frustumCulled=false;
      group.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(group);return group;
    }
    const gems=batch(new T.OctahedronGeometry(.365),new T.MeshStandardMaterial({
      metalness:.48,roughness:.22,emissive:0x163847,flatShading:true}),5,'灵晶 · 晶心');
    const fog=batch(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{time},
      vertexShader:`varying vec2 v;varying vec3 hue;
        void main(){
          v=2.*uv-1.;hue=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
          p.xy+=position.xy*instanceMatrix[0][0];
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`varying vec2 v;varying vec3 hue;uniform float time;
        void main(){
          float r=length(v),a=atan(v.y,v.x);
          float ghost=step(.77,hue.r);
          float swirl=sin(a*5.-time*2.+4.*sin(3.*r-time*.94))+cos(11.*a+time+14.*r);
          float n=r+.062*swirl;
          float density=1.-smoothstep(.02,.88,n);
          float core=exp(-10.*r*r);
          float halo=.6*exp(-44.*abs(r-.42))+.7*exp(-52.*abs(n-.31));
          float ray=exp(-29.*abs(v.x)-5.*abs(v.y));
          vec3 cloud=mix(hue*1.18,mix(vec3(.078,.032,.139),hue,.29+.23*swirl),ghost);
          gl_FragColor=vec4(cloud+halo*hue+ray*vec3(.92,.87,.74),min(.92,.71*density+core*.33+halo*.51+ray*.81));
        }`
    }),46,'太虚心魔 · 云翳');
    const glints=batch(new T.OctahedronGeometry(.058),
      new T.MeshBasicMaterial({...additive}),128,'流萤 · 剑痕');
    const flying=new T.PlaneGeometry(2,2,26,3);
    const arcs=batch(flying,new T.ShaderMaterial({
      ...additive,uniforms:{ink},
      vertexShader:`varying vec2 v;varying vec3 lightInk;
        void main(){
          v=2.*uv-1.;lightInk=instanceColor;
          vec3 p=position;p.z+=.57*p.x*p.x;
          p.y*=.24+.76*(1.-p.x*p.x);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
        }`,
      fragmentShader:`varying vec2 v;varying vec3 lightInk;uniform vec3 ink;
        void main(){
          float d=abs(v.y-.08*sin(v.x*3.));
          float w=1.-smoothstep(.46,1.,abs(v.x));
          float h=w*(exp(-4.*d)+.48*exp(-13.*abs(d-.45)));
          vec3 c=lightInk*1.8+mix(ink,lightInk,.42)*pow(max(0.,1.-d),18.)*2.;
          gl_FragColor=vec4(c,h);
        }`
    }),36,'青莲 · 飞刃');
    // The old five shared targets now represent three world enemies. Flight
    // paths, shield facing and projectile contacts all use world metres.
    const hoop=batch(new T.TorusGeometry(1,.024,6,48),new T.MeshBasicMaterial({...additive}),28,'流光结界');
    const shells=batch(new T.SphereGeometry(1,28,16),new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,
      vertexShader:'varying vec3 tone,n,v; void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);tone=instanceColor;n=normalize(normalMatrix*mat3(instanceMatrix)*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader:'varying vec3 tone,n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.6);gl_FragColor=vec4(tone*1.42,.057+.89*f);}'
    }),8,'金罡 · 护心');
    const needles=batch(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),100,'剑翎 · 星雨');
    const shots=batch(new T.SphereGeometry(.268,14,9),new T.MeshBasicMaterial(),36,'噬灵 · 紫焰');
    const batches=[gems,fog,arcs,glints,hoop,shells,needles,shots];
    const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
    const targets=list(5,id=>({id,active:false,wait:0,base:V(),p:V(),face:V(),demon:false,hp:0,reserved:false,race:false,serial:0}));
    const cuts=list(36,()=>({active:false,age:0,bank:0,target:null,p:V(),a:V(),b:V(),t:0,amount:0}));
    const motes=list(128,()=>({life:0,p:V(),vel:V(),color:new T.Color()}));
    const bolts=list(32,()=>({active:false,missile:true,p:V(),v:V(),last:V(),serial:0}));
    const controller=nav.airspace(),sword=controller.state;
    const boss={p:V(),active:false,kind:'boss',boss:true,serial:0};
    const state={active:false,paused:false,finished:false,won:false,city:0,time:0,lead:0,hp:0,ward:0,
      stamina:1,intent:0,chain:0,glow:0,retort:0,flash:0,hurt:0,guard:0,guardCD:0,guardTime:0,
      label:'',hint:0,breakTime:0,parries:0,style:'',hits:0,deflect:0,lotuses:0,exhaust:0};
    const d=state;
    let cursor=0,cool=0,ringIndex=-1,lastDemon=false,nearby=0;
    let holdGuard=0,chase=0,integrity=false,pulseTime=0,combatTime=0,regen=0;
    const arena=window.createBladeDuel?.(T,world,camera,practice,{keys,reducedMotion,d,boss,
      strike,guard,burst,pause,retry,leave,shoot,harm,strew,remark,clearBolts,expose});
    function strew(p,hex,n,rate){
      for(let i=0;i<n;i++){
        const a=motes[cursor];cursor=(cursor+1)%motes.length;
        a.life=.28+practice.rng()*.32;a.p.copy(p);a.color.set(hex);
        a.vel.set(practice.rng()-.5,practice.rng()-.35,practice.rng()-.5).multiplyScalar(rate);
      }
    }
    function remark(str,secs=1.25){d.label=str;d.hint=secs;}
    function clearBolts(radius=Infinity){
      for(const b of bolts)if(b.active&&b.p.distanceToSquared(origin)<=radius*radius){
        b.active=false;strew(b.p,0x92eaff,4,7);
      }
    }
    function flush(){
      root.visible=false;ringIndex=-1;cool=nearby=chase=combatTime=pulseTime=holdGuard=regen=0;
      for(const q of targets){q.active=q.reserved=false;q.wait=q.id*.46;}
      for(const q of cuts)q.active=false;
      for(const q of bolts)q.active=false;
      for(const a of motes)a.life=0;
      for(const o of batches)o.count=0;
      sword.swordZeal=0;
      Object.assign(d,{holding:false,intent:0,chain:0,guard:0,guardCD:0,guardTime:0,hint:0,retort:0,flash:0,glow:0,hurt:0,
        stamina:1,ward:1+m.stats.shield,breakTime:0,parries:0,hits:0,deflect:0,lotuses:0,exhaust:0});
    }
    function reset(){
      if(d.active&&controller.state.race===arena?.track)controller.leaveRace();
      d.active=d.paused=d.finished=boss.active=integrity=false;
      arena?.hide();flush();
    }
    bus.on('raceLeave',reset);bus.on('raceStart',reset);bus.on('restored',reset);
    function startBoss(id){
      if(!arena||d.active||race.state.active||sword.trial||!m.playing||!m.canRide||!Number.isInteger(id)||id<0||id>4)return false;
      // A sheltered NPC can stand underneath an eave. Use the city's safe
      // landing if direct takeoff is obstructed.
      if(!nav.mountSword(false)){
        nav.land(id);
        if(!nav.mountSword(false)){toast('请移步开阔处再问剑。');return false;}
      }
      begin(id);return true;
    }
    function invade(){
      if(!m.playing||!m.demon||d.active||sword.trial||race.state.active)return false;
      const q=targets[0];
      q.active=q.reserved=false;q.wait=0;q.serial++;
      lastDemon=true;
      return true;
    }
    function begin(id){
      flush();keys.clear();d.active=boss.active=true;d.paused=d.finished=d.won=false;
      d.style=m.stats.style||'';d.city=id;d.ward=1+m.stats.shield;
      d.hp=d.maxHP=6;boss.serial++;boss.reserved=false;
      boss.max=boss.hp=125+id*5;boss.barrier=boss.poise=0;
      d.first=!(m.bosses&(1<<id));
      d.reward='';d.time=90;d.lead=reducedMotion?1:2.45;
      arena.begin(id);controller.enterRace(arena.track);
      actor.copy(sword.position);origin.copy(actor);origin.y+=1.18;
      root.visible=true;play('wind');
    }
    function retry(){
      if(!d.active||(!d.paused&&!d.finished))return false;
      begin(d.city);return true;
    }
    function leave(){
      if(!d.active)return false;
      const id=d.city;
      keys.clear();reset();
      if(onBossLeave)onBossLeave(id);else nav.land(id);
      return true;
    }
    function pause(){
      if(!d.active)return false;
      if(d.finished)return leave();
      d.paused=!d.paused;keys.clear();arena.pause(d.paused);return true;
    }
    function finish(won){
      if(!d.active||d.finished)return;
      d.won=won;d.finished=true;d.paused=false;keys.clear();
      if(won){
        const i=d.city,first=!(m.bosses&(1<<i)),pay=first?240+40*i:52+10*i;
        const book=[6,2,1,4,5][i],prev=m.bonds?.[i]||0;
        const receipt=[];
        if(first){
          m.bosses|=1<<i;
          const label='《'+window.BaiyuChronicle.books[book][0]+'》';
          if(practice.learn('book',book))receipt.push(label);
          else{
            m.stars+=3;m.notes+=2;receipt.push(label+'重卷化星辉石 ×3、残谱 ×2');
          }
          // Fusang's sword manual is specifically wanted for the sun blade,
          // but it is only 玄. Include a 地 / 天 scroll on this gate as well.
          if(i===2){
            const upper=[6,4,2,5].find(id=>!(m.books&(1<<id)))??6;
            if(practice.learn('book',upper))receipt.push('《'+window.BaiyuChronicle.books[upper][0]+'》');
            else{m.stars+=3;receipt.push('《云外御风章》重卷化星辉石 ×3');}
          }
          receipt.push('洞府图纸 · 营造再省 5%');
        }
        const inc=practice.bond(i,first?25:5)-prev;
        if(inc>0)receipt.push('羁绊 +'+inc);
        if(prev<80&&m.bonds[i]>=80)receipt.push('信物 · '+story.relation(i).token);
        m.stones+=pay;m.kills++;
        const qi=practice.earnScaled(first?96:45,first?.35:.2);
        receipt.unshift('灵石 +'+pay+(qi>0?'　道行 +'+Math.ceil(qi):''));
        d.first=first;d.reward=receipt;practice.commit();bus.emit('bossWin',i,first);
      }
      play(won?'advance':'land');arena.result();
    }
    function clearLine(from,to){
      const steps=Math.ceil(from.distanceTo(to)/.51);
      for(let k=2;k<steps;k++)if(!controller.clear(probe.lerpVectors(from,to,k/steps)))return false;
      return true;
    }
    function spawn(q){
      if(q.reserved||q.active)return;
      const r=race.state,gate=race.ring;
      if(r.active){
        if(!gate||gate.j%3!==1||ringIndex===gate.j||q.id!==0)return;
        ringIndex=gate.j;q.base.copy(gate.center).addScaledVector(gate.axis,-1.62);q.kind='crystal';q.race=true;
      }else{
        if(q.id>=(m.level>=2?4:1)||!m.canCast)return;
        q.race=false;
        q.kind=q.id===0&&m.demon||q.id===1?'wraith':q.id===2?'guardian':'crystal';
        const yaw=Math.atan2(forward.x,-forward.z),height=actor.y;
        let free=false;
        for(let j=0;j<9;j++){
          const x=yaw+(q.id===0&&j===0?-.18:q.id===1?.33+.44*j:q.id===2?-.49-.44*j:practice.rng()*4.8-2.4);
          const dist=(q.id===0?6.9:8.5+q.id*2.14)+practice.rng()*2.5;
          q.base.set(actor.x+sin(x)*dist,height+1.4+practice.rng()*1.25,actor.z-cos(x)*dist);
          if(controller.clear(q.base)&&clearLine(origin,q.base)){free=true;break;}
        }
        if(!free){q.wait=.82;return;}
      }
      q.active=true;q.p.copy(q.base);q.age=0;q.serial++;q.demon=q.kind!=='crystal';
      q.armor=q.kind==='guardian';q.face.subVectors(origin,q.p).normalize();
      q.hp=q.armor?3.3:q.demon?2.74:1;q.cast=2.4;q.stagger=0;
    }
    function moveEnemy(q,dt){
      q.age+=dt;
      const a=q.age*1.65+q.id*2.27;
      if(q.kind==='wraith'){
        // Approach, telegraph, throw, then circle back. Delay the first shot
        // while travelling so a passing traveller can fly clear of it.
        const distance=q.base.distanceTo(origin);
        const step=clamp((distance-5.6)*dt*.97,-dt*2,dt*3.45);
        if(distance>1e-4){
          tip.copy(q.base).lerp(origin,step/distance);
          if(controller.clear(tip))q.base.copy(tip);
        }
        q.stagger=max(0,q.stagger-dt);
        if(!q.stagger&&distance<15&&(q.cast-=dt)<=0){
          q.cast=3.95;
          if(clearLine(q.p,origin))shoot(q.p,origin,'soul',0,1.22,.51);
        }
        if(q.age>10.8&&!m.demon&&combatTime<=0){q.active=false;q.wait=9.5;return;}
      }
      if(q.race){q.p.copy(q.base);return;}
      const bend=q.kind==='crystal'?1.68:q.kind==='wraith'?1.15:.44;
      tip.set(q.base.x+sin(a)*bend,q.base.y+cos(a*1.4)*.43,q.base.z+sin(a*.91)*bend*.72);
      if(controller.clear(tip))q.p.copy(tip);else q.p.copy(q.base);
    }
    function aimScore(q,x,y){
      const dist=q.p.distanceTo(origin);
      if(dist>m.stats.range+19+(q.race?12:0))return Infinity;
      aim.subVectors(q.p,origin).normalize();
      const direct=aim.dot(forward);
      if(x!=null){
        tip.copy(q.p).project(camera);
        const gap=hypot((tip.x-x)*camera.aspect,tip.y-y);
        if(tip.z>1||gap>(q.missile?.22:.34)+1.28/dist)return Infinity;
        return gap;
      }
      if(direct<.1&&dist>4)return Infinity;
      return dist*.022+1-direct;
    }
    function nearest(x=null,y=null,heavy=false){
      let result=null,best=Infinity;
      if(!heavy)for(const q of bolts)if(q.active&&q.kind!=='fan'&&q.kind!=='rift'){
        const dm=q.p.distanceTo(origin);
        const score=x!=null?aimScore(q,x,y):dm<13?-1.1+dm*.03:Infinity;
        if(score<best){best=score;result=q;}
      }
      if(d.active)return result||boss;
      for(const q of targets){
        if(!q.active||q.reserved)continue;
        let score=aimScore(q,x,y);
        if(x==null){
          if(q.armor)score+=heavy?-1.63:.65;
          if(m.demon&&q.demon)score-=.63;
        }
        if(score<best&&clearLine(origin,q.p)){best=score;result=q;}
      }
      return result;
    }

    function loose(target,bank,amount,kind='normal',lag=0,x=null,y=null){
      const o=cuts.find(c=>!c.active);if(!o)return;
      o.active=true;o.age=-lag;o.bank=bank;o.target=target;o.kind=kind;o.amount=amount;
      o.a.copy(origin);o.p.copy(origin);o.serial=target?.serial;
      if(kind==='lotus'||kind==='sky'||kind==='star'){
        const v=kind==='star'?2.5:1.4;
        o.a.x+=sin(bank)*v;o.a.y+=1.24+cos(bank)*v;o.a.z-=.83;
      }
      if(target){
        if(!target.boss&&!target.missile&&kind==='normal')target.reserved=true;
        o.b.copy(target.p);
      }else{
        if(x!=null)aim.set(x,y,.54).unproject(camera).sub(camera.position).normalize();
        else aim.copy(forward);
        o.b.copy(origin).addScaledVector(aim,17+m.stats.sense*.12);
      }
      o.t=clamp(o.a.distanceTo(o.b)/(target?.missile?87:58),.112,.51);
    }
    const available=()=>m.playing&&root.visible&&!d.finished&&!d.paused&&(!d.active||d.lead<=0)&&
      (d.active||race.state.active||m.canCast)&&!(race.state.active&&(race.state.pause||race.state.finished))&&
      !(sword.trial||!sword.active&&nav.footing?.state.sitting);
    function strike(x=null,y=null,heavy=false){
      if(!available()||cool>.0001)return false;
      if(race.state.active)heavy=false;
      d.style=m.stats.style||'';
      const power=m.stats.damage,q=nearest(x,y,heavy);
      cool=(d.active?.495+.34*m.stats.delay:m.stats.delay)*(heavy?1.63:1);
      combatTime=8;
      loose(q,heavy?-1.38:sin(time.value*5)*.64+.18,power*(heavy?1.79:1),heavy?'heavy':'normal',0,x,y);
      const soul=m.bag.soul>0;
      const n=max(Math.ceil(2*practice.weight(1)),soul?2:0);
      if(n&&q&&!q.missile){
        let a=0;
        if(!d.active)for(const v of targets){
          if(!v.active||v.reserved||v===q||v.p.distanceTo(q.p)>m.stats.range*m.stats.slash||!clearLine(origin,v.p))continue;
          loose(v,a?-.87:.87,power,'split');if(++a===n)break;
        }
        if(!a&&!soul)loose(null,-.85,0,'trace',0,x,y);
        if(soul)for(;a<n;a++)loose(q,a?-1:1,power*.133,'split',.063*(a+1));
      }
      bus.emit('slash',q);return true;
    }
    function guard(){
      if(!available()||d.guardCD>0||race.state.active)return false;
      d.guardTime=.39+m.stats.guard;
      d.guard=d.guardTime;d.guardCD=1.7;holdGuard=.39;d.retort=0;
      play('gather');return true;
    }
    function burst(){
      if(!available()||race.state.active||d.intent<100)return false;
      const q=d.active?boss:nearest(null,null,true)||nearest();
      if(!q){remark('剑阵内暂无敌影');return false;}
      const style=m.stats.style||'',elixir=style==='elixir',star=style==='star';
      d.intent=0;d.glow=1;clearBolts(12);
      const n=style==='sword'?9:star?7:5;
      const power=m.stats.damage*(style==='sword'?5.8:elixir?4.96:5.24)/n;
      if(elixir){d.ward=min(2+m.stats.shield,d.ward+1);if(d.active)d.hp=min(d.maxHP,d.hp+1);}
      if(star){d.guardCD=0;d.guard=d.guardTime=.94;}
      for(let i=0;i<n;i++){
        let v=q;
        if(!d.active&&i%2===1){
          const other=targets[(i+1)%targets.length];
          if(other.active&&other!==q&&clearLine(origin,other.p))v=other;
        }
        loose(v,(i/n-.5)*5,power,star?'star':elixir?'tide':'sky',i*.066);
      }
      remark(style==='sword'?'金莲九剑':star?'北辰星落':elixir?'沧海回春 · 回命补盾':'青莲剑阵',1.65);
      bus.emit('slash',q);return true;
    }
    function hitAward(q,heavy,broke){
      if(race.state.active)return;
      d.hits++;d.intent=min(100,d.intent+(heavy?14:8)*(chase>0?.5:1));
      if(m.stats.style!=='sword')return;
      if(broke){
        cool*=.5;d.stamina=min(1,d.stamina+.46);sword.swordZeal=2.65;
        remark('飞花续势 · 回气疾飞');
      }
      if(++d.chain<5)return;
      d.chain=0;d.lotuses++;d.glow=.8;
      remark('万剑归宗 · 金莲三叠',1.44);
      const preferred=d.active?boss:nearest()||q;
      for(let i=0;i<3;i++)loose(preferred?.active?preferred:null,(i-1)*1.35,.4*m.stats.damage,'lotus',i*.13);
    }
    function expose(){
      if(!d.active||d.finished)return;
      boss.barrier=0;d.breakTime=1.88;remark('灵罡已破 · 乘势出剑');
      strew(boss.p,0xffdc83,20,13);
    }
    function woundBoss(amount,force=false,heavy=false){
      if(!d.active||d.finished||d.lead>0)return;
      if(boss.barrier>0){
        if(force||heavy||--boss.barrier<=0)expose();
        else{remark('金罡护体 · 重剑破阵',.88);return;}
      }
      // The spirit's flowing armour hardens under a sustained flurry and
      // softens as attacks slow. Strong attacks still pierce it. Rotating
      // gold vanes show the build-up, independent of each stance's seal.
      const power=m.stats.damage;
      const raw=amount*(1+.55*Math.log(max(1,power)))/power*(d.breakTime>0?1.18:1);
      const absorbed=max(0,boss.poise+raw-10);
      boss.poise=min(10,boss.poise+raw);
      const points=raw-absorbed+.068*Math.log1p(absorbed);
      boss.hp=max(0,boss.hp-points);d.flash=1;
      if(boss.hp<=0)finish(true);
    }
    function impact(o){
      o.active=false;
      const q=o.target;
      if(!q||!q.active||q.serial!==o.serial||d.finished)return;
      q.reserved=false;
      const heavy=o.kind==='heavy',main=o.kind==='normal'||heavy;
      const force=['lotus','sky','star','tide','reflect'].includes(o.kind);
      strew(q.p,q.demon?0xff8eae:force?0xffdb85:blades[m.blade][4],reducedMotion?5:heavy?20:11,heavy?12:7.4);
      if(q.missile){
        q.active=false;d.deflect++;
        remark('一剑破煞');if(main)hitAward(q,heavy,true);return;
      }
      if(q.boss){
        woundBoss(o.amount,force,heavy);
        if(main&&!d.finished)hitAward(q,heavy,false);
        return;
      }
      if(q.armor){
        const back=tip.subVectors(o.a,q.p).normalize().dot(q.face)<-.14;
        if(!force&&!heavy&&!back){remark('剑傀 · 按 1 重剑破盾或绕后');return;}
        q.armor=false;remark(back?'背袭 · 破甲':'金罡已破');
        strew(q.p,0xffce6a,23,10);
      }
      q.hp-=o.amount;
      if(q.hp>0){q.stagger=.31;if(main)hitAward(q,heavy,false);bus.emit('chip',q);return;}
      q.active=false;q.wait=q.race?0:q.kind==='crystal'?6.8+practice.rng()*3.4:13.2+practice.rng()*4;
      if(main)hitAward(q,heavy,q.kind==='crystal');
      if(q.race){
        if(race.state.active&&!race.state.finished){
          const r=race.state;r.cut++;r.points+=220;r.label='斩晶 · +220';r.after=.69;
          bus.emit('crystal',r);
        }
      }else bus.emit('reward',story.foe(q.demon,q.kind));
    }
    function shoot(from,to,kind='orb',shift=0,duration=1.23,homing=0,slope=0){
      const b=bolts.find(b=>!b.active);if(!b)return;
      b.active=true;b.serial++;b.kind=kind;b.age=0;b.lifetime=duration+.41;b.duration=duration;
      b.homing=homing;b.radius=kind==='fan'?.75:.92;b.p.copy(from);
      b.v.copy(to);b.v.x+=shift;b.v.y+=slope;b.v.sub(from).multiplyScalar(1/duration);
    }
    function harm(){
      if(d.finished||d.paused||d.hurt>0)return;
      if(d.guard>0){
        const precise=d.guard>=d.guardTime*.33;
        d.guard=0;d.hurt=.43;d.retort=1;d.intent=min(100,d.intent+(precise?19:8));
        clearBolts(5.22);strew(origin,0xffedac,22,9);
        if(!precise){remark('护体 · 化劲');return;}
        d.parries++;d.guardCD=.62;play('seal');
        const star=m.stats.style==='star';
        remark(star?'星河剑阵 · 反照':'精准格挡 · 还剑',1.4);
        const q=d.active?boss:nearest();
        if(q){
          const n=star?7:1;
          for(let i=0;i<n;i++)loose(q,i/n*5.4-2.7,m.stats.damage*(star?4.9:1.85)/n,star?'star':'reflect',i*.05);
        }
        return;
      }
      d.hurt=.91;holdGuard=0;regen=0;
      strew(origin,0xff7194,16,7);
      if(d.ward>0){
        d.ward--;remark('护盾抵消一击');
        if(!d.ward&&(d.active||combatTime>0)&&practice.resonate?.()){
          d.ward=1;d.retort=1;clearBolts(28);play('seal');remark('护心反震 · 药力沸腾');
        }
      }else if(d.active){
        d.hp--;remark('心灯 -1 · 迎刃前结印');
        if(d.hp<=0)finish(false);
      }else{
        // There is no unsolicited death or permanent loss during sightseeing.
        chase=4.6;sword.swordZeal=0;remark('噬灵侵体 · 蓄意暂缓');
        d.intent=max(0,d.intent-25);
      }
    }
    function advanceShots(dt){
      for(const b of bolts)if(b.active){
        b.age+=dt;b.last.copy(b.p);
        if(b.age<b.homing){
          const t=max(.25,b.duration-b.age+dt);
          b.v.lerp(tip.subVectors(origin,b.p).multiplyScalar(1/t),1-Math.exp(-7*dt));
        }
        b.p.addScaledVector(b.v,dt);
        // Swept contact is essential at a slow GPU's 8–15 frames/second.
        side.subVectors(b.p,b.last);
        const u=clamp(tip.subVectors(origin,b.last).dot(side)/(side.lengthSq()||1),0,1);
        if(probe.copy(b.last).addScaledVector(side,u).distanceToSquared(origin)<b.radius*b.radius){
          b.active=false;harm();continue;
        }
        if(b.age>=b.lifetime||!d.active&&!controller.clear(b.p)){b.active=false;continue;}
        if(!reducedMotion)strew(b.p,b.kind==='fan'?0xffbb7c:0xbc68ff,1,1.26);
      }
    }

    function put(batch,color){
      const i=batch.count++;
      stamp.updateMatrix();batch.setMatrixAt(i,stamp.matrix);batch.setColorAt(i,tint.set(color));
    }
    function ring(at,radius,color,ax=0,ay=0,az=0,ratio=1){
      stamp.position.copy(at);stamp.rotation.set(ax,ay,az);stamp.scale.set(radius,radius*ratio,radius);
      put(hoop,color);
    }
    function glow(at,size,color){
      stamp.position.copy(at);stamp.rotation.set(0,0,0);stamp.scale.setScalar(size);put(fog,color);
    }
    function dome(at,size,color){
      stamp.position.copy(at);stamp.rotation.set(0,0,0);stamp.scale.setScalar(size);put(shells,color);
    }
    function drawTarget(q){
      const t=time.value,a=q.id*2.27+t*.859,at=q.p;
      if(q.kind==='wraith'){
        const charging=q.cast<1?1-q.cast:0;
        glow(at,3.3+charging*.67,0xff66c4);
        stamp.scale.set(.64,.89,.67);stamp.rotation.set(-.2,a,0);put(gems,0x482969);
        for(let j=0;j<7;j++){
          const f=TAU*j/7+t*(1.8+charging*2.3),r=.43+.085*sin(a*2+j);
          stamp.position.set(at.x+cos(f)*r,at.y-.23+.15*sin(j+a*1.9),at.z+sin(f)*r);
          stamp.rotation.set(.35*sin(f),-f,.41*cos(f));stamp.scale.set(.061,.48,.055);
          put(needles,j%2?0xa96dda:0x653379);
        }
        if(charging)ring(at,1.49-.82*charging,0xff9edd,t*.33,t,.23);
      }else if(q.kind==='guardian'){
        const hue=q.armor?0xffcb6d:0x79e3f8;
        stamp.position.copy(at);stamp.rotation.set(0,a,0);stamp.scale.set(.85,1.64,.83);put(gems,hue);
        for(let j=0;j<6;j++){
          const f=TAU*j/6+t*1.25,r=q.armor?.7:.46;
          stamp.position.set(at.x+cos(f)*r,at.y+.2*cos(j*3+t),at.z+sin(f)*r);
          stamp.rotation.set(.1*cos(f),-f,.08);stamp.scale.set(.081,.81,.061);put(needles,hue);
          stamp.position.y+=.42;stamp.scale.set(.17,.03,.085);put(needles,hue);
        }
        ring(at,.92,hue,PI*.5,0,a);glow(at,2.5,0xe9b45a);
        if(q.armor){
          dome(at,1.16,hue);
          tip.copy(at).addScaledVector(q.face,.94);ring(tip,.59,hue,0,Math.atan2(q.face.x,q.face.z));
        }
      }else{
        stamp.position.copy(at);stamp.rotation.set(.17,a,.111);stamp.scale.set(.78,1.42,.78);put(gems,0x77ffff);
        glow(at,2.12,0x4af3ec);ring(at,.52,0x85f8f1,a+1.06,.7,.7,.82);
      }
    }
    function drawBolts(){
      for(const b of bolts)if(b.active){
        const p=b.p;
        stamp.position.copy(p);
        if(b.kind==='fan'){
          tip.copy(p).add(b.v);stamp.lookAt(tip);stamp.rotateX(1.571);stamp.scale.set(.075,1.15,.112);
          put(needles,0xffc578);stamp.position.addScaledVector(b.v,-.042);stamp.scale.set(.25,.073,.082);
          put(needles,0xffefb7);glow(p,1.38,0xffad54);
        }else{
          stamp.scale.setScalar(1.18);put(shots,0x522174);
          glow(p,2.24,0xff56fa);ring(p,.39,0xff87e5,b.age*4,1.85*b.age,0);
        }
      }
    }
    function drawHits(dt){
      const t=time.value;
      for(const a of cuts)if(a.active){
        a.age+=dt;if(a.age<0)continue;
        const u=min(1,a.age/a.t),gold=a.kind==='lotus'||a.kind==='sky'||a.kind==='reflect';
        const hue=gold?0xffd167:a.kind==='star'?0xcaaaef:a.kind==='tide'?0x71fff2:blades[m.blade][3];
        if(a.target?.active&&a.serial===a.target.serial)a.b.copy(a.target.p);
        a.p.lerpVectors(a.a,a.b,u);
        const arc=sin(PI*u);
        a.p.y+=arc*(.22+practice.weight(6)*1.31+(gold?.92:0));
        if(gold||a.kind==='star')a.p.x+=arc*sin(a.bank)*1.3;
        stamp.position.copy(a.p);
        aim.subVectors(a.a,a.b).normalize();tip.copy(a.p).add(aim);
        stamp.lookAt(tip);stamp.rotateZ(a.bank+u*.25);
        const size=(.59+arc*.61)*min(2,m.stats.slash)*(a.kind==='heavy'?1.42:1);
        stamp.scale.set(size,a.kind==='heavy'?1.62:.79,.93);put(arcs,hue);
        if(!reducedMotion)strew(a.p,hue,2,1.14);
        if(u===1)impact(a);
      }
      for(const a of motes)if(a.life>0){
        a.life-=dt;a.vel.y-=dt*1.78;a.p.addScaledVector(a.vel,dt);
        stamp.position.copy(a.p);stamp.scale.setScalar(max(.03,a.life*1.86));put(glints,a.color);
      }
      if(holdGuard>0||d.guard>0||d.retort>.08){
        const col=d.retort>0?0xffe392:0x86ffea;
        dome(origin,1.27,col);ring(origin,1.17,col,-t*.12,t,.54);
        ring(origin,1.24,col,PI*.5,.09,t);
      }
      if(d.glow>0||d.retort>0){
        const r=(1-max(d.glow,d.retort))*2.72+.93;
        ring(origin,r,d.style==='star'?0xcfc1ff:0xffde88,PI*.5);
      }
      if(pulseTime>0){
        const r=1+4*(1.4-pulseTime);
        ring(origin,r,0xd1cbff,PI*.5);
        ring(origin,r*.62,0xffefa6,PI*.5);ring(origin,r*.79,0xb9deff,PI*.47);
      }
    }
    function sitPulse(p){
      if(m.stats.style!=='star'||pulseTime>0)return;
      origin.copy(p);origin.y+=.64;
      const q=targets.find(q=>q.active&&q.kind==='wraith'&&q.p.distanceToSquared(p)<121);
      if(!m.demon&&!q)return;
      if(q){q.active=false;q.wait=14;}
      pulseTime=1.38;strew(origin,0xded9ff,28,7.6);
      bus.emit('reward','护心星阵 · '+story.foe(true,'wraith'));play('seal');
    }
    function update(dt,p,s){
      if(d.paused||d.finished)return;
      const run=race.state.active,inSeat=(s?.sit||0)>.04;
      if(!d.active&&inSeat&&m.playing&&!run)sitPulse(p);
      if(!d.active&&(!m.playing||(!m.canCast&&!run)||inSeat||s?.trial||race.state.finished&&run)&&pulseTime<=0){
        if(root.visible)reset();return;
      }
      if(!integrity){integrity=true;d.ward=1+m.stats.shield;}
      root.visible=true;time.value+=reducedMotion?dt*.36:dt;cool=max(0,cool-dt);
      d.style=m.stats.style||'';
      for(const k of ['guardCD','breakTime','hurt','hint','exhaust'])if(d[k]>0)d[k]=max(0,d[k]-dt);
      d.glow=max(0,d.glow-dt*1.45);d.flash=max(0,d.flash-dt*6.75);d.retort=max(0,d.retort-dt*1.85);
      holdGuard=max(0,holdGuard-dt);combatTime=max(0,combatTime-dt);chase=max(0,chase-dt);
      if(!d.active&&!combatTime&&!run&&!chase&&(regen+=dt)>5){d.ward=min(m.stats.shield+1,d.ward+1);regen=0;}
      if(sword.swordZeal>0)sword.swordZeal=max(0,sword.swordZeal-dt);
      origin.copy(p);origin.y+=inSeat?.64:1.18;actor.copy(p);camera.getWorldDirection(forward);
      ink.value.set(blades[m.blade][4]);
      for(const o of batches)o.count=0;
      nearby=0;
      if(d.active){
        nearby=1;
        boss.poise=max(0,boss.poise-dt*(2.21+.034*d.city));
        if(d.lead>0)d.lead=max(0,d.lead-dt);
        else{
          d.time=max(0,d.time-dt);
          if(!d.time){finish(false);return;}
          if(keys.has('f')||keys.has('z')||d.holding)strike();
        }
        arena.step(dt,origin);
      }else if(!inSeat){
        if(lastDemon!==m.demon){lastDemon=m.demon;if(!targets[0].reserved){targets[0].active=false;targets[0].wait=0;}}
        for(const q of targets){
          if(q.active&&!q.reserved&&((q.race&&race.state.current>ringIndex)||q.p.distanceToSquared(p)>49*49)){
            q.active=false;q.wait=q.race?0:.7;
          }
          if(!q.active&&(q.wait-=dt)<=0)spawn(q);
          if(!q.active)continue;
          moveEnemy(q,dt);if(!q.active)continue;
          if(q.p.distanceTo(p)<m.stats.range+19)nearby++;
          drawTarget(q);
        }
        if(!run&&(d.holding||keys.has('z')||keys.has('f')&&!practice.contextual))strike();
      }
      pulseTime=max(0,pulseTime-dt);
      if(!inSeat){advanceShots(dt);drawBolts();}
      d.guard=max(0,d.guard-dt);
      drawHits(dt);
      for(const o of batches){
        o.visible=o.count>0;
        if(o.visible){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;}
      }
      arena?.paint(dt,cool,run||inSeat,nearby,bolts,chase);
    }
    return {update,strike,reset,targets,startBoss,invade,guard,burst,pause,retry,leave,
      before:()=>d.active&&(d.paused||d.finished),
      get cooldown(){return cool;},get nearby(){return nearby;},
      get active(){return d.active;},get paused(){return d.paused||d.finished;},
      state:d,boss,projectiles:bolts};
  };
})();

