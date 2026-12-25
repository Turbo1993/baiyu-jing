/* 七境廿五阶 · persistence, cultivation and the build of the current player.
   No DOM or renderer dependencies. Older games continue to own their saves. */
(function(){
  'use strict';
  const SAVE='baiyujing.cultivation.v4',previous='baiyujing.cultivation.v2',legacyKeys=['baiyujing.cultivation.v1','baiyujing.practice.v1'];
  const {realms,parts,costs,roots,books,blades,relics,cities,thunder,count,has,clamp,schools,matrixBonus,offlineHours}=window.BaiyuChronicle;
  const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
  const amount=(v,n)=>Number.isFinite(v)&&v>=0&&v<=n;
  const legacyLimits=[100,160,240,330,430,560,0];
  const safeParse=raw=>{try{return typeof raw==='string'&&raw.length<=131072?JSON.parse(raw):null;}catch(_){return null;}};
  const five=n=>[n,n,n,n,n];
  const additions=()=>({
    home:[0,0,0,0],edge:five(0),craft:five(0),crop:five(5),sown:five(0),
    bosses:0,bonds:five(0),bondQuests:0,weatherWins:0,weatherNext:0
  });
  const blank=(rng,cycle=0,inherit=0,archive=0)=>({
    ...additions(),
    name:'归云',created:false,root:Math.floor(rng()*3),luck:7+Math.floor(rng()*12),rolls:3,
    level:0,part:0,points:0,seals:0,visits:1,met:0,initiated:false,bridge:false,awakened:false,
    stones:18,stars:0,notes:0,heart:0,karma:0,wound:0,polish:0,cycle,inherit,archive,
    books:0,main:-1,aux:-1,blades:1,blade:0,relics:0,relic:-1,
    tablets:0,boxes:0,events:[0,0,0,0],tasks:0,quest:0,kills:0,duel:false,demon:false,
    best:[0,0,0],wins:0,starsBest:0,city:0,night:true,stamp:0,ending:0,homeGift:false,
    bag:window.BaiyuDao.inventory()
  });
  function migrate(d,rng){
    if(!d||Array.isArray(d)||typeof d!=='object')return null;
    if(d.game!==undefined&&d.game!=='白玉京'||d.version!==undefined&&![1,19,20].includes(d.version))return null;
    if(!int(d.level,0,6)||!amount(d.points,legacyLimits[d.level])||!int(d.seals??0,0,31))return null;
    if(d.bag!==undefined&&(!d.bag||typeof d.bag!=='object'||Array.isArray(d.bag)))return null;
    if(d.version===20&&!d.bag)return null;
    const o=blank(rng);
    o.level=d.level;o.seals=d.seals||0;o.visits=1|o.seals;
    if(d.level!==6){
      const progress=d.points/legacyLimits[d.level]*4;
      o.part=Math.min(3,Math.floor(progress));
      o.points=costs[o.level][o.part]*(progress-o.part);
    }
    if(d.bag){
      const b=window.BaiyuDao.inventory(d.bag);
      for(const k of Object.keys(b)){
        if(d.bag[k]===undefined)continue;
        if(k==='elixirs'&&Array.isArray(d.bag[k])&&[3,6].includes(d.bag[k].length)&&
          d.bag[k].every((v,i)=>v===b.elixirs[i]))continue;
        if(JSON.stringify(d.bag[k])!==JSON.stringify(b[k]))return null;
      }
      if(b.won&&o.level!==6)return null;o.bag=b;
    }
    if(o.level){o.bridge=o.awakened=o.initiated=true;o.met=o.books=1;o.main=0;o.bonds[0]=1;}
    o.bag.won=o.level===6;
    if(o.bag.won)o.ending=1;
    return o;
  }
  const ranges={root:[0,2],luck:[0,100],rolls:[0,3],level:[0,6],part:[0,3],seals:[0,31],met:[0,31],
    visits:[0,31],stars:[0,999999],notes:[0,999999],heart:[0,200],karma:[-20,30],polish:[0,5],
    cycle:[0,99],inherit:[0,40],archive:[0,4095],books:[0,127],blades:[1,31],blade:[0,4],main:[-1,6],
    aux:[-1,6],relics:[0,31],relic:[-1,4],tablets:[0,4095],boxes:[0,16777215],tasks:[0,65535],
    quest:[0,16],kills:[0,9999999],wins:[0,999999],starsBest:[0,4],city:[0,4],stamp:[0,Number.MAX_SAFE_INTEGER],
    ending:[0,2],stones:[0,99999999],bosses:[0,31],bondQuests:[0,32767],weatherWins:[0,999999],
    weatherNext:[0,Number.MAX_SAFE_INTEGER]};
  function validate(d,version=4){
    if(!d||typeof d!=='object'||Array.isArray(d)||typeof d.name!=='string'||
      !/^[\u3400-\u9fffA-Za-z0-9·]{1,8}$/.test(d.name))return null;
    if(version===2){
      // Pad the three new remedies, preserve all three independent folios and
      // recover introductions without granting unfinished relationship rewards.
      if(!d.bag||!Array.isArray(d.bag.elixirs)||d.bag.elixirs.length!==6)return null;
      const b=d.bag;
      for(const key of ['plants','seen','harvests','brews','caught','petals','wind','ward','foundation',
        'antidote','clarity','won','best','practiceBest'])if(!Object.hasOwn(b,key))return null;
      d={...d,...additions(),bag:{...window.BaiyuDao.inventory(),...b,elixirs:[...b.elixirs,0,0,0]}};
      d.bonds=d.bonds.map((_,i)=>has(d.met,i)?1:0);
    }
    const o=blank(()=>0);
    for(const [k,[l,h]] of Object.entries(ranges)){
      if(!int(d[k],l,h))return null;o[k]=d[k];
    }
    for(const k of Object.keys(o))if(typeof o[k]==='boolean'){
      if(typeof d[k]!=='boolean')return null;o[k]=d[k];
    }
    const cap=costs[o.level][o.part];
    if(cap===undefined||!amount(d.points,cap)||!amount(d.wound,120))return null;
    if(o.main>=0&&!has(o.books,o.main)||o.aux>=0&&(!has(o.books,o.aux)||o.aux===o.main))return null;
    if(!has(o.blades,o.blade)||o.relic>=0&&!has(o.relics,o.relic))return null;
    if(o.level&&!o.initiated||o.ending&&o.level!==6||o.level===6&&!o.ending)return null;
    if(!d.bag||Array.isArray(d.bag))return null;
    for(const [key,n,max] of [['events',4,3],['best',3,4],['home',4,5],['edge',5,10],['craft',5,5],
      ['crop',5,5],['sown',5,Number.MAX_SAFE_INTEGER],['bonds',5,100]]){
      if(!Array.isArray(d[key])||d[key].length!==n||!d[key].every(x=>int(x,0,max)))return null;
      o[key]=d[key].slice();
    }
    const b=window.BaiyuDao.inventory(d.bag);
    for(const k of Object.keys(b))if(JSON.stringify(b[k])!==JSON.stringify(d.bag[k]))return null;
    if(b.prime.some((v,i)=>v>b.elixirs[i]))return null;
    if(o.crop.some((v,i)=>v!==5&&(i>=o.home[1]||!has(b.seen,v))))return null;
    if(b.won!==(o.level===6))return null;
    o.wound=d.wound;o.points=d.points;o.bag=b;o.name=d.name;
    return o;
  }
  window.createCultivationSystem=function({storage,signal=()=>{},bus=window.createMoonBus(),now=Date.now,rng=Math.random}={}){
    if(storage===undefined)try{storage=window.localStorage;}catch(_){storage=null;}
    let active=0,slots=[null,null,null],dirty=false,delay=0,migrated=false,damaged=false;
    try{
      const current=storage?.getItem(SAVE),raw=current??storage?.getItem(previous);
      if(raw){
        const file=safeParse(raw);
        if(file?.version===(current==null?2:4)&&Array.isArray(file.slots)&&file.slots.length===3&&int(file.active,0,2)){
          active=file.active;
          slots=file.slots.map(row=>{const d=validate(row,file.version);if(row&&!d)damaged=true;return d;});
          migrated=file.version===2;
        }else damaged=true;
      }else{
        for(const key of legacyKeys){
          const row=migrate(safeParse(storage?.getItem(key)),rng);
          if(row){slots[0]=row;migrated=true;break;}
        }
      }
    }catch(_){storage=null;}
    const seed=slots[active]||blank(rng),fields=Object.keys(seed);
    const m=Object.assign({},seed,{
      playing:false,settled:false,phase:0,breath:0,burst:0,used:false,combo:0,perfectStreak:0,
      stats:{},high:false,summit:false,transit:0,previewing:false
    });
    Object.defineProperties(m,{
      realm:{get:()=>realms[m.level]},next:{get:()=>realms[m.level+1]||'太虚'},
      title:{get:()=>m.complete?'飞升':m.realm+parts[m.part]},
      limit:{get:()=>costs[m.level][m.part]},complete:{get:()=>m.level===6},
      stage:{get:()=>m.level*4+m.part+1},energy:{get:()=>m.complete?1:m.points/m.limit},
      full:{get:()=>!m.complete&&m.part===3&&m.points>=m.limit},
      inhale:{get:()=>m.phase<.5},perfect:{get:()=>m.settled&&!m.used&&m.breath>=.837&&(!m.full||!m.initiated)&&!m.complete},
      multiplier:{get:()=>m.combo>=6?3:m.combo>=3?2:m.combo?1.4:1},
      chain:{get:()=>m.combo>=6?'天人合一':m.combo>=3?'大周天':m.combo?'小周天':'调息'},
      saved:{get:()=>!!storage},canRide:{get:()=>!m.playing||m.initiated},
      thunder:{get:()=>thunder[m.level]},canCast:{get:()=>m.playing&&(m.level>=2||m.demon)}
    });
    const stats=m.stats;
    const weight=i=>m.main===i?1:m.aux===i?.5:0;
    function recalc(){
      const n=count(m.tablets),level=m.level,treasure=m.relic;
      const b=m.bag,school=schools[m.root],edge=m.edge[m.blade],craft=treasure>=0?m.craft[treasure]:0;
      stats.style=school[2].includes(m.main)&&m[school[3]]===school[4]?school[0]:'';
      stats.school=stats.style?school[1]:'散修';
      stats.potency=stats.style==='elixir'?1.5:1;
      stats.awakening=edge>=6?m.blade:-1;
      const awake=stats.awakening,friend=i=>m.bonds[i]>=80;
      stats.mind=8+level*4+m.heart+2*n+(m.root===2?24:0)+(treasure===2?14:0)+craft*2+(friend(4)?18:0);
      stats.favor=1+Math.min(.25,stats.mind/275);
      const w=i=>weight(i)*stats.favor;
      stats.mind+=Math.round(20*w(5));
      stats.sense=Math.round(9+level*5+2*n+(m.root===1?5:0)+(m.blade===1?12:m.blade===0?3:0)+
        (treasure===0?12:treasure===4?18:treasure===3?6:0)+18*w(2)+(b.clarity>0?16*stats.potency:0)+
        3*craft+(awake===2?18:0)+(friend(1)?12:0));
      stats.luck=Math.round(m.luck+m.inherit+level*2+n+10*w(5)+(m.blade===2?16:0)+(treasure===0?8:0)+(m.city===4?9:0));
      stats.body=10+level*5+Math.floor(n/2)*3;
      stats.shield=Math.min(4,Math.floor(stats.body/26)+(m.blade===4?2:m.blade===1?1:0)+(treasure===1?1:0)+
        Math.ceil(weight(2)+weight(4)))+(awake===1?1:0);
      stats.guard=Math.min(.32,stats.mind*.002+.086*w(2)+(treasure===2?.1:0))+
        (awake===1?.12:0)+(stats.style==='star'?.24:0);
      stats.range=5.8+Math.min(15,.135*stats.sense);
      stats.reveal=18+stats.sense*.53;
      stats.slash=(1+stats.sense*.018)*(m.blade===2?1.4:1)*(awake===2?1.25:1);
      stats.power=stats.damage=(1+(m.root===0?.6:0)+(m.blade===3?.9:0)+w(1)*.5+m.polish*.1)*
        (1+edge*.055)*(awake===3?1.25:1)*(b.soul>0?1+.45*stats.potency:1)*(b.boil>0?1.6:1)*(friend(0)?1.15:1);
      stats.speed=(level>=3?1.35:1)*(1+(m.root===0?.18:0)+w(3)*.18+w(6)*.24+
        (m.blade===3?.12:m.blade===4?.16:0)+(treasure===3?.12:0)+.012*m.polish)*
        (b.wind>0&&stats.style==='elixir'?1.1:1);
      stats.period=4.8/(1+.21*w(0)+.095*w(4));
      stats.delay=.79/(1+.35*w(6)+(treasure===4?.29:0))*(awake===0?.8:1);
      stats.vein=(m.city===1&&m.night||m.city===2&&!m.night)?1.6:m.city===3?1.25:m.city===4?1.15:1;
      stats.offlineHours=offlineHours[m.home[0]];
      stats.passive=stats.vein*(m.city===3&&m.root===1?2:1)*(1+count(m.seals)*.06)*
        (1+.24*w(0)+.32*w(4)+(treasure===1?.25:0)+(m.blade===4?.2:0))*
        (m.wound>0?.78:1)*(1+matrixBonus[m.home[0]])*(friend(3)?1.2:1)*(awake===4?1.3:1);
      stats.reward=(b.tide>0?2:1)*(b.insight>0?2:1);
      stats.gain=stats.passive*stats.reward*(b.clarity>0?1+.42*stats.potency:1)*(b.boil>0?1.8:1);
      stats.fire=(m.city===2&&!m.night?.043:0)+.044*w(3)+m.home[2]*.014;
      stats.extra=clamp(.035+stats.luck*.004+(m.city===2&&!m.night?.15:0)+m.home[2]*.055+(friend(2)?.15:0),0,.88);
      stats.spirit=1+Math.floor(stats.sense/19);
    }
    function say(type,arg){signal(type,m,arg);bus.emit(type,arg,m);}
    function snapshot(){
      const out={};for(const k of fields)out[k]=m[k];
      return {game:'白玉京',version:4,journey:JSON.parse(JSON.stringify(out))};
    }
    function preview(raw){
      const data=safeParse(raw);
      const row=[2,4].includes(data?.version)&&data.game==='白玉京'?validate(data.journey,data.version):migrate(data,rng);
      if(!row)return null;
      return {row,level:row.level,realm:realms[row.level]+(row.level===6?'':parts[row.part]),points:row.points,bag:row.bag};
    }
    // Keep a legitimate reward at the storage ceiling from making the
    // whole slot fail strict validation on the next launch. External
    // data always goes through validate() unchanged before it can be used.
    function boundRewards(){
      const b=m.bag;
      for(let i=0;i<b.plants.length;i++)b.plants[i]=Math.min(999,b.plants[i]);
      for(let i=0;i<b.elixirs.length;i++){
        b.elixirs[i]=Math.min(999,b.elixirs[i]);
        b.prime[i]=Math.min(b.elixirs[i],b.prime[i]);
      }
      for(const k of ['shards','pages','substitute','lightning'])b[k]=Math.min(999,b[k]);
      m.weatherWins=Math.min(999999,m.weatherWins);
      b.harvests=Math.min(999999,b.harvests);b.brews=Math.min(999999,b.brews);
      b.caught=Math.min(99999,b.caught);
      m.stars=Math.min(999999,m.stars);m.notes=Math.min(999999,m.notes);
      m.wins=Math.min(999999,m.wins);m.kills=Math.min(9999999,m.kills);
      m.stones=Math.min(99999999,m.stones);m.karma=clamp(m.karma,-20,30);
    }
    function save(force=false){
      if(!dirty&&force!==true)return;
      if(!m.playing&&force!==true)return;
      boundRewards();
      m.stamp=Math.trunc(now());slots[active]=snapshot().journey;dirty=false;delay=0;
      if(storage)try{
        if(damaged){
          const old=storage.getItem(SAVE);if(old)storage.setItem(SAVE+'.recovery',old);
          damaged=false;
        }
        storage.setItem(SAVE,JSON.stringify({game:'白玉京',version:4,active,slots}));
      }catch(_){storage=null;say('volatile');}
    }
    function sow(){
      // New plots inherit discovered medicinal plants only. Preserve a field's
      // chosen crop when a new specimen enters the player's inventory.
      if(!m.home[1]||!m.bag.seen)return;
      for(let i=0;i<m.home[1];i++){
        if(m.crop[i]!==5)continue;
        const known=[0,1,2,3,4].filter(j=>has(m.bag.seen,j));
        m.crop[i]=known.find(j=>!m.crop.includes(j))??known[i%known.length];
        m.sown[i]=Math.trunc(now());
      }
    }
    function commit(){sow();recalc();dirty=true;save();bus.emit('changed',m);}
    function resetTiming(){
      m.settled=m.used=false;m.combo=m.phase=m.breath=0;
    }
    function assign(row){
      const bag=m.bag;
      for(const k of fields)if(k!=='bag')m[k]=Array.isArray(row[k])?row[k].slice():row[k];
      Object.assign(bag,window.BaiyuDao.inventory(row.bag));
      m.burst=m.transit=m.perfectStreak=0;m.summit=m.high=false;resetTiming();sow();recalc();
    }
    function restore(raw){
      const d=preview(raw);if(!d)return false;
      assign(d.row);save(true);bus.emit('restored',m);return true;
    }
    function select(i){
      if(!int(i,0,2)||i===active)return false;
      if(m.playing)save(true);
      active=i;assign(slots[i]||blank(rng));
      if(m.playing){offline();save(true);}
      bus.emit('restored',m);return true;
    }
    function reset(cycle=false){
      if(cycle&&(!m.complete||m.cycle>=99))return false;
      const row=cycle?blank(rng,m.cycle+1,Math.min(40,m.inherit+4+Math.floor(m.luck/4)),m.archive|m.tablets):blank(rng);
      assign(row);save(true);bus.emit('restored',m);return true;
    }
    function roll(){
      if(m.created||m.rolls<=0)return false;
      m.root=(m.root+1+Math.floor(rng()*2))%3;m.luck=7+Math.floor(rng()*15);m.rolls--;
      recalc();save(true);return true;
    }
    function create(root,name){
      if(m.created||!int(root,0,roots.length-1)||!/^[\u3400-\u9fffA-Za-z0-9·]{1,8}$/.test(name))return false;
      m.name=name;m.root=root;m.created=true;recalc();save(true);return true;
    }
    function earn(n,silent=false){
      if(!m.playing||!m.created||m.complete||m.full||!Number.isFinite(n)||n<=0)return 0;
      let left=n;
      while(left>0&&!m.full){
        const add=Math.min(m.limit-m.points,left);
        m.points+=add;left-=add;dirty=true;
        if(m.points<m.limit)break;
        if(m.part<3){
          m.points=0;m.part++;recalc();
          if(!silent){say('minor',m.title);save();bus.emit('changed',m);}
        }else if(!silent){say('ready');save();bus.emit('changed',m);}
      }
      return n-left;
    }
    function infuse(n){const v=earn(n);if(v>0)save();return v;}
    function earnScaled(fixed,ratio){
      if(!Number.isFinite(fixed)||!Number.isFinite(ratio)||fixed<0||ratio<0)return 0;
      return infuse(Math.ceil(fixed+m.limit*ratio)*stats.reward);
    }
    function bond(i,points){
      if(!m.playing||!int(i,0,4)||!int(points,1,100))return 0;
      const old=m.bonds[i],value=m.bonds[i]=Math.min(100,old+points);
      if(value>old){
        dirty=true;recalc();
        if((old<40&&value>=40)||(old<80&&value>=80))bus.emit('bond',i,value);
      }
      return value;
    }
    function addPill(i,n=1,superior=false){
      const b=m.bag;
      if(!m.playing||!int(i,0,b.elixirs.length-1)||!int(n,1,999))return 0;
      const gain=Math.min(n,999-b.elixirs[i]);
      b.elixirs[i]+=gain;if(superior)b.prime[i]+=gain;
      if(gain)dirty=true;
      return gain;
    }
    function giftPill(i){
      const b=m.bag;
      if(!m.playing||!int(i,0,b.elixirs.length-1)||!b.prime[i]||!b.elixirs[i])return false;
      b.prime[i]--;b.elixirs[i]--;dirty=true;return true;
    }
    function consume(i){
      const b=m.bag;
      if(!m.playing||!int(i,0,b.elixirs.length-1)||!b.elixirs[i])return false;
      // The breakthrough elixir spends the superior pill first. Ordinary
      // medicine leaves giftable stock intact as long as possible.
      if(b.prime[i]>0&&(i===6||b.prime[i]===b.elixirs[i]))b.prime[i]--;
      b.elixirs[i]--;
      if(stats.style==='elixir')b.boil=15;
      dirty=true;recalc();return true;
    }
    function resonate(){
      if(stats.style!=='elixir'||!consume(2))return false;
      commit();bus.emit('resonance',m);return true;
    }
    function bless(seconds=60){
      if(!m.playing||!Number.isFinite(seconds)||seconds<=0)return false;
      m.bag.tide=Math.max(m.bag.tide,Math.min(3600,seconds));
      commit();return true;
    }
    const timed=['boil','soul','insight','tide'];
    let buffClock=0;
    function elapse(dt){
      if(!m.playing||!Number.isFinite(dt)||dt<=0)return;
      const b=m.bag;
      if(!b.boil&&!b.soul&&!b.insight&&!b.tide)return;
      let ended=false;
      for(const key of timed)if(b[key]>0){
        b[key]=Math.max(0,b[key]-dt);
        if(!b[key])ended=true;
      }
      dirty=true;buffClock+=dt;
      if(ended)commit();
      if(ended||buffClock>=1){
        buffClock%=1;bus.emit('elixirTick',m);
      }
    }
    function offline(){
      if(!m.created||!m.stamp||m.full||m.complete||!m.initiated)return 0;
      const seconds=clamp((now()-m.stamp)/1000,0,stats.offlineHours*3600);
      if(seconds<60)return 0;
      // A short-lived clarity buff is never multiplied across a long absence.
      const n=earn(.084*stats.passive*seconds,true);
      if(n>0)bus.emit('offline',{seconds,amount:n,city:m.city,title:m.title});
      return n;
    }
    function play(value){
      if(value===m.playing)return;
      if(!value){resetTiming();m.burst=0;save(true);}
      m.playing=value;
      if(value){offline();save(true);bus.emit('changed',m);}
    }
    function visit(index,night){
      if(!m.playing||!int(index,0,4))return;
      if(m.city===index&&m.night===night&&has(m.visits,index))return;
      m.city=index;m.night=!!night;m.visits|=1<<index;commit();
    }
    function pause(){resetTiming();save();}
    function gather(){
      if(!m.playing||!m.perfect)return false;
      m.used=true;
      m.combo=Math.min(9999,m.combo+1);m.perfectStreak=Math.max(m.perfectStreak,m.combo);
      const unlocked=!m.initiated&&has(m.met,0);
      if(unlocked)m.initiated=true;
      const bonus=(2.55+m.level*.24+m.limit*.003)*stats.gain;
      const gain=earn(bonus);
      // The final breath may fill this realm. Count it for companions even
      // when the breakthrough prompt supersedes the normal gathering notice.
      bus.emit('sharedBreath',m);
      if(!m.full)say('gather',gain);
      if(!m.full&&!m.complete&&m.combo>=6&&m.combo%3===0&&rng()<Math.min(.68,.28+stats.luck*.003)){
        const fragment=m.bag.pages<999&&rng()<.5;
        if(fragment)m.bag.pages++;
        const amount=earnScaled(0,fragment?.10:.12);
        commit();bus.emit('insight',{amount,fragment});
      }
      if(unlocked){commit();bus.emit('initiation',m);}
      return true;
    }
    function update(dt,s){
      if(!m.playing||!Number.isFinite(dt)||dt<=0)return;
      dt=Math.min(.3,dt);
      m.burst=Math.max(0,m.burst-dt/2.35);
      if(!s.sitting||s.sit<.98||s.speed>.12){if(m.settled)pause();return;}
      m.settled=true;
      if(m.bag.clarity>0){m.bag.clarity=Math.max(0,m.bag.clarity-dt);dirty=true;if(!m.bag.clarity)recalc();}
      if(m.wound>0){m.wound=Math.max(0,m.wound-dt*(1+.83*weight(4)));dirty=true;if(!m.wound){commit();say('healed');}}
      m.phase+=dt/stats.period;
      if(m.phase>=1){
        m.phase%=1;
        if(!m.used&&m.combo)m.combo=weight(5)>0?Math.floor(m.combo*.5):0;
        m.used=false;
      }
      m.breath=.5-.5*Math.cos(m.phase*Math.PI*2);
      if(!m.full&&!m.complete){
        const rate=(.95+.64*m.breath+m.limit*.00065)*m.multiplier*stats.gain;
        earn(rate*dt);
      }
      if(dirty&&(delay+=dt)>3)save();
    }
    function equip(kind,id){
      if(!Number.isInteger(id)||!m.playing)return false;
      if(kind==='main'||kind==='aux'){
        if(id!==-1&&(!books[id]||!has(m.books,id)))return false;
        const other=kind==='main'?'aux':'main';
        if(id>=0&&id===m[other])m[other]=m[kind];
      }else if(kind==='blade'){
        if(!blades[id]||!has(m.blades,id))return false;
      }else if(kind==='relic'){
        if(id!==-1&&(!relics[id]||!has(m.relics,id)))return false;
      }else return false;
      m[kind]=id;commit();bus.emit('gear',kind,id);return true;
    }
    function learn(kind,id){
      const key=kind==='book'?'books':kind==='blade'?'blades':'relics';
      if(has(m[key],id))return false;
      m[key]|=1<<id;
      if(kind==='book'&&m.main<0)m.main=id;
      if(kind==='relic'&&m.relic<0)m.relic=id;
      dirty=true;recalc();return true;
    }
    function seal(i){
      if(!int(i,0,4)||has(m.seals,i))return false;
      m.seals|=1<<i;dirty=true;recalc();say('seal',i);return true;
    }
    function gate(ignoreRoof=false){
      if(!m.playing)return '请先踏入仙途';
      if(!m.initiated)return '叩见守阙剑灵后，打坐纳气一次。';
      if(m.complete)return '';
      if(!m.full)return '先在'+m.realm+'圆满时蓄满道行，再迎天劫。';
      if(m.level!==5)return '';
      if(m.seals!==31)return '参悟各城碑刻或化解奇遇，集齐五枚灵印。';
      if(!m.bag.brews&&m.blades===1&&!m.relics)return '炼成一炉丹药，或寻一件法宝。';
      if(count(m.tablets)<6)return '先参悟六座楼的剑碑。';
      if(!ignoreRoof&&!m.summit)return '御剑登临凌霄楼顶，在金莲上引雷。';
      return '';
    }
    function resolve(pass){
      if(!m.playing||m.complete||!m.full)return false;
      if(pass){
        m.level++;m.part=0;m.points=0;m.wound=0;m.stones+=32*m.level;
        m.awakened=true;m.bag.won=m.complete;
        if(m.complete)m.ending=m.cycle>0&&m.tablets===4095&&m.boxes===16777215&&m.karma>=4?2:1;
        resetTiming();commit();say(m.complete?'ascended':'advance',m.realm);
      }else{
        m.points=m.limit*.8;m.wound=Math.max(5,Math.round((m.root===2?.30:1)*36*(1-Math.min(.69,stats.mind/155))));
        commit();say('wounded',m.wound);
      }
      return true;
    }
    function vein(){
      return cities[m.city][1]+' · '+(m.night?'月夜':'晨曦')+' '+(+stats.vein.toFixed(2))+'×';
    }
    sow();recalc();
    return {state:m,bus,realms,weight,update,gather,commit,save,snapshot,preview,restore,create,roll,select,reset,play,gate,resolve,
      now,bond,earnScaled,consume,addPill,giftPill,resonate,bless,elapse,
      get active(){return active;},get migrated(){return migrated;},get damaged(){return damaged;},
      slot(i){return slots[i];},count:()=>count(m.seals),rng,recalc,infuse,visit,vein,pause,learn,equip,seal,
      away(){if(m.playing){pause();save(true);}},
      resume(){if(m.playing){offline();save(true);bus.emit('changed',m);}},
      leave(){pause();m.burst=0;},advance(){if(m.full){bus.emit('trial');return true;}return false;}
    };
  };
  window.createCultivation=window.createCultivationSystem;
})();
