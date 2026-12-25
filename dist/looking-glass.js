/* 照影 · The same vertex programs and rig as the live avatar. A single small
   transparent canvas moves between the fate, character and sword pages. It
   renders only while its dialog is visible, with the main world suspended. */
(function(){
  'use strict';
  window.createLookingGlass=function(T,{reducedMotion=false,software=false,compact=false}={}){
    let aura,level=0,stage=null,renderer,scene,camera,model,blade,group,host,observer,last=-1,frame;
    let angle=0,zoom=1,ty=0,pose='face',still=true,oldW=0,oldH=0;
    let visitor=null,companion=false,guest=-1,cushion=null;
    let dragStart=null,moved=false,pick=null,compiling=0,prepared=false;
    const pixel=new Uint8Array(4);
    // Program compilation starts under the painted cover or after the
    // dialog's first layout. No pose owns a separate renderer or rig.
    function compile(node){
      if(!renderer.compileAsync)return;
      compiling++;
      try{
        renderer.compileAsync(node,camera,scene).then(done,done);
      }catch(_){done();}
      function done(){compiling--;still=false;}
    }
    function prepareProps(){
      if(prepared||!stage)return;
      prepared=true;
      blade=window.createJadeBlade(T,field,{reducedMotion});
      blade.root.visible=false;group.add(blade.root);
      if(window.createSpiritBreath){
        cushion=window.createSpiritBreath(T,{scene:group},{reducedMotion,portrait:true});
        cushion.root.visible=false;
      }
      compile(scene);
    }
    function warm(){
      if(!stage){
        create();model.ground(.04,standing);
        prepareProps();
      }
    }
    function blank(x,y,leave){
      if(!host||moved||points.size)return;
      // Use actual rendered coverage rather than a bounding rectangle:
      // the open spaces between flying silk, rider and sword stay clickable.
      pick={x,y,leave};
      still=false;
    }
    const state={night:false,speed:0},standing={speed:0,night:false,sit:0};
    const field={quality:0,wardrobe:true},points=new Map();
    function initialAngle(){
      if(companion)return pose==='figure'?-.288:guest===3?-.094:-.177;
      return pose==='ride'?-1.10:pose==='face'?-.195:pose==='blade'?.08:-.28;
    }
    function centre(){angle=initialAngle();zoom=1;ty=0;still=false;}
    function lens(factor){
      zoom=T.MathUtils.clamp(zoom*factor,.72,2.23);
      const bound=Math.max(0,1-1/zoom)*.43;
      ty=T.MathUtils.clamp(ty,-bound,bound);still=false;
    }
    function create(){
      scene=new T.Scene();field.scene=scene;
      camera=new T.PerspectiveCamera(22,1,.015,16);
      renderer=new T.WebGLRenderer({alpha:true,antialias:!software,premultipliedAlpha:true,powerPreference:'low-power'});
      renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
      stage=renderer.domElement;stage.tabIndex=0;
      stage.setAttribute('aria-label','三维照影，拖动或方向键转身，滚轮、双指或加减键缩放，双击复位');
      stage.style.cssText='display:block;width:100%;height:100%;cursor:grab;touch-action:none;position:relative;z-index:1';
      stage.addEventListener('pointerdown',e=>{
        if(points.size>=2||e.button!==0)return;
        moved=points.size>0;dragStart=[e.clientX,e.clientY];pick=null;
        points.set(e.pointerId,{x:e.clientX,y:e.clientY});
        stage.setPointerCapture(e.pointerId);stage.style.cursor='grabbing';
      });
      stage.addEventListener('pointermove',e=>{
        const p=points.get(e.pointerId);
        if(!p)return;
        if(dragStart&&Math.hypot(dragStart[0]-e.clientX,dragStart[1]-e.clientY)>4)moved=true;
        if(points.size===2){
          for(const a of points.values())if(a!==p){
            const before=Math.hypot(a.x-p.x,a.y-p.y),after=Math.hypot(a.x-e.clientX,a.y-e.clientY);
            if(before>13&&after>13)lens(after/before);
          }
        }else{
          angle+=(e.clientX-p.x)*.013;
          ty+=(e.clientY-p.y)/Math.max(104,oldH*.64)/zoom;
          lens(1);
        }
        p.x=e.clientX;p.y=e.clientY;
      });
      function release(e){points.delete(e.pointerId);if(!points.size)stage.style.cursor='grab';}
      for(const k of ['lostpointercapture','pointercancel','pointerup'])stage.addEventListener(k,release);
      stage.addEventListener('wheel',e=>{e.preventDefault();lens(Math.exp(-e.deltaY*.0015));},{passive:false});
      stage.addEventListener('dblclick',centre);
      stage.addEventListener('keydown',e=>{
        if(e.ctrlKey||e.altKey||e.metaKey)return;
        if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotate(e.key==='ArrowLeft'?-.16:.16);
        else if(['+','=','ArrowUp'].includes(e.key))lens(1.096);
        else if(['-','ArrowDown'].includes(e.key))lens(.913);
        else if(e.key==='Home'||e.key==='0')centre();
        else return;
        e.preventDefault();e.stopPropagation();
      });
      scene.add(new T.HemisphereLight(0xfff9f2,0xaababf,1.38));
      function lamp(color,lux,x,y,z){
        const light=new T.DirectionalLight(color,lux);light.position.set(x,y,z);scene.add(light);return light;
      }
      lamp(0xffe3c6,1.56,3,3,-4);lamp(0xdaf8ff,1.05,-3,1,-1);
      lamp(0x9ceeff,3.2,-2,2,2);
      group=new T.Group();scene.add(group);
      model=window.createSwordRider(T,field,{reducedMotion});
      group.add(model.root);aura=window.createImmortalAura?.(T,group,reducedMotion,true);
      observer=new ResizeObserver(entries=>{const rect=entries[0].contentRect;resize(rect.width,rect.height);});
    }
    function resize(w,h){
      if(w<1||h<1)return;
      const large=host?.closest('.observing');
      const limit=large?(software?214000:compact?930000:1710000):(software?140000:compact?296000:540000);
      const scale=Math.min(software?.95:compact?1.34:1.68,Math.sqrt(limit/(w*h)));
      const x=Math.round(w*scale),y=Math.round(h*scale);
      if(x===oldW&&y===oldH)return;
      oldW=x;oldH=y;renderer.setSize(x,y,false);
      camera.aspect=w/h;camera.updateProjectionMatrix();still=false;
    }
    function update(t){
      if(!host||!host.isConnected||!host.closest('dialog[open],.studio-open')){hide();return;}
      frame=requestAnimationFrame(update);
      if(compiling||!pick&&still&&t-last<(software?120:reducedMotion?155:compact?45:34))return;
      const dt=last<0?0:Math.min(.1,(t-last)/1000);
      last=t;
      if(!oldW)return;
      const sword=pose==='blade',fly=pose==='ride';
      const sit=pose==='sit',face=pose==='face',full=pose==='body';
      const long=pose==='figure',close=pose==='likeness',oldMan=guest===3;
      const height=companion?(long?.954:close?1.558:oldMan?1.406:1.392):sword?0:face?1.538:sit?.514:.91;
      const size=companion?(long?Math.max(2.044,1.123/camera.aspect):
        close?Math.max(oldMan?.559:.561,.343/camera.aspect):Math.max(.893,.566/camera.aspect)):
        sword?Math.max(4.96,2.58/camera.aspect):face?Math.max(.59,.343/camera.aspect):
        sit?Math.max(1.54,1.57/camera.aspect):fly?Math.max(2.79,4.35/camera.aspect):Math.max(2.045,1.03/camera.aspect);
      const range=size/(.38876*zoom);
      const camH=height+ty*size+(companion?(long?.39:close?.024:.17):face?.074:full||fly?.21:0)*Math.max(0,1-1/zoom);
      camera.position.set(0,camH+(face?.008:sit?.59:fly?.24:.03),-range);
      camera.lookAt(0,camH,0);
      group.rotation.set(0,angle,0);
      if(companion){if(!reducedMotion)visitor.clock.value+=dt;}
      else if(fly)model.update(dt,state);
      else if(!sword)model.ground(dt,standing);
      if(sit)cushion?.update(dt,level);
      if(blade&&blade.root.visible){
        group.updateMatrixWorld(true);blade.update(dt,state,camera);
      }
      aura?.update(dt,companion||sword||face?0:level,fly?state:standing);
      camera.updateMatrixWorld();renderer.render(scene,camera);still=true;
      if(pick){
        const request=pick;pick=null;
        const rect=stage.getBoundingClientRect();
        if(rect.width<=0||rect.height<=0)return;
        const x=Math.floor((request.x-rect.left)*oldW/rect.width),y=oldH-1-Math.floor((request.y-rect.top)*oldH/rect.height);
        if(x<0||x>=oldW||y<0||y>=oldH){request.leave();return;}
        const gl=renderer.getContext();
        gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        if(pixel[3]<27)request.leave();
      }
    }
    function view(name,id=0,realm=0){
      if(!stage)return;
      pose=name;companion=pose==='guest'||pose==='figure'||pose==='likeness';guest=companion?id:-1;
      centre();
      if(companion){
        if(!visitor){visitor=window.createImmortalMirror(T);group.add(visitor.root);}
        if(visitor.root.userData.guest!==id){
          visitor.select(id);visitor.root.userData.guest=id;compile(visitor.root);
        }
      }
      if(visitor)visitor.root.visible=companion;
      model.root.visible=pose!=='blade'&&!companion;standing.sit=pose==='sit'?1:0;
      if(standing.sit&&!cushion&&window.createSpiritBreath){
        cushion=window.createSpiritBreath(T,{scene:group},{reducedMotion,portrait:true});
      }
      if(cushion)cushion.root.visible=!!standing.sit;
      if(model.root.visible)model.reset();
      if(pose==='blade'||pose==='ride'){
        if(!blade){blade=window.createJadeBlade(T,field,{reducedMotion});group.add(blade.root);}
        blade.reset();blade.root.visible=true;blade.equip?.(id,realm);
        blade.root.rotation.set(pose==='blade'?-Math.PI/2:0,0,pose==='blade'?.24:0,'ZXY');
        blade.root.position.y=pose==='blade'?.082:0;
        state.speed=pose==='ride'?12:0;
      }else if(blade)blade.root.visible=false;
      if(model.root.visible&&pose!=='ride')model.ground(.04,standing);
      level=realm;
    }
    function show(where,pose='face',id=0,realm=0){
      hide();
      host=where;
      const mount=()=>{
        if(!host||host!==where||!host.isConnected)return;
        warm();host.appendChild(stage);
        observer.observe(host);resize(host.clientWidth,host.clientHeight);
        view(host.dataset.studio||pose,id,realm);
        last=-1;frame=requestAnimationFrame(update);
      };
      if(stage)mount();
      else frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(mount);});
    }
    function hide(){
      if(frame)cancelAnimationFrame(frame);pick=null;dragStart=null;moved=false;
      observer?.disconnect();stage?.remove();if(stage)stage.style.cursor='grab';frame=0;host=null;points.clear();
    }
    function rotate(turn){angle+=turn;still=false;}
    return {show,hide,view,rotate,blank,warm};
  };
})();
