/* 问道卷 · story, collections and consequence rules. The scene only owns
   where an object is. Interactions are committed here, once, by its id. */
(function(){
  'use strict';
  const {has,count,clamp,books,blades,relics,cities,changes,realms}=window.BaiyuChronicle;
  const lore=[
    ['凌霄楼',0,0,'玉京第一块玉不是从山中采的。开城那夜，守阙人将一轮月亮磨成了阶石。','听殿前檐角玉响','去北侧云桥下寻灯'],
    ['承露楼',0,1,'昔有剑客接露百年，临到出剑，掌中一滴凝露竟留住了整座城的倒影。','西翼飞檐上有莹光','沿池边找一处莲影'],
    ['望仙楼',0,1,'守望的人把归期写在风里。天门每开一次，楼上便会少一盏孤灯。','东檐有剑光掠过','桥边的松石间藏着旧信'],
    ['紫微楼',1,2,'古人沿北斗悬了一条看不见的路。紫微楼的影子是那条路在人间的最后一阶。','在楼尖迎北辰','到西侧松崖听雪'],
    ['藏星楼',1,2,'千年前，长老将陨落的星一颗颗缝进衣襟。行路时，袖底便有银河。','西北檐角落了一星','瀑布上游有一片不化的霜'],
    ['问道楼',1,0,'问道的人带上山一百个问题，下山时没有一个答案，却借给了樵夫一盏灯。','沿东檐观星','去桥头望向寒泉'],
    ['扶光楼',2,3,'炉火第一次点燃时，东海还没有日出。丹师从火心夹出一点金，送往地平线。','飞到朝阳刚照到的屋脊','向东去听瀑布'],
    ['朝霞楼',2,3,'百炉同开，唯独最小的一炉出了丹。火旺三分容易，退去三分最难。','南边瓦当下有微光','云桥下留有火种'],
    ['听澜楼',3,4,'白玉京曾沉入海底七日。第八日，第一声钟响从水中传来，五城应声而起。','临海一角的高檐','远岸有一道白浪不肯退'],
    ['归梦楼',3,4,'散人梦见自己是莲上一滴露。醒来时，枕畔有潮声，掌心多了一道水纹。','沿东檐向海望','水榭外，去追一枚浮月'],
    ['瑶华楼',4,5,'花落时，琴仙将没弹完的曲子埋入土中。来春，百树都学会了那一声叹息。','西檐悬着一粒金穗','循西北松影，寻瀑布后的花'],
    ['邀月楼',4,5,'月下原有两行足迹。一行上楼，一行却从镜中踏出，直到花影深处。','登上小楼寻月','西桥下有一片逆风的花瓣']
  ];
  const people=[
    ['守阙剑灵','南天门 · 凌云桥','我替这座城守了一千年的门。来人，你听见自己的呼吸了吗？','你来时只见桥下有云。如今再看，那里已有你的剑路。',0xafefeb],
    ['观星长老','昆仑 · 星阶','北辰不动，所以能看清那些在走的人。你想找的是东西，还是方向？','星辉石上写着一段夜路。你若愿意，我便替你读。',0xbacbff],
    ['赤霄丹师','扶桑 · 朝阳道','瞧你眉间一团急火。要开炉，先学会什么时候把火收回来。','晨光照进炉膛的时辰，一味灵芝能省去我三分心力。',0xffc887],
    ['听澜散人','蓬莱 · 临海道','传说天宫轻如一片云。我却亲眼见它沉过一回。','还记得那声钟么？去水边试试，潮声也许会答你。',0x8aeee4],
    ['花间琴仙','瑶台 · 花间道','我有一阕未完的曲。听不见也无妨，花瓣会替你记住它。','花开一拍，花落一拍。你心里的那一拍，不必追得太紧。',0xffbfcb]
  ];
  const echoes=[
    ['叩钟','千年钟影','铜镜般的钟面忽然泛起波纹。另一个你执剑站在里面。','以剑意应和','静听余音','攫取钟灵'],
    ['戏水','海底旧京','指尖下的水面裂成两片，海底有一扇与你身后相同的天门。','潜入镜中寻人','将莲灯放归水面','取走水底明珠'],
    ['拂花','花间来信','花瓣上有一行小字。风越吹，字迹越淡，像一封写给来生的信。','以神识辨出落款','把信送还春风','封存花期'],
    ['破云','云间问剑','云上落下一柄无主的剑。剑下一线微光，竟照出你上一世的影子。','接剑试锋','让剑自行择主','斩断旧因']
  ];
  const loot=[[1,0],[0,1],[1,3],[0,2],[1,2]];
  const gifts=[['relic',0],['blade',1],['blade',3],['relic',1],['blade',2]];
  window.createNpcAndQuests=function(practice){
    const m=practice.state,b=m.bag,bus=practice.bus;
    const hasTask=bit=>has(m.tasks,bit);
    const mark=i=>{m.tasks|=1<<i;};
    const add=(id,n=1)=>{b.plants[id]=Math.min(999,b.plants[id]+n);b.seen|=1<<id;};
    const done=(id,k)=>k===0?has(m.tablets,id):has(m.boxes,id*2+k-1);
    const progress=id=>Number(done(id,0))+Number(done(id,1))+Number(done(id,2));
    function area(city){
      let n=0,total=0;
      for(let i=0;i<lore.length;i++)if(lore[i][1]===city){total+=3;n+=progress(i);}
      return {n,total};
    }
    function quest(){
      if(!m.bridge)return ['序章 · 月下凌云','踏上凌云桥，走向南天门。','city',0];
      if(!has(m.met,0))return ['序章 · 叩问守阙','靠近桥上剑灵，按 F 问道。','npc',0];
      if(!m.initiated)return ['引气入体','按 X 打坐，莲心最亮时按空格纳气。','sit'];
      if(!m.level)return m.full?['第一劫 · 筑基','备好灵盾，迎三道天雷。','storm']:['凝气筑基','连纳六息达天人合一，圆满后迎雷。','sit'];
      if(m.complete)return [m.ending===2?'隐章 · 千年月照':'终章 · 飞升太虚',m.ending===2?'白玉成城，月下人归。':'可继续游历，或入轮回重修。','end'];
      if(m.visits!==31){
        const id=cities.findIndex((_,i)=>!has(m.visits,i));
        return ['游历五城 · '+count(m.visits)+'/5','下一程去'+cities[id][0]+'，寻'+cities[id][1]+'。','city',id];
      }
      if(m.seals!==31){
        const idx=lore.findIndex(row=>!has(m.seals,row[1]));
        return ['五行灵印 · '+count(m.seals)+'/5','去'+lore[idx][0]+'参悟剑碑，或解一桩当地奇遇。','tower',idx];
      }
      if(!b.brews&&!m.relics&&m.blades===1)return ['丹与器','炼成一炉丹药，或寻一件法宝。','kiln'];
      if(count(m.tablets)<6)return ['十二楼遗韵 · '+count(m.tablets)+'/6','寻到第六方剑碑，点亮莲心灯。','tower',lore.findIndex((_,id)=>!done(id,0))];
      if(m.level<5)return [m.realm+'问道',m.full?'按 T 迎劫，破境入'+m.next+'。':'静坐或斩灵晶，修至圆满。',m.full?'storm':'sit'];
      if(!m.full)return ['九霄之前','凝聚最后一境道行。','sit'];
      if(!m.summit)return ['登临凌霄','御剑至凌霄楼顶的金莲，迎九重天劫。','summit'];
      return ['飞升 · 九霄神雷','此刻，诸天都在等你的回答。','storm'];
    }
    function milestone(){
      const stage=!m.bridge?0:!has(m.met,0)?1:!m.initiated?2:m.level===0?3:m.complete?10:
        m.visits!==31?4:m.seals!==31?5:!b.brews&&!m.relics&&m.blades===1?6:count(m.tablets)<6?7:m.level<5||!m.full?8:9;
      if(m.playing&&m.created&&stage>m.quest){
        const award=(stage-m.quest)*6;
        m.stones+=award;m.quest=stage;practice.save(true);
        bus.emit('milestone',quest()[0],award);
      }
    }
    bus.on('changed',milestone);
    function collect(id,k){
      if(!m.playing||!lore[id]||!Number.isInteger(k)||k<0||k>2||done(id,k))return null;
      const [name,city,book,story]=lore[id],r=[];
      if(k===0){
        m.tablets|=1<<id;m.archive|=1<<id;
        practice.seal(city);
        r.push('道心 +2','神识 +2');
        if(practice.learn('book',book))r.push('悟得《'+books[book][0]+'》');
        else{m.stones+=16;r.push('残页化作灵石 ×16');}
        if(count(m.tablets)>=6&&practice.learn('relic',2))r.push('法宝 · 莲心灯');
      }else{
        m.boxes|=1<<(id*2+k-1);
        const moon=city===1&&m.night,day=city===2&&!m.night;
        const rare=practice.rng()<Math.min(.85,.09+.006*m.stats.luck+(city===4?.19:0));
        const amount=12+id+(moon||day?12:0)+(rare?20:0);
        m.stones+=amount;r.push('灵石 ×'+amount);
        const n=city===3?3:rare?2:1;add(city,n);
        r.push(window.BaiyuDao.herbs[city].name+' ×'+n);
        if(city===1){m.stars+=moon?3:1;r.push('星辉石 ×'+(moon?3:1));}
        if(city===4){m.notes++;m.heart=Math.min(200,m.heart+2);r.push('音律残谱 ×1','道心 +2');}
        if(rare){const e=loot[city][k-1];if(practice.addPill(e,1,true))r.push('上品 · '+window.BaiyuDao.recipes[e].name);}
      }
      const c=area(city);
      if(c.n===c.total){
        const [t,i]=gifts[city];
        if(practice.learn(t,i))r.push(cities[city][0]+'圆满 · '+(t==='blade'?blades:relics)[i][0]);
        else {m.stones+=80;r.push('一城圆满 · 灵石 ×80');}
      }
      if(m.tablets===4095&&m.boxes===16777215&&practice.learn('blade',4))r.push('五城归一 · 太虚玉莲剑');
      const gain=practice.earnScaled(k===0?32:18,k===0?.18:.12);if(gain>0)r.push('道行 +'+Math.ceil(gain));
      practice.commit();
      return {title:name+' · '+(k?'流光灵匣':'古剑碑'),body:k?'匣盖轻启，一缕灵光没入掌心。':story,reward:r.join('　')};
    }
    function meet(i){
      if(!m.playing||!people[i])return false;
      const first=!has(m.met,i);m.met|=1<<i;
      if(i===0){m.bridge=true;practice.learn('book',0);}
      if(!m.bonds[i]){practice.bond(i,1);practice.commit();}else if(first)practice.commit();return first;
    }
    function choices(i){
      return [
        ['请教引气入体','传功阁 · 求剑','三雷切磋','问心台 · 考核'],
        ['观星寻宝','以三枚星辉石求经','换昆仑星盘 · 90 灵石'],
        ['向丹师问火','借炉炼丹','出售多余灵植','淬剑 · '+(m.polish<5?(m.polish+1)*18+' 灵石':'圆满')],
        ['听海底旧事','问莲灯因果','讨一味护心药'],
        ['与琴仙和鸣','听琴疗伤','以残谱问心']
      ][i];
    }
    function answer(i,n){
      if(!has(m.met,i))return null;
      let body='',action='';
      if(i===0){
        if(n===0){body='我已将《太虚吐纳诀》交给你。凝神坐定，在莲心最亮时纳一口气。待你御得风，再来找我试剑。';action='sit';}
        if(n===1){
          if(m.duel||hasTask(9))body=practice.learn('book',1)?'照见你的剑意了。《青莲剑典》归你。':'你已得青莲真意。金丹后按 Z 出剑，或以鼠标点向心魔。';
          else{body='受我三道试剑之雷，便传你青莲剑典。切磋时，丹药与修为都无损。';action='storm';}
        }
        if(n===2){body='雷落前的那一刹，便是你结印的时机。';action='storm';}
        if(n===3){body=m.complete?'你已是这座城的下一位守阙人。':(practice.gate()||'你已可破境。'+changes[m.level+1]);action=m.full?'storm':'journey';}
      }
      if(i===1){
        if(n===0){body=m.night?'看见月下那抹蓝光了吗？沿星线走，它会落在你要找的宝匣上。':'星辉映在晨雾里。月夜来此，聚气多六成，采寒玉也能得星辉石。';action='box';}
        if(n===1){
          if(has(m.books,2))body='北辰星河录早已映入你的识海。装入主修，星阵便会护你。';
          else if(m.stars<3)body='还欠星辉石 '+(3-m.stars)+' 枚。月夜采昆仑寒玉、开本城灵匣，皆能得星辉。';
          else{m.stars-=3;practice.learn('book',2);body='以三枚星辉为引，你学会了《北辰星河录》。';}
        }
        if(n===2){
          if(has(m.relics,4))body='星盘只认一个主人。你可到剑匣佩上它。';
          else if(m.stones<90)body='此盘须用九十灵石校准。去楼上寻些灵匣吧。';
          else{m.stones-=90;practice.learn('relic',4);body='八方星辉定在盘中。你得到了昆仑星盘。';}
        }
      }
      if(i===2){
        if(n===0){
          body='温炉，转旺，再收火。持空格升温，松手降温。晨曦时分，赤阳脉能让火候更宽。';
          if(!hasTask(0)){mark(0);practice.learn('book',3);add(2);add(0);body+=' 收下《扶桑曜日经》和一份筑基丹所需的灵材。';}
        }
        if(n===1){body='炉已温好。第一炉不妨试试筑基丹。';action='kiln';}
        if(n===2){
          let total=0;
          for(let k=0;k<5;k++){const a=Math.max(0,b.plants[k]-1);total+=a;b.plants[k]-=a;}
          m.stones+=total*6;
          body=total?'各味为你留一株。另收 '+total+' 株，付灵石 '+total*6+' 枚。':'再采些药来吧。每种最后一株，我替你留着。';
        }
        if(n===3){
          const cost=(m.polish+1)*18;
          if(m.polish===5)body='剑心五炼已成。去洞府的剑冢法坛，仍能为每把剑单独精炼。';
          else if(m.stones<cost)body='再寻 '+(cost-m.stones)+' 枚灵石，我便替你开炉。';
          else{m.stones-=cost;m.polish++;body='剑心第 '+m.polish+' 炼，剑诀威力又增一成。换剑仍在。';}
        }
      }
      if(i===3){
        if(n===0){mark(1);body='七日沉海，曾有一盏灯在海底等我。我欠它一句谢。去玉京莲池戏水，替我看看那盏灯。';action='pond';}
        if(n===1){
          if(!hasTask(1)||!m.events[1])body='听完我的故事，再到白玉京莲池轻点水面。';
          else if(hasTask(2))body='珠在你手，那一场旧梦总算醒了。';
          else{
            mark(2);practice.learn('relic',1);practice.learn('book',4);practice.seal(3);
            body='灯回来了。以听潮珠和《蓬莱归梦诀》相赠，愿你在风浪间也能心定。';
          }
        }
        if(n===2){
          if(hasTask(3))body='绛霞兰与蓬莱碧莲同炼，可护心脉。';
          else{mark(3);practice.addPill(2);body='送你一颗护心丹。迎雷前服下，能抵一次失守。';}
        }
      }
      if(i===4){
        if(n===0){body='听花落，记住四瓣的次序，再依次轻叩。';action='music';}
        if(n===1){body=m.wound||m.demon?'琴声止，心魔也退去。创伤已愈。':'不必再追问了。心中已是澄明。';m.wound=0;m.demon=false;action='heal';}
        if(n===2){
          if(m.notes<2)body='收齐两页音律残谱再来。瑶台的花与灵匣都藏得住琴声。';
          else if(m.heart>=200)body='尘心已明。';
          else{m.notes-=2;m.heart=Math.min(200,m.heart+5);body='两页合成一曲。道心 +5。';}
        }
      }
      practice.commit();return {body,action};
    }
    function harmony(){
      if(hasTask(4)){m.wound=0;m.demon=false;practice.commit();return '你与落花再度合拍。琴声洗去了心魔。';}
      mark(4);practice.bond(4,8);practice.learn('book',5);m.heart=Math.min(200,m.heart+9);practice.seal(4);
      m.wound=0;m.demon=false;practice.commit();
      return '曲成，落花凝为《瑶台素心篇》。道心 +9，瑶台灵印已明。';
    }
    function choose(i,n){
      if(!m.playing||!echoes[i]||m.events[i]||![0,1,2].includes(n))return null;
      const city=[0,3,4,1][i];
      let body='',reward='';
      const rare=practice.rng()<Math.min(.94,.16+m.stats.luck*.007+(m.night&&i===3?.16:0));
      if(n===0){
        if(m.stats.sense+Math.floor(m.stats.luck*.4)>20||rare){
          body='心念相触，旧时的剑灵认出了你。守阙人另有一段话想说。';mark(9);
          practice.learn('book',1);m.stones+=36;reward='青莲剑典 · 灵石 +36';
        }else{body='雾散之后，掌心仍有一枚发亮的字。';m.stars+=2;reward='星辉石 +2';}
        m.karma++;const qi=practice.earnScaled(24,.15);if(qi)reward+=' · 道行 +'+Math.ceil(qi);
      }else if(n===1){
        m.heart=Math.min(200,m.heart+6);m.karma+=2;m.wound=0;
        const n=practice.earnScaled(38+m.stats.mind,.2);
        body='你放下了手。风从旧影里穿过，带走一缕执念。';
        reward='道心 +6 · 道行 +'+Math.ceil(n);
      }else{
        m.karma--;m.stones+=rare?105:68;
        const n=practice.earnScaled(56,.27);
        reward='灵石 +'+(rare?105:68)+' · 道行 +'+Math.ceil(n);
        if(!rare&&m.stats.mind<58){m.demon=true;body='灵光骤至，你的影子却没有跟上。出剑驱散身边的心魔，或去瑶台听琴。';}
        else{body='心湖无波，旧日的执念化作一枚避雷丹。';practice.addPill(5);reward+=' · 避雷丹 +1';}
      }
      if(rare){add(city,2);reward+=' · '+window.BaiyuDao.herbs[city].name+' ×2';}
      m.events[i]=n+1;practice.seal(city);if(has(m.met,city))practice.bond(city,6);practice.commit();
      return {title:echoes[i][1],body,reward};
    }
    // The 15 promises follow five different routes through the world. A
    // completed feat can be reported later. Reporting never repeats its cost.
    const friends=[
      ['守阙剑穗','剑诀威力 +15%','残月剑魂',
       '天门背面还有一道门，门外是渔村。当年海水倒灌，守阙人卸下玉阶，叫乡亲们踩着它上山。',
       '那夜他把剑穗绕在我腕上，说，等第八声钟响，便替他开门。',
       ['借剑引气','完成首次精准纳气',()=>m.initiated],
       ['三楼巡夜','参悟玉京任一剑碑',()=>!!(m.tablets&7)],
       ['故人剑路','在玉京问剑胜过残月剑魂',()=>has(m.bosses,0)]],
      ['北辰针','神识 +12','北辰星傀',
       '旧星图上，白玉京下沉的那一夜，北斗旁忽然多了一颗小星。它停了七日，恰好在渔村上空。',
       '把针向下放，仍指着海底。他拿自己的命星钉住了海眼。',
       ['寒夜有光','寻得昆仑寒玉，或开启昆仑灵匣',()=>has(b.seen,1)||!!(m.boxes&4032)],
       ['紫微垂象','参悟紫微楼或藏星楼剑碑',()=>!!(m.tablets&24)],
       ['移星换斗','在昆仑问剑胜过北辰星傀',()=>has(m.bosses,1)]],
      ['赤金火种','额外成丹率 +15%','赤羽炎灵',
       '问我为什么日出前收炉？那七天，炉火分作七份，一份一夜，由我送到海底。少送一夜，城里便有人再也醒不过来。',
       '第七夜归来，炉底余了一小簇金火。你收着，它见过海底的天。',
       ['借朝阳','向丹师问火，取开炉灵材',()=>hasTask(0)],
       ['长明不灭','炼成任意两炉丹药',()=>b.brews>=2],
       ['火中取栗','在扶桑问剑胜过赤羽炎灵',()=>has(m.bosses,2)]],
      ['七日潮音','聚气 +20%','沧溟水魅',
       '第七夜，守阙人递来一盏灯。灯里藏着五城的倒影。他托我把倒影送回水面，自己转身，沿着石阶往更深处走了。',
       '海潮每涨落一次，灯里的人便多走一级。原来他还在替归人铺路。',
       ['潮下问灯','听散人讲海底旧事',()=>hasTask(1)],
       ['捧灯还愿','完成莲池戏水后再向散人问莲灯因果',()=>hasTask(2)],
       ['逐浪归舟','在蓬莱问剑胜过沧溟水魅',()=>has(m.bosses,3)]],
      ['归人曲谱','道心 +18','幻音心魔',
       '第八日，我按弦听见海底一声钟。五城自镜中升起，唯独守阙人留在倒影里。你每次走上凌云桥，桥下总有一人，和你同走。',
       '我把他的脚步记进了曲里。等你见到第九道雷，便替我把最后一拍送回去。',
       ['花间寻音','在瑶台寻得绛霞兰',()=>has(b.seen,4)],
       ['四叩成曲','与琴仙完成一次花瓣和鸣',()=>hasTask(4)],
       ['一念回声','在瑶台问剑胜过幻音心魔',()=>has(m.bosses,4)]]
    ];
    function relation(i){
      const f=friends[i];if(!f)return;
      const points=m.bonds[i],rank=points>=80?'莫逆':points>=40?'论道':points>0?'初识':'未识';
      let step=0;
      while(step<3&&has(m.bondQuests,i*3+step))step++;
      const task=f[5+step],prime=b.prime.findIndex((v,k)=>v>0&&b.elixirs[k]>0);
      return {points,rank,step,prime,token:f[0],bonus:f[1],boss:f[2],tale:f[3],vow:f[4],
        title:task?.[0]||'三约已践',goal:task?.[1]||'赠礼、共修或再次问剑，仍可增进情谊。',ready:!!task?.[2]()};
    }
    function befriend(i,kind,arg){
      if(!m.playing||!Number.isInteger(i)||!people[i]||!has(m.met,i))return '';
      const a=relation(i);let msg='',amount=0;
      if(kind==='promise'){
        if(!a.ready||a.step!==arg)return '且待践约，再来相见。';
        m.bondQuests|=1<<(3*i+a.step);
        amount=[18,22,19][a.step];
        const stones=[24,48,88][a.step];m.stones+=stones;
        const qi=practice.earnScaled(10+a.step*8,.08+a.step*.05);
        msg=a.title+' · 灵石 +'+stones+(qi?' · 道行 +'+Math.ceil(qi):'');
      }else{
        if(a.points>=100)return '情谊已满，留着自己用吧。';
        if(kind==='gift'){
          if(!b.plants[i])return '还未备好这份灵材。';
          b.plants[i]--;amount=9;msg='赠予'+window.BaiyuDao.herbs[i].name;
        }else if(kind==='pill'){
          if(arg!==a.prime||!practice.giftPill(arg))return '行囊中暂无此丹。';
          amount=22;msg='赠予'+window.BaiyuDao.recipes[arg].name;
        }else return '';
      }
      const value=practice.bond(i,amount);
      practice.commit();
      return msg+' · 情谊 +'+(value-a.points)+(value>=80&&a.points<80?' · 获赠'+a.token:value>=40&&a.points<40?' · 解锁沉海旧事':'');
    }
    let partner=-1,breaths=0;
    function share(i){
      if(!m.playing||!m.initiated||!people[i]||!has(m.met,i)||i!==m.city||m.bonds[i]>=100||m.full||m.complete)return false;
      partner=i;breaths=0;return true;
    }
    function stopSharing(){partner=-1;breaths=0;}
    bus.on('restored',stopSharing);
    bus.on('sharedBreath',()=>{
      if(partner<0||partner!==m.city||!m.playing)return;
      if(++breaths<3){
        if(m.full){stopSharing();bus.emit('shared','道行已满 · 破境后可再邀共修');}
        else bus.emit('shared','同息 · '+breaths+' / 3');
        return;
      }
      const i=partner;stopSharing();const old=m.bonds[i];
      practice.bond(i,6);practice.commit();
      bus.emit('shared',people[i][0]+'与你同息 · 情谊 +'+(m.bonds[i]-old));
    });
    function foe(demon,kind=demon?'wraith':'crystal'){
      if(!m.playing)return '';
      m.kills++;
      const shade=kind==='wraith',guard=kind==='guardian',inner=shade&&m.demon;
      const n=practice.earnScaled(inner?44:guard?34:shade?26:12,inner?.35:guard?.28:shade?.20:.055);
      if(shade){m.demon=false;m.wound=0;m.heart=Math.min(200,m.heart+2);}
      const material=demon||practice.rng()<.29+.002*m.stats.luck;
      if(material)add(m.city);
      if(guard)m.stars++;
      if(shade)m.notes++;
      const stones=(guard?32:shade?24:7)+m.level*(demon?5:1);
      m.stones+=stones;practice.commit();bus.emit('foe',kind);
      return (guard?'金傀破阵':shade?'魔影已散':'灵晶破开')+(n?' · 道行 +'+Math.ceil(n):'')+' · 灵石 +'+stones+
        (guard?' · 星辉石 +1':shade?' · 残谱 +1':material?' · '+window.BaiyuDao.herbs[m.city].name+' ×1':'');
    }
    return {lore,people,echoes,choices,answer,meet,harmony,quest,area,collect,progress,done,choose,foe,hasTask,
      relation,befriend,share,stopSharing,get sharing(){return partner;}};
  };
})();
