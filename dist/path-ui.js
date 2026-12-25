/* The two illustrated scrolls suspend the shared world. Only a running
   trial takes over the sword controller, leaving normal flight untouched. */
(function(){
  'use strict';
  const art=[
    'M24 41Q6 37 4 21q14 1 20 14 6-13 20-14Q42 37 24 41ZM24 35Q11 20 24 4q13 16 0 31ZM12 23l-2-10q6 1 9 6m17 4 2-10q-6 1-9 6M8 42q16 6 32 0',
    'M25 41Q19 32 27 27q20 6 17-9C40 1 8 4 4 20q-1 13 18 7-12 6-3 14ZM10 23C4 15 33 4 39 17q4 10-12 5-5 0-11 2m1-6q10-6 15 0M12 42h22',
    'M23 28l2 15m0-5q-9 1-14-5m14 8q9-2 13-7M24 10C17-1 12 3 16 13 5 8 2 16 13 20 0 26 8 32 16 26 16 35 24 33 24 28q9 10 10-2 13 6 5-7Q48 9 32 13 34 0 24 10ZM24 13a6 6 0 1 1 0 12 6 6 0 0 1 0-12',
    'M18 42q13-11 9-28m-6 25Q9 36 6 26q12 2 15 13Zm3-4q8-12 18-10-1 9-18 10ZM27 5a4 4 0 1 1 0 8 4 4 0 1 1 0-8ZM17 13a4 4 0 1 1 0 8 4 4 0 1 1 0-8ZM36 13a4 4 0 1 1 0 8 4 4 0 1 1 0-8ZM27 21l-7-2m7 2 5-2',
    'M14 42q16-9 14-22m-9 18Q7 38 5 25q10 3 14 13Zm4-4q8-10 19-7-8 8-19 7ZM27 18Q4 21 13 11q3-3 11 3Q12 1 28 4q5 4 1 11 12-13 14 0 1 5-13 3 8 10-4 8-6-4 1-8Z'
  ];
  const numerals=window.BaiyuChronicle.num.slice(1);
  window.createBaiyuPath=function(T,world,camera,nav,sword,walker,opts){
    const $=id=>document.getElementById(id),body=document.body;
    const {keys,toast,reducedMotion,sky,play,enabled}=opts;
    const {herbs,recipes}=window.BaiyuDao;
    const practice=walker.practice,m=practice.state;
    const shop=window.createInventoryAndAlchemy(practice),bag=shop.bag,storm=window.createTribulationSystem(practice,signal),q=storm.state;
    const kiln=$('alchemy'),scroll=$('storm-scroll'),hud=$('trial-hud'),rest=$('storm-break');
    const book=$('recipe-book'),fire=$('firing'),guide=$('herb-guide'),pick=$('pick-herb');
    const tools=$('dao-tools'),coarse=matchMedia('(pointer:coarse)').matches;
    const projected=new T.Vector3(),flame=$('flame'),controls=new Set();
    let herbarium,tempest,selection=0,near=-1,target=-1,pulse=0,hold=null,record=null,fromCity=0;
    let cueTime=0,speedTime=0;
    const text=(el,str)=>{if(el.textContent!==str)el.textContent=str;};
    const focus=()=>$(nav.getState().mode==='home'?'walk':'scene').focus({preventScroll:true});
    const here=()=>nav.footing.state;
    const seq=i=>[i,i+5,i+10];
    const status=str=>text($('apothecary-status'),str);
    const artFor=id=>'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="'+art[id]+'"/></svg>';
    const setFire=val=>{flame.style.opacity=val.toFixed(2);};
    const waitFor=i=>Math.ceil(Math.min(...seq(i).map(shop.regrowth)));
    function resetInput(){
      keys.clear();controls.clear();sword.resetInput();
      if(walker.active())walker.resetInput();
      q.steer=0;hold=null;
      for(const id of ['turn-left','turn-right'])$(id).classList.remove('down');
    }
    // The two source recordings are local, non-musical samples. Reuse audio
    // elements rather than decoding/allocating another buffer at every strike.
    const clips={};
    function stop(name){
      const a=clips[name];if(!a)return;
      a.pause();a.currentTime=0;
    }
    function sound(name,volume){
      if(!enabled()||document.hidden)return;
      const a=clips[name]||(clips[name]=new Audio(name==='fire'?'art/sound/embers.mp3':'art/sound/thunder.mp3'));
      a.loop=name==='fire';a.volume=volume;
      if(!a.loop)a.currentTime=0;
      if(a.paused)a.play().catch(()=>{});
    }
    function stamp(){
      $('alchemy-open').classList.toggle('ready',recipes.some((_,i)=>shop.canMake(i)));
      $('trial-open').classList.toggle('ready',m.full);
      const active=[];
      if(bag.wind>0)active.push('御风 '+Math.ceil(bag.wind)+' 秒');
      if(bag.ward)active.push('护心');
      if(bag.foundation)active.push('筑基');
      if(bag.antidote)active.push('避雷');
      if(bag.clarity>0)active.push('凝神');
      if(bag.insight>0)active.push('顿悟 '+Math.ceil(bag.insight)+'秒');
      if(bag.boil>0)active.push('药力沸腾 '+Math.ceil(bag.boil)+'秒');
      if(bag.soul>0)active.push('剑魄 '+Math.ceil(bag.soul)+'秒');
      if(bag.tide>0)active.push('灵潮 '+Math.ceil(bag.tide)+'秒');
      const b=$('elixir-clock');b.hidden=!active.length;
      text(b,active.join(' · '));
    }
    practice.bus.on('elixirTick',stamp);
    function sync(){
      const host=nav.getState().mode==='home'?$('encounters'):$('hero').parentNode;
      if(tools.parentNode!==host)host.prepend(tools);
      target=near=-1;pick.hidden=guide.hidden=true;
      if(herbarium)herbarium.hide();
      if(tempest)tempest.reset();
      shop.flush();stamp();pulse=0;
      if(walker.active()&&nav.footing)here().harvest=0;
    }
    function fresh(){
      resetInput();
      practice.save();shop.flush();
      $('quality-menu').hidden=true;$('quality').setAttribute('aria-expanded','false');
      $('mixer').hidden=true;$('sound').setAttribute('aria-expanded','false');
      if(body.classList.contains('clean'))$('restore-ui').click();
    }
    function leaveKiln(){
      if(!kiln.open)return;
      stop('fire');shop.putOut();kiln.classList.remove('fired');hold=null;
      kiln.close();stamp();if(walker.active())walker.refresh();focus();
    }
    function showSection(section){
      for(const panel of [book,$('herb-book'),fire])panel.hidden=panel!==section;
      kiln.scrollTop=kiln.querySelector('.scroll-page').scrollTop=0;
    }
    function tab(i){
      const el=document.createElement('button');
      el.textContent=recipes[i].name;
      el.style.setProperty('--pearl',recipes[i].tint);
      el.onclick=()=>choose(i);
      $('recipe-tabs').appendChild(el);
    }
    function plant(id,detail=false){
      const h=herbs[id],el=document.createElement('button');
      el.className='botanic';el.style.setProperty('--flower',h.color);
      const count=bag.plants[id],where=h.city+' · '+h.place;
      el.innerHTML=artFor(id)+'<span><strong>'+h.name+(detail?'':' ×'+count)+'</strong><small>'+
        (detail?where:h.city+(count?' · 已备齐':' · 去采药'))+'</small></span><em>'+
        (detail?'持有 '+count:'')+'</em>';
      el.title=h.verse+'　前往'+where;el.setAttribute('aria-label','去'+h.city+'寻'+h.name+'，已有'+count+'株');
      el.onclick=()=>seek(id);return el;
    }
    function showHerbs(){
      showSection($('herb-book'));
      const total=herbs.filter((_,i)=>bag.seen&(1<<i)).length;
      text($('harvest-count'),'已识 '+total+' / 5　·　采撷 '+bag.harvests+' 株');
      $('botanicals').replaceChildren(...herbs.map((_,i)=>plant(i,true)));
      $('recipes-back').focus({preventScroll:true});
    }
    function choose(i=selection,message=''){
      selection=i;showSection(book);const r=recipes[i];
      stop('fire');setFire(.13);kiln.classList.remove('fired');
      shop.putOut();hold=null;
      book.style.setProperty('--pearl',r.tint);
      Array.from($('recipe-tabs').children).forEach((b,k)=>{
        b.setAttribute('aria-pressed',String(k===i));
        b.classList.toggle('unread',!!shop.locked(k));b.title=shop.locked(k)||recipes[k].effect;
      });
      text($('kiln-title'),r.name);
      const grade=bag.prime[i]?' · '+(i===6?'极品':'上品')+' '+bag.prime[i]:'';
      const gain=shop.dose(i);
      text($('pill-count'),'持有 '+bag.elixirs[i]+grade+' · '+(gain?'本次道行 +'+Math.ceil(gain):r.short));
      const bonus=m.stats.style==='elixir'?'丹道药效与时长加五成。':'';
      text($('pill-effect'),r.effect+bonus);
      const block=shop.reason(i);
      $('drink-pill').disabled=!!block;
      text($('drink-pill'),block&&bag.elixirs[i]?block:'服用');
      $('ingredients').replaceChildren(...r.cost.map(id=>plant(id)));
      $('ingredients').classList.toggle('triple',r.cost.length>2);
      const get=r.cost.find(id=>!bag.plants[id]),lock=shop.locked(i);
      if(!message){
        if(lock)message=lock+'。';
        else if(bag.elixirs[i]>=999)message='丹匣已满，先服用一颗再开炉。';
        else if(get!==undefined)message='每炉各需一株。尚缺'+r.cost.filter(id=>!bag.plants[id]).map(id=>herbs[id].name).join('、')+'。';
        else message=(m.home[2]>=4?'快速温炉保底双丹。':'灵植齐备。')+'手动精控得双丹与'+(i===6?'极品':'上品')+'，另有 '+Math.round(m.stats.extra*100)+'% 几率多得一丹。';
      }
      status(message);
      const go=$('light-kiln');
      go.disabled=!!lock||bag.elixirs[i]>=999;
      text(go,lock?'丹方待悟':get===undefined?'开炉炼丹':'去'+herbs[get].city+'寻药');
      go.onclick=()=>get===undefined?ignite():seek(get);
      stamp();
    }
    function openKiln(i=selection){
      if(!m.playing||kiln.open||q.running)return;
      fresh();choose(Number.isInteger(i)&&recipes[i]?i:selection);
      kiln.showModal();$('recipe-tabs').children[selection].focus({preventScroll:true});
    }
    function drink(){
      const insight=selection===6&&bag.prime[6]>0;
      if(!shop.drink(selection))return;
      const plus='道行 +'+Math.ceil(shop.gain);
      const notice=['归元丹入体 · '+plus+' · '+m.title+' '+Math.floor(m.points)+' / '+m.limit,
        '御风丹入体 · 自由御剑时生效','护心丹入体 · 正式天劫时自动护身'];
      notice[6]=(insight?'极品丹':'玄元破境丹')+'入体 · '+plus+(insight?' · 顿悟双倍道行 '+Math.ceil(bag.insight)+' 秒':'');
      choose(selection,notice[selection]||recipes[selection].name+'入体 · '+recipes[selection].short);play('gather');
    }
    function ignite(){
      if(!shop.light(selection))return;
      showSection(fire);kiln.classList.add('fired');
      text($('firing-title'),'炼制'+recipes[selection].name);
      $('fan').disabled=false;$('fan').focus({preventScroll:true});
      updateFire(0);sound('fire',.16);
    }
    function extinguish(){
      if(shop.fire?.active)choose(selection,'炉火已息，灵植已退回药囊。');
    }
    function auto(){
      const f=shop.fire;if(!f?.active)return;
      f.auto=!f.auto;f.held=false;hold=null;
      $('fan').disabled=f.auto;
      if(!f.auto)$('fan').focus({preventScroll:true});
      updateFire(0);
    }
    function updateFire(dt){
      const f=shop.fire;if(!f?.active)return;
      shop.tend(dt);
      if(f.done){
        const grade=f.prime?(selection===6?'极品':'上品'):'';
        choose(selection,(f.amount===3?'一炉三丹 · ':f.amount===2?'一炉双丹 · ':'丹成 · ')+grade+recipes[selection].name+' ×'+f.amount+' 已收入药囊');
        play('advance');
        const go=$('drink-pill').disabled?$('light-kiln'):$('drink-pill');
        go.focus({preventScroll:true});
        return;
      }
      if(!f.active){choose(selection,'灵植不足或丹匣已满。');return;}
      const zone=$('thermometer'),level=Math.round(f.heat*100);
      zone.firstElementChild.style.left=f.low*100+'%';zone.firstElementChild.style.width=(f.high-f.low)*100+'%';
      zone.lastElementChild.style.left=f.heat*100+'%';
      zone.setAttribute('aria-valuenow',level);
      text($('heat-level'),level+'%');
      text($('heat-name'),f.inside?(f.center?'炉心澄明':'火候正好'):f.heat<f.low?'火弱 · 添火':f.scorched?'火盛 · 快松开':'火盛 · 松开');
      $('heat-name').style.color=f.inside?'#a6ffe8':f.heat>f.high?'#ffba8e':'#bdeaff';
      for(let i=0;i<3;i++){
        const item=$('stages').children[i];
        const style=f.phase===i?'now':f.phase>i?'past':'';
        if(item.className!==style)item.className=style;
      }
      $('progress-bar').firstElementChild.style.transform='scaleX('+((f.phase+f.progress)/3)+')';
      const target=f.index===6?'极品':'上品',purity=Math.min(60,Math.floor(f.pure*100));
      text($('firing-line'),f.auto?(f.quick?'快速温炉，自动控火保底双丹。手炼'+target+'需全程自行掌火。':'炉火自行调息，三段火候保底一丹。随时可接手掌火。'):
        f.assisted||f.singed?'按住空格添火，松开降温。此炉可继续炼成，下一炉请全程手动并避免焦灼。':
        !f.started?'按住添火或空格升温，松开降温。首次添火起 10.5 秒内成丹，留在青区中央六成可得'+target+'。':
        f.duration>=10.5?'精控时限已过，保持青区仍可成丹。也可开启'+(f.quick?'快速温炉。':'自动控火。'):
        '按住升温，松开降温 · 精控余 '+(10.5-f.duration).toFixed(1)+' 秒 · 澄明 '+purity+' / 60　'+(purity===60?'及时成丹可得'+target:'白线留在青区中央'));
      text($('auto-fan'),f.auto?'手动接管':f.quick?'快速温炉':'自动控火');
      $('auto-fan').setAttribute('aria-pressed',String(f.auto));
      text($('fan').lastElementChild,f.auto?'自动控火中':f.held?'松开降温':'按住添火');
      $('fan').classList.toggle('hot',f.held);
      setFire(.09+.83*f.heat);
      if(clips.fire)clips.fire.volume=enabled()?.08+.24*f.heat:0;
    }
    const fan=$('fan');
    fan.onpointerdown=e=>{
      if(!shop.fire?.active||shop.fire.auto||hold!==null)return;
      e.preventDefault();hold=e.pointerId;fan.setPointerCapture(hold);
      shop.fire.held=true;
    };
    function unhold(e){
      if(hold===null||e&&e.pointerId!==hold)return;
      hold=null;if(shop.fire&&!shop.fire.auto)shop.fire.held=false;
    }
    fan.onpointercancel=fan.onlostpointercapture=fan.onpointerup=unhold;
    fan.oncontextmenu=e=>e.preventDefault();
    for(let i=0;i<recipes.length;i++)tab(i);
    for(let j=0;j<19;j++){
      const p=document.createElement('i');
      p.style.cssText='--period:'+(1.42+.51*Math.sin(j*7))+'s;--lag:'+(-.317*j)+'s;--drift:'+
        (72*Math.sin(j*31))+'px;--start:'+(33*Math.cos(j*4))+'px;--lift:'+(-91-82*Math.abs(Math.sin(j*2)))+'px';
      $('embers').appendChild(p);
    }
    $('alchemy-open').onclick=openKiln;$('close-kiln').onclick=leaveKiln;
    $('herb-list').onclick=showHerbs;$('recipes-back').onclick=()=>choose();
    $('drink-pill').onclick=drink;$('auto-fan').onclick=auto;$('cancel-firing').onclick=extinguish;
    kiln.oncancel=e=>{e.preventDefault();leaveKiln();};
    $('visit-storm').onclick=()=>{leaveKiln();openStorm();};
    // A guide points to the nearest live sprig. Harvesting takes place on
    // foot at the actual coordinates and never by clicking in the inventory.
    function endGuide(){target=-1;guide.hidden=true;}
    function seek(id){
      leaveKiln();if(!m.initiated&&id!==0){toast('先在白玉京向守阙剑灵问道，完成首次纳气。');return;}
      walker.arriveAt(id);target=id;pulse=0;
      if(!reducedMotion)$('scene').animate?.([{opacity:.55},{opacity:1}],{duration:370});
    }
    function find(id){
      if(!herbarium)return -1;
      const p=here().position;
      let best=-1,dist=Infinity;
      for(let i=0;i<15;i++){
        if((id!==-1&&id!==i%5)||shop.regrowth(i)>0)continue;
        const d=herbarium.points[i].distanceToSquared(p);
        if(d<dist){dist=d;best=i;}
      }
      return best;
    }
    function harvest(){
      if(!walker.active()||here().sitting||!herbarium)return;
      const slot=find(-1),p=here().position;
      if(slot<0||herbarium.points[slot].distanceToSquared(p)>3.8**2)return;
      const id=slot%5;
      const amount=shop.pick(slot);if(!amount){walker.notify('药囊已满');return;}
      herbarium.scatter(slot);
      const flower=herbarium.points[slot];
      here().harvest=1;
      here().pickSide=(flower.x-p.x)*Math.cos(here().yaw)+(flower.z-p.z)*Math.sin(here().yaw)>0?1:-1;
      if(id===target)endGuide();
      pick.hidden=true;near=-1;pulse=0;stamp();play('gather',flower);
      walker.notify('采得'+herbs[id].name+' ×'+amount+' · '+(coarse?'点丹房查看':'按 R 入丹房'),2.8);
      focus();
    }
    function updatePlants(dt){
      if(!herbarium)herbarium=window.createHerbarium(T,world,nav.footing,shop,reducedMotion);
      herbarium.update(dt);pulse-=dt;
      const s=here(),p=s.position;
      const closest=s.sitting||s.harvest>.38?-1:find(-1);
      near=closest>=0&&herbarium.points[closest].distanceToSquared(p)<=3.8**2?closest:-1;
      if(pulse<=0){
        pulse=.11;
        if(target>=0){
          const slot=find(target);
          let destination;
          if(slot===-1)destination='再候 '+waitFor(target)+' 秒，灵植重生';
          else{
            const a=herbarium.points[slot],d=a.distanceTo(p);
            if(d>33){endGuide();return;}
            const proj=projected.copy(a).project(camera);
            const behind=proj.z>1||proj.z< -1;
            const side=behind?'转身':proj.x<-.45?'左前方':proj.x>.45?'右前方':'前方';
            destination=s.sitting?'起身后采撷':slot===near?'已在身旁':side+' '+Math.ceil(d)+' 米';
          }
          guide.hidden=false;text(guide.firstElementChild,herbs[target].name+' · '+destination);
        }
      }
      if(s.sitting||near<0||s.harvest>.38){pick.hidden=true;return;}
      const h=herbs[near%5],a=herbarium.points[near];
      projected.copy(a);projected.y+=1.09;projected.project(camera);
      pick.hidden=false;
      if(pick.dataset.index!==String(near)){
        pick.dataset.index=String(near);text(pick.querySelector('span'),'采撷'+h.name);
        pick.style.setProperty('--specimen',h.color);
      }
      const side=projected.z>=1||projected.z< -1?.5:.5+projected.x*.5;
      const y=projected.z>=1||projected.z< -1?.61:.5-projected.y*.5;
      const maxY=innerHeight*(coarse?.6:.69);
      pick.style.left=Math.round(Math.max(92,Math.min(innerWidth-92,side*innerWidth)))+'px';
      pick.style.top=Math.round(Math.max(innerHeight*.34,Math.min(maxY,innerHeight*y)))+'px';
    }
    pick.onclick=harvest;$('end-guide').onclick=endGuide;
    practice.bus.on('restored',()=>{endGuide();pulse=0;near=-1;pick.hidden=true;herbarium?.hide();stamp();});
    // The six projections use the same simulation and cameras as real trials;
    // only the formal seal can spend pills or advance the player's realm.
    let lesson=0;
    const {realms,thunder}=window.BaiyuChronicle;
    const friends=['守阙','观星','赤霄','听澜','花间'];
    const lessons=document.createElement('section');
    lessons.id='storm-lessons';
    lessons.innerHTML='<div aria-label="选择试剑境界" role="group"></div><p></p>';
    $('storm-choice').before(lessons);
    const lessonRow=lessons.firstElementChild,lessonTip=lessons.lastElementChild;
    const swing=document.createElement('button');
    swing.id='sky-cut';swing.innerHTML='<span></span><small></small>';
    swing.title='剑指苍穹 · 左键或数字 1';swing.onclick=()=>storm.strike();hud.appendChild(swing);
    const useCharm=document.createElement('button'),restoreLamp=document.createElement('button');
    useCharm.id='sky-charm';restoreLamp.id='sky-lamp';
    useCharm.title='引雷剑符 · 破去一道劫雷';restoreLamp.title='九转神霄丹 · 复燃一盏心灯并补满灵盾';
    useCharm.onclick=()=>storm.talisman();restoreLamp.onclick=()=>storm.pill(7);
    $('ward-info').append(useCharm,restoreLamp);
    const tracks=document.createElement('div'),vow=document.createElement('div');
    tracks.id='sky-tracks';tracks.setAttribute('aria-hidden','true');
    tracks.innerHTML='<i>左</i><i>中</i><i>右</i><b></b>';
    vow.id='sky-vow';$('storm-cue').append(tracks);hud.appendChild(vow);
    const lessonText=[
      '青霄初雷 · 三次落雷，练习闪避与结印。',
      '紫霄连雷 · 双轨夹击，只留一侧生门。连引两雷可挥剑破云。',
      '紫霄连雷 · 第七雷蓄势极短，连引两雷后出剑破云。',
      '心魔幻雷 · 挥剑斩去两枚幻影，结印金环便会复明。',
      '天道神雷 · 幻影与双轨交替。心魔遮目时，出剑可破。',
      '飞升终劫 · 莫逆仙灵降临，第九雷可得灵盾相助。'
    ];
    function selectLesson(i){
      lesson=i;
      Array.from(lessonRow.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
      const n=numerals[thunder[i]-1];
      text($('train'),(record&&!record.official&&record.source===i?'再试'+n+'雷':n+'雷切磋'));
      text(lessonTip,lessonText[i]+(i===5?' 莫逆 '+m.bonds.filter(n=>n>=80).length+' / 5':''));
    }
    for(let i=0;i<6;i++){
      const tab=document.createElement('button');
      text(tab,realms[i+1]);tab.title=realms[i+1]+' · '+numerals[thunder[i]-1]+'雷试剑';
      tab.onclick=()=>selectLesson(i);lessonRow.appendChild(tab);
    }
    const instructions=scroll.querySelectorAll('.scroll-guide li div');
    instructions[0].innerHTML='红环锁定后，按住 <kbd>A</kbd> / <kbd>D</kbd> 避雷。双轨雷只留一侧生门。';
    instructions[1].innerHTML='金环亮起按空格或右键结印。连引两雷或心魔现身时，按 <kbd>1</kbd> 或左键出剑。';
    instructions[2].innerHTML='心灯至少留一盏。<kbd>Q</kbd> 避雷丹　<kbd>2</kbd> 引雷剑符　<kbd>3</kbd> 九转神霄丹';
    function openStorm(report=false){
      if(!m.playing||scroll.open||kiln.open||q.running)return;
      if(!m.initiated){toast('叩见守阙剑灵，打坐纳气一次后方可试剑。');return;}
      fresh();const eligible=storm.eligible();
      const main=$('ascend-trial'),train=$('train'),n=numerals[m.thunder-1];
      if(!report){
        fromCity=m.city;record=null;
        text($('storm-title'),m.complete?'再问九霄':m.next+' · '+n+'雷劫');
        text($('trial-record'),m.title+'　·　灵盾 '+(m.stats.shield+(bag.foundation?m.level===0?2:1:0))+' 层　·　心灯三盏');
        const supplies=(bag.ward?' 护心已备。':'')+(bag.antidote?' 避雷已备。':'')+
          (bag.substitute?' 替身玉符 ×'+bag.substitute+'，危急自动护命。':'');
        text($('trial-req'),(eligible?(m.complete?'重迎神雷，通关得灵石。':'正式破境失利将退至圆满八成，留下心魔创伤。'):practice.gate())+supplies);
        selectLesson(m.duel?Math.min(5,m.level):0);
      }else{
        const {passed,official,seals,avoided,hearts,source,breaks,bonus,extraStones,learned}=record;
        text($('storm-title'),!passed?'劫云未散':official?m.complete?'飞升太虚':'破境 · '+m.realm:numerals[record.count-1]+'雷已过');
        text($('storm-verse'),!passed?'且收剑调息，再候风雷。':official?'一剑开天门，身入白玉京。':'引天地之雷，守方寸之心。');
        $('fields').replaceChildren(...[['结印',seals],['避雷',avoided],['破云',breaks],['心灯',hearts]].map(([key,n])=>{
          const el=document.createElement('div');
          const caption=document.createElement('span'),value=document.createElement('strong');
          text(caption,key);text(value,String(n));el.append(value,caption);return el;
        }));
        const reward=(source===6?'重迎天雷':'破境 · '+window.BaiyuChronicle.changes[m.level])+
          '　灵石 +'+((source===6?30:m.level*32)+extraStones)+(bonus?'　破云道行 +'+Math.round(bonus):'')+
          (m.complete&&source===5?(m.ending===2?'　隐章 · 千年月照':'　终章 · 太虚归途')+'。仙途卷可入轮回。':'');
        text($('storm-aftermath'),!passed?
          (official&&source<6?'圆满道行保留八成。打坐 '+Math.ceil(m.wound)+' 秒，或服凝神丹、赴瑶台听琴疗愈。':'修为无损。等红环锁定再避雷，或在金环相合时结印。'):
          official?reward:learned?'剑灵授你《青莲剑典》与 18 灵石。可在仙途卷装配。':'切磋圆满。剑灵收剑一笑，且待正式天劫。');
        selectLesson(Math.min(5,source));
      }
      $('storm-intro').hidden=report;$('storm-outcome').hidden=!report;$('keep-riding').hidden=!report;
      $('go-practise').hidden=report&&m.complete;
      text(main,eligible?(m.complete?'再迎九雷':'迎'+n+'雷 · '+m.next):n+'雷未启');
      main.disabled=!eligible;main.classList.toggle('primary',eligible);train.classList.toggle('primary',!eligible);
      scroll.showModal();scroll.scrollTop=scroll.querySelector('.scroll-page').scrollTop=0;
      (eligible?main:train).focus({preventScroll:true});
    }
    function launch(official){
      if(!storm.prepare(official,reducedMotion,lesson))return;
      scroll.close();resetInput();cueTime=0;
      if(!tempest)tempest=window.createTempest(T,world,sky,camera);
      if(!nav.mountSword(false,q)){
        storm.close();toast('当前无法起剑，请在开阔处再试');return;
      }
      sword.resetTrail();
      body.classList.add('trialling');
      hud.hidden=false;hud.focus({preventScroll:true});
      text($('trial-name'),official?numerals[q.count-1]+'雷天劫':realms[q.source+1]+'试剑');
      $('bolts').replaceChildren(...Array.from({length:q.count},(_,i)=>{
        const part=document.createElement('i');part.classList.toggle('next',i===0);return part;
      }));
      updateHUD(1);
    }
    function release(summary,stay=false){
      const home=fromCity;
      if(summary)record={source:q.source,count:q.count,passed:q.passed,official:q.official,hearts:q.hearts,seals:q.seals,
        avoided:q.avoided,breaks:q.breaks,bonus:q.bonus,extraStones:q.extraStones,learned:q.learned};
      stop('thunder');if(rest.open)rest.close();
      storm.close();resetInput();tempest?.reset();nav.sword.leaveStorm();sword.resetTrail();
      hud.hidden=true;body.classList.remove('trialling');stamp();
      if(summary){openStorm(true);return;}
      if(stay){focus();return;}
      walker.arriveAt(home);
    }
    function pause(){
      if(!q.running||q.paused||q.exiting||q.ended)return;
      resetInput();stop('thunder');q.paused=true;
      text($('pause-body'),$('trial-name').textContent+' · 已过 '+q.number+' / '+q.count+' 道　·　心灯 '+q.hearts+' 盏');
      rest.showModal();$('storm-resume').focus();
    }
    function resume(){
      if(!q.paused)return;
      rest.close();resetInput();q.paused=false;hud.focus({preventScroll:true});
    }
    function signal(type,q){
      cueTime=0;
      if(type==='strike'){
        const strip=$('bolts').children;
        strip[q.number-1].className=q.hurt>0?'broken':q.hitKind?'cleaved':'bound';
        if(q.number<q.count)strip[q.number].className='next';
        sound('thunder',q.quiet?.19:q.hitKind?.24:.39);
      }
      if(type==='cut'){sword.cast();play('sword');}
      if(type==='guard'||type==='descent')play('seal');
      if(type==='pill')play('gather');
      if(type==='won')play('advance');
    }
    function updateHUD(dt){
      cueTime-=dt;if(cueTime>0)return;cueTime=.042;
      const ready=q.remaining<=q.window&&!q.ended&&!q.seal;
      const safe=storm.outside();
      const side=q.safe===-1?'左':'右';
      const charging=q.locked&&!q.seal&&!safe;
      const wait=q.finale&&q.charge<.55;
      const canStrike=!q.seal&&!!(q.phantoms||q.counter&&!wait);
      const kind=q.finale?'九霄终雷':q.illusion?'心魔幻雷':q.dual?'双轨夹击':q.source?'紫霄雷':'青霄雷';
      text($('storm-round'),q.ended?q.passed?'劫云已散':'劫雷止息':'第'+numerals[Math.min(q.number,q.count-1)]+'道 · '+kind);
      const charged=Math.round(q.charge*100);
      $('bolts').style.setProperty('--charge',charged+'%');
      $('closing').style.strokeDashoffset=100-charged;
      hud.classList.toggle('ended',q.ended);hud.classList.toggle('ready',ready);hud.classList.toggle('bound',q.seal);
      hud.classList.toggle('last-thunder',q.finale&&!q.ended);
      $('cloud-flare').style.opacity=(q.hurt*(q.quiet?.24:.7)).toFixed(2);
      for(let i=0;i<3;i++)$('hearts').children[i].classList.toggle('out',i>=q.hearts);
      $('hearts').setAttribute('aria-label','心灯余 '+q.hearts+' 盏');
      tracks.hidden=!q.dual||!q.locked||q.ended||q.seal;
      if(!tracks.hidden){
        for(let k=0;k<3;k++)tracks.children[k].classList.toggle('clear',q.safe===k-1);
        tracks.lastElementChild.style.left=(50+q.lane/5.3*33.333)+'%';
      }
      vow.hidden=!q.finale||q.ended||q.locked;
      if(!vow.hidden)text(vow,(q.array?'聚灵阵 '+q.array+' 阶　':'')+
        (q.allies.length?q.allies.map(i=>friends[i]).join(' · ')+' 助阵':'本命剑随心灯长明')+
        (q.grace?'　灵盾 +'+q.grace:''));
      const remaining=q.remaining.toFixed(1)+' 秒';
      let title,line,tip;
      if(q.ended){
        title=q.passed?(q.official?m.complete?'飞升太虚':'破境 · '+m.realm:'试炼已成'):'心灯已尽';
        line=q.passed?(q.official?'天门开 · 金莲现':'引雷 '+q.seals+' 道 · 避雷 '+q.avoided+' 道 · 破云 '+q.breaks+' 道'):q.official&&!m.complete?'八成道行尚在':'修为无损，再接再厉';
        tip='';
      }else if(q.launch>0){
        title='御剑入云';line='留一盏心灯，渡尽劫雷';tip='红环锁定后左右避雷，金环亮起可结印';
      }else if(q.seal){
        title='结印护身';line=remaining+' 后引雷';tip='剑印已成';
      }else if(q.star){
        title='星河剑阵';line='星阵应诀 · 将破此雷';tip='精准结印已引动星河';
      }else if(ready){
        title=safe?'已出雷区':'此刻结印';line='落雷倒计时 '+remaining;
        tip=canStrike&&!q.phantoms?'结印或出剑破云':safe?'保持方向，亦可结印':coarse?'点亮起的结印键':'空格结印　或　按住 '+(side==='左'?'A':'D')+' 闪避';
      }else if(canStrike){
        title=q.phantoms?'斩心魔 · '+q.phantoms:'剑指苍穹';
        line=q.phantoms?'金环受阻 · '+remaining:'连引两雷 · '+remaining;
        tip=(coarse?'点右下方剑诀键':'按 1 或左键')+(q.phantoms?'斩去幻影，金环复明':'出剑破云'+(q.official?q.source>=5?'，过劫得灵石':'，破境后得道行':''));
      }else if(safe){
        title='已出雷区';line=remaining+' 后落雷';tip='保持方向，避开红环';
      }else if(charging){
        title='向'+side+'避雷';line='雷已锁定 · '+remaining;tip='按住'+side+'箭头，或等金环亮起再结印';
      }else if(q.feedbackTime>0){
        title=q.feedback;line=q.feedback.includes('再结印')?'等金环亮起':'心灯余 '+q.hearts+' 盏';tip='';
      }else if(q.finale){
        title='天门将启';line='终雷凝聚 · '+remaining;tip='守住心灯，迎最后一道神雷';
      }else{
        title='劫云凝聚';line=remaining+' 后落雷';tip=coarse?'红环锁定后点左右箭头　·　金环亮起点结印':'红环锁定后按住 A / D　·　金环亮起按空格 / 右键';
      }
      text($('guard-count'),'灵盾 '+q.armor+(q.official&&bag.ward?' · 护心':'')+(q.official&&bag.substitute?' · 玉符 '+bag.substitute:''));
      const pill=$('take-pill');
      pill.hidden=!q.official||!bag.antidote&&!bag.elixirs[5];
      text(pill,bag.antidote?'避雷已备':'避雷丹 ×'+bag.elixirs[5]+(coarse?'':'　Q'));
      pill.disabled=!!bag.antidote||!bag.elixirs[5]||q.ended;
      useCharm.hidden=!q.official||!bag.lightning;
      text(useCharm,'引雷符 ×'+bag.lightning+(coarse?'':'　2'));
      useCharm.disabled=wait||q.ended||q.seal||q.launch>0||q.star||q.cut>.76;
      restoreLamp.hidden=!q.official||!bag.elixirs[7];
      text(restoreLamp,'神霄丹 ×'+bag.elixirs[7]+(coarse?'':'　3'));
      restoreLamp.disabled=q.hearts>=3||q.ended;
      swing.hidden=!q.source||q.ended;
      text(swing.firstElementChild,q.phantoms?'斩影':q.counter?'破云':q.star?'星阵':'引雷');
      text(swing.lastElementChild,canStrike?coarse?'出剑':'左键 / 1':q.star?'自动':q.counter?'蓄势':(q.chain||0)+' / 2');
      swing.disabled=!canStrike||q.cut>.76;
      text($('omen'),title);text($('timing'),line);text($('storm-tip'),vow.hidden?tip:'');
      text($('cast').querySelector('span'),q.seal?'已结印':'结印');
      $('cast').disabled=q.ended;
    }
    function steer(){
      const left=controls.has('a')||controls.has('arrowleft')||controls.has('left');
      const right=controls.has('d')||controls.has('arrowright')||controls.has('right');
      $('turn-left').classList.toggle('down',left);$('turn-right').classList.toggle('down',right);
      q.steer=Number(right)-Number(left);
    }
    for(const side of ['left','right']){
      const button=$('turn-'+side);
      button.onpointerdown=e=>{
        if(q.paused)return;
        e.preventDefault();button.setPointerCapture(e.pointerId);controls.add(side);steer();
      };
      button.onlostpointercapture=button.onpointerup=button.onpointercancel=()=>{controls.delete(side);steer();};
      button.oncontextmenu=e=>e.preventDefault();
    }
    $('trial-open').onclick=()=>openStorm();
    $('close-storm').onclick=()=>{scroll.close();focus();};
    scroll.oncancel=e=>{e.preventDefault();scroll.close();focus();};
    $('train').onclick=()=>launch(false);$('ascend-trial').onclick=()=>launch(true);
    $('go-practise').onclick=()=>{scroll.close();walker.arriveAt(fromCity);if(!here().sitting)$('meditate').click();};
    $('keep-riding').onclick=()=>{scroll.close();focus();};
    $('visit-furnace').onclick=()=>{scroll.close();selection=2;openKiln();};
    $('cast').onclick=()=>storm.guard();$('take-pill').onclick=()=>storm.pill();
    // Buttons own their clicks. A steering drag must never spend a counter.
    let struckAt=null;
    hud.addEventListener('pointerdown',e=>{
      if(e.button===0&&!e.target.closest('button'))struckAt={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    hud.addEventListener('pointercancel',()=>{struckAt=null;});
    hud.addEventListener('pointerup',e=>{
      const p=struckAt;if(!p||p.id!==e.pointerId)return;
      struckAt=null;
      if(e.button===0&&!e.target.closest('button')&&Math.hypot(p.x-e.clientX,p.y-e.clientY)<9)storm.strike();
    });
    document.addEventListener('pointerdown',e=>{
      if(q.running&&!q.paused&&e.button===2){e.preventDefault();storm.guard();}
    },true);
    document.addEventListener('contextmenu',e=>{if(q.running&&!q.paused)e.preventDefault();},true);
    $('storm-pause').onclick=pause;$('storm-resume').onclick=resume;
    $('storm-quit').onclick=()=>release(false);
    rest.oncancel=e=>{e.preventDefault();resume();};
    function before(dt){
      if(!m.playing||body.classList.contains('racing')||practice.inDuel)return false;
      if(kiln.open){updateFire(dt);return true;}
      if(scroll.open||q.paused)return true;
      if(q.running){
        storm.update(dt);updateHUD(dt);
        if(q.exiting){release(true);return true;}
      }
      if(sword.active())nav.sword.state.elixir=bag.wind>0&&!q.running;
      return false;
    }
    function update(dt){
      if(!m.playing||body.classList.contains('racing')||practice.inDuel)return;
      if(q.running){tempest.update(q,nav.sword.state);return;}
      if(walker.active())updatePlants(dt);
      else if(sword.active()){
        const s=nav.sword.state;
        if(bag.wind>0&&!s.route&&s.speed>1){
          shop.fly(dt);
          if((speedTime+=dt)>.25||!bag.wind){speedTime=0;stamp();}
        }
        if(m.complete||bag.wind>0){
          if(!tempest)tempest=window.createTempest(T,world,sky,camera);
          tempest.travel(s,m.complete,bag.wind>0);
        }else if(tempest)tempest.reset();
      }
    }
    function suspend(){
      unhold();
      if(shop.fire&&!shop.fire.auto)shop.fire.held=false;
      if(q.ended&&q.running)release(true);else if(q.running)pause();
      shop.flush();practice.save();
      stop('fire');stop('thunder');
    }
    function resumeFire(){if(kiln.open&&shop.fire?.active&&document.hasFocus())sound('fire',.12);}
    window.addEventListener('pagehide',suspend);
    window.addEventListener('blur',suspend);
    window.addEventListener('focus',resumeFire);
    document.addEventListener('visibilitychange',()=>document.hidden?suspend():resumeFire());
    // Capture only our own modes. Native Tab, Enter and dialog dismissal
    // remain available, even when a prior world shortcut used the same key.
    window.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
      const k=e.key.toLowerCase();
      if(!m.playing||body.classList.contains('racing')||practice.inDuel)return;
      if(kiln.open||scroll.open||rest.open){
        e.stopImmediatePropagation();
        if(kiln.open&&shop.fire?.active&&(k===' '||k==='w')&&!shop.fire.auto){
          e.preventDefault();shop.fire.held=true;
        }else if((k==='r'&&kiln.open)||(k==='t'&&scroll.open)||(k==='p'&&rest.open)){
          e.preventDefault();if(!e.repeat){if(kiln.open)leaveKiln();else if(rest.open)resume();else $('close-storm').click();}
        }
        return;
      }
      if(q.running){
        e.stopImmediatePropagation();
        if(k==='tab'||k==='enter')return;
        e.preventDefault();
        if(k==='escape'||k==='p'){if(!e.repeat)pause();return;}
        if(k==='q'){if(!e.repeat)storm.pill();return;}
        if(k==='1'){if(!e.repeat)storm.strike();return;}
        if(k==='2'){if(!e.repeat)storm.talisman();return;}
        if(k==='3'){if(!e.repeat)storm.pill(7);return;}
        if(k===' '){if(!e.repeat)storm.guard();return;}
        if(['a','d','arrowleft','arrowright'].includes(k)){controls.add(k);steer();}
        return;
      }
      if($('journal').open||$('help-dialog').open||$('catalogue').classList.contains('open'))return;
      if(k==='r'||k==='t'){
        e.preventDefault();e.stopImmediatePropagation();
        if(!e.repeat)(k==='r'?openKiln:openStorm)();
      }
    },true);
    window.addEventListener('keyup',e=>{
      const k=e.key.toLowerCase();
      if((k===' '||k==='w')&&shop.fire&&!shop.fire.auto&&hold===null)shop.fire.held=false;
      if(q.running){controls.delete(k);steer();}
    },true);
    return {sync,before,update,shop,storm,openStorm,openKiln,seek,harvest,stamp,endGuide,
      get flowers(){return herbarium?.points;},get near(){return near;},get target(){return target;},
      get busy(){return q.running||scroll.open||kiln.open;},blocked:()=>q.running||kiln.open||scroll.open||near>=0};
  };
})();
