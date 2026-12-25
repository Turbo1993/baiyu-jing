/* 月下瑶光 · Bind input to the existing walking, flight and alchemy engines.
   The journal, the world simulation, and each trial own the controls in turn. */
(function(){
  'use strict';
  const {has,count,cities,blades,changes}=window.BaiyuChronicle;
  // One invitation per cloud crossing. Dismissing a choice keeps the pilot
  // in control until a genuine descent followed by a new ascent. Flying to
  // a waypoint must never consume this opportunity.
  window.createCloudEncounter=function(){
    let offered=false,duration=0;
    function reset(){offered=false;duration=0;}
    function mark(){offered=true;duration=0;}
    function cross(dt,flight,free){
      if(!flight||flight.position.y<33){reset();return false;}
      if(offered)return false;
      if(!free||flight.position.y<=46||flight.speed<=4||
         (flight.route&&flight.route!=='云海凌霄')){
        duration=0;return false;
      }
      duration+=dt;
      if(duration<1.18)return false;
      mark();return true;
    }
    return {cross,mark,reset};
  };
  window.createGameUI=function(T,world,camera,nav,sword,walker,path,encounters,opts){
    const {keys,play,toast,reducedMotion,night,setNight,setClean}=opts;
    const $=id=>document.getElementById(id),body=document.body;
    const practice=walker.practice,m=practice.state,bus=practice.bus;
    const story=window.createNpcAndQuests(practice);
    const race=window.createSwordTrials(T,world,nav,practice,{reducedMotion}),r=race.state;
    const ledger=window.createWayfarerBook(T,practice,story,path,race,{
      focus,suspend,cancelCreation,start,restore,follow,route,runRace,clearRaceKeys,challenge,share
    },opts);
    const hud=$('immortal-hud'),ask=$('ask-entry'),talk=$('talk'),trace=$('trace-path'),cast=$('cast-sword');
    const strip=$('race-hud'),message=$('wind-message'),scene=$('scene');
    const echoNames=['bell','water','flowers','wind'];
    const echoButtons=Array.from(document.querySelectorAll('[data-encounter]'));
    const prompt=talk.querySelector('span'),attack=cast.querySelector('span');
    const raceLabel=$('race-hand').firstElementChild,raceTip=$('race-hand').lastElementChild;
    const live=()=>m.playing&&m.created;
    const position=()=>sword.active()?nav.sword.state.position:nav.footing.state.position;
    const text=(el,str)=>{if(el.textContent!==str)el.textContent=str;};
    let sites,combat,aura,signs,omen,infoTime=0,step=0,noticeTime=0;
    const crossing=window.createCloudEncounter();
    let showReport=false,lastGuide=null,echoID=-1,waitEcho=0,offline=null;
    const blocked=()=>ledger.opened||path.busy||$('help-dialog').open||$('catalogue').classList.contains('open');
    function focus(){
      const el=nav.getState().mode==='home'?$('walk'):scene;
      el.focus({preventScroll:true});
    }
    function suspend(){
      keys.clear();sword.resetInput();
      if(walker.active())walker.resetInput();
      if(body.classList.contains('clean'))setClean(false);
      $('quality-menu').hidden=true;$('quality').setAttribute('aria-expanded','false');
      $('mixer').hidden=true;$('sound').setAttribute('aria-expanded','false');
      practice.save();
    }
    function floating(str,t=2.8){
      if(!live())return;
      text(message,str);message.classList.add('show');noticeTime=t;
    }
    function gear(){
      const active=live();
      sword.equip(active?m.blade:0,active?m.level:0);
      if(nav.sword){
        const f=nav.sword.state;
        f.dash=!active||m.level>0;f.speedFactor=active?m.stats.speed:1;
        f.elixir=active&&m.bag.wind>0&&!path.storm.state.running&&!r.active;
      }
      if(live()){
        $('takeoff').setAttribute('aria-disabled',String(!m.canRide));
        $('takeoff').title=m.canRide?'御剑起飞 J':'叩见剑灵，首次纳气后御剑';
        text($('helm-hint'),m.level===0?'W 前行 · A D 转向 · Q 降 E 升 · 筑基后可疾飞':
          m.canCast?'W 前行 · A D 转向 · Q 降 E 升 · Z 斩灵':'W 前行 · A D 转向 · Q 降 E 升 · Shift 疾飞');
      }else{
        $('takeoff').removeAttribute('aria-disabled');$('takeoff').title='御剑起飞 J';
        text($('helm-hint'),'W 前行 · A D 转向 · Q 降 E 升 · Shift 疾飞');
      }
      infoTime=0;
    }
    function ensure(){
      if(sites||!nav.footing)return;
      sites=window.createWorldInteractables(T,world,camera,nav,practice,story,reducedMotion);
      combat=window.createJadeCombat(T,world,camera,nav,practice,story,race,{reducedMotion,keys,play,toast,
        onBossLeave(id){
          practice.inDuel=false;body.classList.remove('sealed-duel');sword.resetTrail();keys.clear();
          walker.arriveAt(id);practice.visit(id,night());gear();focus();
        }
      });
      omen=window.createMoonOmen(T,world,nav,practice,reducedMotion);
      aura=window.createImmortalAura(T,sword.actor().player,reducedMotion);
      signs=window.createHeavenSigns(T,world,practice,reducedMotion);
    }
    function challenge(id){
      if(!m.canRide||!has(m.met,id)||!combat||!live()||path.busy||r.active)return;
      suspend();path.endGuide();omen.hide();
      if(!combat.startBoss(id)){toast('移至空旷处，完成首次纳气后再问剑。');return;}
      practice.inDuel=true;body.classList.add('sealed-duel');sites.hide();sword.resetTrail();focus();
    }
    function restore(){
      practice.inDuel=false;body.classList.remove('sealed-duel');omen?.hide();story.stopSharing();
      lastGuide=null;echoID=-1;crossing.reset();infoTime=0;
      body.classList.remove('priority-site');
      sites?.select(null);sites?.hide();combat?.reset();signs?.hide();
      practice.contextual=false;
      if(aura)aura.group.visible=false;
      message.classList.remove('show');noticeTime=0;
      path.endGuide();path.stamp();gear();
    }
    function start(loaded){
      if(!m.created){ledger.fate();return;}
      practice.play(true);
      if(m.night!==night())setNight(m.night);
      const c=m.initiated?m.city:0;
      walker.arriveAt(c);
      if(!m.bridge){m.bridge=true;practice.commit();}
      practice.visit(c,night());ensure();gear();
      sites.select(!has(m.met,0)?sites.locate('npc',0):null);
      sites.update(0,position(),false,path.flowers);infoTime=0;updateInfo();
      if(offline){toast(offline);offline=null;}
      else if(loaded)toast('已载入 '+m.name+' · '+m.title);
      else if(!has(m.met,0))floating('凌云桥　·　F 与身旁最近的人或物互动',4.1);
      else if(m.full)floating('道行已满 · '+(practice.gate()||'可按 T 迎劫'));
      if(!m.saved)toast('当前浏览器无法保存，离开前请导出道途。');
    }
    function cancelCreation(){
      if(m.playing||nav.getState().mode!=='home')nav.home();
      focus();
    }
    function sync(state){
      if(state.mode==='home'){
        practice.play(false);restore();
      }
      const active=live();
      body.classList.toggle('cultivating',active);hud.hidden=!active;
      for(let i=0;i<echoButtons.length;i++)echoButtons[i].hidden=active&&!m.events[i];
      if(active){
        ensure();
        sites?.hide();sites?.select(null);combat?.reset();omen?.hide();story.stopSharing();
        lastGuide=null;echoID=-1;
        practice.contextual=false;body.classList.remove('priority-site');talk.hidden=trace.hidden=true;
        $('overview').lastChild.nodeValue='逐风试炼';$('overview').setAttribute('aria-label','御剑逐风试炼');
        $('catalogue-button').setAttribute('aria-controls','journal');
      }else{
        $('catalogue-button').setAttribute('aria-controls','catalogue');
        if(state.mode==='walk')text($('walk-hint'),'WASD 行走 · J 御剑 · X 入定');
      }
      gear();infoTime=0;
    }
    function walkCity(c){
      if(!m.initiated&&c!==0){toast('先见剑灵，完成引气入体再远行。');return false;}
      walker.arriveAt(c);practice.visit(c,night());return true;
    }
    function share(i){
      if(!live()||!m.initiated||m.full||m.complete||!has(m.met,i))return;
      if(!walker.active()||nav.footing.state.cityIndex!==i){
        if(!walkCity(i))return;
      }else practice.visit(i,night());
      if(!nav.footing.state.sitting)walker.sit(true);
      if(nav.footing.state.sitting&&story.share(i))toast('与'+story.people[i][0]+'共修 · 精准纳气三次');
    }
    function guide(q){
      if(!q||!m.canRide){toast('首次精准纳气后可御剑寻迹。');return;}
      if(!sword.active())walker.soar();
      if(!sword.active())return;
      echoID=-1;
      const ok=nav.sword.seekSpot(q.p,q.name);
      sites.select(q);lastGuide=q;
      if(!ok)toast('此处有飞檐遮挡。飞离屋檐后，沿光标靠近。');
      else{play('wind');floating(q.name+'　·　到达后按 F');}
      focus();
    }
    function route(kind,id=0,k=0){
      if(!live())return;
      switch(kind){
        case 'city':
          if(sword.active()&&m.canRide){
            sites.select(null);lastGuide=null;echoID=-1;sword.guide('city',id);
          }else walkCity(id);
          break;
        case 'tower':
          if(!m.initiated){toast('先完成引气入体再访十二楼。');return;}
          if(m.level<3&&m.transit>0){toast('缩地还需回息 '+Math.ceil(m.transit)+' 秒，元婴后可随时到访。');return;}
          walker.arriveAt(null,id);practice.visit(story.lore[id][1],night());
          m.transit=m.level<3?10:0;
          if(!story.done(id,0))sites.select(sites.locate('tablet',id));break;
        case 'npc':
          if(walkCity(id))sites.select(sites.locate('npc',id));break;
        case 'cache':guide(sites.locate('box',id,k));break;
        case 'star':{
          const first=sites.all.find(q=>q.kind==='box'&&q.c===1&&!sites.gone(q))||
            sites.all.find(q=>q.kind==='box'&&!sites.gone(q));
          if(first)guide(first);else floating('三十六处道藏已尽入行囊。');
          break;
        }
        case 'echo':{
          const q=sites.locate('echo',id);
          if(m.events[id]){
            if(q.air)guide(q);
            else{if(!walkCity(0))return;nav.footing.land(q.p,0);encounters.invoke(echoNames[id]);ledger.echo(id);}
          }else if(q.air)guide(q);
          else if(walkCity(0)){
            sites.select(q);nav.footing.land(q.p,0);floating('循光至'+q.name+'，按 F 探问。');
          }
          break;
        }
        case 'sit':
          if(!walker.active())walker.arriveAt();
          if(!nav.footing.state.sitting)walker.sit(true);break;
        case 'storm':path.openStorm();break;
        case 'kiln':path.openKiln(3);break;
        case 'summit':guide(sites.top);break;
        case 'end':ledger.section(3);break;
      }
      infoTime=0;
    }
    function follow(){
      const [, ,kind,id]=story.quest();
      if(kind==='npc'&&sites?.nearest?.kind==='npc'&&sites.nearest.id===id){interact();return;}
      route(kind,id);
    }
    function touch(key){
      if(!live()||r.active||combat?.active||blocked())return;
      const id=echoNames.indexOf(key);
      if(id<0||m.events[id]||echoID>=0)return;
      if(id===3)crossing.mark();
      echoID=id;waitEcho=reducedMotion?.12:.82;
    }
    function tap(x,y){
      if(!live()||blocked()||!combat||r.active&&r.pause)return;
      combat.strike(x*2/innerWidth-1,1-y*2/innerHeight);
    }
    function interact(){
      if(!live()||!sites||blocked()||r.active||combat?.active)return;
      const p=position(),q=sites.closest(p,path.flowers,walker.active()?path.near:-1);
      if(!q)return;
      if(q.kind==='plant'){path.harvest();infoTime=0;return;}
      if(walker.active()&&nav.footing.state.sitting)walker.sit(false);
      if(sword.active())nav.sword.handoff(true);
      sites.select(null);lastGuide=null;
      if(q.kind==='npc'){ledger.npc(q.id,story.meet(q.id));}
      if(q.kind==='tablet'||q.kind==='box')ledger.result(story.collect(q.id,q.k));
      if(q.kind==='summit')path.openStorm();
      if(q.kind==='echo'){
        encounters.invoke(echoNames[q.id]);touch(echoNames[q.id]);
      }
      talk.hidden=true;practice.contextual=false;infoTime=0;
    }
    function updateInfo(){
      if(!sites||!live())return;
      const task=story.quest();
      text($('ask-title'),task[0]);
      const firstHerb=!has(m.met,0)&&sites.nearest?.kind==='plant';
      text($('ask-hint'),firstHerb?'按 F 采玉髓，再按 F 问剑灵。':task[1]);
      text($('current-vein'),(m.high?'神识探微 · ':'')+practice.vein()+(m.combo?'　'+m.chain+' '+m.multiplier+'×':''));
      const p=position(),q=sites.nearest;
      practice.contextual=!!q&&!(walker.active()&&nav.footing.state.sitting);
      talk.hidden=!practice.contextual||q.kind==='plant';
      body.classList.toggle('priority-site',!talk.hidden);
      if(!talk.hidden)text(prompt,(q.kind==='tablet'?'参悟 · ':q.kind==='box'?'开启 · ':q.kind==='npc'?'问道 · ':'')+q.name);
      const pin=sites.pin;trace.hidden=!pin||pin===q;
      if(!trace.hidden)text(trace,sites.hint(pin,p)+'　×');
      cast.hidden=!m.canCast||walker.active()&&nav.footing.state.sitting;
      if(!cast.hidden){
        text(attack,combat.cooldown>0?combat.cooldown.toFixed(1)+' 秒':m.demon?'驱魔':combat.nearby?'斩灵':'剑诀');
        cast.disabled=combat.cooldown>0;
      }
      for(let i=0;i<echoButtons.length;i++)echoButtons[i].hidden=!m.events[i];
    }
    function clearRaceKeys(){
      keys.clear();r.boost=false;r.steer=r.ascend=0;
      for(const b of document.querySelectorAll('[data-race-key]'))b.classList.remove('held');
    }
    function runRace(i){
      if(!m.canRide){toast('首次纳气后才能逐风。');return;}
      suspend();
      if(!race.start(i))return toast('檐下空间不足，走到开阔处再起剑。');
      sword.resetTrail();strip.focus({preventScroll:true});
    }
    function frameRace(state,target){
      if(!target)return;
      text($('race-name'),race.routes[r.index][0]);
      text($('race-clock'),'余 '+r.time.toFixed(1)+' 秒');
      text($('race-score'),r.hits+' / '+race.routes[r.index][2]+' 环　·　'+r.points+' 分');
      text($('race-speed'),Math.round(r.speed)+' m/s　·　'+r.combo+' 连');
      const course=race.build(r.index);
      const label=$('race-grade'),pass=label.firstElementChild,gold=label.lastElementChild;
      text(pass,'过半 '+course.pass+' 环'+(r.hits>=course.pass?' ✓':''));
      text(gold,'甲等 '+course.gold+' 环'+(r.hits>=course.gold?' ✓':''));
      pass.classList.toggle('reached',r.hits>=course.pass);gold.classList.toggle('reached',r.hits>=course.gold);
      const move=(target.lane<0?'向左 A':target.lane>0?'向右 D':'回中')+(target.height?'　上升 W':'');
      text(raceLabel,r.lead>0?'起剑　'+Math.ceil(r.lead):r.after>.1?r.label:move);
      text(raceTip,(r.lead>0||r.after>.1?move+' · ':'')+'下一环　'+Math.max(0,Math.ceil(target.distance-r.distance))+' 米');
    }
    bus.on('raceStart',()=>{
      strip.hidden=false;body.classList.add('racing');sites.hide();omen?.hide();path.sync();
      echoID=-1;showReport=false;infoTime=0;clearRaceKeys();gear();
      const parts=[];
      const course=race.build(r.index);
      for(let i=0;i<course.n;i++){
        const mark=document.createElement('i');
        if(i+1===course.pass||i+1===course.gold)mark.dataset.line=i+1===course.pass?'过半':'甲等';
        parts.push(mark);
      }
      $('race-rings').replaceChildren(...parts);
      frameRace(r,race.ring);play('wind');
    });
    bus.on('ring',ok=>{
      $('race-rings').children[r.current-1].className=ok?'hit':'miss';
      if(ok)play(r.combo===5?'seal':'gather');
    });
    bus.on('raceFrame',frameRace);
    bus.on('raceResult',()=>{strip.hidden=true;clearRaceKeys();showReport=true;play(r.rank?'advance':'land');});
    bus.on('raceLeave',()=>{
      strip.hidden=true;body.classList.remove('racing');
      clearRaceKeys();sword.resetTrail();gear();showReport=false;
    });
    bus.on('milestone',(title,reward)=>{
      if(!live())return;
      if(!ledger.opened&&!path.busy)floating(title+'　·　灵石 +'+reward);
      play('seal');
    });
    bus.on('offline',x=>{
      const hours=Math.floor(x.seconds/3600),mins=Math.floor(x.seconds/60)%60;
      offline=cities[x.city][0]+' · 离线吐纳 '+(hours?hours+'时':'')+mins+'分　道行 +'+Math.round(x.amount);
      if(live()&&body.classList.contains('entered')&&!ledger.opened){toast(offline);offline=null;}
    });
    bus.on('initiation',()=>{floating('引气入体　·　按 J 可御剑，筑基后可疾飞',4.4);play('sword');});
    bus.on('gather',()=>{infoTime=0;});
    bus.on('insight',({amount,fragment})=>{
      floating('灵台清明　·　道行 +'+Math.ceil(amount)+(fragment?'　·　丹方残页 +1':'　·　灵气入脉'),3);
      play('insight');
    });
    bus.on('shared',label=>floating(label));
    bus.on('near',()=>{infoTime=0;});
    bus.on('omen',e=>{floating(cities[e.city][0]+'　·　'+e.name,3.5);play('seal');});
    bus.on('invade',()=>{combat?.invade?.();floating('魔影来袭 · F 或 Z 出剑，1 重剑破盾');});
    bus.on('jade',e=>{play('seal');floating('坠玉入怀 '+e.progress+' / 3 · 点天象追下一星');});
    bus.on('omenWon',e=>{
      toast(e.name+' · 灵石 +'+e.stones+' · '+window.BaiyuDao.herbs[e.plant].name+' ×'+e.bonus+' · 双倍道行 75 秒');
      play('advance');
    });
    $('city-omen').onclick=()=>{
      if(!live()||blocked()||r.active||combat?.active)return;
      const target=omen?.guide();if(!target)return;
      if(target.kind===1&&m.city===target.city){
        if(!walker.active())walker.arriveAt(target.city);
        walker.sit(true);return;
      }
      if(!sword.active())walker.soar();
      if(!sword.active())return;
      sites.select(null);echoID=-1;lastGuide=null;
      if(nav.sword.seekSpot(target.p,target.label)){
        play('wind');floating(target.label+(target.kind===1?' · 抵达后再点天象入定':''));
      }else{walker.arriveAt(target.city);floating('已在'+cities[target.city][0]+'落脚 · 点天象继续');}
      focus();
    };
    bus.on('gear',()=>{gear();path.stamp();});
    bus.on('changed',()=>{gear();if(live())path.stamp();});
    bus.on('trial',()=>path.openStorm());
    bus.on('slash',()=>{sword.cast();play('sword');});
    bus.on('reward',v=>{floating(v);play('gather');});
    bus.on('chip',q=>{if(!r.active&&!combat?.active)floating(q.armor?'金盾未破 · 1 重剑或绕后':q.demon?'魔影动摇，再出一剑':'晶光将裂，再出一剑',1.2);});
    bus.on('crystal',()=>play('seal'));
    bus.on('wounded',()=>{gear();});
    bus.on('advance',()=>{gear();});
    function setFold(hide){
      ask.hidden=hide;
      $('ask-fold').setAttribute('aria-expanded',String(!hide));
      $('ask-fold').setAttribute('aria-label',hide?'展开问道卷':'收起问道卷');
      $('quest-strip').classList.toggle('folded',hide);
    }
    $('walk').addEventListener('click',()=>{if(!m.created)ledger.fate();else start(false);});
    $('open-scroll').onclick=$('open-journey').onclick=()=>{if(live())ledger.panel(0);};
    $('ask-fold').onclick=()=>setFold(!ask.hidden);
    ask.onclick=follow;talk.onclick=interact;
    trace.onclick=()=>{sites.select(null);lastGuide=null;if(sword.active())nav.sword.handoff(true);focus();};
    cast.onclick=()=>{combat?.strike();focus();};
    $('race-pause').onclick=ledger.pauseRace;
    for(const b of document.querySelectorAll('[data-race-key]')){
      const key=b.dataset.raceKey;
      b.onpointerdown=e=>{
        if(!r.active||r.pause)return;
        e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('held');
        if(key==='f')combat.strike();else keys.add(key);
      };
      b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>{keys.delete(key);b.classList.remove('held');};
      b.oncontextmenu=e=>e.preventDefault();
    }
    document.addEventListener('click',e=>{
      if(!live()||r.active||combat?.active||blocked())return;
      const el=e.target.closest('button');if(!el)return;
      let action=null;
      if(el.id==='overview')action=ledger.chooseRace;
      else if(el.id==='catalogue-button')action=()=>ledger.section(1);
      else if(el.parentElement===$('city-buttons'))action=()=>route('city',Array.from(el.parentElement.children).indexOf(el));
      else if(el.dataset.encounter)action=()=>route('echo',echoNames.indexOf(el.dataset.encounter));
      if(action){e.preventDefault();e.stopImmediatePropagation();action();}
    },true);
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return;
      const k=e.key.toLowerCase();
      function capture(fn){
        e.preventDefault();e.stopImmediatePropagation();if(fn&&!e.repeat)fn();
      }
      if(ledger.opened){
        // Handle each key press explicitly. Browsers may close a dialog
        // without another cancelable event after the first prevented Esc.
        if(k==='escape'||ledger.view==='panel'&&k==='b')capture(ledger.dismiss);
        else if(ledger.view==='break'&&k==='p')capture(ledger.dismiss);
        return;
      }
      if(!live()||path.busy||$('help-dialog').open)return;
      if(combat?.active){
        if(k==='escape'||k==='p'){capture(()=>combat.pause());return;}
        if(k==='tab'||k==='enter'||combat.paused&&k===' '){e.stopImmediatePropagation();return;}
        if(combat.paused){capture();return;}
        if(k==='f'||k==='z'){capture(()=>combat.strike());keys.add(k);}
        else if(k==='1')capture(()=>combat.strike(null,null,true));
        else if(k==='2')capture(()=>combat.burst());
        else if(k==='3'||k===' ')capture(()=>combat.guard());
        else{
          capture();
          if(['a','d','e','q','arrowleft','arrowright','arrowup','arrowdown','shift'].includes(k))keys.add(k);
        }
        return;
      }
      if(r.active){
        if(k==='escape'||k==='p')capture(ledger.pauseRace);
        else if(k==='f'||k==='z')capture(()=>combat.strike());
        else if(k==='tab'||k==='enter')e.stopImmediatePropagation();
        else{
          capture();
          if(['a','s','d','w','arrowleft','arrowright','arrowup','arrowdown','shift',' '].includes(k))keys.add(k);
        }
        return;
      }
      if(k==='b'||k==='tab'&&!e.shiftKey&&[scene,document.body].includes(e.target))capture(()=>ledger.panel(0));
      else if(k==='f'&&sites?.nearest&&!(walker.active()&&nav.footing.state.sitting))capture(interact);
      else if(k==='escape'&&sword.active()&&!body.classList.contains('clean')&&$('mixer').hidden&&$('quality-menu').hidden)capture(()=>walker.arriveAt());
      else if(m.canCast){
        if(k==='z'||k==='f')capture(()=>{keys.add(k);combat.strike();});
        else if(k==='1')capture(()=>combat.strike(null,null,true));
        else if(k==='2')capture(()=>combat.burst());
        else if(k==='3')capture(()=>combat.guard());
      }
    },true);
    window.addEventListener('keyup',e=>{
      const k=e.key.toLowerCase();
      keys.delete(k);
    },true);
    function blur(){
      keys.clear();
      if(combat?.active&&!combat.paused)combat.pause();
      if(r.active&&!r.finished)ledger.pauseRace();
    }
    window.addEventListener('blur',blur);
    window.addEventListener('pagehide',()=>practice.away());
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){blur();practice.away();}
      else if(!path.busy&&!r.active)practice.resume();
    });
    function before(){
      if(showReport&&!ledger.opened){showReport=false;ledger.raceResult();}
      return ledger.opened||combat?.before()||r.active&&(r.pause||r.finished);
    }
    function update(dt){
      if(!live())return;
      ensure();if(!sites)return;
      const f=sword.active()?nav.sword.state:null;
      const s=f||nav.footing.state;
      const p=s.position;
      practice.elapse(dt);
      if(combat.active){combat.update(dt,p,s);return;}
      signs.update(dt,f,play);
      aura.update(dt,path.storm.state.running?0:m.level,s);
      if(path.storm.state.running){omen.hide();return;}
      if(r.active){combat.update(dt,p,s);race.update(dt);return;}
      sites.update(dt,p,!!f,path.flowers,f?-1:path.near);
      practice.contextual=!!sites.nearest&&(!!f||!s.sitting);
      combat.update(dt,p,s);
      if(m.transit>0)m.transit=Math.max(0,m.transit-dt);
      if(noticeTime>0&&(noticeTime-=dt)<=0)message.classList.remove('show');
      if(story.sharing>=0&&(f||!s.sitting||m.full||m.complete||s.cityIndex!==story.sharing))story.stopSharing();
      omen.update(dt,p,f,s);
      // A plotted route can climb through the same clouds as the free-flight
      // encounter. Let the player arrive and interact with their own target.
      if(crossing.cross(dt,f,!m.events[3]&&!sites.pin&&echoID<0))touch('wind');


      if(echoID>=0&&(waitEcho-=dt)<=0){
        const id=echoID;echoID=-1;
        if(!m.events[id]&&!blocked())ledger.echo(id);
      }
      if((infoTime-=dt)>0)return;
      infoTime=.14;
      if(f){
        let c=m.city,best=Infinity;
        for(let i=0;i<world.cities.length;i++){
          const q=world.cities[i],d=Math.hypot(q.position.x-p.x,q.position.z-p.z);
          if(d<best){best=d;c=i;}
        }
        if(best<world.cities[c].radius+5)practice.visit(c,night());
        else if(m.night!==night())practice.visit(m.city,night());
        if(lastGuide&&lastGuide.kind==='echo'&&m.events[lastGuide.id]&&p.distanceTo(lastGuide.p)<4.2){
          const id=lastGuide.id;lastGuide=null;nav.sword.handoff(true);
          encounters.invoke(echoNames[id]);ledger.echo(id);
        }
      }else practice.visit(s.cityIndex,night());
      updateInfo();
    }
    return {sync,before,update,touch,tap,warm:ledger.warm};
  };
})();
