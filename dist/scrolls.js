/* 仙途卷 · Declarative views. Save data is validated and all user-supplied
   strings are escaped before insertion. One event delegate handles the book. */
(function(){
  'use strict';
  const {roots,books,blades,relics,cities,realms,parts,changes,ranks,num,count,has}=window.BaiyuChronicle;
  const {herbs,recipes}=window.BaiyuDao;
  const paths=[
    'M14 2 3 14l11 12 11-12ZM14 7l-5 7 5 7 5-7ZM2 14h7m10 0h7',
    'M2 5q6-2 12 2 6-4 12-2v18q-6-2-12 2-6-4-12-2V5Zm12 2v18M5 10l6 1m-6 4 6 1m6-5 6-1m-6 6 6-1',
    'M9 17 21 4l5-2-2 6-13 12M6 13q3 7 10 10M9 19l-6 6m-1-2 3 3m7-11L24 4M4 6h6M7 3v6',
    'M12 5Q14 0 16 5M8 6h12l4 4H4ZM7 11c1 4-5 4-3 9 2 5 18 5 20 0 2-5-4-5-3-9M8 23l-2 3m14-3 2 3M14 12l-4 5 4 4 4-4Z',
    'M2 22q7-3 12 1 5-4 12-1M9 19v-6H6q5-2 8-7 3 5 8 7h-3v6m-5-6v5M14 2v4M2 15l3 2h18l3-2',
    'M2 23h24M6 23v-8m16 8v-8M4 15h20l-2-4H6ZM2 10q7 0 12-7 5 7 12 7M4 10h20M14 1v4M11 23v-6h6v6M1 25h26'
  ];
  const glyph=i=>'<svg viewBox="0 0 28 28" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
  const tabs=['道途','功法','剑匣与储物','丹炉','问道与图录','洞府'];
  const esc=str=>String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const btn=(code,word,cls='',off=false)=>'<button type="button" class="'+cls+'" data-act="'+code+'"'+(off?' disabled':'')+'>'+word+'</button>';
  const bar=items=>'<div class="paper-actions">'+items.join('')+'</div>';
  const crest=(name,meta='')=>'<div class="sheet-head"><h3>'+name+'</h3><span>'+meta+'</span></div>';
  const lead=(sub,title,txt='')=>'<div class="leaf-label"><i></i>'+sub+'</div><h2 class="scroll-label">'+title+'</h2>'+(txt?'<p>'+txt+'</p>':'');
  const fmt=n=>+n.toFixed(2);
  const returning=m=>!m.created&&(m.level||m.part||m.points||m.seals||m.bag.harvests);
  const stampInfo=m=>m.created||returning(m)?(m.created?esc(m.name):'旧卷')+' · '+realms[m.level]+(m.level===6?'':parts[m.part]):'待立命';
  const stats=(field,what)=>'<span><small>'+field+'</small><strong>'+what+'</strong></span>';
  const line=(title,body,buttons='',cl='')=>'<div class="scroll-line '+cl+'"><div><strong>'+title+'</strong><p>'+body+'</p></div>'+buttons+'</div>';
  const row=(caption,arr)=>'<div class="choice-line"><span>'+caption+'</span>'+arr.join('')+'</div>';
  const tint=(hex)=>'#'+hex.toString(16).padStart(6,'0');
  const views={face:'眉目',body:'衣冠',ride:'御剑',sit:'入定',blade:'剑身'};
  function mirror(pose,list){
    return '<aside class="dressing"><div class="studio-host" data-studio="'+pose+'"></div>'+
      '<span class="stage-hint">拖动转身　·　<span class="wheel-zoom">滚轮</span><span class="finger-zoom">双指</span>缩放</span>'+
      '<div class="pose-tools">'+list.map(k=>btn('pose '+k,views[k],pose===k?'chosen':'')).join('')+'</div></aside>';
  }
  window.createImmortalScrolls=function(practice,story,path,race){
    const m=practice.state,b=m.bag,shop=path.shop;
    const name=()=>esc(m.name);
    const slot=(i)=>practice.slot(i);
    function slots(){
      return '<div class="slots">'+[0,1,2].map(i=>{
        const q=slot(i);
        return btn('slot '+i,'<span>第'+num[i+1]+'卷'+(i===practice.active?' · 当前':'')+'</span><small>'+
          (q?stampInfo(q):'空卷')+'</small>',i===practice.active?'chosen':'',i===practice.active);
      }).join('')+'</div>';
    }
    function fate(root,word=m.name){
      return '<div class="birth">'+mirror('face',['face','body','ride'])+
        '<div class="birth-text">'+lead('卷'+num[practice.active+1]+'　·　月下立命',m.cycle?'再入轮回':returning(m)?'续写旧卷':'初入白玉京')+
        '<div class="fate-top"><label>道号<input maxlength="8" autocomplete="off" spellcheck="false" data-name value="'+esc(word)+'"></label>'+
        '<span>先天气运 <b>'+(m.luck+m.inherit)+'</b></span>'+btn('roll','重投　'+m.rolls+' / 3','thin',m.rolls<=0)+'</div>'+
        '<div class="root-set" role="group" aria-label="择一灵根">'+roots.map((q,i)=>btn('root '+i,glyph([2,0,4][i])+
          '<span><strong>'+q[0]+'</strong><small>'+q[2]+'</small></span><i></i>',root===i?'chosen':'')).join('')+'</div>'+
        '<div class="fate-base">'+btn('create','立命入京　→','seal-btn')+btn('archive','存档 · 第'+num[practice.active+1]+'卷','thin')+'</div>'+
        '<p data-notice class="inline-note" role="status">'+(m.cycle?'第 '+(m.cycle+1)+' 世 · 继承气运 '+m.inherit+' 与旧世碑文。':returning(m)?'已保留'+m.title+'与原有行囊，选定灵根即可续修。':m.saved?'可直接选择灵根，或重投天命。':'存档暂不可用，离开前请导出进度。')+'</p></div></div>';
    }
    function journey(){
      const s=m.stats,plan=story.quest();
      const progress=Array.from({length:7},(_,i)=>{
        const n=i===6?1:4;
        return '<div class="phase '+(m.level===i?'present':m.level>i?'past':'')+'" title="'+changes[i]+'"><strong>'+realms[i]+'</strong><div>'+
          Array.from({length:n},(_,j)=>'<i class="'+(i*4+j<m.stage?'filled':'')+'" aria-label="'+(parts[j]||'')+'"></i>').join('')+'</div></div>';
      }).join('');
      const shield=s.shield+(b.foundation?m.level===0?2:1:0);
      return '<div class="bio">'+mirror('body',['face','body','sit','ride'])+
        '<div class="details">'+crest(name()+'　'+m.title,'第 '+m.stage+' / 25 阶　·　'+roots[m.root][0]+' · '+s.school)+
        '<div class="phases">'+progress+'</div>'+
        '<div class="skill-line"><strong>'+(m.complete?'太虚圆满':'道行　'+Math.floor(m.points)+' / '+m.limit)+'</strong>'+
        '<span>'+cities[m.city][0]+' · '+practice.vein()+'</span></div>'+
        '<div class="power"><i style="width:'+(m.energy*100)+'%"></i></div>'+
        '<div class="stat-belt">'+stats('神识',s.sense)+stats('体魄',s.body)+stats('气运',s.luck)+stats('道心',s.mind)+stats('灵石',m.stones)+stats('护盾',shield)+'</div>'+
        '<p class="impact">寻宝 '+Math.round(s.reveal)+' 米　·　剑速 '+fmt(s.speed)+'×　·　聚气 '+fmt(s.gain)+'×　·　每息 '+fmt(s.period)+' 秒</p>'+
        (m.wound>0?'<p class="warn">心脉有伤 · 尚需打坐 '+Math.ceil(m.wound/(1+.83*practice.weight(4)))+' 秒，或服凝神丹。</p>':'')+
        (m.demon?'<p class="warn">心魔已现 · 出剑消解或去瑶台听琴。</p>':'')+
        line('已悟 · '+(m.initiated&&!m.level?'引气入体 · 御剑乘风':changes[m.level]),m.complete?'碑文与一部分气运会随你进入下一世。':'下一境 · '+m.next+'　'+changes[m.level+1])+
        line(m.complete?'重问九霄':num[m.thunder]+'雷破境 · '+(practice.gate()?'准备中':'可迎劫'),
          m.complete?'已得仙尊法相。':practice.gate()||'心灯三盏　灵盾 '+shield+' 层　避雷丹 '+b.elixirs[5]+' 颗',
          btn('storm',m.complete?'再迎雷':'问心台','thin',!m.initiated))+
        bar([btn('follow',plan[0],'seal-btn'),btn('race','逐风试炼','thin',!m.canRide),btn('archive','存档','thin')])+
        '</div></div>';
    }
    function library(){
      const slot=(k)=>m[k]===-1?'虚位':books[m[k]][0];
      return crest('典籍阁','已得 '+count(m.books)+' / '+books.length)+
        '<div class="couplet"><span>主修　'+slot('main')+'</span><span>辅修　'+slot('aux')+'</span></div>'+
        '<p>辅修的数值增益减半。道心使功法增益至 '+Math.round(100*m.stats.favor)+'%，当前每息 '+fmt(m.stats.period)+' 秒。</p>'+
        '<div class="shelf">'+books.map((q,i)=>{
          const unlocked=has(m.books,i);
          const equip=k=>btn('equip '+k+' '+(m[k]===i?-1:i),m[k]===i?'卸下':k==='main'?'主修':'辅修',m[k]===i?'chosen':'');
          return line('<i class="grade grade-'+q[1]+'">'+q[1]+'</i>'+q[0],q[2]+(unlocked?'':'<br>'+q[3]),
            unlocked?bar([equip('main'),equip('aux')]):'<small>待寻</small>',unlocked?'':'unknown');
        }).join('')+'</div>';
    }
    function luggage(blade,part){
      let content='';
      if(part===0)content='<div class="bio armory">'+mirror('blade',['blade','ride'])+'<div class="details">'+
        crest('本命 · '+blades[m.blade][0], '剑心 '+m.polish+'/5 · 本剑精炼 '+m.edge[m.blade]+'/10')+
        blades.map((q,i)=>line('<span class="jade-dot" style="color:'+tint(q[3])+'">◆</span>'+q[0],
          q[1]+(has(m.blades,i)?'':'<br>'+q[2]),
          bar([btn('blade-view '+i,'照影',blade===i?'chosen':''),has(m.blades,i)?btn('equip blade '+i,m.blade===i?'本命':'换剑','thin',m.blade===i):'']),blade===i?'looking':'')).join('')+'</div></div>';
      if(part===1)content=crest('随身一宝',m.relic<0?'尚未佩戴':relics[m.relic][0])+
        relics.map((q,i)=>line(q[0],q[1]+'　'+q[2],has(m.relics,i)?
          btn('equip relic '+(m.relic===i?-1:i),m.relic===i?'卸下':'佩戴',m.relic===i?'chosen':'thin'):'<small>待寻</small>')).join('');
      if(part===2)content=crest('灵材与丹药','星辉石 '+m.stars+'　残谱 '+m.notes+'　灵石 '+m.stones)+
        '<div class="pouch">'+herbs.map((q,i)=>btn('plant '+i,q.name+' ×'+b.plants[i]+'<small>寻药 · '+q.city+'</small>')).join('')+'</div>'+
        '<div class="shelf">'+recipes.map((q,i)=>line(q.name+' ×'+b.elixirs[i]+(b.prime[i]?' · '+(i===6?'极品':'上品')+' ×'+b.prime[i]:''),q.effect,
          btn('drink '+i,shop.reason(i)||'服用','thin',!!shop.reason(i)))).join('')+'</div>';
      return row('储物袋',['飞剑','法宝','灵材与丹药'].map((n,i)=>btn('bag '+i,n,part===i?'chosen':'')))+content;
    }
    function furnace(){
      return crest('赤霄丹炉','已成 '+b.brews+' 炉　·　额外出丹 '+Math.round(m.stats.extra*100)+'%')+
        '<p>选好丹方后，沿药引去采药。按住空格添火，松开降温。手动精控可得双丹，也可交给丹炉自行运转。</p>'+
        '<div class="shelf recipes">'+recipes.map((q,i)=>'<article style="--glaze:'+q.tint+'"><h4>'+glyph(3)+q.name+'<small>持有 '+b.elixirs[i]+'</small></h4>'+
          '<p>'+q.effect+'</p>'+(shop.locked(i)?'<p class="warn">'+shop.locked(i)+'</p>':'')+'<div>'+q.cost.map(j=>herbs[j].name+' ×'+b.plants[j]).join('　')+'</div>'+
          btn('kiln '+i,shop.canMake(i)?'开炉掌火':'查看丹方 · 寻药',shop.canMake(i)?'seal-btn':'thin')+'</article>').join('')+'</div>';
    }
    function atlas(section,city){
      const main=story.quest(),titles=['历练','十二楼','奇遇志','存档','沉海录'];
      const nav=row('问道卷',titles.map((t,i)=>btn('atlas '+i,t,i===section?'chosen':'')));
      let html='';
      if(section===0){
        html=crest(main[0],'五城灵印 '+count(m.seals)+' / 5')+line('眼下之事',main[1],btn('follow','循迹','seal-btn'))+
          '<div class="marks">'+cities.map((c,i)=>btn('city '+i,c[0]+(has(m.seals,i)?' · 印':'')+'<small>'+c[2]+'</small>',has(m.seals,i)?'chosen':'')).join('')+'</div>'+
          line('五城问道','在城中与仙灵交谈，或到十二楼参悟碑文。每枚灵印可使聚气加快 6%。',
            bar([btn('folio '+m.city,'五城仙谱','thin'),btn('atlas 1','十二楼图录','thin')]))+
          '<div class="shelf">'+story.people.map((p,i)=>line(p[0]+' · '+story.relation(i).rank+' '+m.bonds[i]+'/100',
            [m.duel?'三雷切磋已成':'叩问守阙 · 三雷切磋',has(m.books,2)?'已悟星河录':'观星寻宝 · 以石求经',
             '五炼剑心 · '+m.polish+' / 5',story.hasTask(2)?'听潮珠已得':story.hasTask(1)?'到白玉京莲池戏水，再问散人':'海底旧事 · 寻访莲灯',
             story.hasTask(4)?'已与琴仙合拍':'花瓣试音 · 记忆四拍'][i],
             btn('npc '+i,p[1].split(' · ')[0]+'寻访','thin'))).join('')+'</div>'+
          line('御剑逐风','最佳　'+race.routes.map((q,i)=>q[0]+' · '+ranks[m.best[i]]).join('　'),btn('race','试炼','thin',!m.initiated));
      }
      if(section===1){
        const a=cities[city];
        html=crest('五城道藏',count(m.tablets)+' 碑　'+count(m.boxes)+' 匣　·　'+(count(m.tablets)+count(m.boxes))+' / 36')+
          '<div class="marks">'+cities.map((c,i)=>{
            const v=story.area(i);
            return btn('map '+i,c[0]+'<small>'+v.n+' / '+v.total+'</small>',i===city?'chosen':'');
          }).join('')+'</div>'+
          line(a[1]+'　'+a[2],a[3]+'　·　全收集得'+['玄玉鉴','太白霜华','扶桑炎阳','听潮珠','紫微星陨'][city],
            btn('city '+city,'入城','thin'))+
          story.lore.map((l,i)=>{
            if(l[1]!==city)return '';
            const known=story.done(i,0),archived=has(m.archive,i);
            const suggestions=[1,2].map(k=>btn('cache '+i+' '+k,story.done(i,k)?'已取灵匣':l[3+k]+'　↗','thin',story.done(i,k)));
            return '<article class="pagoda">'+crest(l[0],story.progress(i)+' / 3')+
              '<p>'+(archived?(known?'':'前世拓本 · ')+l[3]:'楼前有一方剑碑，按 F 参悟后可读碑文。')+'</p>'+
              bar([btn('tower '+i,known?'重访楼前':'寻访剑碑','seal-btn'),...suggestions])+'</article>';
          }).join('')+'<p>元婴之前，十二楼缩地需回息 10 秒。寻匣时御剑循光，途中可随时接管。</p>';
      }
      if(section===2)html=crest('镜中因果','已遇 '+m.events.filter(Boolean).length+' / 4　·　斩灵 '+m.kills+' 次')+
        story.echoes.map((e,i)=>line(m.events[i]?e[1]:'未解 · '+num[i+1],m.events[i]?
          '那一日，你选择了「'+e[m.events[i]+2]+'」。':['西山高处传来细微的钟鸣。','玉京桥畔，一尾金鲤衔着光。','玉阶旁的枝头，飞下一瓣春色。','御剑入云，听剑鸣。'][i],
          btn('echo '+i,m.events[i]?'再访':'寻迹','thin'))).join('')+
        line('轮回隐章','再世飞升前，集齐三十六处道藏。若四次因果多行善念，旧城会有故人归来。',m.ending===2?'<small>已解</small>':'');
      if(section===3)html=archive();
      if(section===4){
        const open=m.bonds.filter(n=>n>=40).length;
        html=crest('沉海七日','残卷 '+open+' / 5　·　莫逆 '+m.bonds.filter(n=>n>=80).length+' 人')+
          '<p>五城各存一页旧事。与仙灵问道、共修或赠礼，情谊四十可读，八十可获信物与飞升助阵。</p>'+
          '<div class="tide-book">'+story.people.map((v,i)=>{
            const a=story.relation(i);
            return '<article>'+crest(num[i+1]+'　'+v[0],a.rank+' · '+a.points+'/100')+
              '<p>'+(a.points>=40?a.tale:'尚未论道 · '+a.goal)+'</p>'+
              (a.points>=80?'<p class="gift">'+a.token+'　·　'+a.bonus+'</p>':'')+
              bar([btn('npc '+i,'前往寻访','thin'),btn('folio '+i,'照影','thin')])+'</article>';
          }).join('')+'</div>'+ (open===5?'<p class="gift">五枚残页合拢，纸背浮起一行水痕。守阙人没有失约，桥下的明月，便是他的归途。</p>':'');
      }
      return nav+html;
    }
    function archive(){
      return crest('云笈三卷',m.saved?'本机自动保存':'本次游玩有效')+
        '<p>不同浏览器或文件路径可能使用不同的存储空间。换版本、换设备或轮回前，请先导出当前卷。</p>'+slots()+
        line('当前卷 · '+stampInfo(m),'导入只会替换当前卷。载入前可以先看境界与道号。',bar([btn('export','导出 JSON','thin',!m.created),btn('import','导入存档','thin')]))+
        (m.created?line('重置道途','清除当前卷，重新立命。其余两卷保持原样。',btn('reset','重新开局','thin')):'')+
        (m.complete?line('兵解重修 · 第 '+(m.cycle+2)+' 世','保留已读碑文并继承部分气运，天雷考验加深。',btn('cycle','入轮回','seal-btn')):'')+
        (practice.migrated?'<p>已识别旧版进度，原有存档仍会保留。</p>':'')+
        (practice.damaged?'<p>检测到无法识别的旧档，写入前会尝试保留原始数据。</p>':'');
    }
    function panel(idx,info){
      return '<div class="book-frame"><div class="book-header"><h2 class="scroll-label">仙途</h2><div class="pages" aria-label="仙途页签">'+
        tabs.map((v,i)=>btn('page '+i,glyph(i)+'<span>'+v+'</span>',i===idx?'chosen':'')).join('')+'</div></div>'+
        '<section class="page-inside">'+[journey,library,()=>luggage(info.blade,info.bag),furnace,()=>atlas(info.section,info.city),()=>window.BaiyuEstate.render(practice,info)][idx]()+'</section>'+
        '<div class="book-foot"><span>'+name()+'　·　'+m.title+'</span><span data-notice role="status">'+(m.saved?'第'+num[practice.active+1]+'卷 · 自动保存':'当前浏览器无法保存，请导出本卷')+'</span></div></div>';
    }
    function chooseRace(){
      return lead('试剑台　·　云海流光','御剑逐风','沿剑路自动前行，按住 A / D 横移，W / S 升降，松手回中。按住空格疾飞，F 或 Z 斩灵晶。初试可选瑶海掠影。')+
        [1,0,2].map(i=>{const q=race.routes[i],t=race.build(i);return line(q[0]+' · '+q[2]+' 环'+(i===1?'　入门':''),q[1]+'　限时 '+t.limit.toFixed(1)+' 秒 · '+t.pass+' 环达标 · '+t.gold+' 环甲等 · 最佳 '+ranks[m.best[i]],btn('run '+i,'起剑','seal-btn'));}).join('')+
        '<p>限时内过半得引风铃。乙等奖太白霜华，甲等悟云外御风章，上甲得紫微星陨。连环可加速，斩晶另加分。</p>';
    }
    return {fate,slots,archive,panel,chooseRace};
  };
  window.JadePaper={esc,btn,bar,lead,line,crest,stampInfo,glyph,fmt};
})();
