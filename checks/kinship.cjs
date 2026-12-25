/* Five companions, their promises and the live five-minute sky. Only
   isolated memory slots are used. No wall clock, DOM, rendering, or network. */
'use strict';
const A=require('node:assert/strict');
global.window={};
for(const f of ['chronicle','dao','cultivation','quests','omen'])require('../dist/'+f+'.js');
const epoch=1790000000000,period=300000,span=210000;
function loadGame(clock={t:epoch},slots=new Map()){
  const storage={getItem:key=>slots.get(key),setItem:(key,raw)=>slots.set(key,raw)};
  const p=window.createCultivationSystem({storage,now:()=>clock.t,rng:()=>.97});
  const story=window.createNpcAndQuests(p),cal=window.createOmenCalendar(p);
  const shop=window.createInventoryAndAlchemy(p,()=>clock.t),m=p.state,b=m.bag;
  if(!m.created)A(p.create(0,'青霄'));
  p.play(true);
  const save=()=>p.snapshot().journey;
  function reload(){
    const result=loadGame(clock,new Map(slots));A(!result.p.damaged);return result;
  }
  return {p,story,cal,shop,m,b,clock,save,reload};
}
function reachWindow(g){
  const s={sitting:true,sit:1,speed:0,cityIndex:g.m.city};
  for(let j=0;j<210&&!g.m.perfect;j++)g.p.update(1/30,s);
  A(g.m.perfect);
}
function step(g){
  reachWindow(g);A(g.p.gather());A(!g.p.gather());
}
function initiated(t=epoch){
  const g=loadGame({t});
  g.story.meet(0);step(g);g.p.pause();
  A(g.m.initiated);g.m.level=4;g.m.points=g.m.part=0;
  g.p.commit();return g;
}
function unchanged(g,action){
  const before=g.save();action();A.deepEqual(g.save(),before);
}
function compare(a,b){A(Math.abs(a-b)<1e-8,a+' != '+b);}
const tokens=['守阙剑穗','北辰针','赤金火种','七日潮音','归人曲谱'];
const bosses=['残月剑魂','北辰星傀','赤羽炎灵','沧溟水魅','幻音心魔'];
const stats=['power','sense','extra','gain','mind'];
{
  const g=loadGame(),{p,story:q,m,b,shop}=g;
  const ranks=[],tasks=new Set(),texts=new Set();let mask=0;
  p.bus.on('bond',(i,points)=>ranks.push([i,points>=80?'莫逆':'论道']));
  function brew(){
    A(shop.light(0));shop.fire.auto=true;
    for(let t=0;t<180&&shop.fire.active;t++)shop.tend(.1);
    A(shop.fire.done);shop.putOut();
  }
  for(let i=0;i<5;i++){
    const read=()=>q.relation(i);
    A.equal(read().rank,'未识');
    unchanged(g,()=>{A(!q.befriend(i,'gift'));A(!q.share(i));});
    p.visit(i,true);A(q.meet(i));unchanged(g,()=>A(!q.meet(i)));
    A.equal(read().points,1);A.equal(read().rank,'初识');
    A.equal(read().token,tokens[i]);A.equal(read().boss,bosses[i]);
    texts.add(read().tale);texts.add(read().vow);
    for(let j=0;j<3;j++){
      const before=read();
      A.equal(before.step,j);A(!before.ready);tasks.add(before.title);
      unchanged(g,()=>q.befriend(i,'promise',j));
      if(j===2){
        // Duel combat awards this flag and rapport before the player
        // returns to the NPC. Its combat execution has separate tests.
        m.bosses|=1<<i;p.bond(i,25);p.commit();
      }else if(i===0){
        if(j===0){step(g);p.pause();m.level=4;m.points=m.part=0;p.commit();}
        else A(q.collect(1,0));
      }else if(i===1){
        if(j===0)A(shop.pick(1));else A(q.collect(3,0));
      }else if(i===2){
        if(j===0){q.answer(i,0);unchanged(g,()=>q.answer(i,0));}
        else{
          brew();A(!read().ready);p.visit(0,true);A(shop.pick(0));brew();p.visit(i,true);
          A.equal(b.brews,2);
        }
      }else if(i===3){
        if(j===0)q.answer(i,0);
        else{
          q.answer(i,1);A(!read().ready);A(q.choose(1,1));A(!read().ready);
          q.answer(i,1);unchanged(g,()=>q.answer(i,1));
        }
      }else if(j===0)A(shop.pick(4));
      else{q.harmony();unchanged(g,()=>q.harmony());}
      A(read().ready,read().title);unchanged(g,()=>q.befriend(i,'promise',(j+1)%3));
      const stones=m.stones,points=m.bonds[i],old=m.stats[stats[i]];
      const msg=q.befriend(i,'promise',j);
      A(msg.includes(before.title));A.equal(m.stones-stones,[24,48,88][j]);
      A.equal(m.bonds[i],Math.min(100,points+[18,22,19][j]));
      mask|=1<<(3*i+j);A.equal(m.bondQuests,mask);A.equal(read().step,j+1);
      unchanged(g,()=>q.befriend(i,'promise',j));
      const resumed=g.reload();
      A.equal(resumed.m.bondQuests,mask);A.deepEqual(resumed.m.bonds,m.bonds);
      A.equal(resumed.story.relation(i).step,j+1);
      unchanged(resumed,()=>resumed.story.befriend(i,'promise',j));
      if(j===1){A.equal(read().rank,'论道');A(msg.includes('沉海旧事'));}
      if(j===2){
        A(!read().ready);A.equal(read().rank,'莫逆');A(msg.includes(tokens[i]));
        compare(m.stats[stats[i]],[old*1.15,old+12,old+.15,old*1.2,old+18][i]);
        compare(resumed.m.stats[stats[i]],m.stats[stats[i]]);
      }
    }
    unchanged(g,()=>q.befriend(i,'promise',3));
  }
  A.equal(tasks.size,15);A.equal(texts.size,10);A.equal(mask,32767);
  A.deepEqual(ranks,tokens.flatMap((_,i)=>[[i,'论道'],[i,'莫逆']]));
  A.equal(m.bosses,31);A(p.preview(JSON.stringify(p.snapshot())));
  const saved=g.save();A(p.select(1));A.equal(m.bondQuests,0);A.deepEqual(m.bonds,[0,0,0,0,0]);
  A(p.select(0));A.deepEqual(g.save(),saved);
}
console.log('15 distinct NPC promises, five tokens and passives, immutable repeat claims, ten story fragments and independent slots OK.');
for(let i=0;i<5;i++){
  const g=initiated(),{p,story:q,m,b,shop}=g;
  p.visit(i,true);q.meet(i);
  const gift=()=>q.befriend(i,'gift');
  A(shop.pick((i+1)%5));unchanged(g,gift);
  A(shop.pick(i));const previous=b.plants[i];
  A(gift().includes(window.BaiyuDao.herbs[i].name));
  A.equal(b.plants[i],previous-1);A.equal(m.bonds[i],10);
  A(p.addPill(6));A(p.addPill(1));p.commit();
  unchanged(g,()=>q.befriend(i,'pill',6));
  A(p.addPill(6,1,true));p.commit();A.equal(q.relation(i).prime,6);
  unchanged(g,()=>q.befriend(i,'pill',1));
  A(q.befriend(i,'pill',6).includes('玄元破境丹'));
  A.equal(m.bonds[i],32);A.equal(b.elixirs[6],1);A.equal(b.prime[6],0);
  unchanged(g,()=>q.befriend(i,'pill',6));
  const notices=[];p.bus.on('shared',message=>notices.push(message));
  p.visit((i+1)%5,true);A(!q.share(i));p.visit(i,true);
  A(q.share(i));step(g);q.stopSharing();step(g);A.equal(m.bonds[i],32);
  notices.length=0;A(q.share(i));step(g);step(g);
  A.equal(m.bonds[i],32);A.equal(q.sharing,i);A.equal(notices.length,2);
  step(g);A.equal(notices.length,3);A.equal(m.bonds[i],38);A.equal(q.sharing,-1);
  step(g);A.equal(m.bonds[i],38);
  A(q.share(i));step(g);A(p.restore(JSON.stringify(p.snapshot())));A.equal(q.sharing,-1);
  p.bond(i,61);A(shop.pick(i+5));A(p.addPill(3,1,true));p.commit();
  A(gift().includes('情谊 +1'));A.equal(m.bonds[i],100);A(!q.share(i));
  A(shop.pick(i+10));unchanged(g,()=>{gift();q.befriend(i,'pill',3);});
  A.equal(g.reload().m.bonds[i],100);A.equal(g.reload().b.prime[3],1);
}
// When the realm fills on the last input, sharing and the breakthrough
// prompt must both resolve. Earlier endings cannot grant a partial reward.
for(let last=1;last<=3;last++){
  const g=initiated(),{p,m,story:q}=g,old=m.bonds[0],notices=[];
  p.bus.on('shared',message=>notices.push(message));
  m.part=3;p.commit();A(q.share(0));
  for(let i=1;i<last;i++)step(g);
  reachWindow(g);m.points=m.limit-1;p.commit();
  A(!m.full);A.equal(q.sharing,0);step(g);
  const expected=old+(last===3?6:0);
  A(m.full);A.equal(notices.length,last);A.equal(m.bonds[0],expected);
  A.equal(q.sharing,-1);A(!q.share(0));A.equal(g.reload().m.bonds[0],expected);
}
for(let id=0;id<4;id++)for(let choice=0;choice<3;choice++){
  const g=initiated(),city=[0,3,4,1][id],{story:q,m}=g;
  q.meet(city);A(q.choose(id,choice));A.equal(m.bonds[city],7);
  A.equal(m.karma,[1,2,-1][choice]);A.equal(m.events[id],choice+1);
  unchanged(g,()=>{for(let next=0;next<3;next++)A.equal(q.choose(id,next),null);});
  const loaded=g.reload();unchanged(loaded,()=>A(!loaded.story.choose(id,choice)));
}
console.log('Five matching herb gifts, superior pills, three precise breaths, shared-practice cancellation, rapport caps and 12 karmic choices OK.');
const times=new Map();
{
  const g=loadGame(),{clock,cal,m,p}=g;
  A.equal(cal.check(),null);A.equal(m.weatherNext,0);
  g.story.meet(0);A(!g.story.share(0));step(g);p.pause();A.equal(cal.check(),null);
  const first=clock.t+30000;A.equal(m.weatherNext,first);
  clock.t=first-1;A.equal(cal.check(),null);
  for(let i=0;i<300&&times.size<15;i++){
    clock.t=first+i*period;
    const e=cal.check();A.equal(e.stamp,clock.t);A.equal(e.until,e.stamp+span);
    A.equal(e.name,['星陨坠玉','丹霞灵潮','心魔侵袭'][e.kind]);
    times.set(e.kind+':'+e.city,e.stamp);
    clock.t=e.until-1;A.equal(cal.check(),e);
    clock.t++;A.equal(cal.check(),null);A.equal(cal.event,null);
    A.equal(m.weatherNext,e.stamp+period);A.equal(m.weatherWins,0);
  }
  A.equal(times.size,15);
  const skipped=m.weatherNext+940*period;clock.t=skipped+1200;
  A.equal(cal.check().stamp,skipped);A.equal(m.weatherWins,0);
}
// A final action can land in the same frame as expiry, before check() has
// rolled the calendar forward. None of the three callbacks may pay out.
for(let kind=0;kind<3;kind++){
  const city=2,stamp=times.get(kind+':'+city);
  const g=initiated(stamp-30000),{cal,clock,m,p}=g;
  p.visit(city,true);cal.check();clock.t=stamp;
  const e=cal.check(),advance=()=>cal.visit(city,kind===0,kind===1,.25,true);
  for(let i=0;i<[2,23,1][kind];i++)advance();
  clock.t=e.until;
  unchanged(g,()=>{if(kind===2)p.bus.emit('foe','wraith');else advance();});
  A.equal(cal.check(),null);A.equal(m.weatherWins,0);A.equal(m.weatherNext,stamp+period);
  A.equal(g.reload().m.weatherNext,m.weatherNext);
}
// A near-full bag, an unmet resident and a longer existing blessing.
{
  const city=4,stamp=times.get('0:'+city),g=initiated(stamp-30000),{m,b,cal,p,clock}=g;
  b.plants[city]=998;p.bless(120);p.visit(city,true);cal.check();clock.t=stamp;
  const won=[];p.bus.on('omenWon',v=>won.push(v));cal.check();
  for(let i=0;i<3;i++)cal.visit(city,true,false,.25,true);
  A.equal(won.length,1);A.equal(won[0].bonus,1);A.equal(m.bonds[city],0);
  A.equal(b.plants[city],999);A.equal(b.tide,120);A.deepEqual(g.reload().save(),g.save());
}
for(const [pair,stamp] of times){
  const [kind,city]=pair.split(':').map(Number);
  const g=initiated(stamp-30000),{cal,clock,m,p,b,story:q}=g;
  q.meet(city);p.visit(city,true);
  const won=[],started=[],invaded=[],jade=[];
  p.bus.on('omenWon',reward=>won.push(reward));p.bus.on('omen',e=>started.push(e));
  p.bus.on('invade',e=>invaded.push(e));p.bus.on('jade',e=>jade.push(e.progress));
  A.equal(cal.check(),null);A.equal(m.weatherNext,stamp);clock.t=stamp;
  const e=cal.check();A.equal(e.kind,kind);A.equal(e.city,city);A.equal(cal.check(),e);
  A.equal(started.length,1);
  const saved=g.reload(),old=saved.cal.check();A.equal(old.name,e.name);A.equal(old.city,e.city);A.equal(old.stamp,e.stamp);
  cal.visit((city+1)%5,true,false,.1,true);A.equal(e.arrived,false);
  p.bus.emit('foe','wraith');A.equal(m.weatherWins,0);
  const before=g.save(),expectedQi=Math.ceil(24+m.limit*.14)*2;
  const enemyQi=kind===2?Math.ceil(44+.35*m.limit):0;
  if(kind===0){
    cal.visit(city,false,false,.12,true);cal.visit(city,true,false,.12,false);A.equal(e.progress,0);
    for(let i=0;i<2;i++)cal.visit(city,true,false,.12,true);
    A.equal(m.weatherWins,0);A.deepEqual(jade,[1,2]);A(cal.visit(city,true,false,.12,true));
  }else if(kind===1){
    cal.visit(city,true,true,.25,true);cal.visit(city,false,false,.25,true);A.equal(e.progress,0);
    for(let i=0;i<23;i++)cal.visit(city,false,true,.25,false);
    A.equal(e.progress,5.75);A.equal(m.weatherWins,0);A(cal.visit(city,false,true,.25,false));
  }else{
    cal.visit(city,false,false,.12,false);cal.visit(city,true,false,.12,true);
    A(m.demon);A.equal(invaded.length,1);
    p.bus.emit('foe','guardian');p.bus.emit('foe','crystal');
    p.visit((city+1)%5,true);p.bus.emit('foe','wraith');A.equal(m.weatherWins,0);
    p.visit(city,true);q.foe(true,'wraith');A(!m.demon);
  }
  const stones=86+m.level*14;
  A.deepEqual(won,[{name:e.name,stones,plant:city,bonus:3,qi:expectedQi}]);
  A.equal(m.stones-before.stones,stones+(kind===2?24+m.level*5:0));
  A.equal(m.stars-before.stars,2);A.equal(m.notes-before.notes,kind===2?2:1);
  A.equal(m.bonds[city]-before.bonds[city],5);A.equal(b.plants[city]-before.bag.plants[city],kind===2?4:3);
  A(b.seen&(1<<city));A.equal(m.points-before.points,expectedQi+enemyQi);
  A.equal(m.weatherWins,1);A.equal(m.weatherNext,stamp+period);A.equal(cal.event,null);
  A.equal(b.tide,75);A.equal(m.stats.reward,2);
  unchanged(g,()=>{cal.visit(city,true,false,.25,true);p.bus.emit('foe','wraith');A.equal(cal.check(),null);});
  const after=g.reload();A.equal(after.cal.check(),null);A.deepEqual(after.save(),g.save());
  p.elapse(74.75);A.equal(m.stats.reward,2);p.elapse(.25);A.equal(m.stats.reward,1);
  A.equal(g.reload().b.tide,0);A.equal(won.length,1);
  clock.t=stamp+period-1;A.equal(cal.check(),null);
  clock.t++;A.equal(cal.check().stamp,stamp+period);A.equal(started.length,2);
  A(p.select(1));A.equal(cal.event,null);A.equal(m.weatherWins,0);A.equal(m.weatherNext,0);
  A(p.select(0));A.equal(cal.check().stamp,stamp+period);A.equal(m.weatherWins,1);
}
console.log('All 15 city/omen pairings, 30-second first appearance, five-minute cadence, expiry, missed periods, once-only settlement and 75 seconds of doubled progress OK.');
