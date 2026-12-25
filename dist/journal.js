/* 玉简 · One modal at a time. Opening a folio freezes the 3D simulation
   and hands the GPU to a single reusable, pixel-capped portrait viewport. */
(function(){
  'use strict';
  const {esc,btn,bar,lead,line,crest,stampInfo,glyph}=window.JadePaper;
  const {cities,num,roots,ranks}=window.BaiyuChronicle;
  window.createWayfarerBook=function(T,practice,story,path,race,actions,opts){
    const {reducedMotion,quality,play,toast}=opts;
    const m=practice.state,b=m.bag;
    const dialog=document.getElementById('journal'),host=document.getElementById('scroll-host');
    const closeButton=document.getElementById('close-journal');
    const leaves=window.createImmortalScrolls(practice,story,path,race);
    const glass=window.createLookingGlass(T,{reducedMotion,software:quality.software,compact:quality.modest});
    let view='',page=0,generation=0,root=m.root,pending='',next=null,beforeClose=null,back=null;
    let measure=0,petals=[],ready=false,petalTimer;
    let guest=0,returnToSpeech=null,speakerId=-1;
    const data={blade:0,bag:0,city:0,section:0};
    const sel=q=>host.querySelector(q);
    const notice=word=>{const n=sel('[data-notice]');if(n)n.textContent=word;};
    // Move the live canvas, never make another WebGL context. The original
    // form, focus, conversation and scroll position stay intact underneath.
    let enlarged=null;
    function inspect(){
      const card=sel('.dressing');
      if(!card||enlarged)return;
      const viewport=card.querySelector('[data-studio]');
      const button=card.querySelector('.inspect');
      const title=document.createElement('div');
      title.className='portrait-name';
      const who=viewport.hasAttribute('data-guest')?story.people[guest]:null;
      const sword=view==='panel'&&page===2;
      const text=who?who[0]:sword?window.BaiyuChronicle.blades[data.blade][0]:sel('[data-name]')?.value.trim()||m.name||'归云';
      const caption=who?biographies[guest][0]:sword?'本命飞剑':view==='fate'?'初入白玉京':window.BaiyuChronicle.realms[m.level]+' · 月下照影';
      title.innerHTML='<span>'+esc(caption)+'</span><strong>'+esc(text)+'</strong>';
      const anchor=document.createComment('照影');
      enlarged={card,anchor,title,button,scroll:host.scrollTop,inner:sel('.page-inside')?.scrollTop};
      const guide=document.createElement('div');guide.className='mirror-guide';
      guide.textContent='拖动旋转 · 滚轮缩放 · 点击空白或按 Esc 退出照影';
      enlarged.guide=guide;card.replaceWith(anchor);card.append(title,guide);
      host.hidden=host.inert=true;dialog.classList.add('observing');dialog.appendChild(card);
      closeButton.setAttribute('aria-label','收起照影');
      viewport.querySelector('canvas')?.focus({preventScroll:true});
    }
    function shrink(focus=true){
      if(!enlarged)return;
      const {card,anchor,title,button,scroll,inner}=enlarged;
      enlarged.guide.remove();enlarged=null;title.remove();anchor.replaceWith(card);
      dialog.classList.remove('observing');host.hidden=host.inert=false;
      closeButton.setAttribute('aria-label','合上卷册');
      host.scrollTop=scroll;
      if(inner)sel('.page-inside').scrollTop=inner;
      if(focus)button.focus({preventScroll:true});
    }
    function clear(){
      shrink(false);window.BaiyuEstate.stop();
      generation++;clearTimeout(petalTimer);
      ready=false;glass.hide();back=null;
    }
    function close(){
      clear();beforeClose=null;returnToSpeech=null;view='';
      if(dialog.open)dialog.close();
      opts.sceneHold(false);actions.focus();
    }
    function dismiss(){
      if(enlarged){shrink();return;}
      if(beforeClose){beforeClose();return;}
      if(back){back();return;}
      close();
    }
    function open(mode,html,style='paper-dialog',keep=false){
      opts.sceneHold(true);
      const previous=keep?sel('.page-inside')?.scrollTop:0;
      const oldPose=keep?sel('[data-studio]')?.dataset.studio:null;
      const focused=keep?document.activeElement?.dataset?.act:null;
      clear();view=mode;beforeClose=null;
      if(!dialog.open)actions.suspend();
      dialog.className='immortal '+style;
      host.innerHTML=html;
      if(!dialog.open)dialog.showModal();
      dialog.scrollTop=host.scrollTop=0;
      const inside=sel('.page-inside'),viewport=sel('[data-studio]');
      if(inside)inside.scrollTop=previous||0;
      if(mode==='panel'&&page===5)window.BaiyuEstate.watch(host,practice);
      if(viewport){
        const pose=oldPose&&sel('[data-act="pose '+oldPose+'"]')?oldPose:viewport.dataset.studio;
        const subject=viewport.hasAttribute('data-guest')?guest:mode==='panel'&&page===2?data.blade:m.blade;
        glass.show(viewport,pose,subject,m.level);
        const card=viewport.closest('.dressing');
        if(card)card.insertAdjacentHTML('beforeend','<button class="inspect" type="button" title="放大照影" aria-label="放大照影" data-act="inspect">'+
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4h6M4 4l5.5 5.5M14 20h6v-6m0 6-5.5-5.5M15 4h5v5M9 20H4v-5"/></svg></button>');
        updatePose(pose);
      }
      const active=focused&&[...host.querySelectorAll('button[data-act]')].find(el=>el.dataset.act===focused&&!el.disabled);
      const choice=active||sel('[data-act="create"]')||sel('.pages .chosen')||sel('.speaker-words button')||
        sel('.visitor-nav .chosen')||sel('button:not(:disabled)')||document.getElementById('close-journal');
      choice.focus({preventScroll:true});
    }
    function updatePose(pose){
      for(const b of dialog.querySelectorAll('.pose-tools button')){
        const selected=b.dataset.act==='pose '+pose;
        b.classList.toggle('chosen',selected);b.setAttribute('aria-pressed',String(selected));
      }
      const stage=dialog.querySelector('[data-studio]');if(stage)stage.dataset.studio=pose;
    }
    function panel(index=0,keep=false){
      if(!m.playing||!m.created)return;
      if(!keep&&index===2){data.blade=m.blade;data.bag=0;}
      if(!keep&&index===4){data.section=0;data.city=m.city;}
      if(!keep&&index===5)data.court=0;
      page=index;open('panel',leaves.panel(index,data),'paper-book',keep);
    }
    function refresh(note=''){panel(page,true);if(note)notice(note);}
    function section(n,c=m.city){data.section=n;data.city=c;panel(4,true);}
    function fate(){
      root=m.root;
      open('fate',leaves.fate(root),'paper-fate');play('breath');
      beforeClose=()=>{close();actions.cancelCreation();};
    }
    function archive(){
      if(m.playing&&m.created){section(3);return;}
      open('archive',lead('问道卷　·　存档','三生道途')+leaves.archive()+bar([btn('back','返回立命','thin')]));
      back=fate;
    }
    function choice(title,info,accept,ret=archive){
      open('confirm',lead('落笔之前',title,info)+bar([btn('back','暂不更改','thin'),btn('agree','确认','seal-btn')]));
      next=accept;back=ret;
    }
    function restore(raw){
      if(!practice.restore(raw)){notice('存档不可用，当前卷未改变。');return;}
      loaded();
    }
    function loaded(){
      close();actions.restore();
      if(m.created)actions.start(true);else fate();
    }
    function toJSON(){
      practice.save(true);
      return JSON.stringify(practice.snapshot(),null,2);
    }
    function exportData(){
      const raw=toJSON();
      open('export',lead('云笈　·　第'+num[practice.active+1]+'卷','导出存档','下载文件，或复制下方文本留作备份。')+
        '<textarea data-json readonly spellcheck="false" aria-label="存档内容">'+esc(raw)+'</textarea>'+
        bar([btn('download','下载 JSON','seal-btn'),btn('select-text','全选文本','thin'),btn('back','返回','thin')])+
        '<p data-notice role="status"></p>');
      pending=raw;back=archive;
    }
    function download(){
      const url=URL.createObjectURL(new Blob([pending],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;
      a.download='白玉京-'+m.name+'-'+m.title+'-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.json';
      host.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
    }
    function importData(){
      open('import',lead('云笈　·　载入','导入存档','选择白玉京的 JSON 文件，或粘贴完整的存档文本。确认前不会改动当前卷。')+
        '<input type="file" data-json-file accept=".json,application/json" hidden>'+
        '<textarea data-json spellcheck="false" aria-label="粘贴存档文本" placeholder="在此粘贴存档文本"></textarea>'+
        bar([btn('browse','选取文件','thin'),btn('read','预览进度','seal-btn'),btn('back','返回','thin')])+
        '<p data-notice role="status"></p>');
      const file=sel('[data-json-file]');back=archive;
      file.onchange=async()=>{
        const id=generation,chosen=file.files?.[0];if(!chosen)return;
        let raw='';try{if(chosen.size<=131072)raw=await chosen.text();}catch(_){}
        if(generation!==id||view!=='import')return;
        sel('[data-json]').value=raw;preview(raw);
      };
    }
    function preview(text){
      const raw=text.trim(),v=practice.preview(raw);
      if(!v)return notice('这份存档格式不完整或版本不支持，当前卷未改变。');
      choice('载入第'+num[practice.active+1]+'卷',stampInfo(v.row)+'，道行 '+Math.floor(v.row.points)+'，灵石 '+v.row.stones+
        '。确认后会替换当前卷，其他两卷不受影响。',()=>restore(raw),importData);
    }
    function result(r){
      if(!r)return;
      open('received',lead('玉京　·　因缘已记',r.title,r.body)+'<p class="gift">'+r.reward+'</p>'+
        bar([btn('close','收下','seal-btn'),btn('page 0','查看道途','thin')]));
      play('gather');
    }
    const biographies=[
      ['守桥千载','她把剑横在桥头时，剑脊才一指宽。后来过桥的人多了，天门下便多了一座玉阶。','青玉剑 · 金翎冠','引气入体　·　三雷切磋'],
      ['一袖星河','山中起雾的夜里，老人在雪地转动浑仪。北边亮起的第一颗星，照见了一个迷路的孩子。','二十八宿仪 · 素玉簪','问星寻宝　·　参悟星河录'],
      ['借日为火','丹师总在日出前收炉。有人问他在等什么，他指了指炉沿那滴迟迟未落的露水。','双耳青铜炉 · 赤霞冠','开炉炼丹　·　灵材换石'],
      ['独钓沧海','每逢落潮，他都要把竹竿探到很深的地方。偶尔风平浪静，竿梢会随着海底的钟声轻轻一颤。','乌竹竿 · 旧蓑笠 · 听潮珠','听澜旧事　·　莲池因缘'],
      ['花落成音','她在花下留了半阕清音。来年春日，小径上的第一瓣花落下，恰巧接住那一拍。','七弦琴 · 梅花步摇','落花四叩　·　抚平心魔']
    ];
    function painting(portrait,i){
      portrait.style.backgroundImage='url("'+(i===3?window.SeaHermitArt:window.BaiyuPortraits)+'")';
      portrait.style.backgroundSize=i===3?'cover':'500% auto';
      portrait.style.backgroundPosition=(i===3?50:i*25)+'% top';
    }
    function speak(mode,i,html){
      guest=speakerId=i;
      const p=story.people[i],motion=!quality.software;
      open(mode,'<div class="immortal-voice"><div class="speaker" role="group" aria-label="'+p[0]+'">'+
        (motion?'<div data-studio="guest" data-guest class="studio-host"></div>':'')+
        btn('enlarge','观照身形','thin admire')+'</div><div class="speaker-words">'+html+'</div></div>','paper-dialog paper-speaker');
      if(!motion)painting(sel('.speaker'),i);
      // Reopen the exact text. Replaying story.answer here would pay out a
      // second reward or repeat a transaction when the viewer is closed.
      returnToSpeech=prior=>{speak(mode,i,html);back=prior;};
    }
    function folio(i,restore=null,pose='guest'){
      guest=i;
      const p=story.people[i],a=biographies[i];
      const controls=['guest','likeness','figure'].map((k,j)=>btn('pose '+k,['近观','眉目','全身'][j],pose===k?'chosen':'')).join('');
      const navigation=story.people.map((v,j)=>btn('guest '+j,v[0].slice(0,2),i===j?'chosen':'thin')).join('');
      open('album','<div class="visitors"><aside class="dressing"><div class="studio-host" data-guest data-studio="'+pose+'"></div>'+
        '<span class="stage-hint">拖动转身　·　<span class="wheel-zoom">滚轮</span><span class="finger-zoom">双指</span>缩放</span>'+
        '<div class="pose-tools">'+controls+'</div></aside><div class="visitor-text">'+
        lead('五城仙谱　·　'+p[1],p[0])+'<div class="visitor-nav" aria-label="仙灵">'+navigation+'</div>'+
        crest(a[0])+'<p>'+a[1]+'</p><small>'+a[2]+'</small><p class="gift">'+a[3]+'</p>'+
        bar(restore?[btn('back',speakerId===i?'继续交谈':'回到'+story.people[speakerId][0]+'身边','seal-btn')]:[btn('npc '+i,'前往寻访','seal-btn'),btn('back','返回问道卷','thin')])+
        '</div></div>','paper-album');
      back=restore;
      if(!restore)beforeClose=()=>section(0,data.city);
    }
    function relationBar(i){
      const a=story.relation(i);
      return '<div class="bond-line"><span>'+a.rank+'</span><div class="bond-gauge" role="meter" aria-label="情谊" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+a.points+'"><i style="width:'+a.points+'%"></i></div><small>'+a.points+' / 100</small></div>';
    }
    function bond(i,note=''){
      const a=story.relation(i),h=window.BaiyuDao.herbs[i],pill=window.BaiyuDao.recipes[a.prime];
      speak('friend',i,lead(story.people[i][0]+'　·　情谊',a.title)+relationBar(i)+
        '<div class="vow"><p>'+(a.step<3?'第'+num[a.step+1]+'约　':'')+a.goal+'</p>'+
        (a.step<3?btn('promise '+i+' '+a.step,a.ready?'交付委托':'待践约','seal-btn',!a.ready):'')+'</div>'+
        '<p class="bond-story">'+(a.points>=80?a.vow+'<br><strong>'+a.token+' · '+a.bonus+' · 终雷助阵</strong>':a.points>=40?a.tale:'情谊至四十，听他讲起七日沉海的旧事。至八十，得「'+a.token+'」，'+a.bonus+'。')+'</p>'+
        (note?'<div class="gift" role="status">'+esc(note)+'</div>':'')+
        (a.points<100?'<div class="offer">'+btn('gift '+i,'赠'+h.name+' ×1　+9','thin',!b.plants[i])+
          btn('pill '+i+' '+a.prime,pill?'赠'+(a.prime===6?'极品':'上品')+pill.name+' ×1　+22':'暂无上品丹药','thin',!pill)+
          btn('share '+i,'共修三息　+6','thin',m.full||m.complete||!m.initiated)+'</div>':'')+
        bar([btn('back','再问','thin'),btn('atlas 4','沉海录','thin'),btn('close','辞别','thin')]));
      back=()=>npc(i);
    }
    function npc(i,first=false){
      const p=story.people[i];
      const hint=i===0&&story.hasTask(9)?'钟里的旧影，原来是你。来传功阁，我有一卷剑典相赠。':p[first?2:3];
      const a=story.relation(i);
      speak('npc',i,lead(p[1],p[0],hint)+relationBar(i)+
        (first&&i===0?'<p class="gift">得《太虚吐纳诀》 · 已作主修</p>':'')+
        '<div class="answer-list">'+story.choices(i).map((t,j)=>btn('reply '+i+' '+j,'<i>'+num[j+1]+'</i>'+t+'<span>↗</span>')).join('')+'</div>'+
        bar([btn('bond '+i,(a.ready?'赴约':'结缘')+' · '+a.rank,'thin'),btn('duel '+i,'问剑 · '+a.boss,'seal-btn',!m.canRide),btn('close','辞别','thin')]));
    }
    function reply(i,n){
      const a=story.answer(i,n),p=story.people[i];
      const targets={sit:['sit','就地打坐'],storm:['storm','前往试剑'],journey:['page 0','看道途'],kiln:['kiln 3','入丹炉'],
        box:['star','循星寻宝'],music:['music','开始试音'],pond:['echo 1','去莲池'],heal:['close','谢过琴仙']};
      const w=targets[a.action];
      speak('reply',i,lead(p[1],p[0],a.body)+bar([w?btn(w[0],w[1],'seal-btn'):'',btn('back','再问','thin'),btn('close','辞别','thin')]));
      back=()=>npc(i);if(a.action==='heal')play('flowers');
    }
    function echo(i){
      const q=story.echoes[i];
      if(m.events[i]){
        open('recall',lead('奇遇　·　旧梦',q[1],q[2])+'<p class="gift">那一晚，你曾选择「'+q[m.events[i]+2]+'」。</p>'+bar([btn('close','合卷','seal-btn')]));
        return;
      }
      open('echo',lead('奇遇　·　'+q[0],q[1],q[2])+'<div class="answer-list">'+q.slice(3).map((word,j)=>
        btn('karma '+i+' '+j,'<i>'+num[j+1]+'</i>'+word+'<span>↗</span>')).join('')+'</div><p>三念之中，只留一念。离开后仍可回来。</p>');
    }
    function memory(){
      open('music',lead('瑶台　·　花间琴仙','落花四叩','记住依次亮起的四瓣花。花光收尽后，按原顺序轻叩。')+
        '<div class="petals">'+['梅','兰','杏','桃'].map((n,i)=>btn('petal '+i,'<svg viewBox="0 0 32 32"><use href="#bloom"/></svg>'+n)).join('')+
        '</div><p data-notice role="status"></p>'+bar([btn('music','再看一遍','thin'),btn('back','返回','thin')]));
      back=()=>npc(4);measure=0;petals=[];let last=-1;
      for(let i=0;i<4;i++){const n=(last+1+Math.floor(practice.rng()*3))%4;last=n;petals.push(n);}
      const items=sel('.petals').children;let step=0;
      function show(){
        for(const b of items)b.classList.remove('chosen');
        if(step===8){ready=true;notice('该你了 · 0 / 4');return;}
        if(!(step%2)){
          items[petals[step/2]].classList.add('chosen');play('breath');notice('第'+num[step/2+1]+'拍');
        }
        step++;petalTimer=setTimeout(show,step%2?700:245);
      }
      petalTimer=setTimeout(show,360);
    }
    function petal(i){
      if(!ready)return;
      if(i!==petals[measure]){ready=false;notice('花信错了一拍。点「再看一遍」即可重试。');return;}
      play('gather');measure++;
      notice('合拍 · '+measure+' / 4');
      if(measure===4)result({title:'落花有声',body:story.harmony(),reward:'瑶台 · 花间琴仙'});
    }
    function chooseRace(){
      if(!m.canRide)return toast('先向剑灵问道，完成引气入体后即可逐风。');
      open('routes',leaves.chooseRace(),'paper-dialog paper-race');
    }
    function pauseRace(){
      const r=race.state;if(!r.active||r.finished||r.pause)return;
      r.pause=true;actions.clearRaceKeys();
      open('break',lead('云海流光　·　'+race.routes[r.index][0],'暂歇云端','已过 '+r.hits+' 环，余时 '+r.time.toFixed(1)+' 秒。')+
        bar([btn('resume','继续逐风','seal-btn'),btn('leave','退出试炼','thin')]));
      beforeClose=resumeRace;
    }
    function resumeRace(){close();race.state.pause=false;actions.clearRaceKeys();}
    function stopRace(){close();race.leave();actions.focus();}
    function raceResult(){
      const r=race.state;
      open('finish',lead('逐风　·　'+race.routes[r.index][0],r.rank?'剑评 · '+ranks[r.rank]:'风起未竟',r.loot)+
        '<div class="couplet"><span>过环 '+r.hits+' / '+race.routes[r.index][2]+'　连击 '+r.best+'</span><span>斩晶 '+r.cut+'　得分 '+r.points+'</span></div>'+
        bar([btn('leave','继续御剑','seal-btn'),btn('run '+r.index,'再试一次','thin'),btn('routes','另择航线','thin')]));
      beforeClose=stopRace;
    }
    const run=fn=>{close();fn();};
    function dispatch(code){
      const [k,str,part]=code.split(' '),i=Number(str),n=Number(part);
      switch(k){
        case 'close':close();break;
        case 'inspect':inspect();break;
        case 'back':dismiss();break;
        case 'pose':glass.view(str,view==='album'?guest:view==='panel'&&page===2?data.blade:m.blade,m.level);updatePose(str);break;
        case 'enlarge':{
          const restore=returnToSpeech,prior=back;
          folio(guest,()=>restore(prior));break;
        }
        case 'folio':folio(i);break;
        case 'guest':folio(i,back,sel('[data-studio]').dataset.studio);break;
        case 'root':
          root=i;
          for(const el of host.querySelectorAll('.root-set button'))el.classList.toggle('chosen',el.dataset.act==='root '+i);
          notice('已选 '+roots[i][0]+' · '+roots[i][1]);break;
        case 'roll':
          if(practice.roll()){
            root=m.root;open('fate',leaves.fate(root,sel('[data-name]').value),'paper-fate',true);
            beforeClose=()=>{close();actions.cancelCreation();};
            play('gather');
          }break;
        case 'create':{
          const word=sel('[data-name]').value.trim()||'归云';
          if(!practice.create(root,word)){notice('道号请用一至八个汉字、字母或数字。');return;}
          run(()=>actions.start(false));break;
        }
        case 'page':panel(i);break;
        case 'bag':data.bag=i;data.blade=m.blade;panel(2,true);break;
        case 'blade-view':data.blade=i;refresh();break;
        case 'estate':{
          const note=window.BaiyuEstate.act(practice,data,str,n);refresh(note);
          if(str==='tab')sel('.page-inside').scrollTop=0;
          if(note)play('gather');break;
        }
        case 'bond':bond(i);break;
        case 'gift':case 'pill':case 'promise':{
          const note=story.befriend(i,k,n);bond(i,note);if(note.includes('情谊 +'))play('seal');break;
        }
        case 'share':run(()=>actions.share(i));break;
        case 'duel':run(()=>actions.challenge(i));break;
        case 'equip':
          if(practice.equip(str,n)){
            if(str==='blade')data.blade=n;
            refresh(n<0?'已卸下':'已装配 · 增益生效');play(str==='blade'?'sword':'breath');
          }break;
        case 'drink':
          if(path.shop.drink(i)){path.stamp();refresh(window.BaiyuDao.recipes[i].name+'已服下'+(path.shop.gain?' · 道行 +'+Math.ceil(path.shop.gain):''));play('gather');}
          break;
        case 'atlas':section(i,data.city);break;
        case 'map':section(1,i);break;
        case 'archive':archive();break;
        case 'slot':if(practice.select(i))loaded();break;
        case 'import':importData();break;
        case 'export':exportData();break;
        case 'download':download();break;
        case 'select-text':sel('[data-json]').select();notice('已全选，按 Ctrl + C 复制。');break;
        case 'browse':sel('[data-json-file]').click();break;
        case 'read':preview(sel('[data-json]').value);break;
        case 'reset':case 'cycle':
          choice(k==='cycle'?'轮回重修':'重置道途','这会替换当前第'+num[practice.active+1]+'卷的修为和物品。'+
            (k==='cycle'?'前世碑文与部分先天气运将保留。':'此操作不可撤销。')+'请先导出存档。',
            ()=>{if(practice.reset(k==='cycle'))loaded();});break;
        case 'agree':if(next){const fn=next;next=null;fn();}break;
        case 'reply':reply(i,n);break;
        case 'karma':result(story.choose(i,n));break;
        case 'music':memory();break;
        case 'petal':petal(i);break;
        case 'race':run(chooseRace);break;
        case 'run':close();if(race.state.active)race.leave();actions.runRace(i);break;
        case 'resume':resumeRace();break;
        case 'leave':stopRace();break;
        case 'routes':stopRace();chooseRace();break;
        case 'follow':run(actions.follow);break;
        case 'plant':run(()=>path.seek(i));break;
        case 'kiln':run(()=>path.openKiln(i));break;
        case 'storm':run(()=>path.openStorm());break;
        case 'sit':case 'city':case 'tower':case 'cache':case 'npc':case 'echo':case 'star':
          run(()=>actions.route(k,i,n));break;
      }
    }
    dialog.addEventListener('click',e=>{
      const node=e.target.closest('[data-act]');
      if(node&&!node.disabled)dispatch(node.dataset.act);
    });
    host.addEventListener('keydown',e=>{
      if(view==='fate'&&e.target.matches('input')&&e.key==='Enter'&&!e.isComposing){e.preventDefault();dispatch('create');}
    });
    closeButton.onclick=dismiss;
    dialog.oncancel=e=>{e.preventDefault();dismiss();};
    dialog.addEventListener('click',e=>{
      if(enlarged){
        if(e.target.closest('button,[data-act]'))return;
        if(e.target.tagName==='CANVAS'){glass.blank(e.clientX,e.clientY,()=>shrink());return;}
        shrink();return;
      }
      if(e.target!==dialog)return;
      const rect=dialog.getBoundingClientRect();
      if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dismiss();
    });
    dialog.addEventListener('close',()=>{if(!dialog.open){clear();opts.sceneHold(false);}});
    return {warm:glass.warm,panel,section,fate,close,dismiss,npc,result,echo,chooseRace,raceResult,pauseRace,resumeRace,
      get view(){return view;},get opened(){return dialog.open;}};
  };
})();
