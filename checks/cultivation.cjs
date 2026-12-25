/* Deterministic journey, no browser state. */
const A=require('node:assert/strict');
global.window={};
for(const f of ['chronicle','dao','cultivation','quests'])require('../dist/'+f+'.js');
const make=window.createCultivationSystem,world=window.createNpcAndQuests;
const key='baiyujing.cultivation.v4';
let time=300000;
const files=new Map(),store={getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)};
const opts={storage:store,now:()=>time,rng:()=>.5};
const step={sitting:true,cityIndex:0,speed:0,sit:1};
for(const fps of [8,30,90]){
  files.clear();
  let p=make(opts),q=world(p),m=p.state;
  A.equal(m.playing,false);
  p.update(.1,step);A.equal(m.points,0);A(!files.size);
  for(let i=0;i<3;i++)A(p.roll());A(!p.roll());
  A(!p.create(2,'<b>'));A(p.create(0,'长卿'));A(!p.roll());
  p.play(true);A(!m.canRide);A(q.meet(0));A.equal(m.books,1);A(!m.canRide);
  const stages=new Set(),totals=[];
  let elapsed=0,peak=0;
  for(let i=0;i<6;i++){
    let duration=0;
    while(!m.full&&duration<3000){
      stages.add(m.stage);p.update(1/fps,step);
      if(m.perfect){A(p.gather());A(!p.gather());}
      peak=Math.max(peak,m.multiplier);
      duration+=1/fps;
    }
    elapsed+=duration;totals.push(Math.round(duration));
    A(m.canRide&&m.full);A.equal(m.part,3);
    if(i===5){
      A(p.gate());
      for(const j of [0,1,3,6,8,10])A(q.collect(j,0));
      A.equal(m.seals,31);A.match(p.gate(),/楼顶/);m.summit=true;
    }
    A.equal(p.gate(),'');
    const trial=window.createTribulationSystem(p);A(trial.prepare(true));
    const s=trial.state;
    for(let j=0;j<fps*60&&!s.ended;j++){
      if(s.remaining<s.window*.83)trial.guard();
      trial.update(1/fps);
    }
    A(s.passed);A.equal(s.seals,[3,6,7,8,8,9][i]);A.equal(m.level,i+1);
    A(m.saved);p.leave();const saved=p.snapshot();
    A(p.preview(JSON.stringify(saved)));
    p=make(opts);m=p.state;p.play(true);q=world(p);A.equal(m.level,i+1);
  }
  stages.add(m.stage);A.equal(stages.size,25);A.equal(peak,3);
  A(elapsed>=1320&&elapsed<2200);
  console.log(fps+'Hz, perfect breaths in starting city',totals.join('/'),'seconds, total',Math.round(elapsed/6)/10,'min');
  A(m.complete&&m.ending===1&&m.bag.won);A(p.reset(true));A(!m.created);A.equal(m.cycle,1);A(m.inherit>0&&m.archive);
  A.equal(m.tablets,0);A.equal(m.level,0);
}
files.clear();
for(const legacyKey of ['baiyujing.practice.v1','baiyujing.cultivation.v1']){
  files.clear();const old=JSON.stringify({level:2,points:120,seals:7});files.set(legacyKey,old);
  const p=make(opts),m=p.state;A(p.migrated);A.equal(m.level,2);A.equal(m.part,2);A.equal(m.seals,7);
  A(!files.has(key));p.create(1,'归云');p.play(true);A.equal(files.get(legacyKey),old);
  const original=p.snapshot();A(p.select(1));A(!m.created);p.create(2,'未央');p.play(true);
  A(p.select(2));p.create(0,'庆云');A(p.select(1));A.equal(m.name,'未央');
  A(p.select(0));A.equal(m.name,'归云');A.deepEqual(p.snapshot(),original);
  p.visit(3,true);A(m.stats.gain>2.5);p.visit(1,true);A.equal(m.stats.vein,1.6);
  p.visit(1,false);A.equal(m.stats.vein,1);p.visit(2,false);A.equal(m.stats.vein,1.6);p.visit(2,true);A.equal(m.stats.vein,1);
  const invalid=[null,[],{},'',true,'{','x'.repeat(140000),{game:'白玉京',version:2,journey:{level:6}}];
  for(const key of ['level','part','seals','points','boxes','name','events','bag','blade','main','quest']){
    const d=p.snapshot();d.journey[key]=-9876;invalid.push(d);
  }
  const before=p.snapshot();for(const data of invalid){A(!p.restore(JSON.stringify(data)));A.deepEqual(p.snapshot(),before);}
  A(p.restore(JSON.stringify(original)));A.equal(m.level,2);A(m.initiated);
  p.away();time+=14*3600000;
  let idle=0;p.bus.on('offline',v=>{idle=v.seconds});
  p.resume();A.equal(idle,43200);A(m.full);A.equal(m.level,2);
  p.resolve(false);A.equal(m.points,m.limit*.8);A(m.wound>0);
  const t=m.wound;for(let j=0;j<Math.ceil(t)*10+2;j++)p.update(.1,step);A.equal(m.wound,0);
  p.reset();A.equal(m.level,0);A.equal(files.get(legacyKey),old);
}
files.clear();files.set(key,'damaged');const p=make(opts);A(p.damaged);A(!p.state.created);p.create(0,'归云');A.equal(files.get(key+'.recovery'),'damaged');
const disabled=make({storage:{getItem(){throw Error('blocked');}}});A(!disabled.state.saved);
{
  const game=make({storage:null}),m=game.state;game.create(1,'云舒');game.play(true);
  m.bag.elixirs.fill(1000);m.bag.plants.fill(1001);m.bag.caught=100000;
  m.stones=100000000;m.wins=1000000;m.stars=1000000;game.commit();
  const atLimit=game.snapshot();
  A(game.restore(JSON.stringify(atLimit)));A.equal(m.stones,99999999);
  A(m.bag.elixirs.every(n=>n===999)&&m.bag.plants.every(n=>n===999));
  atLimit.journey.bag.elixirs[1]=1000;A(!game.restore(JSON.stringify(atLimit)));
}
console.log('25 stages, both legacy keys, 3 independent slots, wrapping, offline cap, failure and safe restore OK.');
