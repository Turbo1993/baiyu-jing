/* V4 progression, inventory and estate. All saves, planting times and RNG are
   in memory. No browser, network or machine-local game state is accessed. */
const A=require('node:assert/strict');
global.window={};
for(const f of ['chronicle','dao','cultivation','estate','scrolls','quests'])require('../dist/'+f+'.js');
const C=window.BaiyuChronicle,E=window.BaiyuEstate,D=window.BaiyuDao;
const current='baiyujing.cultivation.v4',previous='baiyujing.cultivation.v2';
const near=(x,y)=>A(Math.abs(x-y)<1e-7,x+' != '+y);
const clone=v=>JSON.parse(JSON.stringify(v));
const shelf=()=>{const map=new Map();return{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),map};};
function setup(root=0,roll=.97){
  const storage=shelf(),clock={time:1_765_000_000_000},opts={rng:()=>roll,storage,now:()=>clock.time};
  const make=()=>window.createCultivationSystem(opts),p=make(),m=p.state,b=m.bag;
  A(p.create(root,'无尘'));p.play(true);m.initiated=m.bridge=true;m.met=1;p.commit();
  const act=(s,i)=>E.act(p,{},s,i),shop=window.createInventoryAndAlchemy(p,opts.now);
  return {storage,clock,opts,make,p,m,b,shop,act};
}
function brew(shop,index,mode,hz){
  A(shop.light(index));const f=shop.fire;
  for(let wait=0;wait<80;wait++)shop.tend(.25);
  A(!f.started);near(f.duration,0);near(f.heat,.1);
  f.auto=mode!=='manual';
  for(let t=0;t<hz*23&&f.active;t++){
    if(mode==='blend'&&t>hz)f.auto=false;
    if(!f.auto){
      const mid=(f.low+f.high)/2;
      if(f.heat<mid-.076)f.held=true;
      if(f.heat>mid+.074)f.held=false;
    }
    shop.tend(1/hz);
  }
  A(f.done);shop.putOut();return f;
}
{
  // Fixed old serialization shape, including nonempty books, lore, buffs,
  // an ascendant and two ordinary players. All old fields must round-trip.
  function old(name,level,city){
    return {name,created:true,root:city%3,luck:11,rolls:1,level,part:level===6?0:2,
      points:level===6?0:75.625,seals:13,visits:31,met:23,initiated:true,bridge:true,awakened:true,
      stones:1234,stars:98,notes:41,heart:8,karma:-3,wound:16.5,polish:5,cycle:1,inherit:17,archive:321,
      books:127,main:1,aux:2,blades:31,blade:1,relics:31,relic:3,tablets:197,boxes:77777,
      events:[1,2,3,0],tasks:111,quest:7,kills:987,duel:true,demon:false,best:[3,1,2],wins:37,
      starsBest:2,city,night:false,stamp:1_765_000_000_000,ending:level===6?1:0,homeGift:true,
      bag:{plants:[31,14,11,15,94],elixirs:[3,4,8,9,10,999],seen:31,harvests:75,brews:88,caught:5,
        petals:Array.from({length:15},(_,i)=>1_765_000_008_000+i),wind:44.625,
        ward:true,foundation:true,antidote:false,clarity:99.5,won:level===6,best:6,practiceBest:2}};
  }
  const slots=[old('玉雪',3,1),old('云影',4,3),old('南宸',6,4)];
  const raw=JSON.stringify({version:2,game:'白玉京',active:1,slots}),s=shelf();s.setItem(previous,raw);
  const opts={storage:s,rng:()=>.45,now:()=>1_765_000_000_000};
  const p=window.createCultivationSystem(opts);A(p.migrated&&!p.damaged);A.equal(p.active,1);A(!s.getItem(current));
  for(const i of [1,2,0]){
    if(p.active!==i)A(p.select(i));
    const m=p.snapshot().journey,q=slots[i];
    for(const k of Object.keys(q))if(k!=='bag')A.deepEqual(m[k],q[k],k);
    for(const k of Object.keys(q.bag))A.deepEqual(k==='elixirs'?m.bag[k].slice(0,6):m.bag[k],q.bag[k],k);
    A.deepEqual(m.home,[0,0,0,0]);A.deepEqual(m.bonds,[1,1,1,0,1]);A.deepEqual(m.bag.elixirs.slice(6),[0,0,0]);
    const page=JSON.stringify({version:2,game:'白玉京',journey:q});A(p.restore(page));
    A.equal(p.active,i);A.equal(s.getItem(previous),raw);
  }
  p.play(true);p.state.weatherNext=1_765_100_002_003;p.state.weatherWins=12;p.commit();
  const second=window.createCultivationSystem(opts);A(!second.damaged&&!second.migrated);
  A.deepEqual(second.snapshot(),p.snapshot());A.equal(second.state.weatherNext,1_765_100_002_003);
  A.equal(second.slot(2).name,'南宸');A.equal(s.getItem(previous),raw);
  const base=p.snapshot();
  for(const [key,value] of [['home',[4,3,-1,5]],['sown',[0,0,0]],['bonds',[1,2,3,4,101]],['edge',[8,8,11,1,2]],
      ['craft',[0,0,0,0,6]],['bosses',32],['weatherNext',-1],['bondQuests',32768],['weatherWins',1e7]]){
    const bad=clone(base);bad.journey[key]=value;A(!p.restore(JSON.stringify(bad)));A.deepEqual(p.snapshot(),base);
  }
  for(const [key,value] of [['elixirs',[0]],['prime',[17,0,0,0,0,0,0,0,0]],['soul',190],['pages',-1],['substitute',1000],['formula',9]]){
    const bad=clone(base);bad.journey.bag[key]=value;A(!p.restore(JSON.stringify(bad)));A.deepEqual(p.snapshot(),base);
  }
  for(const n of [3,6]){
    const oldBag={plants:[1,2,3,4,5],elixirs:Array(n).fill(7)};
    const v20=JSON.stringify({game:'白玉京',version:20,level:4,points:333,seals:17,bag:oldBag});
    A(p.restore(v20));A.deepEqual(p.state.bag.elixirs.slice(0,n),oldBag.elixirs);
  }
}
console.log('Verified all three v2 slots, older imports, lossless v4 reload and rejection of damaged estate data.');
{
  const {p,m,b,act,clock,make}=setup();
  m.stones=0;const before=p.snapshot();act('up',1);act('buy',0);act('up',-1);act('buy',77);A.deepEqual(p.snapshot(),before);
  m.stones=100000;b.seen=31;b.plants.fill(110);p.commit();
  const start=m.stats.gain;
  let gold=0;
  for(let room=0;room<4;room++)for(let tier=1;tier<=5;tier++){
    const price=E.upgradePrice(m,room),[[,n],[herb,a]]=price,stock=b.plants[herb],stones=m.stones;
    act('up',room);A.equal(m.home[room],tier);A.equal(b.plants[herb],stock-a);A.equal(m.stones,stones-n);gold+=n;
    if(room===0){near(m.stats.gain,start*(1+C.matrixBonus[tier]));A.equal(m.stats.offlineHours,C.offlineHours[tier]);}
    if(room===1){A.equal(E.farm(p).length,tier);A.equal(new Set(m.crop.slice(0,tier)).size,tier);}
    if(tier===5){const old=m.stones;act('up',room);A.equal(old,m.stones);}
  }
  A.equal(m.stones,100000-gold);A.equal(gold,1792);
  const time0=clock.time;p.away();clock.time+=25*3600000;
  let report;p.bus.on('offline',v=>report=v);p.resume();A.equal(report.seconds,86400);
  const restored=make();A.deepEqual(restored.state.home,[5,5,5,5]);
  A.deepEqual(E.farm(restored).map(q=>q.stock),[8,8,8,8,8]);
  const old=clone(b.plants);act('gather');A.deepEqual(b.plants,old.map(n=>n+8));
  const once=p.snapshot();act('gather');A.deepEqual(p.snapshot(),once);
  clock.time+=40001;const mid=clone(b.plants);act('gather');A.deepEqual(b.plants,mid.map(n=>n+1));
  clock.time=time0;act('gather');A.deepEqual(b.plants,mid.map(n=>n+1));
}
{
  const {p,m,b,act,clock,make}=setup();
  m.stones=9999;b.plants.fill(26);b.seen=9;m.bosses=31;p.commit();
  A.equal(E.upgradePrice(m,0)[0][1],14);
  act('up',1);A.equal(m.crop[0],0);act('crop',0);A.equal(m.crop[0],3);
  clock.time+=180000;A.equal(E.farm(p)[0].stock,1);
  act('crop',0);A.equal(m.crop[0],3,'a mature crop cannot be discarded');
  act('up',1);near(E.farm(p)[0].progress,.5);
  clock.time+=48000;A.equal(E.farm(make())[0].stock,2);
  b.plants[3]=998;act('gather');A.equal(b.plants[3],999);
  A.equal(E.farm(p)[0].stock,1,'retain overflow until there is room');
  b.plants[3]--;act('gather');A.equal(E.farm(p)[0].stock,0);
  const beds=clone(m.crop);A(p.select(1));A.equal(m.home[1],0);
  p.create(1,'望舒');p.commit();A(p.select(0));A.deepEqual(m.crop,beds);
}
console.log('Verified 20 estate upgrades, blueprint discount, 24-hour offline cap, staggered herb growth, harvest and overflow.');
{
  const {p,m,b,act,make}=setup();m.stones=50000;m.visits=31;m.relics=m.blades=31;p.commit();
  for(const [i,[,price,k]] of E.ware.entries()){
    const balance=m.stones;act('buy',i);A.equal(m.stones,balance-price);
    A.equal(typeof k==='number'?b.plants[k]:m[k]??b[k],1);
  }
  A.equal(b.seen,31);
  for(let i=0;i<6;i++)act('buy',2);
  for(const i of [6,7,8]){
    const before=b.pages;
    act('study',i);A.equal(b.pages,before-D.recipes[i].tier);
    act('study',i);A.equal(b.pages,before-D.recipes[i].tier);
  }
  A.equal(b.formula,7);
  m.home[3]=5;m.stars=m.notes=150;b.shards=25;p.commit();
  for(let id=0;id<5;id++){
    A(p.equip('blade',id));A(p.equip('relic',id));const start=m.stats.damage;
    for(let j=1;j<=10;j++){
      act('forge',0);A.equal(m.edge[id],j);
      if(j<=5){act('forge',1);A.equal(m.craft[id],j);}
      A.equal(m.stats.awakening,j>=6?id:-1);
    }
    A(m.stats.damage>start);
    const cap=p.snapshot();act('forge',0);act('forge',1);A.deepEqual(p.snapshot(),cap);
  }
  A.equal(b.shards,0);A.deepEqual(make().snapshot(),p.snapshot());
  for(let court=0;court<4;court++){
    const html=E.render(p,{court});A.match(html,/聚灵仙府/);A.doesNotMatch(html,/NaN|undefined|Infinity/);
  }
}
console.log('Verified market transactions, recipe scrolls, 50 weapon and 25 relic refinements, five awakenings and folio markup.');
for(const hz of [8,30,90]){
  const {p,m,b,shop,make}=setup();m.level=5;m.part=1;b.plants.fill(99);p.commit();
  for(const i of [6,7,8])A(!shop.canMake(i));
  m.home[2]=3;p.commit();
  for(const i of [6,7,8]){
    const f=brew(shop,i,'manual',hz);A.equal(f.amount,2);A(f.prime);A.equal(b.prime[i],2);
  }
  const fire=brew(shop,6,'blend',hz);A(!fire.prime);A.equal(b.prime[6],2);
  A(p.giftPill(6));A.equal(b.prime[6],1);
  const preview=shop.dose(6);
  A(shop.drink(6));A.equal(m.points,Math.ceil(m.limit*.4));A.equal(b.insight,60);
  near(preview,m.points);near(shop.gain,m.points);
  A(!shop.drink(7));A(!b.prime[6]);
  near(p.earnScaled(12,.12),2*Math.ceil(12+m.limit*.12));p.elapse(60);A.equal(b.insight,0);
  const base=m.stats.damage;A(shop.drink(8));A(!shop.drink(8));near(m.stats.damage,base*1.45);
  A.equal(b.soul,120);p.elapse(120);near(m.stats.damage,base);
  m.home[2]=4;p.commit();const quick=brew(shop,7,'auto',hz);A(quick.quick&&quick.duration<4);
  A.equal(quick.amount,2);A(!quick.prime);A.deepEqual(make().snapshot(),p.snapshot());
}
{
  for(let level=0;level<6;level++)for(let part=0;part<4;part++){
    const {p,m,b,shop}=setup();m.level=level;m.part=part;b.elixirs[0]=1;p.commit();
    const limit=m.limit;A(shop.drink(0));
    A.equal(m.points+(m.part>part?limit:0),Math.max(45,Math.ceil(limit*.22)));
  }
  for(const id of [6,7,8]){
    const {p,m,shop,b}=setup();
    b.formula=7;b.plants.fill(3);
    m.level=D.recipes[id].level-1;p.commit();A(!shop.canMake(id));
    m.level++;p.commit();A(shop.canMake(id));
  }
}
console.log('Verified 24 stage-relative doses, high-grade manual and quick alchemy, 2x inspiration and split sword buffs.');
{
  for(const [root,[style,,mains,kind,item]] of C.schools.entries()){
    const {m,b,shop,p}=setup(root);m.level=3;m.books=127;m.blades=m.relics=31;p.commit();
    for(const book of mains){
      A(p.equip('main',book));A(p.equip(kind,item));A.equal(m.stats.style,style);
      A(p.equip('main',0));A.equal(m.stats.style,'');
    }
    A(p.equip('main',mains[0]));
    if(style==='elixir'){
      const base=m.stats.damage;b.elixirs.fill(1);A(shop.drink(0));A.equal(m.points,Math.ceil(1.5*Math.ceil(m.limit*.22)));
      near(m.stats.damage,base*1.6);A.equal(b.boil,15);A(shop.drink(8));A.equal(b.soul,180);
      p.elapse(15);near(m.stats.damage,base*1.675);A(p.resonate());A(!p.resonate());A.equal(b.boil,15);
      p.elapse(180);near(m.stats.damage,base);
    }else{A(!p.resonate());if(style==='star')A(m.stats.guard>.32);}
    A.equal(p.bond(0,80),80);A.equal(p.bond(0,41),100);
    A(p.bless(82));A.equal(p.earnScaled(5,.05),2*Math.ceil(5+m.limit*.05));p.elapse(82);A.equal(b.tide,0);
  }
  const {p,m,b}=setup(0,0);m.level=5;p.commit();
  const insight=[];p.bus.on('insight',x=>insight.push(x));
  for(let i=0;i<2400&&m.combo<9;i++){
    p.update(.05,{sitting:true,sit:1,speed:0});
    if(m.perfect)p.gather();
  }
  A.equal(m.combo,9);A.equal(insight.length,2);A.equal(b.pages,2);
  for(const event of insight){A(event.fragment);A.equal(event.amount,Math.ceil(m.limit*.10));}
}
console.log('Verified six primary school builds, shield-triggered dosing, two insight bursts, affinity and a temporary weather multiplier.');
{
  // Affordability check using only actions from a new character. No seeded
  // stones, herb stock, quest flags, gear, skills or cultivation progress.
  const storage=shelf();let clock=1_000_000;
  const opts={storage,rng:()=>.37,now:()=>clock},p=window.createCultivationSystem(opts),m=p.state,b=m.bag;
  const q=window.createNpcAndQuests(p),shop=window.createInventoryAndAlchemy(p,opts.now);
  const act=(s,i)=>E.act(p,{},s,i);
  A(p.create(1,'流水'));p.play(true);q.meet(0);
  for(let step=0;step<100&&!m.initiated;step++){
    p.update(.1,{sitting:true,sit:1,speed:0});if(m.perfect)p.gather();
  }
  A(m.initiated);
  function cross(){
    if(!m.full)return;
    const t=window.createTribulationSystem(p),s=t.state;A(t.prepare(true));
    for(let i=0;i<900&&!s.ended;i++){if(s.remaining<=s.window)t.guard();t.update(.1);}
    A(s.passed);t.close();
  }
  for(let i=0;i<5;i++){
    p.visit(i,true);q.meet(i);if(i===2)q.answer(2,0);
    for(let k=0;k<3;k++)A(shop.pick(i+5*k));
    for(let j=0;j<12;j++)if(q.lore[j][1]===i)for(let t=0;t<3;t++){A(q.collect(j,t));cross();}
    if(i===0)act('up',0);
  }
  A(m.level>=2);const budget=m.stones;
  for(let i=1;i<4;i++)act('up',i);
  for(let i=0;i<6;i++)act('buy',i);
  for(let i=0;i<2;i++)act('forge',i);
  for(let i=0;i<3;i++)act('up',2);
  A.deepEqual(m.home,[1,1,4,1]);A.equal(b.substitute,1);A.equal(b.lightning,1);
  A.equal(m.edge[m.blade],1);A.equal(m.craft[m.relic],1);A(m.stones>=0&&m.stones<budget);
  let fought=0;while(fought<20&&m.level<3){q.foe(true,'wraith');cross();fought++;}
  A(m.level>=3);clock+=120001;A.match(act('gather'),/采收 1 株/);
  for(const id of [6,7,8])A(brew(shop,id,'auto',30).amount>=2);
  A(shop.drink(6));A(shop.drink(8));A(b.soul>0&&m.points>0);
  A.deepEqual(window.createCultivationSystem(opts).snapshot(),p.snapshot());
  console.log('New character economy via 15 plants, 36 finds and',fought,'wraith rewards. Reached',m.title,'with all rooms, six purchases, refinements and three higher remedies.');
}
