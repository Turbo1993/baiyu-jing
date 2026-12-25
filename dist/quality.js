/* Render at a bounded internal resolution. CSS, calligraphy and controls
   stay at the display resolution. Only the chosen tier is kept on disk. */
(function(){
  'use strict';
  window.createBaiyuQuality=function(renderer,onChange,notify=()=>{}){
    const $=id=>document.getElementById(id);
    const gl=renderer.getContext();
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const device=String(debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER));
    const gpu=device.replace(/^ANGLE \([^,]*,\s*/,'').replace(/\s*(?:\(0x\w+\)|Direct3D|D3D11|, Metal|, OpenGL|vs_5_0).*$/i,'').slice(0,85);
    const software=/swiftshader|llvmpipe|softpipe|software|basic render|WARP\b|lavapipe/i.test(device);
    const modest=software||/HD Graphics|Intel.*UHD|GeForce (?:MX[12]|9\d\dM)|Adreno (?:\(TM\) )?[56]|Mali-[TG]?[457]/i.test(device);
    const key='baiyujing.render.v1',menu=$('quality-menu'),button=$('quality');
    const tiers=['流畅','均衡','精致'],choices=Array.from(menu.querySelectorAll('[data-tier]'));
    const pixels=[330000,505000,690000,920000,1280000,1760000,2600000];
    const profiles=[0,0,0,1,1,2,2];
    let mode='auto',index=0,ms=0,count=0,fast=0,slow=0,ignore=3,rate=0,playing=false,changed=0;
    let spikes=0,protect=false,holdUntil=0,alerted=false;
    try{const saved=localStorage.getItem(key);if(['0','1','2'].includes(saved))mode=saved;}catch(_){}
    const tier=()=>profiles[index];
    function start(){
      if(mode==='auto')return software?0:modest?1:matchMedia('(pointer:coarse)').matches?2:4;
      return [0,4,6][Number(mode)];
    }
    // A remembered high setting from a different graphics adapter must not
    // allocate full-sized render targets on the first software-rendered frame.
    if(software||(modest&&mode!=='0'))mode='auto';
    index=start();
    function scale(){
      const cap=[1,1.07,1.3][tier()];
      const budget=software&&index===0?165000:pixels[index];
      return Math.min(cap,Math.max(1,devicePixelRatio),Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)));
    }
    function sync(){
      const screen=renderer.domElement;
      choices.forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.tier)));
      $('render-rate').textContent=!playing?'入境后测帧':rate?rate+' 帧 / 秒':'测量中…';
      $('quality-note').textContent=protect?'已保护至流畅档，可手动重新选择':mode==='auto'?'按帧率调整，当前为「'+tiers[tier()]+'」':
        ['优先响应，简化远景和实时倒影','兼顾景深、光影和操作响应','保留精细倒影与云雾，显卡负担较高'][tier()];
      $('render-pixels').textContent='渲染分辨率　'+screen.width+' × '+screen.height;
      $('render-device').textContent=software?'软件渲染 · '+gpu:'渲染器　'+(gpu||'浏览器未提供型号');
    }
    function open(value){
      menu.hidden=!value;button.setAttribute('aria-expanded',String(value));
      if(value)sync();
    }
    function reset(){
      ms=count=slow=fast=rate=spikes=0;ignore=3;
    }
    function apply(i,manual=false){
      index=i;reset();changed=performance.now();
      onChange(manual);sync();
    }
    function measure(dt){
      if(!playing||dt<=0||!Number.isFinite(dt)||document.hidden)return;
      // The emergency path bypasses the sampling/warm-up window, including
      // the first frame after a manual quality change. Never resize in a loop.
      spikes=dt>120?spikes+1:0;
      if(dt>350||spikes>=2){
        const now=performance.now();
        spikes=0;holdUntil=now+20000;
        if(!protect||index!==0){
          protect=true;mode='auto';
          if(index!==0)apply(0);else sync();
          if(!alerted){
            alerted=true;notify('已自动切换流畅画质以保障御剑体验');
          }
        }
        // A background window can be throttled to one callback per second
        // while still reporting visible. Never leave a stale fast sample on G.
        ms=count=0;rate=Math.max(.1,+(1000/dt).toFixed(1));
        if(!menu.hidden)sync();
        return;
      }
      if(ignore){ignore--;return;}
      ms+=dt;count++;
      // Respond to sustained load in real time even on a single-digit
      // frame rate. Ignore the first frames after reallocating targets.
      if(ms<650||count<4)return;
      const avg=ms/count;
      rate=+(1000/avg).toFixed(1);
      ms=count=0;
      if(!menu.hidden)sync();
      if(mode!=='auto'||software||performance.now()<holdUntil)return;
      slow=avg>39?slow+1:0;
      fast=avg<21?fast+1:0;
      if(index>0&&(avg>55||slow>=2))apply(Math.max(0,index-(avg>75?2:1)));
      else if(index<(modest?2:6)&&fast>=7&&performance.now()-changed>6000){protect=false;apply(index+1);}
    }
    button.addEventListener('click',()=>open(menu.hidden));
    for(const b of choices)b.addEventListener('click',()=>{
      mode=b.dataset.tier;protect=false;holdUntil=0;
      try{localStorage.setItem(key,mode);}catch(_){}
      apply(start(),true);
    });
    document.addEventListener('focusin',e=>{
      if(!menu.hidden&&!e.target.closest('#quality,#quality-menu'))open(false);
    });
    document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('#quality,#quality-menu'))open(false);},true);
    document.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||$('journal')?.open||$('help-dialog').open||$('catalogue').classList.contains('open'))return;
      const k=e.key.toLowerCase();
      if(k==='g'&&!e.repeat&&!document.body.classList.contains('clean')){e.preventDefault();open(menu.hidden);}
      if(!menu.hidden&&(k==='escape'||k==='h')){
        open(false);if(k==='escape'){e.stopImmediatePropagation();button.focus();}
      }
    },true);
    document.addEventListener('visibilitychange',reset);
    return {tier,scale,measure,reset,software,modest,get protected(){return protect;},active(value){
      if(playing!==value){playing=value;reset();if(!menu.hidden)sync();}
    }};
  };
})();
