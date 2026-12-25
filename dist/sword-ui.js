/* 御剑 · controls, player rig and on-demand water pass. */
(function(){
  'use strict';
  window.createSwordExperience=function(T,world,camera,navigation,{renderer,sky,reducedMotion,keys,toast,play}){
    const $=id=>document.getElementById(id);
    const controller=()=>navigation.sword;
    const active=()=>!!controller()?.state.active;
    const focus=()=>$('scene').focus({preventScroll:true});
    let equipped=0,realm=0,player,rider,blade,lake,stickId,previous='',elapsed=0;
    function actor(){
      // A single skeleton and one cloth simulation serve both forms.
      if(!player){
        player=new T.Group();player.name='玉京行者';
        rider=createSwordRider(T,world,{reducedMotion});
        player.add(rider.root);world.scene.add(player);
      }
      return {player,rider};
    }
    function build(){
      actor();
      if(!blade){
        blade=createJadeBlade(T,world,{reducedMotion});
        lake=createSwordLake(T,world,{renderer,sky,reducedMotion});
        player.add(blade.root);
      }
      blade.root.visible=true;blade.equip(equipped,realm);
      controller().state.rider=player;
    }
    function resetInput(){
      stickId=null;keys.clear();$('helm').firstChild.style.transform='';
      if(active())controller().state.helm=controller().state.throttle=0;
    }
    function sync(){
      const on=active();
      document.body.classList.toggle('swording',on);
      $('sword-flight').hidden=!on;
      $('overview').lastChild.nodeValue=on?'收剑漫游':'五城全景';
      $('overview').setAttribute('aria-label',on?'收剑漫游':'俯瞰五城全景');
      if(on){
        build();
        rider.reset();player.visible=true;elapsed=.2;previous='';
        play('sword');focus();
      }else if(player?.visible){
        world.swordMotion.set(0,0,0,0);
        world.swordFlow?.set(0,0,0,0);
        if(blade){blade.reset();blade.root.visible=false;lake.reset();}
        player.visible=false;resetInput();
      }
    }
    function toggle(here=true){
      resetInput();
      if(active())navigation.leaveSword();
      else if(!navigation.mountSword(here&&document.body.classList.contains('entered'))){
        toast('檐下空间不足，走到开阔处再起剑');
      }
      focus();
    }
    function guide(kind,index){
      resetInput();
      const ok=controller().guideTo(kind,index);
      if(!ok)toast('前方有遮挡，向开阔处飞出几步再引路');
      else play('wind');
      focus();
    }
    function cruise(){
      resetInput();controller().cruise();focus();
    }
    function view(){controller().cockpit();focus();}
    $('sword').addEventListener('click',()=>toggle(false));
    $('draw-sword').addEventListener('click',()=>toggle());
    $('skim').addEventListener('click',()=>guide('lake'));
    $('ascend').addEventListener('click',()=>guide('cloud'));
    $('plunge').addEventListener('click',()=>guide('dive'));
    $('sword-view').addEventListener('click',view);
    $('cruise').addEventListener('click',cruise);
    function key(event){
      const k=event.key.toLowerCase();
      let action;
      if(k==='j')action=toggle;
      else if(active()&&k==='c')action=view;
      else if(active()&&k==='v')action=()=>guide('dive');
      else if(active()&&k===' '&&(!event.target.closest('button:focus-visible')||
        ['restore-ui','hide-ui','cruise'].includes(event.target.id)))action=cruise;
      if(!action)return false;
      event.preventDefault();if(!event.repeat)action();
      return true;
    }
    const stick=$('helm');
    function steer(e){
      if(!active()||stickId!==e.pointerId)return;
      const {x,y,width}=stick.getBoundingClientRect(),r=width*.32;
      let dx=e.clientX-x-width/2,dy=e.clientY-y-width/2;
      const weight=Math.min(1,r/Math.max(.01,Math.hypot(dx,dy)));
      dx*=weight;dy*=weight;
      stick.firstChild.style.transform='translate('+dx+'px,'+dy+'px)';
      controller().state.helm=Math.abs(dx)<.09*r?0:dx/r;
      controller().state.throttle=Math.abs(dy)<.09*r?0:-dy/r;
    }
    stick.addEventListener('pointerdown',e=>{
      e.preventDefault();if(stickId!=null)return;
      stickId=e.pointerId;stick.setPointerCapture(stickId);steer(e);
    });
    stick.addEventListener('pointermove',steer);
    stick.addEventListener('lostpointercapture',e=>{
      if(stickId!==e.pointerId)return;
      stickId=null;stick.firstChild.style.transform='';
      controller().state.helm=controller().state.throttle=0;
    });
    for(const b of document.querySelectorAll('[data-thrust]')){
      b.addEventListener('pointerdown',e=>{
        e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.thrust);
      });
      b.addEventListener('lostpointercapture',()=>keys.delete(b.dataset.thrust));
    }
    window.addEventListener('blur',()=>{if(active())resetInput();});
    function hud(s){
      const steady=!(s.route||s.cruise||s.speed>1.5);
      const label=s.route?'引路 · '+s.route:s.stopped?'前路受阻':s.cruise?'巡航 · '+s.location:
        (s.motion.dive>.45?'俯冲':s.boost>.45?'疾飞':steady?'悬停':'御剑')+' · '+s.location;
      const distance=s.route?Math.ceil(s.remaining)+' m':Math.round(s.speed)+' m/s';
      if(distance!==$('distance').textContent)$('distance').textContent=distance;
      const info=[label,s.first,steady,s.location].join();
      if(info===previous)return;
      previous=info;
      $('destination').textContent=label;
      $('sword-view').setAttribute('aria-pressed',String(s.first));
      $('skim').setAttribute('aria-pressed',String(s.route==='碧波掠影'));
      $('ascend').setAttribute('aria-pressed',String(s.route==='云海凌霄'));
      $('plunge').setAttribute('aria-pressed',String(s.route==='踏浪回天'));
      $('cruise').lastElementChild.textContent=steady?'巡航':'悬停';
      $('cruise').querySelector('path').setAttribute('d',steady?'M10 6l15 10-15 10Z':'M10 7v18m12-18v18');
      [...$('city-buttons').children].forEach((b,i)=>{
        const selected=(s.route||s.location)===world.cities[i].name;
        b.classList.toggle('active',selected);b.setAttribute('aria-current',String(selected));
      });
    }
    function update(dt,night){
      const s=controller().state,p=s.position;
      s.night=night;
      world.swordMotion.set(p.x,p.y,p.z,1);
      world.swordFlow?.set(s.motion.curve,s.motion.dive,s.motion.pull,s.motion.rush);
      player.position.copy(p);player.rotation.set(s.pitch,-s.yaw,s.bank,'YXZ');

      rider.root.visible=!s.near;
      if(!s.near){rider.detail(camera,s.position);rider.update(dt,s);}
      player.updateMatrixWorld(true);blade.update(dt,s,camera);
      if(s.trial)return;
      lake.update(dt,s,camera);
      if(s.race)return;elapsed+=dt;
      if(elapsed>.09){elapsed=0;hud(s);}
    }
    return {active,sync,toggle,guide,key,update,resetInput,actor,
      cast(){rider?.cast();},
      equip(id,level){equipped=id;realm=level;blade?.equip(id,level);},
      resetTrail(){blade?.reset();lake?.reset();rider?.reset();}};
  };
})();
