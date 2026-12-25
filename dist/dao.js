/* Five-city apothecary and trial mechanics. No renderer, real clock or DOM. */
(function(){
  'use strict';
  const herbs=[
    {name:'承露玉髓',city:'玉京',place:'凌云桥',color:'#9ef2ef',hue:0x56e0d7,verse:'明月落玉盏，清露凝作花。'},
    {name:'昆仑寒玉',city:'昆仑',place:'昆仑玉阶',color:'#b6c8ff',hue:0x869eff,verse:'生于北辰积雪，入夜自有霜光。'},
    {name:'扶桑灵芝',city:'扶桑',place:'朝阳道',color:'#ffca77',hue:0xffa444,verse:'花随曦光转，藏一缕初阳。'},
    {name:'蓬莱碧莲',city:'蓬莱',place:'临海道',color:'#89e8ff',hue:0x36bde8,verse:'潮来如珠，潮去如星。'},
    {name:'绛霞兰',city:'瑶台',place:'花间道',color:'#ffb4cf',hue:0xfe78ab,verse:'花开一夕，天边尽染胭脂。'}
  ];
  const recipes=[
    {name:'归元丹',cost:[0],tint:'#b1f5d9',effect:'化清露为道行，补当前阶段的 22%，至少 45 点。余量可带到下一小阶。',short:'道行 +22%'},
    {name:'御风丹',cost:[1,2],tint:'#ffda99',effect:'自由御剑时速度提升 25%，累计飞行 90 秒。',short:'剑速 +25%'},
    {name:'护心丹',cost:[3,4],tint:'#ebbfff',effect:'在下一次正式天劫中，替你挡下一道未能避开的劫雷。',short:'自动挡雷一次'},
    {name:'筑基丹',cost:[0,2],tint:'#efd799',effect:'正式破境时额外凝聚一层灵盾。若仍在炼气境，额外凝聚两层。',short:'破境灵盾 +1 或 +2'},
    {name:'凝神丹',cost:[1,4],tint:'#dad7ff',effect:'立即化解心魔创伤，神识 +16，聚气加快 42%，可维持 120 秒打坐。',short:'宁神祛魔'},
    {name:'避雷丹',cost:[1,3],tint:'#b3e5ff',effect:'迎劫中按 Q 或点「避雷丹」，抵挡下一道雷。也可在此提前服用。',short:'主动避雷一次'},
    {name:'玄元破境丹',level:2,tier:2,cost:[0,1,3],tint:'#ffdf97',effect:'补当前阶段 40% 道行。亲手精控三段火候所得极品，另享 60 秒顿悟，打坐与历练道行翻倍。',short:'道行 +40%'},
    {name:'九转神霄丹',level:3,tier:3,cost:[1,3,4],tint:'#d5bbff',effect:'在正式天劫中复燃一盏熄灭的心灯，重聚护盾。心灯完好时无需服用。',short:'续灯聚盾'},
    {name:'剑魄灵液',level:1,tier:1,cost:[0,2,4],tint:'#ffb992',effect:'剑诀威力提升 45%，斩击时剑气分裂，持续 120 秒。',short:'剑气分光'}
  ];
  const cap=(n,hi=1)=>Math.max(0,Math.min(hi,n));
  const int=(n,hi=999)=>Number.isSafeInteger(n)?cap(n,hi):0;
  const list=(a,n,hi)=>Array.from({length:n},(_,i)=>int(Array.isArray(a)?a[i]:0,hi));
  function inventory(raw={}){
    const d=raw&&typeof raw==='object'?raw:{};
    const timer=(n,max)=>Number.isFinite(n)?cap(n,max):0;
    return {plants:list(d.plants,5),elixirs:list(d.elixirs,9),prime:list(d.prime,9),seen:int(d.seen,31),
      harvests:int(d.harvests,999999),brews:int(d.brews,999999),caught:int(d.caught,99999),
      petals:list(d.petals,15,Number.MAX_SAFE_INTEGER),wind:timer(d.wind,135),
      ward:d.ward===true,foundation:d.foundation===true,antidote:d.antidote===true,
      clarity:timer(d.clarity,180),insight:timer(d.insight,90),boil:timer(d.boil,15),soul:timer(d.soul,180),tide:timer(d.tide,3600),
      pages:int(d.pages),formula:int(d.formula,7),shards:int(d.shards),substitute:int(d.substitute),lightning:int(d.lightning),
      won:d.won===true,best:int(d.best,9),practiceBest:int(d.practiceBest,9)};
  }
  function createInventoryAndAlchemy(practice,now=()=>Date.now()){
    const qi=practice.state,b=qi.bag;
    let delay=0;
    function regrowth(slot){
      if(!Number.isInteger(slot)||slot<0||slot>=b.petals.length)return Infinity;
      const remain=(b.petals[slot]-now())/1000;
      return remain>36?0:Math.max(0,remain);
    }
    function pick(slot){
      if(!qi.playing||regrowth(slot)>0)return false;
      const type=slot%5;
      if(b.plants[type]>=999)return false;
      const bonus=practice.rng()<(type===3?.44:.03)+.002*qi.stats.luck;
      const picked=Math.min(999-b.plants[type],bonus?2:1);
      b.plants[type]+=picked;b.seen|=1<<type;
      if(type===1&&qi.night)qi.stars++;
      if(type===4)qi.notes++;
      if(type===2&&!qi.night)qi.stones+=2;
      b.petals[slot]=now()+36000;
      b.harvests++;practice.commit();return picked;
    }
    function locked(i){
      const recipe=recipes[i];
      if(!Number.isInteger(i)||!recipe)return '丹方未录';
      if(!recipe.tier)return '';
      if(qi.level<recipe.level)return '修至'+window.BaiyuChronicle.realms[recipe.level]+'方可开炉';
      if(qi.home[2]<recipe.tier&&!(b.formula&(1<<(i-6))))return '洞府丹鼎升至 '+recipe.tier+' 级，或以 '+recipe.tier+' 页丹方残卷参悟';
      return '';
    }
    function canMake(i){
      return !locked(i)&&b.elixirs[i]<999&&recipes[i].cost.every(id=>b.plants[id]>0);
    }
    let furnace=null;
    function light(i){
      if(!qi.playing||furnace||!canMake(i))return false;
      furnace={index:i,active:true,heat:.1,phase:0,progress:0,inside:false,duration:0,scorched:false,
        low:.29-qi.stats.fire,high:.6+qi.stats.fire,auto:false,held:false,started:false,done:false,quality:0,amount:0,
        quick:qi.home[2]>=4,assisted:false,prime:false,pure:0,center:false,singed:false};
      return true;
    }
    function tend(dt){
      const f=furnace;
      if(!f||!f.active||!Number.isFinite(dt)||dt<=0)return;
      // The reader can study the furnace before the first stroke of the fan.
      if(!f.started){
        if(!f.held&&!f.auto)return;
        f.started=true;
      }
      const steps=Math.ceil(Math.min(.25,dt)*80);
      const t=Math.min(.25,dt)/steps;
      for(let i=0;i<steps&&f.active;i++){
        if(f.auto){
          f.assisted=true;
          if(f.heat<(f.low+f.high)*.5-.068)f.held=true;
          if(f.heat>(f.low+f.high)*.5+.061)f.held=false;
        }
        f.duration+=t;
        f.heat=cap(f.heat+t*(f.held?.42:-.255)*(f.auto&&f.quick?2.6:1));
        if(f.heat>.94)f.scorched=f.singed=true;
        if(f.heat<.78)f.scorched=false;
        f.inside=!f.scorched&&f.heat>=f.low&&f.heat<=f.high;
        f.center=f.inside&&Math.abs(f.heat-(f.low+f.high)*.5)<=(f.high-f.low)*.34;
        if(!f.inside)continue;
        f.progress+=t/(f.auto?(f.quick?.68:3.1):1.72);
        if(!f.auto){
          f.quality+=t/5.16;
          if(f.center)f.pure+=t/5.16;
        }
        if(f.progress<1)continue;
        f.progress=0;f.phase++;
        if(f.phase===3){
          f.active=false;f.held=false;
          if(!canMake(f.index))return;
          const skilled=!f.assisted&&f.quality>.98&&f.duration<10.5;
          f.blessed=practice.rng()<qi.stats.extra;
          const count=1+Number(skilled||f.quick&&f.assisted)+Number(f.blessed);
          f.prime=skilled&&!f.singed&&f.pure>=.60;
          f.amount=practice.addPill(f.index,count,f.prime);
          for(const herb of recipes[f.index].cost)b.plants[herb]--;
          b.brews++;f.done=true;practice.commit();
        }else{
          [f.low,f.high]=f.phase===1?[.58,.88]:[.22,.54];
          f.low=Math.max(0,f.low-qi.stats.fire);f.high=cap(f.high+qi.stats.fire,.93);f.inside=f.center=false;
        }
      }
    }
    function reason(i){
      if(!Number.isInteger(i)||!b.elixirs[i])return '尚未炼成';
      if((i===0||i===6)&&(qi.full||qi.complete||qi.burst>0))return qi.complete?'已飞升':qi.full?'灵气已满':'正在破境';
      if(i===1&&b.wind>0)return '御风中';
      if(i===2&&b.ward)return '已护心';
      if(i===3&&b.foundation)return '灵盾已备';
      if(i===4&&b.clarity>0&&!qi.wound)return '凝神中';
      if(i===5&&b.antidote)return '已避雷';
      if(i===7)return '迎劫中使用';
      if(i===8&&b.soul>0)return '剑魄入锋';
      return '';
    }
    let gain=0;
    function dose(i){
      if(qi.full||qi.complete||i!==0&&i!==6)return 0;
      const base=i===0?Math.max(45,Math.ceil(qi.limit*.22)):Math.ceil(qi.limit*.4);
      const amount=Math.ceil(base*qi.stats.potency)*(b.tide>0?2:1);
      const room=window.BaiyuChronicle.costs[qi.level].slice(qi.part).reduce((a,n)=>a+n,0)-qi.points;
      return Math.max(0,Math.min(room,amount));
    }
    function drink(i){
      gain=0;
      if(!qi.playing||reason(i)||furnace?.active)return false;
      const prime=b.prime[i]>0,potency=qi.stats.potency;
      if(!practice.consume(i))return false;
      if(i===0||i===6){
        gain=practice.infuse(dose(i));
        if(i===6&&prime)b.insight=60*potency;
      }
      if(i===1)b.wind=90*potency;
      if(i===2)b.ward=true;
      if(i===3)b.foundation=true;
      if(i===4){qi.wound=0;b.clarity=120*potency;}
      if(i===5)b.antidote=true;
      if(i===8)b.soul=120*potency;
      practice.commit();return true;
    }
    function fly(dt){
      if(b.wind<=0)return;
      b.wind=Math.max(0,b.wind-dt);
      if((delay+=dt)>2||!b.wind){practice.commit();delay=0;}
    }
    return {bag:b,regrowth,pick,locked,canMake,light,tend,dose,get gain(){return gain;},get fire(){return furnace;},
      putOut(){furnace=null;},reason,drink,fly,flush(){if(delay>0){delay=0;practice.commit();}}};
  }

  // One fixed, shared clock powers the telegraph, movement, and damage test.
  // Practice can select the six skies without moving the save to another realm.
  function createTribulationSystem(practice,signal=()=>{}){
    const s={running:false,paused:false,ended:false,passed:false,official:false};
    const m=practice.state,bag=m.bag;
    const eligible=()=>!practice.gate();
    const awake=()=>s.running&&!s.paused&&!s.ended;
    const canCut=()=>awake()&&s.launch<=0&&!s.seal;
    function prepare(official=false,reduced=false,lesson=0){
      if(s.running||!m.playing||!m.initiated||(official&&!eligible()))return false;
      if(!official&&(!Number.isInteger(lesson)||lesson<0||lesson>5))return false;
      const source=official?m.level:lesson,cycle=official?m.cycle:0;
      const count=official?m.thunder:window.BaiyuChronicle.thunder[source];
      const shield=official?Math.min(5,m.stats.shield):0;
      const foundation=official&&bag.foundation?(source===0?2:1):0;
      Object.assign(s,{running:true,paused:false,ended:false,passed:false,official,
        count,source,cycle,hearts:3,armor:shield+foundation,capacity:Math.max(1,shield+foundation),
        foundation,consumed:false,number:0,avoided:0,seals:0,time:0,clock:0,
        lane:0,steer:0,aim:0,aimB:null,locked:false,seal:false,shield:0,glow:0,hurt:0,cool:0,
        feedback:'',feedbackTime:0,hitLane:0,hitOther:null,charge:0,flightTime:0,quiet:reduced,
        finish:0,elapsed:0,launch:reduced?.65:1.9,exiting:false,
        chain:0,counter:false,star:false,cut:0,cutKind:'',cutSide:0,purged:false,
        breaks:0,ripostes:0,stars:0,slain:0,bonus:0,merit:0,extraStones:0,
        hitKind:'',grace:0,allies:[],array:0,cinematic:0,guardPulse:0,learned:false});
      next();return true;
    }
    function windowWidth(){
      // Each demon obscures a fifth of the gold ring. The ring is restored
      // as soon as it is cut, even if the warning has already begun.
      s.window=Math.max(.21,s.fullWindow*(1-.21*s.phantoms));
    }
    function next(){
      const n=s.number+1,first=s.source===0&&!s.official;
      s.finale=n===9;
      s.dual=s.source>=1&&(n===2||n===4||n===6&&s.source<3||n===7&&s.source>=3);
      s.illusion=s.source>=3&&(n===3||n===6);
      s.phantoms=s.illusion&&!s.purged?2:0;s.purged=false;
      if(s.finale){
        s.array=m.home?.[0]||0;
        for(let i=0;i<5;i++)if(m.bonds?.[i]>=80)s.allies.push(i);
        s.grace=s.allies.length+Number(s.array>=3);
        s.armor+=s.grace;s.capacity+=s.grace;
      }
      s.duration=(first?4.65-.37*s.number:4.06-.164*s.number-.061*s.source)
        +(s.quiet?.62:0)-Math.min(.39,.105*s.cycle)+(s.illusion?.72:s.finale?2.15:0);
      const lock=(s.quiet?2.18:1.82)-Math.min(.51,s.cycle*.11)+(s.finale?.6:0);
      s.lockTime=Math.min(lock,s.duration-.44);
      s.fullWindow=Math.min(s.lockTime-.1,Math.max(.36,(first?1.25:1.08-.054*s.number-.047*s.source+m.stats.guard)
        +(s.quiet?.33:0)-Math.min(.24,s.cycle*.07)-(s.official&&m.wound>0?.11:0)+s.grace*.066));
      windowWidth();
      s.remaining=s.duration;s.clock=0;s.charge=0;s.locked=s.seal=false;
      s.aim=s.lane;s.aimB=null;s.safe=0;
      if(s.finale)signal('descent',s);
      if(s.phantoms)signal('haunt',s);
    }
    function say(text,seconds=.9){s.feedback=text;s.feedbackTime=seconds;}
    function guard(){
      if(!canCut()||s.cool>0&&s.remaining>s.window)return false;
      if(s.remaining>s.window){say('金环相合时再结印',.64);s.cool=.26;return false;}
      s.seal=true;s.shield=1;say('已结印',s.remaining);signal('guard',s);return true;
    }
    function pill(id=5){
      if(!awake()||!s.official||(id!==5&&id!==7))return false;
      if(id===5?bag.antidote:s.hearts>=3)return false;
      if(!practice.consume(id))return false;
      if(id===7){
        s.hearts++;s.armor=s.capacity+Number(m.stats.style==='elixir');
        s.shield=s.guardPulse=1;say('神霄还灯 · 灵盾重聚');
      }else{bag.antidote=true;say('避雷丹已化 · 下一雷无伤');}
      practice.commit();signal('pill',s);return true;
    }
    function outside(){
      return s.locked&&Math.abs(s.lane-s.aim)>(s.dual?2.68:2.25)&&
        (s.aimB===null||Math.abs(s.lane-s.aimB)>2.68);
    }
    function cut(kind,side=0){
      s.cut=1;s.cutKind=kind;s.cutSide=side;signal('cut',s);
    }
    function strike(){
      if(!canCut()||s.cut>.76)return false;
      if(s.phantoms>0){
        const both=m.stats.style==='sword'||bag.soul>0;
        const number=both?s.phantoms:1,side=both?0:s.phantoms===2?-1:1;
        s.phantoms-=number;s.slain+=number;windowWidth();
        cut('phantom',side);say(s.phantoms?'一影已灭 · 再斩':'魔障尽散 · 金环复明',.65);
        return true;
      }
      if(!s.counter||s.finale&&s.charge<.55)return false;
      cut('sword');impact('sword');return true;
    }
    function talisman(){
      if(!canCut()||!s.official||!bag.lightning||s.star||s.cut>.76||s.finale&&s.charge<.55)return false;
      bag.lightning--;practice.commit();
      cut('charm');impact('charm');return true;
    }
    function finish(){
      s.ended=true;s.passed=s.hearts>0;s.finish=0;
      const score=s.seals+s.avoided+s.breaks;
      if(s.official){
        bag.best=Math.max(bag.best,score);bag.caught+=s.seals;
        if(s.source===6){if(s.passed)m.stones+=30;}
        else practice.resolve(s.passed);
        // The old stage was full. Settle sword merit in the new stage,
        // never on abandon or failure. Ascendants are paid in spirit stones.
        if(s.passed&&s.merit>0){
          if(m.complete){s.extraStones=Math.round(120*s.merit);m.stones+=s.extraStones;}
          else s.bonus=practice.earnScaled(20*s.ripostes+10*s.stars,s.merit);
        }
      }else{
        bag.practiceBest=Math.max(bag.practiceBest,score);
        if(s.passed&&!m.duel){
          m.duel=true;m.stones+=18;practice.learn('book',1);s.learned=true;
        }
      }
      practice.commit();signal(s.passed?'won':'lost',s);
    }
    function impact(breaker=''){
      if(s.foundation&&!s.consumed){s.consumed=true;bag.foundation=false;practice.commit();}
      s.counter=s.star=false;s.hitKind=breaker;
      let outcome;
      if(breaker){
        s.breaks++;s.shield=1;
        if(breaker==='star'){s.stars++;s.merit+=.14;outcome='星河剑阵 · 劫云破';}
        else if(breaker==='sword'){s.ripostes++;s.merit+=.26;outcome='剑指苍穹 · 一剑破云';}
        else outcome='剑符焚天 · 劫雷已散';
      }else if(s.seal){
        s.seals++;s.shield=1;outcome='引雷入剑';
        if(s.number+1<s.count){
          if(m.stats.style==='star'&&(s.source>0||s.official))s.star=true;
          else if(s.source>0&&++s.chain===2){s.chain=0;s.counter=true;}
        }
      }else if(outside()){
        s.avoided++;outcome='御剑避雷';
      }else if(s.official&&bag.antidote){
        bag.antidote=false;s.shield=1;practice.commit();outcome='避雷丹化解劫雷';
      }else if(s.armor>0){
        s.armor--;s.shield=.98;outcome='罡气护体 · 灵盾余 '+s.armor+' 层';
        if(!s.armor&&s.official&&m.stats.style==='elixir'&&practice.resonate()){
          s.purged=true;s.armor=1;s.guardPulse=1;outcome='护心反震 · 魔障尽散';
        }
      }else if(s.official&&bag.ward){
        bag.ward=false;s.shield=1;practice.commit();outcome='护心丹挡下劫雷';
      }else if(s.official&&s.hearts===1&&bag.substitute){
        bag.substitute--;s.shield=s.guardPulse=1;practice.commit();outcome='玉符碎 · 心灯未灭';
      }else{s.hearts--;s.hurt=1;outcome='中雷 · 心灯熄灭一盏';}
      if(!s.seal)s.chain=0;
      s.hitLane=s.seal||s.shield>.75?s.lane:s.aim;
      s.hitOther=!breaker&&s.aimB!==null?(Math.abs(s.hitLane-s.aimB)<2.68?s.aim:s.aimB):null;
      s.number++;s.glow=1;say(outcome,1.12);
      signal('strike',s);
      if(s.hearts===0||s.number===s.count)finish();else next();
    }
    function step(dt){
      const speed=1-.79*s.cinematic;
      s.time+=dt*speed;s.flightTime+=dt*speed;
      s.glow=Math.max(0,s.glow-dt/1.12);s.hurt=Math.max(0,s.hurt-dt/.67);
      s.cool=Math.max(0,s.cool-dt);s.feedbackTime=Math.max(0,s.feedbackTime-dt);
      s.cut=Math.max(0,s.cut-dt/(s.cutKind==='phantom'?.68:1.18));
      s.guardPulse=Math.max(0,s.guardPulse-dt/.84);
      if(!s.seal||s.ended)s.shield=Math.max(0,s.shield-dt/.89);
      if(s.ended){s.cinematic=Math.max(0,s.cinematic-dt/1.09);s.finish+=dt;if(s.finish>=3.1)s.exiting=true;return;}
      const target=5.3*Math.max(-1,Math.min(1,s.steer));
      s.lane+=(target-s.lane)*(1-Math.exp(-dt*4));
      if(s.launch>0){s.launch=Math.max(0,s.launch-dt);return;}
      s.elapsed+=dt;s.clock+=dt;
      s.remaining=Math.max(0,s.duration-s.clock);
      s.charge=1-s.remaining/s.duration;
      if(s.finale&&!s.quiet){
        const f=cap(s.charge*2.4);s.cinematic=f*f*(3-2*f);
      }
      if(!s.locked){
        s.aim=s.lane;
        if(s.remaining<=s.lockTime){
          if(s.dual){
            const side=Math.abs(s.lane)>.1?Math.sign(s.lane):s.number%4===1?-1:1;
            s.aim=side*5.3;s.aimB=0;
          }
          s.locked=true;s.safe=s.aim>0?-1:1;signal('locked',s);
        }
      }
      if(s.star&&s.charge>=(s.finale?.66:.42)){cut('star');impact('star');}
      else if(s.remaining<=.00001)impact();
    }
    function update(dt){
      if(!s.running||s.paused||s.exiting||!Number.isFinite(dt)||dt<=0)return;
      const full=Math.min(.25,dt),n=Math.ceil(full/.016);
      for(let i=0;i<n;i++)step(full/n);
    }
    function close(){s.running=s.paused=s.ended=s.exiting=false;s.steer=s.shield=s.glow=s.hurt=s.cinematic=0;}
    return {state:s,prepare,eligible,guard,pill,strike,talisman,outside,update,close};
  }
  window.createInventoryAndAlchemy=createInventoryAndAlchemy;
  window.createTribulationSystem=createTribulationSystem;
  window.BaiyuDao={herbs,recipes,inventory,apothecary:createInventoryAndAlchemy,trial:createTribulationSystem};
})();
