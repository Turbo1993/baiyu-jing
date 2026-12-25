/* Economy, medicine, interaction and storm regression suite. Only in-memory saves. */
const A=require('node:assert/strict');
global.window={};
for(const f of ['chronicle','dao','cultivation','quests'])require('../dist/'+f+'.js');
const {num,has,count}=window.BaiyuChronicle;
let clock=860000;
function setup(chance=.85,root=0){
  const files=new Map(),storage={getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)};
  const practice=window.createCultivationSystem({storage,rng:()=>chance,now:()=>clock});
  const q=window.createNpcAndQuests(practice);
  const shop=window.createInventoryAndAlchemy(practice,()=>clock);
  const m=practice.state,b=m.bag;
  practice.create(root,'栖迟');practice.play(true);
  m.bridge=true;practice.commit();
  return {practice,m,q,b,shop,storage};
}
function reload(storage){return window.createCultivationSystem({storage,rng:()=>.57,now:()=>clock});}
function brew(shop,id,auto,fps,expected){
  A(shop.canMake(id));A(shop.light(id));A(!shop.light(id));
  const f=shop.fire;f.auto=auto;
  for(let j=0;j<fps*22&&f.active;j++){
    if(!auto){
      const mid=.5*(f.low+f.high);
      if(f.heat<mid-.08)f.held=true;
      if(f.heat>mid+.075)f.held=false;
    }
    shop.tend(1/fps);A(f.heat>=0&&f.heat<=1);
  }
  A(f.done);A.equal(f.amount,expected);
  const n=shop.bag.elixirs[id];
  shop.tend(.2);A.equal(shop.bag.elixirs[id],n,'no duplicate completion');shop.putOut();
}
for(const hz of [8,30,60]){
  const {practice:p,m,b,shop,storage,q}=setup();
  A(!m.canRide);A.equal(q.quest()[2],'npc');A(q.meet(0));A.equal(m.main,0);
  A.equal(q.quest()[2],'sit');A.equal(q.answer(0,0).action,'sit');
  let n=0;
  for(let i=0;i<15;i++){p.visit(i%5,true);n+=shop.pick(i);A(!shop.pick(i));}
  A.equal(n,15);A.equal(b.harvests,15);A.equal(m.stars,3);A.equal(m.notes,3);
  clock+=35990;A.equal(shop.regrowth(0),.01);
  A.equal(window.createInventoryAndAlchemy(reload(storage),()=>clock).regrowth(0),.01);
  clock+=11;A(shop.pick(0));A.equal(b.plants[0],4);
  const intact=b.plants.slice();A(shop.light(0));shop.fire.held=true;
  for(let i=0;i<hz*3;i++)shop.tend(1/hz);
  A(shop.fire.scorched&&!shop.fire.done);shop.putOut();A.deepEqual(b.plants,intact);
  b.plants.fill(12);
  for(let i=0;i<6;i++){brew(shop,i,true,hz,1);brew(shop,i,false,hz,2);A.equal(b.elixirs[i],3);}
  A.equal(b.brews,12);A.deepEqual(b.plants,[8,6,8,8,8]);
  const beforeLimit=m.limit,beforePart=m.part;
  A(shop.drink(0));A.equal(m.part,beforePart+1);
  A.equal(m.points,Math.max(45,Math.ceil(beforeLimit*.22))-beforeLimit);
  A(shop.drink(1));A(!shop.drink(1));shop.fly(23);shop.flush();A.equal(reload(storage).state.bag.wind,67);
  shop.fly(90);A.equal(b.wind,0);
  for(const i of [2,3,4,5]){A(shop.drink(i));A(!shop.drink(i));}
  A(b.foundation&&b.ward&&b.antidote&&b.clarity===120);
  const before=p.snapshot();A(p.preview(JSON.stringify(before)));A.deepEqual(reload(storage).snapshot(),before);
  A.equal(m.level,0);p.infuse(1e5);A(m.full&&!m.canRide);A(!shop.drink(0));
  for(let t=0;t<hz*5&&!m.initiated;t++){
    p.update(1/hz,{sitting:true,sit:1,speed:0});if(m.perfect)A(p.gather());
  }
  A(m.initiated,'a returning or idle novice can still attune at a full Qi bar');
  const lucky=setup(0);lucky.b.plants.fill(7);brew(lucky.shop,3,false,hz,3);
}
console.log('Six basic medicines, cross-stage pills, regeneration, controlled/automatic fire, bonus drops, effects, cancellation and storage OK.');
{
  const {practice:p,q,m,b,storage}=setup(.8,1);
  const base=m.stats.gain;
  p.visit(1,true);A.equal(m.stats.vein,1.6);p.visit(1,false);A.equal(m.stats.vein,1);
  p.visit(2,false);A.equal(m.stats.vein,1.6);p.visit(2,true);A.equal(m.stats.vein,1);
  p.visit(3,true);A.equal(m.stats.gain,2.5*base);p.visit(4,true);A.equal(m.stats.vein,1.15);
  for(let i=0;i<5;i++){A(q.meet(i));A(!q.meet(i));A(q.choices(i).length>=3);}
  A.equal(q.answer(1,0).action,'box');m.stars=3;q.answer(1,1);A(has(m.books,2));A.equal(m.stars,0);
  m.stones=100;q.answer(1,2);A(has(m.relics,4));A.equal(m.stones,10);
  q.answer(2,0);A(has(m.books,3));A.equal(q.answer(2,1).action,'kiln');
  b.plants=[6,4,1,1,1];q.answer(2,2);A.deepEqual(b.plants,[1,1,1,1,1]);A.equal(m.stones,58);
  q.answer(2,3);A.equal(m.polish,1);
  q.answer(3,2);q.answer(3,2);A.equal(b.elixirs[2],1);
  q.answer(3,1);A(!has(m.relics,1));A.equal(q.answer(3,0).action,'pond');
  A(q.choose(1,1));A.equal(q.choose(1,0),null);q.answer(3,1);A(has(m.relics,1)&&has(m.books,4));
  A.equal(q.answer(4,0).action,'music');q.harmony();A(has(m.books,5));A.equal(m.wound,0);
  const old=m.heart;q.harmony();A.equal(m.heart,old);
  const evt=q.choose(0,2);A(evt);A(m.demon);q.answer(4,1);A(!m.demon&&!m.wound);
  A(q.choose(2,0));A(q.choose(3,1));A.equal(m.events.filter(Boolean).length,4);
  A(!p.equip('main',6));A(p.equip('main',2));A(p.equip('aux',3));
  const speed=m.stats.speed;A(p.equip('main',3));A.equal(m.aux,2);A(m.stats.speed>speed);
  A(p.equip('aux',-1));A(p.equip('relic',1));A(m.stats.shield>0);
  for(let i=0;i<12;i++)for(let k=0;k<3;k++){
    const gain=q.collect(i,k);A(gain?.reward);A(!q.collect(i,k));A.equal(q.progress(i),k+1);
  }
  A.equal(m.seals,31);A.equal(count(m.tablets),12);A.equal(count(m.boxes),24);
  A.equal(m.blades,31);A(has(m.relics,0)&&has(m.relics,1)&&has(m.relics,2));
  for(let i=0;i<5;i++){A.equal(q.area(i).n,q.area(i).total);A(p.equip('blade',i));}
  A.equal(reload(storage).state.blade,4);A.deepEqual(reload(storage).state.bag,b);
  const lucky=setup(0);lucky.q.choose(0,0);A(lucky.q.hasTask(9));A(has(lucky.m.books,1));
}
console.log('Five city multipliers and NPCs, one-time lore, all 36 loot entities, four decisions, manual swapping and gear OK.');
let scenarios=0;
for(const hz of [8,30,60])for(const quiet of [false,true])for(let lvl=0;lvl<6;lvl++){
  for(const plan of ['miss','guard','dodge','pill']){
    const {practice:p,q,m,b,shop,storage}=setup(.4);
    m.level=lvl;m.part=3;m.initiated=true;m.met=1;m.points=m.limit;
    m.bag.brews=1;m.tablets=63;m.archive=63;m.seals=31;m.summit=true;
    p.commit();const events=[];
    const storm=window.createTribulationSystem(p,t=>events.push(t)),s=storm.state;
    A(storm.prepare(true,quiet));A.equal(s.count,[3,6,7,8,8,9][lvl]);A(!storm.prepare(true));
    s.paused=true;storm.update(.2);A.equal(s.time,0);A(!storm.guard());s.paused=false;
    if(plan==='pill'){b.elixirs[5]=1;A(storm.pill());A(!storm.pill());}
    for(let i=0;i<70*hz&&!s.exiting;i++){
      if(plan==='guard'||plan==='pill'&&s.number>0){if(s.remaining<=s.window&&!s.seal&&!s.ended)A(storm.guard());}
      if(plan==='dodge'&&s.locked)s.steer=s.safe;
      storm.update(1/hz);
    }
    const ok=plan!=='miss';
    A(s.exiting);A.equal(s.passed,ok);A.equal(s.hearts,ok?3:0);A.equal(events.filter(x=>x==='strike').length,s.number);
    A.equal(m.level,ok?lvl+1:lvl);A.equal(m.points,ok?0:m.limit*.8);A.equal(b.won,m.level===6);
    if(!ok){A(m.wound>0);b.elixirs[4]=1;A(shop.drink(4));A.equal(m.wound,0);}
    if(plan==='pill'){A(!b.antidote);A.equal(s.seals,s.count-1);}
    A.equal(reload(storage).state.level,m.level);
    storm.close();A(!s.running);scenarios++;
  }
}
{
  const {practice:p,m,q,b,shop}=setup();
  m.initiated=true;q.meet(0);b.elixirs[2]=b.elixirs[3]=1;A(shop.drink(2));A(shop.drink(3));
  const storm=window.createTribulationSystem(p),s=storm.state;
  A(storm.prepare(false));while(!s.exiting)storm.update(.12);A(!s.passed);A(b.ward&&b.foundation&&!m.wound);
  storm.close();A(storm.prepare(false));while(!s.exiting){if(s.remaining<s.window)storm.guard();storm.update(.12);}
  A(m.duel&&has(m.books,1));storm.close();
  m.part=3;m.points=m.limit;A(storm.prepare(true));A.equal(s.armor,2);
  while(!s.exiting)storm.update(.12);A(s.passed);A(!b.ward&&!b.foundation);storm.close();
  m.level=5;m.part=3;m.points=m.limit;m.seals=31;m.tablets=4095;m.archive=4095;m.boxes=16777215;m.karma=5;m.cycle=1;
  A(!storm.prepare(true));b.brews=1;A(!storm.prepare(true));m.summit=true;p.commit();
  A(storm.prepare(true));while(!s.exiting){if(s.remaining<s.window)storm.guard();storm.update(.054);}
  A.equal(m.ending,2);A(m.complete&&b.won);A(p.preview(JSON.stringify(p.snapshot())));
}
console.log(scenarios,'official storm scenarios, practice protection, shield ordering and the second-cycle ending verified.');
