/* 云履 · share the rider, camera, input loop and sound buses with sword flight. */
(function(){
  'use strict';
  window.createWalker=function(T,world,camera,nav,sword,{renderer,reducedMotion,keys,play,toast}){
    const $=id=>document.getElementById(id),body=document.body;
    const active=nav.walking;
    const foot=()=>nav.footing,state=()=>foot().state;
    const focus=()=>$('scene').focus({preventScroll:true});
    const touch=matchMedia('(pointer:coarse)').matches;
    const practice=window.createCultivationSystem({signal}),m=practice.state;
    const pad=$('pace'),book=$('journal');
    let actor,spirit,showing=false,timer=0,lastStep=0,stick=null,lastCity=-1,oldSit=false;
    let notice=0,arrive=0,breathing=false;
    function write(el,str){if(el.textContent!==str)el.textContent=str;}
    function notify(label,seconds=2){
      notice=seconds;
      write($('attune'),label);
      $('attune').classList.add('present');
    }
    function clearNotice(){
      notice=0;
      $('attune').classList.remove('present');
      write($('attune'),'');
    }
    function signal(event,m,arg){
      if(event==='minor'){notify('精进 · '+m.title,2.42);play('advance');}
      if(event==='healed'){notify('心脉复明 · 创伤已愈');play('seal');}
      if(event==='ready'&&m.initiated){notify('气海圆满 · 按 T 迎劫入'+m.next,3);play('ready');}
      if(event==='gather'){
        notify(m.chain+' · '+m.combo+' 连　聚气 '+m.multiplier+'×　+'+Math.round(arg),1.52);
        play('gather');if(m.combo===3||m.combo===6)play('seal');
      }
      if(event==='seal'){notify(world.cities[arg].name+'灵印 · 聚气 +6%');play('seal');}
      if(event==='volatile')toast('当前浏览器无法保存，修行进度仅本次有效');
      timer=0;
    }
    function resetInput(){
      keys.clear();stick=null;
      pad.firstChild.style.transform='';
      if(nav.footing)foot().stop();
    }
    function arriveAt(city=null,tower=null){
      resetInput();
      const wasHome=nav.getState().mode==='home';
      const s=nav.land(city,tower);
      if(s.relocated)notify('已在附近的'+s.place+'落脚');
      if(!wasHome&&!reducedMotion){
        $('scene').animate?.([{opacity:(s.relocated||city!==null||tower!==null) ? .18 : .64},{opacity:1}],
          {duration:s.relocated?580:350,easing:'ease-out'});
      }
      focus();
    }
    function soar(){
      if(!m.canRide){toast('先向守阙剑灵问道，打坐纳气一次再御剑。');return;}
      resetInput();
      sword.toggle(true);
      if(!active()&&!reducedMotion)$('scene').animate?.([{opacity:.58},{opacity:1}],{duration:430,easing:'ease-out'});
    }
    function sit(value){
      resetInput();
      const down=foot().sit(value);
      if(!down)practice.pause();
      play(down?'sit':'rise');
      focus();refresh();
    }
    function sync(){
      const on=active();
      if(showing){
        resetInput();practice.leave();spirit.reset();
        if(book.open)book.close();
        body.classList.remove('seated');
        clearNotice();
      }
      showing=on;body.classList.toggle('walking',on);
      $('walking').hidden=!on;
      if(!on)return;
      if(!spirit)spirit=createSpiritBreath(T,world,{renderer,reducedMotion});
      actor=sword.actor();actor.player.visible=true;actor.rider.reset();
      timer=lastStep=0;lastCity=-1;oldSit=false;breathing=false;
      arrive=reducedMotion?0:state().descent>0?.56:.22;
      $('overview').lastChild.nodeValue='自在漫游';
      $('overview').setAttribute('aria-label','切换自在漫游');
      play('land');focus();refresh();
    }
    function gather(){
      if(!practice.gather()&&(!m.full||!m.initiated)&&!m.complete)
        notify(m.used?'已纳气，静候下一息':'莲心亮起时再纳气',1.2);
      focus();refresh();
    }
    function advance(){
      if(!m.full){notify(m.complete?'已达飞升境':'灵气尚未充盈');return;}
      practice.advance();refresh();
    }
    function key(e){
      const k=e.key.toLowerCase();
      if(!active()){
        if(k==='l'||(k==='j'&&sword.active())){
          e.preventDefault();if(!e.repeat)arriveAt();
          return true;
        }
        return false;
      }
      if((k===' '||k==='enter')&&e.target.closest('button:focus-visible')&&e.target.id!=='restore-ui')return false;
      let fn;
      if(k==='j')fn=soar;
      if(k==='x'||k==='l'&&state().sitting)fn=()=>sit();
      if(k===' '&&m.playing)fn=!state().sitting?()=>sit(true):m.full&&m.initiated?advance:gather;
      if(k==='escape'&&state().sitting)fn=()=>sit(false);
      if(!fn)return false;
      e.preventDefault();if(!e.repeat)fn();return true;
    }
    function refresh(){
      const s=state(),down=s.sitting;
      body.classList.toggle('seated',down);
      const button=$('meditate');
      if(button.getAttribute('aria-pressed')!==String(down))button.setAttribute('aria-pressed',String(down));
      write(button.querySelector('span'),down?'起身':'打坐');
      write($('realm-name'),m.title);
      write($('walk-place'),s.place||s.location);
      write($('qi-count'),m.complete?'飞升圆满':('灵气 '+Math.floor(m.points)+' / '+m.limit));
      $('qi-arc').style.strokeDashoffset=String(100*(1-m.energy));
      $('open-scroll').classList.toggle('charged',m.full||m.complete);
      let hint=touch?'拖动环顾 · 左侧摇杆行走':'WASD 行走 · Shift 疾行 · 拖动环顾';
      if(m.burst>0)hint='已入'+m.realm+'境';
      else if(m.full&&m.level===5)hint=touch?'灵气圆满 · 轻触天劫':'灵气圆满 · 按 T 迎劫飞升';
      else if(down&&!m.initiated)hint='莲心亮起时纳气，完成引气入体';
      else if(down)hint=m.complete?'神游太虚':m.full?(touch?'气海已满，轻触突破':'按 T 迎劫'):(touch?'莲心亮起时轻触纳气':'莲心亮起时按空格纳气');
      else if(m.full)hint=touch?'灵气圆满 · 打坐后可突破':'灵气圆满 · 按 T 迎劫';
      write($('walk-hint'),!m.playing?'拖动环顾 · J 御剑':down&&m.combo?m.chain+' · '+m.combo+' 连 · '+m.multiplier+'×　'+(m.full?'T 迎劫':'空格纳气'):hint);
      const box=$('concentrate');
      box.hidden=!m.playing||!down||m.complete||m.burst>0;
      if(!box.hidden){
        $('advance').hidden=!m.full||!m.initiated;
        $('gather').hidden=m.full&&m.initiated;
        if(m.full){
          write($('advance').querySelector('small'),m.next);
          write($('advance').querySelector('span'),m.level===5?'迎劫':'突破');
          $('advance').title='御剑迎劫 T';
        }
        write($('breath-verse'),m.full&&m.initiated?'气海已盈':!m.settled?'静心入定':m.used?'气归丹田':m.perfect?'灵气正盛':m.inhale?'吸气':'吐气');
        $('gather').classList.toggle('gather-now',m.perfect);
        $('gather').style.setProperty('--breath',reducedMotion?'0.4':m.breath.toFixed(2));
      }
      if(lastCity!==s.cityIndex){
        lastCity=s.cityIndex;
        [...$('city-buttons').children].forEach((b,i)=>{
          b.classList.toggle('active',i===lastCity);
          b.setAttribute('aria-current',String(i===lastCity));
        });
      }
    }
    function update(dt,night){
      const s=state();
      if(oldSit!==s.sitting){
        oldSit=s.sitting;timer=0;
        if(!s.sitting){practice.pause();clearNotice();}
      }
      practice.update(dt,s);
      if(notice>0&&(notice-=dt)<=0)clearNotice();
      const step=Math.floor(s.gait/Math.PI);
      if(s.speed>.5&&step!==lastStep)play(s.speed>3.5?'run':'step',s.position);
      lastStep=step;
      if(!breathing&&m.perfect)play('breath');
      breathing=m.perfect;
      s.burst=m.burst;s.breath=m.playing?m.breath:.48+.43*Math.sin(s.gait+performance.now()*.00147);
      s.energy=m.playing?m.energy:.46;s.level=m.playing?m.level:0;s.combo=m.combo;s.night=night;
      arrive=Math.max(0,arrive-dt);
      s.land=arrive<.22?Math.sin(Math.PI*arrive/.22):0;
      const {player,rider}=actor;
      player.position.copy(s.position);
      if(arrive>.22)player.position.y+=s.descent*(1-Math.pow(1-(arrive-.22)/.34,2));
      player.rotation.set(0,-s.yaw,0,'YXZ');
      rider.root.visible=!s.near;
      s.altitude=player.position.y-s.position.y;
      s.harvest=Math.max(0,(s.harvest||0)-dt/.87);
      if(!s.near){rider.detail(camera,s.position);rider.ground(dt,s);}
      spirit.update(dt,s,camera);
      timer-=dt;
      if(timer<=0){timer=s.sitting?.085:.2;refresh();}
    }
    for(const id of ['set-foot','land'])$(id).addEventListener('click',()=>arriveAt());
    $('takeoff').addEventListener('click',soar);
    $('meditate').addEventListener('click',()=>sit());
    $('gather').addEventListener('click',gather);
    $('advance').addEventListener('click',advance);
    function steer(e){
      if(stick!==e.pointerId||!active())return;
      const b=pad.getBoundingClientRect(),r=b.width*.34,x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
      const k=Math.min(1,r/Math.max(1,Math.hypot(x,y))),s=state();
      s.strafe=Math.abs(x*k/r)>.1?x*k/r:0;
      s.throttle=Math.abs(y*k/r)>.1?-y*k/r:0;
      pad.firstChild.style.transform='translate('+x*k+'px,'+y*k+'px)';
    }
    pad.addEventListener('pointerdown',e=>{
      if(stick!==null)return;
      e.preventDefault();stick=e.pointerId;pad.setPointerCapture(stick);steer(e);
    });
    pad.addEventListener('pointermove',steer);
    pad.addEventListener('lostpointercapture',e=>{
      if(stick!==e.pointerId)return;
      stick=null;pad.firstChild.style.transform='';
      if(nav.footing)state().throttle=state().strafe=0;
    });
    $('sprint').addEventListener('pointerdown',e=>{
      e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);keys.add('shift');
    });
    $('sprint').addEventListener('lostpointercapture',()=>keys.delete('shift'));
    window.addEventListener('blur',()=>{if(showing)resetInput();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&showing){resetInput();practice.save();}});
    window.addEventListener('pagehide',practice.save);
    return {active,key,sync,update,resetInput,arriveAt,sit,soar,practice,refresh,notify};
  };
})();
