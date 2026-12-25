/* 聚灵仙府 · All prices and production are evaluated against the active
   folio. The only timer updates a visible harvest countdown; crops use the
   saved planting time and continue growing when the page is closed. */
(function(){
  'use strict';
  const {books,blades,relics,schools,roots,awakenings,has,count,num,realms,matrixBonus,offlineHours,growthSeconds}=window.BaiyuChronicle;
  const {herbs,recipes}=window.BaiyuDao;
  const rooms=['聚灵玉阵','灵药药圃','太清丹鼎','剑冢法坛'];
  const needs=[[0,1,3,4,2],[3,0,4,2,1],[2,0,3,1,4],[1,2,4,0,3]];
  const ware=[
    ['星辉石',24,'stars','飞剑与法宝的星辉淬炼'],
    ['音律残谱',22,'notes','淬炼器物，或向琴仙问心'],
    ['丹方残卷',32,'pages','参悟高阶丹方，亦可在顿悟时寻得'],
    ['法宝精炼石',35,'shards','每炼一重法宝，消耗一枚'],
    ['替身玉符',88,'substitute','正式天劫中抵挡致命一击，自动消耗'],
    ['引雷剑符',54,'lightning','正式天劫中按 2 引剑破雷，消耗一枚'],
    ...herbs.map((h,i)=>[h.name,[10,16,14,16,18][i],i,h.city+' · '+h.place])
  ];
  const maxCrop=8;
  const valid=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
  const discount=m=>count(m.bosses)*5;
  const currency=(m,k)=>typeof k==='number'?m.bag.plants:k==='stars'||k==='notes'||k==='stones'?m:m.bag;
  const amount=(m,k)=>currency(m,k)[k];
  const affordable=(m,price)=>price.every(([k,n])=>amount(m,k)>=n);
  const costName=k=>typeof k==='number'?herbs[k].name:k==='stones'?'灵石':ware.find(w=>w[2]===k)[0];
  const costLabel=price=>price.map(([k,n])=>costName(k)+' '+n).join(' · ');
  const formatTime=seconds=>Math.floor(seconds/60)+' 分 '+String(seconds%60).padStart(2,'0')+' 秒';
  function upgradePrice(m,i){
    if(!valid(i,rooms.length))return null;
    const rank=m.home[i];
    if(rank>=5)return null;
    const stones=Math.ceil([18,38,70,124,198][rank]*(100-discount(m))/100);
    return [['stones',stones],[needs[i][rank],[1,2,2,3,4][rank]]];
  }
  function refinePrice(m,i){
    if(!valid(i,2))return null;
    const id=i?m.relic:m.blade;
    if(id<0||!has(i?m.relics:m.blades,id))return null;
    const rank=(i?m.craft:m.edge)[id];
    if(rank>=m.home[3]*(i?1:2))return null;
    const price=[['stones',i?24+18*rank:18+11*rank],[(id+rank)%2?'notes':'stars',1+Math.floor(rank/4)]];
    if(i)price.push(['shards',1]);
    return price;
  }
  function marketLock(m,i){
    if(!valid(i,ware.length))return '无此商品';
    const [,price,k]=ware[i];
    if(typeof k==='number'&&!has(m.visits,k)&&!has(m.bag.seen,k))return '先访'+herbs[k].city;
    if(amount(m,k)>=(k==='notes'||k==='stars'?999999:999))return '已满';
    if(m.stones<price)return '缺 '+(price-m.stones)+' 灵石';
    return '';
  }
  function studyLock(m,i){
    if(!valid(i-6,3))return '无此丹方';
    const {tier}=recipes[i];
    if(m.home[2]>=tier||has(m.bag.formula,i-6))return '已参悟';
    if(m.bag.pages<tier)return '缺 '+(tier-m.bag.pages)+' 页';
    return '';
  }
  function farm(practice){
    const m=practice.state,level=m.home[1],at=Math.trunc(practice.now()),period=growthSeconds[level]*1000;
    return Array.from({length:level},(_,i)=>{
      const id=m.crop[i],ready=id<5,elapsed=ready?Math.max(0,at-m.sown[i]):0;
      const stock=Math.min(maxCrop,Math.floor(elapsed/period)),progress=stock===maxCrop?1:elapsed%period/period;
      return {i,id,ready,at,elapsed,period,stock,progress,wait:Math.ceil((1-progress)*period/1000),
        canTake:ready&&stock>0&&m.bag.plants[id]<999};
    });
  }
  function harvest(practice){
    const m=practice.state,b=m.bag;
    let total=0;
    for(const bed of farm(practice)){
      const {i,id,stock,elapsed,period,at}=bed;
      if(!bed.ready||!stock)continue;
      const take=Math.min(stock,999-b.plants[id]);if(take<=0)continue;
      b.plants[id]+=take;total+=take;
      // At capacity no new growth has accrued. Keep any unclaimed stock if
      // storage only has room for part of this harvest.
      const age=stock===maxCrop?maxCrop*period:elapsed;
      m.sown[i]=at-(age-take*period);
    }
    if(total){b.harvests+=total;practice.commit();}
    return total;
  }
  function act(practice,data,operation,i){
    const m=practice.state,b=m.bag;
    if(!m.playing||!m.created)return '先立命入京。';
    function pay(price){
      if(!price||!affordable(m,price))return false;
      for(const [k,n] of price)currency(m,k)[k]-=n;
      return true;
    }
    let reply='';
    switch(operation){
      case 'tab':if(valid(i,4))data.court=i;return '';
      case 'up':{
        const price=upgradePrice(m,i);
        if(!price)return '已至五级。';
        if(!pay(price))return '尚需备齐 '+costLabel(price);
        const beds=i===1?farm(practice):[];
        const level=++m.home[i];
        // Preserve earned harvests and fractional growth across upgrades.
        for(const bed of beds)if(bed.ready){
          const time=Math.min(maxCrop,bed.elapsed/bed.period);
          m.sown[bed.i]=bed.at-Math.floor(time*growthSeconds[level]*1000);
        }
        reply=rooms[i]+' · 升至'+num[level]+'级';break;
      }
      case 'gather':{
        const n=harvest(practice);
        return n?'采收 '+n+' 株，已收入药囊。':'尚无可收灵植，或药囊已满。';
      }
      case 'crop':{
        if(!valid(i,m.home[1])||!b.seen)return '尚无可种的灵植。';
        if(farm(practice)[i].stock)return '请先采收此田。';
        const first=m.crop[i]===5?-1:m.crop[i];
        for(let j=1;j<=5;j++){
          const herb=(first+j)%5;
          if(!has(b.seen,herb)||herb===first)continue;
          m.crop[i]=herb;m.sown[i]=Math.trunc(practice.now());
          reply='新种 '+herbs[herb].name+'，从此刻重新生长。';break;
        }
        if(!reply)return '还未识得其他灵植。';
        break;
      }
      case 'buy':{
        const issue=marketLock(m,i);if(issue)return issue;
        const [what,price,k]=ware[i];
        m.stones-=price;currency(m,k)[k]++;
        if(typeof k==='number')b.seen|=1<<k;
        reply='购得 '+what+' · 灵石 −'+price;break;
      }
      case 'study':{
        const reason=studyLock(m,i);if(reason)return reason;
        const {tier,name}=recipes[i];b.pages-=tier;b.formula|=1<<(i-6);
        reply='悟得 '+name+' 丹方';break;
      }
      case 'forge':{
        const price=refinePrice(m,i);
        if(!price)return '请先佩戴器物或提升法坛。';
        if(!pay(price))return '尚需备齐 '+costLabel(price);
        const id=i?m.relic:m.blade,rank=++(i?m.craft:m.edge)[id];
        reply=(i?relics:blades)[id][0]+' · 第'+num[rank]+'炼'+(!i&&rank===6?' · 觉醒「'+awakenings[id][0]+'」':'');break;
      }
      default:return '';
    }
    practice.commit();
    practice.bus.emit('estate',operation,i);
    return reply;
  }
  const drawings=[
    'M24 3 43 35H5ZM24 45 5 13H43ZM24 16 32 24 24 32 16 24ZM8 24H1M40 24H47M24 3V1M24 45V47',
    'M24 42C17 31 7 31 4 12C17 14 23 20 24 32C26 16 33 9 44 7C42 21 38 28 24 32M24 32V43M24 31 35 17M12 21 24 33M6 42H42M12 38H36',
    'M18 14V10H30V14M14 14H34L40 18H8ZM24 3V9M12 22Q3 30 14 39H34Q45 30 36 22ZM12 24Q1 16 5 31L10 34M36 24Q47 16 43 31L38 34M21 31 24 26 27 31 24 35ZM17 39 14 44M31 39 34 44',
    'M24 3 29 12 27 32H21L19 12ZM24 13V31M24 33V45M14 29 20 33H28L34 29M20 41H28M12 8 15 17 14 27 9 24 7 13ZM36 8 33 17 34 27 39 24 41 13Z'
  ];
  const icon=i=>'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="'+drawings[i]+'"/></svg>';
  const banner='<svg viewBox="0 0 380 102" class="jade-hills" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">'+
    '<circle cx="235" cy="41" r="30" fill="#e6f4d8" opacity=".7"/><circle cx="235" cy="41" r="35" stroke-opacity=".3"/>'+
    '<path fill="#356475" stroke-opacity=".42" d="M14 101 121 46 148 57 193 39 219 61 240 56 283 29 304 42 359 7 380 24V102Z"/>'+
    '<path fill="#183e4a" stroke-opacity=".64" d="M62 101 100 86 144 78 182 47 199 68 227 86 267 61 301 75 322 56 339 60 373 31 380 46V102Z"/>'+
    '<path fill="#102f3f" stroke-opacity=".86" d="M122 102 196 83 216 87 240 78 251 77 289 83 312 81 343 69 380 65V102"/>'+
    '<g fill="#153847"><path d="M255 80V59H293V83M274 30V23M245 47Q258 48 274 30Q290 48 303 47Q290 55 274 53Q258 55 245 47Z"/>'+
    '<path d="M243 56Q259 59 263 53H286Q291 59 305 56L295 62H253ZM261 63V80M287 63V82M271 80V67H277V80"/></g>'+
    '<path d="M109 27Q115 27 118 32Q121 29 128 30M150 20Q154 20 157 23Q164 20 168 22M89 91H148M142 85H176M305 92H368M327 87H373" opacity=".8"/></svg>';
  function summary(i,n){
    if(!n)return ['布阵以聚山川灵气','开田培育已识灵植','拓宽火候，参悟丹方','精炼本命飞剑与法宝'][i];
    return ['聚气 +'+Math.round(matrixBonus[n]*100)+'% · 离线 '+offlineHours[n]+' 小时'+(n>=3?' · 星纹'+(n===5?'双环':'阵'):''),
      n+' 块药田 · 每 '+growthSeconds[n]+' 秒各结一株',
      ['','剑魄灵液','玄元破境丹','九转神霄丹','快速温炉 · 自动双丹','双丹稳成 · 出三丹几率提升'][n]+' · 额外成丹 +'+(n*5.5)+'%',
      '剑可炼 '+(n*2)+' 重 · 宝可炼 '+n+' 重'+(n>=3?' · 觉醒':'')][i];
  }
  function holdings(m,price){
    return price.map(([k,n])=>'<span class="'+(amount(m,k)<n?'short':'')+'">'+costName(k)+' '+amount(m,k)+' / '+n+'</span>').join('');
  }
  function bedLabel(b,m){
    if(!b.ready)return '待识灵植';
    if(b.stock&&m.bag.plants[b.id]>=999)return '药囊已满 · 暂存 '+b.stock+' 株';
    return b.stock===maxCrop?'满圃 '+maxCrop+' 株':(b.stock?'可收 '+b.stock+' 株 · ':'')+'下一株 '+formatTime(b.wait);
  }
  function halls(practice){
    const {btn,crest}=window.JadePaper,m=practice.state;
    const beds=farm(practice),unlocked=m.home[1];
    return '<div class="estate-halls">'+rooms.map((room,i)=>{
      const level=m.home[i],price=upgradePrice(m,i),pay=price&&affordable(m,price);
      return '<section><div class="estate-name">'+icon(i)+'<div><h4>'+room+'</h4><div class="engrave" aria-label="'+level+'级">'+
        Array.from({length:5},(_,j)=>'<i'+(j<level?' class="bright"':'')+'></i>').join('')+'</div></div>'+
        btn('estate up '+i,price?(level?'升'+num[level+1]+'级':'建造'):'已圆满',pay?'seal-btn':'thin',!pay)+'</div>'+
        '<p>'+summary(i,level)+'</p>'+(price?'<div class="estate-cost">'+holdings(m,price)+'</div><small>下一级　'+summary(i,level+1)+'</small>':
          '<div class="estate-cost">灵脉已通，五重圆成。</div>')+'</section>';
    }).join('')+'</div>'+
    '<div class="estate-yard"><div class="estate-reap">'+crest('灵药药圃',unlocked?'每田最多存 '+maxCrop+' 株':'请先建造药圃')+
    btn('estate gather 0','一键采收','seal-btn',!beds.some(q=>q.canTake))+'</div>'+
    (unlocked?'<div class="estate-beds">'+beds.map(b=>'<div data-plot="'+b.i+'" style="--herb:'+(b.ready?herbs[b.id].color:'#b7d2df')+'"><strong>'+
      (b.ready?herbs[b.id].name:'空田')+'</strong><div><i style="transform:scaleX('+b.progress+')"></i></div><small>'+bedLabel(b,m)+'</small>'+
      btn('estate crop '+b.i,b.ready?'换种':'播种','thin',!!b.stock||count(m.bag.seen)<=Number(b.ready))+'</div>').join('')+'</div>'+
      '<small>离线也生长。换种会重新计时，成熟后请先采收。'+(count(m.bag.seen)<5?'到五城采药，药圃会记下新识的灵植。':'')+'</small>':
      '<p>药圃建成后即会栽种已识灵植。灵材可到各城采撷，或在坊肆购入。</p>')+'</div>'+
    '<small>问剑首胜留下一幅洞府图纸，每幅节省 5% 营造灵石。已得 '+count(m.bosses)+' / 5，当前节省 '+discount(m)+'%。</small>';
  }
  function market(m){
    const {line,btn,crest}=window.JadePaper;
    return crest('仙市坊肆','灵石 '+m.stones)+'<p>到访一城，便可买到当地灵植。已识的药材也可随时补购。多余灵植可交给扶桑丹师换取灵石。</p>'+
      '<div class="shelf estate-shop">'+ware.map(([title,price,key,info],i)=>{
        const lock=marketLock(m,i);
        return line(title+'　<small>持有 '+amount(m,key)+'</small>',info,
          btn('estate buy '+i,(lock?lock+'<br>':'购入 · ')+price+' 灵石','thin',!!lock));
      }).join('')+'</div>'+
      '<div class="estate-section">'+crest('残卷参方','丹方残卷 '+m.bag.pages)+
      '<p>残卷可提前悟出丹方。丹鼎达到相应品阶时自动入册，无需再耗残卷。炼制仍需相应境界。</p>'+
      [8,6,7].map(i=>{
        const r=recipes[i],why=studyLock(m,i);
        return line(r.name,realms[r.level]+' · '+r.short+' · '+r.tier+' 级丹鼎',btn('estate study '+i,why||'参悟 · '+r.tier+' 页','thin',!!why));
      }).join('')+'</div>';
  }
  function forge(m){
    const {btn,line,crest}=window.JadePaper;
    return crest('剑冢法坛',m.home[3]?'第'+num[m.home[3]]+'重':'尚未建造')+
      '<p>赤霄丹师所授剑心五炼随身。法坛以星辉石与音律残谱逐器精炼，换装后保留各自品阶。</p>'+
      '<div class="estate-halls">'+[0,1].map(i=>{
        const item=i?m.relic:m.blade;
        const tier=(i?m.craft:m.edge)[item]||0,cap=m.home[3]*(i?1:2),cost=refinePrice(m,i),pay=cost&&affordable(m,cost);
        const label=item<0?'未佩法宝':(i?relics:blades)[item][0];
        return '<section><div class="estate-name">'+icon(i?0:3)+'<div><h4>'+label+'</h4><small>精炼 '+tier+' / '+cap+'</small></div>'+
          btn('bag '+i,i?'佩宝':'换剑','thin')+'</div>'+
          '<p>'+(i?'每炼神识 +3，道心 +2':'每炼威力 +5.5%，六炼觉醒「'+awakenings[item][0]+'」')+'</p>'+
          (cost?'<div class="estate-cost">'+holdings(m,cost)+'</div>'+btn('estate forge '+i,'精炼一重',pay?'seal-btn':'thin',!pay):
            '<small>'+(item<0?'先佩戴一件法宝。':m.home[3]===5?'已炼至极。':'请先提升法坛品阶。')+'</small>')+'</section>';
      }).join('')+'</div>'+crest('五剑觉醒','各剑独立 · 六重显灵')+
      blades.map(([title],i)=>line(title+' · '+awakenings[i][0],awakenings[i][1],
        '<small>'+(m.edge[i]>=6?'已觉醒':has(m.blades,i)?m.edge[i]+' / 6':'待寻')+'</small>',m.blade===i?'looking':'')).join('');
  }
  function schoolsView(m){
    const {btn,crest}=window.JadePaper;
    const item=(word,ok)=>'<span class="'+(ok?'on':'')+'">'+word+(ok?' · 已合':'')+'</span>';
    return crest('三门心诀','当前 · '+m.stats.school)+'<p>灵根、主修、器物三者契合时，流派自行生效。辅修只提供属性增益。</p>'+
      schools.map(([id,title,list,kind,key,info],i)=>'<section class="estate-school '+(m.stats.style===id?'tuned':'')+'">'+
        '<h4>'+title+(m.stats.style===id?' · 已入道':'')+'</h4><div class="estate-triad">'+item(roots[i][0],m.root===i)+
        item(list.map(j=>books[j][0]).join(' 或 '),list.includes(m.main))+item((kind==='blade'?blades:relics)[key][0],m[kind]===key)+
        '</div><p>'+info+'</p></section>').join('')+
        '<div class="paper-actions">'+btn('page 1','配置主修','thin')+btn('bag 0','更换飞剑','thin')+btn('bag 1','佩戴法宝','thin')+'</div>';
  }
  function render(practice,info={}){
    const {btn}=window.JadePaper,m=practice.state,index=valid(info.court,4)?info.court:0;
    return '<div class="estate"><div class="estate-hero">'+banner+'<div><small>太虚洞府</small><h3>聚灵仙府</h3>'+
      '<p>灵石 '+m.stones+'　星辉石 '+m.stars+'　残谱 '+m.notes+'</p></div></div>'+
      '<nav aria-label="洞府去处">'+['仙府','坊肆','法坛','流派'].map((t,i)=>btn('estate tab '+i,t,index===i?'chosen':'')).join('')+'</nav>'+
      [()=>halls(practice),()=>market(m),()=>forge(m),()=>schoolsView(m)][index]()+'</div>';
  }
  let timer;
  function stop(){clearTimeout(timer);timer=null;}
  function watch(host,practice){
    stop();
    const yard=host?.querySelector('.estate-yard');
    if(!yard||!practice?.state.home[1])return;
    function tick(){
      const dialog=yard.closest('dialog');
      if(!yard.isConnected||!dialog?.open||!practice.state.playing){stop();return;}
      const beds=farm(practice);
      for(const b of beds){
        const parcel=yard.querySelector('[data-plot="'+b.i+'"]');
        if(!parcel)continue;
        parcel.querySelector('i').style.transform='scaleX('+b.progress+')';
        parcel.querySelector('small').textContent=bedLabel(b,practice.state);
        parcel.querySelector('button').disabled=!!b.stock||count(practice.state.bag.seen)<=Number(b.ready);
      }
      yard.querySelector('button').disabled=!beds.some(b=>b.canTake);
      if(beds.some(b=>b.ready&&b.stock<maxCrop))timer=setTimeout(tick,1000);
    }
    tick();
  }
  window.BaiyuEstate={rooms,ware,upgradePrice,refinePrice,farm,act,render,watch,stop};
})();
