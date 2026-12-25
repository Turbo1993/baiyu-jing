/* 白玉京 · Static content is separate from the save and the scene graph. */
(function(){
  'use strict';
  window.createMoonBus=function(){
    const hooks=new Map();
    function on(type,handler){
      let list=hooks.get(type);if(!list)hooks.set(type,list=new Set());
      list.add(handler);return ()=>list.delete(handler);
    }
    function emit(type,a,b){const list=hooks.get(type);if(list)for(const fn of list)fn(a,b);}
    return {on,emit};
  };
  const roots=[
    ['天剑灵根','剑骨天成','御剑速度 +18%，剑诀威力 +60%。'],
    ['玄水灵根','水月相生','蓬莱聚气翻倍，神识 +5。'],
    ['先天道体','明心见性','道心 +24，心魔创伤减轻七成。']
  ];
  const books=[
    ['太虚吐纳诀','黄','吐纳加快，聚气 +24%。','叩问守阙剑灵，或参悟凌霄楼。'],
    ['青莲剑典','玄','剑气分光，威力 +50%，可连斩附近目标。','守阙剑灵切磋，或寻玉京的剑碑。'],
    ['北辰星河录','地','神识 +18，灵盾 +1，延长结印时机。','昆仑观星，或以星辉石求教。'],
    ['扶桑曜日经','玄','御剑速度 +18%，丹炉火候区间加宽。','在扶桑参碑，或向丹师问火。'],
    ['蓬莱归梦诀','地','聚气 +32%，灵盾 +1，吐纳愈伤加快。','听澜问潮，寻蓬莱碑影。'],
    ['瑶台素心篇','天','道心 +20，气运 +10，失拍保留半数连击。','通过琴仙考校，或在瑶台寻碑。'],
    ['云外御风章','天','御剑速度 +24%，剑诀冷却缩短，剑光化弧。','逐风获甲等或更高评价。']
  ];
  const blades=[
    ['青冥剑','青玉为骨，剑意清明。神识 +3。','初入仙途',0x47dcd0,0xf5ffe5],
    ['太白霜华','寒锋凝霜，神识 +12，灵盾 +1。','寻遍昆仑城，或逐风乙等以上',0x7fafff,0xf2fbff],
    ['紫微星陨','星轨照心，气运 +16，剑阵半径 +40%。','寻遍瑶台城，或逐风上甲',0xbf8dff,0xfcd2ff],
    ['扶桑炎阳','赤日随身，剑诀威力 +90%，飞速 +12%。','寻遍扶桑城',0xff7240,0xffdc76],
    ['太虚玉莲剑','化剑为莲，飞速 +16%，灵盾 +2，聚气 +20%。','寻遍五城的三十六处道藏',0xffd46a,0x78fff0]
  ];
  const relics=[
    ['玄玉鉴','神识 +12，气运 +8。','寻遍白玉京'],
    ['听潮珠','灵盾 +1，吐纳额外聚气 25%。','寻遍蓬莱城或与听澜散人结缘'],
    ['莲心灯','道心 +14，拓宽结印时机。','参悟六方剑碑'],
    ['引风铃','飞速 +12%，神识 +6。','完成一次逐风试炼'],
    ['昆仑星盘','神识 +18，剑气冷却缩短。','观星长老处以灵石换得']
  ];
  const cities=[
    ['白玉京','中宫玉脉','玉脉常明','问心台 · 传功阁'],
    ['昆仑城','星辰寒脉','月夜 +60%','星辉石 · 神识'],
    ['扶桑城','赤阳火脉','晨曦 +60%','炼丹 · 淬剑'],
    ['蓬莱城','玄水木脉','水泽 +25%','采药 · 护心'],
    ['瑶台城','花木幻脉','花间 +15%','气运 · 音律残谱']
  ];
  const realms=['炼气','筑基','金丹','元婴','化神','渡劫','飞升'];
  const parts=['初期','中期','后期','圆满'];
  const costs=[[36,72,112,154],[208,240,272,328],[366,408,452,495],[524,580,640,704],
    [734,815,874,934],[982,1070,1150,1240],[0]];
  const changes=['拜访剑灵，首次精准纳气后可御剑。','御剑疾飞 · 护体罡气','青莲剑诀 · 双色剑尾','御风缩地 · 剑速 +35% · 元婴法相','神识探微 · 破空音爆','登凌霄楼顶 · 九重天劫','仙尊法相 · 太虚轮回'];
  const thunder=[3,6,7,8,8,9,9];
  // Each school is tied to the primary scripture and a specific sword or relic.
  const schools=[
    ['sword','青莲剑修',[1,6],'blade',3,'命中五次引三重追剑。击碎灵晶或魔弹，剑诀回息减半并回复气力。'],
    ['elixir','丹道灵植',[3,4],'relic',1,'药效与药时加五成。服丹后沸腾十五秒，破盾时自动服护心丹反震。'],
    ['star','星阵道心',[2,5],'blade',2,'延长结印时机，精准引雷可唤星阵反击。入定时震散心魔，化为道行。']
  ];
  const awakenings=[
    ['碧落','剑诀冷却再减 20%'],
    ['寒魄','灵盾 +1，结印时机延长 0.12 秒'],
    ['斗转','神识 +18，剑阵范围再增 25%'],
    ['焚天','剑诀威力再增 25%'],
    ['莲生','全境吐纳聚气再增 30%']
  ];
  const matrixBonus=[0,.15,.30,.48,.68,.90],offlineHours=[12,14,16,18,21,24];
  const growthSeconds=[0,120,96,75,55,40];
  const ranks=['未试','丙','乙','甲','上甲'];
  const num=['零','一','二','三','四','五','六','七','八','九','十','十一','十二'];
  const has=(bits,i)=>!!(bits&(1<<i));
  const count=mask=>{let n=0;for(let a=mask;a;a&=a-1)n++;return n;};
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
  window.BaiyuChronicle={roots,books,blades,relics,cities,realms,parts,costs,changes,thunder,ranks,num,has,count,clamp,
    schools,awakenings,matrixBonus,offlineHours,growthSeconds};
})();
