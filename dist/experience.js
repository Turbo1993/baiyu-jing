(async function () {
  'use strict';
  const $=id=>document.getElementById(id), body=document.body;
  const loader=$('loading-world');
  // Yield between real construction stages so the cover paints before
  // mesh baking and the browser remains responsive on a cold launch.
  async function stage(title,percent){
    loader.firstElementChild.textContent=title;
    loader.style.setProperty('--progress',percent+'%');
    await new Promise(done=>setTimeout(done,0));
  }
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touchDevice=matchMedia('(pointer: coarse)').matches;
  let renderer,camera,world,atmosphere,effects,navigation,layers,encounters,wake,sword,walker,quality,detailBudget,path,game;
  const sceneElement=$('scene');
  const keys=new Set(), pointers=new Map();
  let clean=false,night=false,lastTime=0,elapsed=0,frameId=0,toastTimer;
  let bookOpen=false,worldReady=false,contextLost=false;
  function scheduleWorld(){
    if(worldReady&&!contextLost&&!bookOpen&&!frameId&&!document.hidden&&uiState.mode!=='home')frameId=requestAnimationFrame(animate);
  }
  function sceneHold(hold){
    bookOpen=hold;
    if(hold){
      cancelAnimationFrame(frameId);frameId=0;soundField?.calm();pointers.clear();
      sceneElement.classList.remove('dragging');keys.clear();
    }else{
      lastTime=performance.now();quality.reset();scheduleWorld();
    }
  }
  let selectedLandmark=null,uiState={mode:'home',cityIndex:0,touring:false};
  const descriptions=['玉阶生烟，云入回廊。循着莲灯，穿过凌霄楼。','北辰在上，云阶在前。循着星光，步入昆仑。','晨光穿过窗棂，在青玉飞檐下缓缓醒来。','一池碧水，半城清梦。循水声而行，便是蓬莱。','花影流过玉阶，风过回廊。留一扇窗，等月光入席。'];
  try{
    await stage('正在展开白玉京',5);
    renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});
    quality=createBaiyuQuality(renderer,resize,toast);
    renderer.setPixelRatio(quality.scale());renderer.setSize(innerWidth,innerHeight);
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;
    renderer.shadowMap.enabled=quality.tier()>0;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled;
    $('scene').appendChild(renderer.domElement);
    await stage('铺设五城玉阶',13);
    world=createBaiyuWorld(THREE);
    world.swordFlow=new THREE.Vector4(0,0,0,0);
    world.quality=quality.tier();world.software=quality.software;
    world.scene.userData.detailPixels=renderer.domElement.height;
    updateShadowSize();
    await stage('雕琢十二楼',26);
    layers=[createSkyGate(THREE,world),createImperialCourt(THREE,world)];
    await stage('铺开山林花径',43);
    layers.push(createKarst(THREE,world),createCelestialGarden(THREE,world));
    await stage('点亮玉莲灯',58);
    layers.push(createSkySpirits(THREE,world),createJadeLotus(THREE,world),createCelestialSilk(THREE,world));
    atmosphere=createBaiyuAtmosphere(THREE,world.scene,renderer.capabilities.isWebGL2);
    layers.push(createInkRanges(THREE,world.scene,atmosphere.skyUniforms));
    createNephrite(THREE,world,atmosphere);
    camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.12,1400);
    world.swordMotion=new THREE.Vector4(0,0,0,0);
    wake=createCloudWake(THREE,world,{reducedMotion});
    await stage('引月入云海',70);
    effects=createBaiyuEffects(THREE,renderer,atmosphere.skyUniforms,world);
    const lightReady=effects.prepare(camera).catch(error=>console.warn('GPU warmup skipped',error));
    await stage('映照山河',82);
    detailBudget=createDetailBudget(THREE,world);
    await stage('连通五城',91);
    navigation=createBaiyuNavigation(THREE,camera,world,onNavigation,reducedMotion);
    sword=createSwordExperience(THREE,world,camera,navigation,{
      renderer,sky:atmosphere.skyUniforms,reducedMotion,keys,toast,play:playAction
    });
    walker=createWalker(THREE,world,camera,navigation,sword,{renderer,reducedMotion,keys,play:playAction,toast});
    path=createBaiyuPath(THREE,world,camera,navigation,sword,walker,{
      keys,toast,reducedMotion,sky:atmosphere.skyUniforms,play:playAction,enabled:()=>actionEnabled
    });
    encounters=createEncounters(THREE,world,camera,navigation,{
      reducedMotion,play:playAction,onTouch:key=>game?.touch(key),onMiss:(x,y)=>game?.tap(x,y),
      focus(){
        keys.clear();sceneElement.focus({preventScroll:true});
        if(!reducedMotion)sceneElement.animate?.([{opacity:.39},{opacity:1}],{duration:380,easing:'ease-out'});
      },
      allow:()=>!path.blocked()&&!sword.active()&&!$('journal').open&&!(walker.active()&&navigation.footing.state.sitting)&&uiState.mode!=='home'&&!$('help-dialog').open&&!$('catalogue').classList.contains('open')&&!pointers.size,
      hideHint:()=>clean||uiState.touring||!$('mixer').hidden||walker.practice.contextual
    });
    game=createGameUI(THREE,world,camera,navigation,sword,walker,path,encounters,{
      keys,toast,reducedMotion,quality,sceneHold,play:playAction,night:()=>night,setNight,setClean
    });
    await stage('引星光入琉璃',94);
    await lightReady;
  }catch(error){console.error(error);body.classList.remove('awakening');$('interface').inert=true;$('fallback').hidden=false;return;}
  let idleTimer;
  function revealControls(){
    body.classList.remove('idle');
    clearTimeout(idleTimer);
    if(uiState.touring)idleTimer=setTimeout(()=>{if($('quality-menu').hidden)body.classList.add('idle');},4200);
  }
  for(const type of ['pointermove','pointerdown','keydown','focusin'])document.addEventListener(type,revealControls);
  function onNavigation(state){
    quality.active(state.mode!=='home');
    const parent=state.mode==='home'?$('hero'):$('hero').parentNode;
    if($('encounters').parentNode!==parent)parent.appendChild($('encounters'));
    wake.reset();sword.sync();walker.sync();path.sync();
    if(state.mode==='home'){
      encounters.reset();
      if(soundField)soundField.calm();
    }
    else encounters.clear();
    uiState=state;revealControls();
    body.classList.toggle('entered',state.mode!=='home');body.classList.toggle('flying',state.mode==='fly');body.classList.toggle('touring',state.touring);
    $('hero').inert=state.mode!=='home';$('journey-info').inert=sword.active()||walker.active()||state.mode==='home'||state.mode==='fly';$('free-controls').inert=state.mode!=='fly';
    $('journey-kicker').textContent=state.mode==='overview'?'五城十二楼 · 云上全景':state.touring?'御风穿行 · 第'+['一','二','三','四','五'][state.cityIndex]+'境':'五城览胜';
    $('journey-name').textContent=state.mode==='overview'?'天上白玉京':world.cities[state.cityIndex].name;
    $('journey-description').textContent=state.mode==='overview'?'五城如星，十二楼如梦。择一处天阙，乘风而入。':descriptions[state.cityIndex];
    if(state.mode==='landmark'&&selectedLandmark!==null){const l=world.landmarks[selectedLandmark];$('journey-kicker').textContent='十二楼 · '+world.cities[state.cityIndex].name;$('journey-name').textContent=l.name;$('journey-description').textContent=l.description;}
    $('pause-tour').textContent=state.touring?'接管漫游':'御风穿行';
    [...$('city-buttons').children].forEach((b,i)=>{b.classList.toggle('active',i===state.cityIndex&&!['home','overview'].includes(state.mode));b.setAttribute('aria-current',b.classList.contains('active')?'true':'false');});
    $('control-hint').textContent=state.mode==='fly'?(touchDevice?'拖动环顾 · 按住方向按钮穿行':'拖动环顾 · WASD 穿行 · Q 降 E 升'):state.touring?'正在沿云桥穿行 · 拖动画面即可接管':(touchDevice?'拖动环顾 · 双指缩放':'拖动环顾 · 滚轮靠近 · H 纯净视野');
    $('flight-progress').hidden=!state.touring;
    $('detail').textContent=navigation.nextView();
    $('resume-tour').textContent='跟随云游';
    game?.sync(state);
    if(worldReady&&!frameId){lastTime=performance.now();scheduleWorld();}
  }
  for(let i=0;i<32;i++){
    const mote=document.createElement('i');
    mote.style.cssText='left:'+Math.random()*98+'%;top:'+(39+Math.random()*66)+'%;animation-duration:'+(8+Math.random()*12)+'s;animation-delay:-'+Math.random()*14+'s';
    $('lights').appendChild(mote);
  }
  // Each skyline echoes one of the five destinations.
  const skylines=[
    'M2 35H54M8 31h40M12 26v5m6-5v5m6-5v5m8-5v5m6-5v5m6-5v5M5 23q12 0 23-10 11 10 23 10l-5 3H10l-5-3Zm10-6h26M10 14Q22 13 28 5q6 8 18 9l-5 3H15l-5-3Zm18-9V1M20 17v2m16-2v2M6 35v-6m44 6v-6M11 23h34',
    'M1 33h16m6 0h30M5 30l10-14 5 8L30 4l10 20 4-6 9 12m-36 2 4-9m11-12 2 11 4 6m-14-8 5-5-3 10-3 4m-10-5-3 5m32-3 3-4m-25-7a7 7 0 1 1 9-9M7 36h25',
    'M2 34h51M8 30h40M15 30v-9m26 9v-9m-22 9v-9m18 9v-9m-11 9v-6h4v6M5 16q12 2 23-8 11 10 23 8l-6 5H11l-6-5Zm8 2h30M20 13a8 8 0 1 1 16 0M11 9l-4-3m38 3 4-3M3 27h8m34 0h8',
    'M1 30q5-3 12 0t14 0 14 0 14 0M6 35q5-3 12 0t14 0 14 0M13 27l3-5 8-1 4-4 4 4 7 1 4 5m-22-6v-8m14 8v-8m-9 6v-6m4 6v-6M14 10q8 0 14-7 6 7 14 7l-4 3H18l-4-3ZM28 3V1M4 7q3 0 5 3 2-3 5-3m27 10q3 0 5 3 2-3 5-3',
    'M2 33h52M10 29h36m-31 0V18m5 0v11m8 0V18m8 0v11m5-11v11M6 15q11 1 22-9 11 10 22 9l-5 3H11l-5-3Zm22-9V2M7 29v-5h8m26 0h8v5M17 14h22M39 5q-3 6 5 7-9 3-10-5m-25 4L6 8m8 0V4'
  ];
  world.cities.forEach((city,index)=>{const button=document.createElement('button');button.innerHTML='<svg aria-hidden="true" viewBox="0 0 56 38"><path d="'+skylines[index]+'"/></svg><span>'+(index===0?'玉京':city.name.replace('城',''))+'</span>';button.title=city.subtitle;button.setAttribute('aria-label','游览'+city.name);button.addEventListener('click',()=>{selectedLandmark=null;if(sword.active())sword.guide('city',index);else if(walker.active())walker.arriveAt(index);else navigation.visitCity(index);});$('city-buttons').appendChild(button);});
  world.landmarks.forEach((landmark,index)=>{const button=document.createElement('button');button.className='landmark-item';button.innerHTML='<small>'+world.cities[landmark.cityIndex].name+'</small><span><strong>'+landmark.name+'</strong><p>'+landmark.description+'</p></span>';button.addEventListener('click',()=>{setCatalogue(false);selectedLandmark=index;if(sword.active())sword.guide('tower',index);else if(walker.active())walker.arriveAt(null,index);else navigation.visitLandmark(index);});$('landmark-list').appendChild(button);});
  function toast(text){clearTimeout(toastTimer);$('toast').textContent=text;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3600);}
  function setCatalogue(open){const drawer=$('catalogue');drawer.classList.toggle('open',open);drawer.inert=!open;$('catalogue-button').setAttribute('aria-expanded',String(open));if(open){navigation.pauseTour();sword.resetInput();if(walker.active())walker.resetInput();$('close-catalogue').focus();}else $('catalogue-button').focus();}
  function setClean(value){if(value&&$('catalogue').classList.contains('open'))setCatalogue(false);clean=value;body.classList.toggle('clean',clean);$('interface').inert=clean;$('restore-ui').hidden=!clean;(clean?$('restore-ui'):$('hide-ui')).focus({preventScroll:true});}
  function setNight(value){night=value;body.classList.toggle('night',night);world.setNight(night);renderer.shadowMap.needsUpdate=world.quality>0;atmosphere.setNight(night);layers.forEach(layer=>layer.setNight(night));effects.setNight(night);$('day').classList.toggle('selected',!night);$('night').classList.toggle('selected',night);$('day').setAttribute('aria-pressed',String(!night));$('night').setAttribute('aria-pressed',String(night));document.querySelector('meta[name="theme-color"]').content=night?'#111f32':'#dce8e6';}
  function startFlight(){navigation.fly();$('scene').focus({preventScroll:true});}
  $('enter').addEventListener('click',()=>{selectedLandmark=null;navigation.startTour(0);});
  $('wander').addEventListener('click',startFlight);
  ['home','back','back-free'].forEach(id=>$(id).addEventListener('click',()=>{keys.clear();navigation.home();}));
  $('overview').addEventListener('click',()=>sword.active()?sword.toggle():walker.active()?navigation.fly(true):navigation.overview());
  $('nearby-fly').addEventListener('click',()=>{navigation.fly(true);$('scene').focus({preventScroll:true});});
  $('pause-tour').addEventListener('click',()=>{if(uiState.touring)navigation.pauseTour();else navigation.startTour(uiState.cityIndex);});
  function showDetail(index){
    keys.clear();navigation.visitDetail(index);
    if(!reducedMotion)sceneElement.animate?.([{opacity:.32},{opacity:1}],{duration:440,easing:'ease-out'});
  }
  $('detail').addEventListener('click',()=>showDetail());
  document.addEventListener('keydown',event=>{
    if(uiState.mode!=='fly'||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
    if($('help-dialog').open||$('catalogue').classList.contains('open'))return;
    if(/^[0-9]$/.test(event.key))showDetail((Number(event.key)+9)%10);
  });
  $('resume-tour').addEventListener('click',()=>navigation.startTour(uiState.cityIndex,true));
  $('day').addEventListener('click',()=>setNight(false));$('night').addEventListener('click',()=>setNight(true));
  $('shade').addEventListener('click',()=>setCatalogue(false));
  $('catalogue-button').addEventListener('click',()=>setCatalogue(!$('catalogue').classList.contains('open')));$('close-catalogue').addEventListener('click',()=>setCatalogue(false));
  $('hide-ui').addEventListener('click',()=>setClean(true));$('restore-ui').addEventListener('click',()=>setClean(false));
  $('help').addEventListener('click',()=>{navigation.pauseTour();sword.resetInput();if(walker.active())walker.resetInput();$('help-dialog').showModal();});
  ['close-help','help-done'].forEach(id=>$(id).addEventListener('click',()=>$('help-dialog').close()));
  $('help-dialog').addEventListener('click',e=>{if(e.target===$('help-dialog')){const r=$('help-dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('help-dialog').close();}});
  $('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('当前浏览器不支持全屏，可开启纯净视野');}catch(_){toast('当前窗口未允许全屏，可开启纯净视野');}});
  document.addEventListener('fullscreenchange',()=>$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'切换全屏'));
  bindWorldGestures(sceneElement,pointers,encounters,navigation,()=>{
    if($('catalogue').classList.contains('open'))setCatalogue(false);
  });
  sceneElement.addEventListener('wheel',event=>{event.preventDefault();navigation.zoom(event.deltaY);},{passive:false});
  document.addEventListener('keydown',event=>{
    if($('journal').open||$('help-dialog').open||event.ctrlKey||event.metaKey||event.altKey)return;
    const key=event.key.toLowerCase();
    if(key==='escape'){
      keys.clear();
      if($('catalogue').classList.contains('open'))setCatalogue(false);
      else if(clean)setClean(false);
      else if(walker.active()&&walker.key(event))return;
      else if(sword.active())sword.toggle();
      else navigation.home();
      return;
    }
    if(key==='h'&&!event.repeat){setClean(!clean);return;}
    if($('catalogue').classList.contains('open')||walker.key(event)||sword.key(event))return;
    const movement=['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright','shift'];
    if(movement.includes(key)){
      if(uiState.touring)navigation.pauseTour();
      else if(!sword.active()&&!walker.active()&&uiState.mode!=='fly'&&key!=='shift')navigation.fly(uiState.mode!=='home');
      if(sword.active()||walker.active()||uiState.mode==='fly'){keys.add(key);event.preventDefault();}
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()==='f'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&$('mixer').hidden)encounters.repeat();
  });
  document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();pointers.clear();sceneElement.classList.remove('dragging');encounters.leave();});
  document.querySelectorAll('[data-flight]').forEach(button=>{const key={forward:'w',back:'s',left:'a',right:'d',up:'e',down:'q'}[button.dataset.flight];button.addEventListener('pointerdown',e=>{button.setPointerCapture(e.pointerId);keys.add(key);e.preventDefault();});['pointerup','pointercancel','lostpointercapture'].forEach(t=>button.addEventListener(t,()=>keys.delete(key)));});
  // A visitor approaches eight falls and passes beneath five groups of bells.
  // Only a deliberate gesture starts audio. Ambient and one-shot sounds
  // have independent buses so muting the wind never mutes a struck bell.
  let audioContext,masterGain,actionGain,bellTimer,audioEnabled=false,actionEnabled=true,soundField;
  function createSound(){
    const AudioClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioClass)throw new Error('Audio unavailable');
    const ctx=audioContext=new AudioClass();
    masterGain=ctx.createGain();masterGain.gain.value=0;masterGain.connect(ctx.destination);
    actionGain=ctx.createGain();actionGain.gain.value=actionEnabled?.73:0;actionGain.connect(ctx.destination);
    const noise=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    function channel(node){
      if(!ctx.createStereoPanner){node.connect(masterGain);return null;}
      const pan=ctx.createStereoPanner();
      node.connect(pan);pan.connect(masterGain);
      return pan.pan;
    }
    function layer(type,hz,q,startingGain,offset){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      source.buffer=noise;source.loop=true;
      filter.type=type;filter.frequency.value=hz;filter.Q.value=q;
      gain.gain.value=startingGain;
      source.connect(filter);filter.connect(gain);
      const pan=channel(gain);source.start(0,offset);
      return {frequency:filter.frequency,level:gain.gain,pan};
    }
    const wind=layer('lowpass',380,.38,.045,0);
    const gust=ctx.createBufferSource(),air=ctx.createBiquadFilter(),whirl=ctx.createGain();
    gust.buffer=noise;gust.loop=true;air.type='bandpass';air.Q.value=.55;
    whirl.gain.value=0;gust.connect(air);air.connect(whirl);whirl.connect(actionGain);gust.start(0,2.4);
    // A second band carries the cloth snap and the pressure of pulling
    // out of a dive. It shares the interaction mute with the sword chime.
    const silk=ctx.createBiquadFilter(),buffet=ctx.createGain();
    const windPan=ctx.createStereoPanner?.();
    silk.type='bandpass';silk.Q.value=.72;buffet.gain.value=0;
    gust.connect(silk);silk.connect(buffet);
    if(windPan){buffet.connect(windPan);windPan.connect(actionGain);}
    else buffet.connect(actionGain);
    const rush=layer('bandpass',600,.61,0,1.5),spray=layer('highpass',2900,.7,0,3.3);
    const surf=ctx.createBiquadFilter(),foam=ctx.createGain(),surfPan=ctx.createStereoPanner?.();
    surf.type='bandpass';surf.Q.value=.62;foam.gain.value=0;
    gust.connect(surf);surf.connect(foam);
    if(surfPan)foam.connect(surfPan).connect(actionGain);else foam.connect(actionGain);
    const falls=[];
    world.falls.forEach((list,i)=>{
      const city=world.cities[i];
      for(const [angle,width] of list){
        const p=city.edge(angle);
        falls.push({x:p.x+1.5*Math.cos(angle),z:p.z+1.5*Math.sin(angle),y:city.floorY,width});
      }
    });
    for(const {x,y,z,lip,width} of world.springs)falls.push({x,y,z:z+lip,width});
    const chimes=[[-6,17,22],[6,17,22],[-5.8,16,1.9],[5.8,16,1.9],[-6,16,-10],[6,16,-10]];
    for(const tower of world.landmarks.slice(1)){
      const p=tower.basePosition;
      chimes.push([p.x,p.y+4.1*tower.size,p.z]);
    }
    const right=new THREE.Vector3(),ear={pan:0,ring:0};
    let next=-1;
    const set=(param,value,tau=.34)=>param?.setTargetAtTime(value,ctx.currentTime,tau);
    function update(){
      if(ctx.currentTime<next)return;
      const flight=sword.active()&&navigation.sword.state;
      next=ctx.currentTime+(flight?.065:.11);
      const strength=flight?Math.min(1,flight.speed*.033)+flight.boost*.16:uiState.mode==='fly'?world.slipstream.w:0;
      const surface=flight?1-THREE.MathUtils.smoothstep(flight.height-flight.water,.45,2.8):0;
      const motion=flight?.motion;
      set(whirl.gain,.19*strength,flight?.1:.28);
      set(air.frequency,216+strength*(610+surface*1060)+(motion?.dive||0)*330,.14);
      if(motion){
        const wave=.64*motion.rush+.58*motion.pull+.38*motion.brake+.47*Math.max(0,motion.accel);
        set(silk.frequency,202+motion.dive*95+surface*230+motion.pull*340,.09);
        set(buffet.gain,.24*wave,.07);
        set(windPan?.pan,motion.slip*.44-motion.turn*.23,.12);
        const wash=motion.contact*(.5+.33*Math.abs(motion.curve))+.83*motion.impact+.38*motion.shed;
        set(surf.frequency,2420+1420*motion.contact-1390*motion.impact,.08);
        set(foam.gain,.052*wash*(.9+.1*Math.sin(flight.time*14.3)),.075);
        set(surfPan?.pan,-motion.curve*.63,.12);
      }else{set(buffet.gain,0,.11);set(foam.gain,0,.1);}
      if(!audioEnabled)return;
      const {x,y,z}=camera.position;
      right.set(1,0,0).applyQuaternion(camera.quaternion);
      let flow=0,lateral=0;
      for(const f of falls){
        const dx=f.x-x,dz=f.z-z,dy=Math.max(0,y-f.y,f.y-25-y);
        const d2=dx*dx+dz*dz+dy*dy;
        const energy=(f.width/6)/(1+d2*.011);
        flow+=energy;lateral+=energy*(dx*right.x+dz*right.z)/Math.sqrt(2+d2);
      }
      const shelter=Math.abs(x)<10&&z<2.8&&z>-10.9&&y<19;
      const wash=Math.min(1.12,flow)*(shelter?.26:1.);
      const pan=.8*lateral/(.016+flow);
      const breeze=.51+.30*Math.sin(ctx.currentTime*.43)+.19*Math.sin(ctx.currentTime*1.17);
      set(wind.frequency,290+310*breeze);set(wind.level,(shelter?.057:.122)*(.52+.52*breeze));
      set(wind.pan,.22*Math.sin(ctx.currentTime*.33));
      set(rush.level,.12*wash);set(rush.pan,pan);set(rush.frequency,410+wash*430);
      set(spray.level,.009*wash);set(spray.pan,pan*.79);
      let closest=Infinity;
      for(const [cx,cy,cz] of chimes){
        const dx=cx-x,dz=cz-z,d2=dx*dx+(cy-y)**2+dz*dz;
        if(d2>=closest)continue;
        ear.pan=.76*(dx*right.x+dz*right.z)/Math.sqrt(1+d2);closest=d2;
      }
      ear.ring=.24+.76/(1+closest/104);
    }
    function strike(){
      if(!audioEnabled||document.hidden)return;
      const pitches=[293.66,329.63,392,440,523.25,587.33];
      const pitch=pitches[Math.floor(Math.random()*pitches.length)];
      const bus=ctx.createGain(),pan=channel(bus);
      if(pan)pan.value=ear.pan;
      bus.gain.value=ear.ring;
      const start=ctx.currentTime;
      for(const [i,ratio] of [1,2.017,2.984,4.24].entries()){
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.frequency.value=pitch*ratio;
        gain.gain.setValueAtTime(0,start);
        gain.gain.linearRampToValueAtTime(.057/(1+i*1.4),start+.009);
        gain.gain.exponentialRampToValueAtTime(.00001,start+5.2/(1+i*.55));
        osc.connect(gain);gain.connect(bus);osc.start(start);osc.stop(start+5.6);
        osc.onended=()=>{osc.disconnect();gain.disconnect();if(!i)bus.disconnect();};
      }
    }
    function action(kind,point){
      const t=ctx.currentTime;
      const leftRight=point?point.clone().sub(camera.position).normalize().dot(right.set(1,0,0).applyQuaternion(camera.quaternion)):0;
      function place(node,pan){
        if(!ctx.createStereoPanner){node.connect(actionGain);return;}
        const out=ctx.createStereoPanner();out.pan.value=THREE.MathUtils.clamp(leftRight+pan,-1,1);
        node.connect(out);out.connect(actionGain);
      }
      function note(hz,endHz,level,delay,duration,pan=0,airborne=false){
        const voice=airborne?ctx.createBufferSource():ctx.createOscillator(),envelope=ctx.createGain();
        let source=voice;
        if(airborne){
          voice.buffer=noise;
          source=ctx.createBiquadFilter();source.type='bandpass';source.Q.value=.83;
          voice.connect(source);
        }
        const start=t+delay;
        source.frequency.setValueAtTime(hz,start);source.frequency.exponentialRampToValueAtTime(endHz,start+duration*.65);
        envelope.gain.setValueAtTime(0,start);
        envelope.gain.linearRampToValueAtTime(level,start+Math.min(.018,duration*.09));
        envelope.gain.exponentialRampToValueAtTime(.00001,start+duration);
        source.connect(envelope);place(envelope,pan);
        if(airborne)voice.start(start,Math.random()*2);else voice.start(start);
        voice.stop(start+duration+.01);
      }
      if(kind==='step'||kind==='run'){
        const run=kind==='run';
        note(run?215:174,84,run?.064:.044,0,.155,0,true);
        note(1320,540,.011,.012,.106,0,true);
      }else if(kind==='land'||kind==='rise'){
        note(720,163,.063,0,.47,0,true);
        if(kind==='land')note(391,392,.019,.08,1.14);
      }else if(kind==='sit'){
        note(294,293.66,.03,0,2.48);note(586,587.33,.016,.023,1.71);
      }else if(kind==='breath'||kind==='gather'){
        note(780,784,kind==='gather'?.028:.008,0,1.25);
        if(kind==='gather')note(1175,1174,.015,.11,1.65);
      }else if(kind==='ready'||kind==='seal'){
        [392,587.33,784].forEach((f,i)=>note(f,f,.025,.19*i,2.3,-.22+i*.22));
      }else if(kind==='advance'){
        note(235,1830,.091,0,1.36,.06,true);
        [146.83,293.66,440,587.33,880,1174.66].forEach((f,i)=>note(f*.997,f,.058/(1+i*.22),i*.072,4.7-i*.34,-.4+i*.16));
      }else if(kind==='sword'){
        note(410,2600,.14,0,.88,-.3,true);
        [587.33,880,1174.66,1760].forEach((f,i)=>note(f*.986,f,.039/(1+i*.4),.045*i,3-i*.39,-.5+i*.31));
      }else if(kind==='bell'){
        // Beating bronze partials, a short clapper impact and two valley returns.
        note(350,118,.28,0,.42,0,true);
        for(const [f,amp,d] of [[98,.15,10],[195.4,.108,8],[196.2,.064,9],[293.3,.046,7],
          [412,.047,4],[559.3,.036,4.6],[834,.027,2.5],[1293,.017,1.9]]){
          note(f*1.002,f,amp,0,d);
          if(f<440){note(f,f,.16*amp,.37,d*.84,-.65);note(f,f,.12*amp,.85,d*.64,.73);}
        }
      }else if(kind==='water'){
        note(1300,440,.11,0,.37,0,true);
        for(let i=0;i<6;i++){
          const pitch=290+Math.random()*530;
          note(pitch,pitch*2,.057/(i*.4+1),i*.046,.18,.25*Math.sin(i*5.2));
        }
      }else if(kind==='flowers'){
        note(2100,710,.095,0,1.45,-.3,true);note(1700,1020,.062,.27,1.29,.4,true);
        [587,880,988].forEach((f,i)=>note(f,f*.997,.027,i*.21,2.8-i*.41,-.35+i*.4));
      }else note(380,1080,.115,0,1.9,0,true);
    }
    soundField={update,strike,action,calm(){set(whirl.gain,0,.15);set(buffet.gain,0,.09);set(foam.gain,0,.09);}};
  }
  function unlock(){
    if(!audioContext)createSound();
    if(audioContext.state!=='running')audioContext.resume().catch(()=>toast('当前浏览器暂时无法播放声音'));
  }
  let insightClip;
  function playAction(key,point){
    if(!actionEnabled||document.hidden)return;
    if(key==='insight'){
      const cue=insightClip||(insightClip=new Audio('art/sound/insight.mp3'));
      cue.volume=.53;cue.currentTime=0;cue.play().catch(()=>{});return;
    }
    try{unlock();soundField.action(key,point);}
    catch(_){toast('当前浏览器暂时无法播放声音');}
  }
  function bell(){
    if(!audioEnabled)return;
    soundField.strike();
    bellTimer=setTimeout(bell,4800+Math.random()*5800);
  }
  function mix(open){
    $('mixer').hidden=!open;$('sound').setAttribute('aria-expanded',String(open));
  }
  $('sound').addEventListener('click',()=>mix($('mixer').hidden));
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#mixer,#sound'))mix(false);},true);
  document.addEventListener('focusin',e=>{if(!e.target.closest('#mixer,#sound'))mix(false);});
  document.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()==='g'&&!e.repeat)mix(false);
    if(!$('mixer').hidden&&e.key==='Escape'){e.stopPropagation();mix(false);$('sound').focus();}
  },true);
  function reflectSettings(){
    $('action-audio').setAttribute('aria-pressed',String(actionEnabled));
    $('ambient-audio').setAttribute('aria-pressed',String(audioEnabled));
    $('sound').classList.toggle('sound-on',audioEnabled);
    $('sound').classList.toggle('muted',!audioEnabled&&!actionEnabled);
    if(audioContext&&!audioEnabled&&!actionEnabled)setTimeout(()=>{
      if(!audioEnabled&&!actionEnabled)audioContext.suspend();
    },1350);
  }
  $('action-audio').addEventListener('click',()=>{
    actionEnabled=!actionEnabled;if(!actionEnabled)insightClip?.pause();
    if(actionGain)actionGain.gain.setTargetAtTime(actionEnabled?.73:0,audioContext.currentTime,.026);
    reflectSettings();
  });
  $('ambient-audio').addEventListener('click',()=>{
    try{
      unlock();audioEnabled=!audioEnabled;
      masterGain.gain.cancelScheduledValues(audioContext.currentTime);
      masterGain.gain.setTargetAtTime(audioEnabled?.65:0,audioContext.currentTime,.24);
      clearTimeout(bellTimer);
      if(audioEnabled){soundField.update();bell();}
      reflectSettings();
    }catch(_){toast('当前浏览器暂时无法播放环境音');}
  });
  function updateShadowSize(){
    renderer.shadowMap.enabled=world.quality>0;
    renderer.shadowMap.needsUpdate=renderer.shadowMap.enabled;
    if(!renderer.shadowMap.enabled)return;
    const side=Math.min(renderer.capabilities.maxTextureSize,[1280,2048,innerWidth<820?2048:3072][world.quality]);
    for(const light of [world.sunLight,world.rimLight]){
      const shadow=light?.shadow;
      if(!shadow||shadow.mapSize.x===side)continue;
      shadow.mapSize.setScalar(side);
      if(shadow.map){shadow.map.dispose();shadow.map=null;}
      renderer.shadowMap.needsUpdate=true;
    }
  }
  function resize(manual){
    const changed=world.quality!==quality.tier();
    world.quality=quality.tier();
    if(changed||manual===true)updateShadowSize();
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(innerWidth,innerHeight,quality.scale());
    world.scene.userData.detailPixels=renderer.domElement.height;
    renderer.domElement.style.width=innerWidth+'px';renderer.domElement.style.height=innerHeight+'px';
    quality.reset();effects.resize();
  }
  addEventListener('resize',resize);
  function animate(now){
    frameId=0;
    if(bookOpen||document.hidden||contextLost||uiState.mode==='home')return;
    scheduleWorld();draw(now);
  }
  function draw(now){
    if(game.before()||path.before(Math.min(.18,(now-lastTime)/1000||.016))||(uiState.mode==='home'&&lastTime)||((sword.active()||walker.active())&&($('help-dialog').open||$('journal').open||$('catalogue').classList.contains('open')))){
      lastTime=now;if(sword.active())soundField?.calm();return;
    }
    if(lastTime)quality.measure(now-lastTime);
    const step=Math.min((now-lastTime)/1000||.016,.12),delta=Math.min(step,.065);
    lastTime=now;elapsed+=delta;
    const flight=navigation.riding()||walker.active()?step:delta;
    navigation.update(flight,elapsed,keys);camera.updateMatrixWorld();
    const riding=sword.active();
    wake.update(flight,camera,riding||uiState.mode==='fly',riding?navigation.sword.state:undefined);
    if(soundField&&(audioEnabled||actionEnabled))soundField.update();
    const time=reducedMotion?0:elapsed;
    world.update(time,delta);
    for(const layer of layers)layer.update(time,delta,camera);
    atmosphere.update(time,delta,camera);
    encounters.update(step,now);
    if(riding)sword.update(flight,night);
    else if(walker.active())walker.update(flight,night);
    path.update(flight);game.update(flight);
    detailBudget.update(camera,world.quality,renderer.shadowMap.needsUpdate);
    effects.render(world.scene,camera,time,riding&&!reducedMotion?navigation.sword.state:null,flight);
    if(uiState.touring)$('flight-progress-fill').style.width=(navigation.getState().progress*100)+'%';
  }
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();contextLost=true;cancelAnimationFrame(frameId);frameId=0;toast('画面暂时中断，请刷新页面重新入境');});
  // Upload the first visible geometry while the painted scroll still covers
  // the canvas. Loading should never masquerade as a dropped gameplay frame.
  setNight(true);onNavigation(uiState);
  if(camera.aspect!==innerWidth/innerHeight)resize();
  await stage('月上凌霄',98);
  try{draw(performance.now());}
  catch(error){console.error(error);body.classList.remove('awakening');$('interface').inert=true;$('fallback').hidden=false;return;}
  lastTime=performance.now();
  document.addEventListener('visibilitychange',()=>{keys.clear();if(document.hidden){cancelAnimationFrame(frameId);frameId=0;insightClip?.pause();if(audioContext)audioContext.suspend();}else{lastTime=performance.now();scheduleWorld();if((actionEnabled||audioEnabled)&&audioContext)audioContext.resume().catch(()=>{});}});
  body.classList.remove('awakening');$('interface').inert=false;
  worldReady=true;scheduleWorld();
  // Use only idle cover frames. Geometry is retained by the same caches
  // that supply the two detail levels, never by a hidden second world.
  if(window.requestIdleCallback&&!quality.software){
    const T=THREE;
    const forms=[
      ()=>window.baiyuHeadSurface(T),
      ...[0,1,2].map(i=>()=>window.createLotusVestments(T,{},{},{value:0},i)),
      ()=>game.warm?.(),
      ()=>window.prepareBaiyuSpirits(T),
      ()=>window.prepareBaiyuRegalia(T,0),
      ()=>window.prepareSeaHermit(T),
      ...[1,2,4].map(i=>()=>window.prepareBaiyuRegalia(T,i))
    ];
    function warm(deadline){
      if(uiState.mode!=='home'||document.hidden||$('journal').open)return;
      if(deadline.timeRemaining()>6)forms.shift()();
      if(forms.length)window.requestIdleCallback(warm);
    }
    window.requestIdleCallback(warm);
  }
})();
