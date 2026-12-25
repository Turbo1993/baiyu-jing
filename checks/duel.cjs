/* Exercises the production world, sword, hit pools and reward tables without
   opening a browser or touching a user's existing cultivation. */
const A=require('node:assert/strict'),T=require('../dist/vendor/three.min.js');
global.window={}; global.innerWidth=1366; global.innerHeight=768;
const context={createRadialGradient:()=>({addColorStop(){}}),fillRect(){},clearRect(){},beginPath(){},arc(){},fill(){}};
global.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
for(const file of ['world','nephrite','imperial','yubi','gate','karst','garden','lotus','navigation','footing','flight','chronicle','dao','cultivation','quests','trials','duel','combat'])require('../dist/'+file+'.js');
const world=window.createBaiyuWorld(T);
for(const layer of ['createSkyGate','createImperialCourt','createKarst','createCelestialGarden','createJadeLotus'])window[layer](T,world);
const cam=new T.PerspectiveCamera(55,1.6,.12,1400);
const nav=window.createBaiyuNavigation(T,cam,world,()=>{},false);
const mem=new Map(),storage={getItem:k=>mem.get(k), setItem:(k,v)=>mem.set(k,v)};
const p=window.createCultivationSystem({storage,rng:()=>.38});p.create(2,'归云');p.play(true);
const q=window.createNpcAndQuests(p),m=p.state;
nav.land(0);const s=nav.airspace(),keys=new Set(),race=window.createSwordTrials(T,world,nav,p);
const c=window.createJadeCombat(T,world,cam,nav,p,q,race,{keys}),d=c.state,b=c.boss;
const v=new T.Vector3(),u=new T.Vector3();
function setup(root,main,blade,relic){
  Object.assign(m,{level:2,met:31,initiated:true,blades:31,books:127,relics:31,root,main,blade,relic});
  p.commit();
}
function tick(dt){
  s.update(dt,keys);p.elapse(dt);c.update(dt,s.state.position,s.state);
  v.copy(b.p).project(cam);
  u.copy(s.state.position).project(cam);
  A(s.clear(s.state.position));A(s.clear(b.p));A(cam.matrixWorld.elements.every(Number.isFinite));
}
function field(n=1){
  const f=s.state;
  for(let i=0;i<n;i++){nav.update(1/30,i/30,keys);c.update(1/30,f.position,f);}
}
function validateStage(){
  const group=world.scene.getObjectByName('五城问剑 · 霄汉结界');
  A(group.visible);
  group.updateMatrixWorld();
  group.traverse(obj=>{
    A(obj.matrixWorld.elements.every(Number.isFinite));
    if(!obj.geometry)return;
    for(const attrib of Object.values(obj.geometry.attributes)){
      A(attrib.array.every(Number.isFinite),obj.name+' finite coordinates');
    }
    if(obj.isInstancedMesh){
      A(obj.count<=obj.instanceMatrix.count);
      A(obj.instanceMatrix.array.every(Number.isFinite));
    }
  });
}
// Three mobile enemy types in unobstructed air, with the field camera.
setup(0,1,3,-1);A(nav.mountSword(false));s.handoff(true);s.state.position.set(0,56,72);
c.reset();field();A(c.targets[0].active);A.equal(c.targets[0].kind,'crystal');
A(c.strike());A(!c.strike());A.equal(m.kills,0);field(10);
A.equal(m.kills,1);A(s.state.swordZeal>0&&c.cooldown<m.stats.delay*.5);
field(25);
const guard=c.targets.find(q=>q.kind==='guardian'),wraith=c.targets.find(q=>q.kind==='wraith');
A(guard.armor&&guard.active&&wraith.active);
const initial=wraith.p.distanceTo(s.state.position);
const mark=guard.p.clone().project(cam);A(c.strike(mark.x,mark.y));field(18);
A(guard.armor);A(wraith.p.distanceTo(s.state.position)<initial);
field(20);A(c.strike(null,null,true));field(19);
A(!guard.armor,'heavy sword did not break the golden guard');
c.reset();m.demon=true;m.level=0;p.commit();A(c.invade());field(76);
A(c.projectiles.some(q=>q.active));A(c.strike());field(10);
A.equal(d.deflect,1);A(!c.projectiles.some(q=>q.active));
setup(2,2,2,-1);A.equal(m.stats.style,'star');
const prior=m.kills;m.demon=true;c.update(.02,s.state.position,{sit:1});
A(!m.demon&&m.kills>prior,'sitting star array did not cleanse demon');c.reset();
console.log('Field enemies, heavy break, mobile projectile cut and seated star counter passed.');

// Five full, real-time encounters at three frame rates. Arena entry uses
// the same landing, tracking and collision controller as a real NPC visit.
const seen=new Set(),times=[],grades=['','sword','elixir','star'],spells=new Set();
let wins=0,frames=0,counters=0,flurries=0;
m.books=1;m.main=0;m.bonds.fill(0);
for(const [hz,root,main,blade,relic,aspect] of [
  [30,1,0,0,-1,1.72],[8,0,1,3,-1,390/844],[30,1,3,1,1,.6],[60,2,2,2,0,2.17]
]){
  setup(root,main,blade,relic);cam.aspect=aspect;
  A.equal(m.stats.style,grades[wins/5]);
  if(wins===0){m.books=1;m.bonds[0]=63;}
  for(let city=0;city<5;city++){
    nav.land(city);m.city=city;
    const pre=m.stones,oldBond=m.bonds[city],fresh=!(m.bosses&(1<<city));
    A(c.startBoss(city));A(!c.startBoss(city));A(c.active&&!c.paused&&!c.before());
    const mesh=world.scene.getObjectByName(['残月剑魂','北辰星傀','赤羽炎灵','沧溟水魅','幻音心魔'][city]);
    A(mesh?.geometry?.index?.count>1000);seen.add(mesh.geometry);
    const drift=s.state.position.clone();
    keys.add('d');keys.add('e');keys.add('shift');tick(.1);
    A(d.stamina<1&&s.state.position.x>drift.x&&s.state.position.y>drift.y);
    keys.clear();
    A(c.pause());A(c.before()&&c.paused);
    const t=d.time,at=s.state.position.clone();
    tick(1/hz);A.equal(d.time,t);A(at.equals(s.state.position));A(!c.strike());A(c.pause());
    let k=0;
    while(!d.finished&&k++<hz*96){
      keys.clear();keys.add('f');
      if(d.intent>=100)A(c.burst());
      if(b.barrier>0)c.strike(null,null,true);
      if(d.windup>0&&d.windup<.19&&d.move>=2)c.guard();
      if(c.projectiles.some(a=>a.active&&a.duration-a.age<.24&&a.duration>a.age))c.guard();
      tick(1/hz);frames++;
      A(Math.abs(v.x)<.95&&Math.abs(v.y)<.94,'target fell out of camera');
      A(Math.abs(u.x)<.96&&Math.abs(u.y)<.96,'pilot fell out of camera');
      if(k===4)validateStage();
    }
    d.moves.forEach((n,i)=>{if(n)spells.add(i);});
    A(d.finished&&d.won,'defeat at '+[hz,m.stats.style,city,b.hp,d.hp]);
    A.equal(d.phase,2);A(d.parries>0);A(c.paused&&c.before());
    A.equal(d.first,fresh);A(m.bosses&(1<<city));
    A.equal(m.stones-pre,fresh?240+40*city:52+10*city);
    A.equal(m.bonds[city],Math.min(100,oldBond+(fresh?25:5)));
    if(fresh){
      A(m.books&(1<<[6,2,1,4,5][city]));
      A(d.reward.some(line=>line.includes('图纸')));
      if(!city)A(d.reward.some(line=>line.includes('守阙剑穗')));
    }else A(!d.reward.some(line=>line.includes('图纸')));
    const final=m.stones;c.update(.1,s.state.position,s.state);A.equal(m.stones,final);
    times.push(90-d.time);counters+=d.parries;flurries+=d.lotuses;
    if(m.stats.style==='sword')A(d.lotuses>0);
    if(!city){A(c.retry());A.equal(d.time,90);A(!d.finished&&!d.first);A.equal(m.stones,final);}
    A(c.leave());A(!c.active&&!s.state.race&&nav.footing.state.cityIndex===city);
    wins++;
  }
}
A.equal(m.bosses,31);A.equal(seen.size,5,'geometry cache recreated or aliased');A.equal(spells.size,4);
A(times.every(t=>t>=45&&t<=90),'encounter pacing '+times);
const resumed=window.createCultivationSystem({storage,rng:()=>.38});
A.equal(resumed.state.bosses,m.bosses);A.deepEqual(resumed.state.bonds,m.bonds);
console.log(wins,'wins,',frames,'sword frames,',counters,'counters,',flurries,'lotus volleys,',Math.min(...times).toFixed(1)+'–'+Math.max(...times).toFixed(1),'s.');

// No inputs must lead to a loss. The last incoming strike consumes a single
// heart pill, launches a repulsion and cannot be farmed by retiring/retrying.
setup(1,3,0,1);m.bag.elixirs[2]=1;m.bag.prime[2]=0;p.commit();cam.aspect=1.77;
const pre=m.stones;A(c.startBoss(2));keys.clear();
let refused=0,boiled=false;
while(!d.finished&&refused++<2600){
  tick(1/24);
  if(!m.bag.elixirs[2]&&!boiled){A(m.bag.boil>14);A(!c.projectiles.some(o=>o.active));boiled=true;}
}
A(boiled&&d.finished&&!d.won);A.equal(m.stones,pre);
A(c.retry());A(c.pause());A(c.leave());A.equal(m.stones,pre);
console.log('Defeat, elixir shield response, pause, retry, return and first-clear persistence passed.');

