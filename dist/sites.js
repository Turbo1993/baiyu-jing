/* 十二楼道藏 · Locations are world-space points. Ground and sky interactables
   share the exact height field and obstacle checks of the player controller. */
(function(){
  'use strict';
  window.createImmortalSites=function(T,world,nav,quests){
    const sites=[],V=(x,y,z)=>new T.Vector3(x,y,z),controller=nav.airspace(),foot=nav.footing;
    const roofs=[43.8,27.5,27.5,42.5,25.6,25.6,38.1,20.7,33.6,17.4,37.55,21.6];
    const far=[[-2.64,7,-37],[-8.5,10.8,15.95],[25.75,12.5,5],[-22,16.5,-76],
      [-62,28,-62],[4.3,15,-49.4],[84,15,-10],[36,6.5,-.2],
      [5,5.5,91],[-1.75,5.25,74],[-78.5,19.8,-25],[-33,8,2.52]];
    const herons=[[-1.14,28.24],[-3.6,-59.04],[55.84,-5.57],[3.77,53.36],[-59.24,2.42]];
    const area=quests.lore;
    function point(kind,id,k,c,x,y,z,name,air=false){
      const p=V(x,y,z);
      if(air){
        const ground=p.y;
        for(let j=0;j<65&&!controller.clear(p);j++)p.y=ground+.38*(j+1);
        if(!controller.clear(p))throw Error('找不到落点 '+name);
      }else{
        const surface=foot.surface(p.x,p.z);
        p.y=Number.isFinite(surface)&&surface>-2?surface:world.cities[c].floorY;
      }
      const key=kind+'-'+id+'-'+k;
      const item={kind,id,k,c,p,key,name,air,rank:sites.length};sites.push(item);return item;
    }
    for(let i=0;i<12;i++){
      const tower=world.landmarks[i],base=tower.basePosition,t=area[i],city=t[1],sgn=i%2?-1:1;
      // Set the entire round plinth on the top paving, clear of the stair
      // stringers and their end blocks. Their run is fixed even on small halls.
      const shelf=i===0?13.1:7.8*.57*tower.size-.6;
      const side=i===0?1.31:1.04*tower.size;
      point('tablet',i,0,city,base.x+sgn*side,0,base.z+shelf,t[0]+' · 古剑碑');
      const x=i===0?-9.4:base.x+sgn*2.58*tower.size;
      const z=i===0?-2.6:base.z+1.06*tower.size;
      point('box',i,1,city,x,roofs[i]-(i===0?4.35:1.04),z,t[0]+' · 檐上灵匣',true);
      point('box',i,2,city,...far[i],t[0]+' · 云间灵匣',true);
    }
    for(let i=0;i<5;i++)point('npc',i,0,i,herons[i][0],0,herons[i][1],quests.people[i][0]);
    const bell=world.bell.anchor;
    point('echo',0,0,4,bell.x+3.7,bell.y-.86,bell.z+5.1,'叩钟 · 千年钟影',true);
    point('echo',1,0,0,-5.08,0,19.7,'戏水 · 海底旧京');
    point('echo',2,0,0,-4.29,0,12.86,'拂花 · 花间来信');
    point('echo',3,0,1,-19,56,-35,'破云 · 云间问剑',true);
    point('summit',0,0,0,0,44.37,-4,'凌霄绝顶 · 九重天劫',true);
    return sites;
  };

  // Bake decorative parts once. A painted stone, the blade in its face and
  // all gilt strokes end up in one indexed instance template per family.
  function sculpt(T,form){
    const coords=[],colors=[],tris=[],distant=[],color=new T.Color(),mat=new T.Matrix4();
    const o=new T.Object3D(),v=new T.Vector3();
    let lift=0;
    function add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,ax=1,ay=1,az=1){
      const offset=coords.length/3;
      o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(ax,ay,az);o.updateMatrix();mat.copy(o.matrix);
      const pos=g.attributes.position;
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i);color.set(typeof c==='function'?c(v,i):c);
        v.applyMatrix4(mat);coords.push(v.x,v.y+lift,v.z);colors.push(color.r,color.g,color.b);
      }
      const a=g.index?.array;
      for(let i=0;i<(a?a.length:pos.count);i++)tris.push(offset+(a?a[i]:i));
      // Keep the rings closed and preserve the original normals and
      // contact colours. Only the connectivity changes at a distance.
      const p=g.parameters,grid=window.baiyuCoarseGrid;
      if(g.farFaces)for(const j of g.farFaces)distant.push(offset+j);
      else if(g.type==='SphereGeometry')grid(distant,offset,p.widthSegments,p.heightSegments,false);
      else if(g.type==='TubeGeometry')grid(distant,offset,p.radialSegments,p.tubularSegments,false);
      else if(g.type==='TorusGeometry')grid(distant,offset,p.tubularSegments,p.radialSegments,false,true);
      else for(let i=0;i<(a?a.length:pos.count);i++)distant.push(offset+(a?a[i]:i));
      g.dispose();
    }
    const orb=(c,x,y,z,w,h=w,d=w)=>add(new T.SphereGeometry(1,12,8),c,x,y,z,0,0,0,w,h,d);
    const rod=(c,x,y,z,w,h,d,rz=0,ry=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,0,ry,rz);
    const cup=(c,x,y,z,b,t,h,n=12)=>add(new T.CylinderGeometry(t,b,h,n),c,x,y,z);
    function line(c,points,width,steps=14){
      const path=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)));
      add(new T.TubeGeometry(path,steps,width,5,false),c);
    }
    const ring=(color,x,y,z,r,w,rx=0,ry=0,rz=0)=>add(new T.TorusGeometry(r,w,5,36),color,x,y,z,rx,ry,rz);
    let start=0,limit=Infinity,coarse=0,coarseLimit=Infinity;
    const startField=()=>{start=tris.length;coarse=distant.length;};
    const endField=()=>{limit=tris.length;coarseLimit=distant.length;};
    form({T,add,orb,rod,cup,line,ring,startField,endField,offset:y=>{lift=y;}});
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(tris);geo.computeVertexNormals();geo.computeBoundingSphere();
    const far=new T.BufferGeometry();
    for(const key in geo.attributes)far.setAttribute(key,geo.attributes[key]);
    far.setIndex(distant);far.boundingSphere=geo.boundingSphere;
    if(start||limit!==Infinity){
      geo.fieldRange=[start,Math.min(limit,tris.length)-start];
      far.fieldRange=[coarse,Math.min(coarseLimit,distant.length)-coarse];
    }
    geo.farMesh=far;
    return geo;
  }
  const pearl=0xfaf8e9,gold=0xf6ce80,mid=0x68c5c5,ink=0x173548;
  function stele({rod,cup,orb,ring,line}){
    cup(ink,0,.073,0,.426,.39,.146,8);cup(gold,0,.147,0,.389,.34,.042,8);
    rod(0x9dc8c6,0,.213,0,.578,.089,.336);rod(0xd1ebdf,0,.812,0,.474,1.132,.223);
    rod(ink,0,.826,0,.38,1.05,.244);orb(pearl,0,1.363,0,.238,.179,.114);
    for(const s of [-1,1]){
      ring(gold,0,1.38,s*.113,.099,.014);orb(mid,0,1.38,s*.119,.061,.061,.02);
      rod(pearl,0,.765,s*.126,.031,.68,.019);rod(gold,0,.98,s*.127,.208,.032,.027);
      line(gold,[[s*.167,.32,.133],[s*.118,.404,.132],[s*.153,.478,.132],[s*.155,.359,.132]],.008);
      rod(gold,s*.216,.814,0,.018,1.109,.24);
    }
    orb(mid,0,1.135,.125,.029,.044,.017);
  }
  function chest({T,rod,cup,orb,ring,add}){
    cup(ink,0,.144,0,.24,.333,.151,8);cup(gold,0,.221,0,.335,.34,.039,8);
    cup(0x3c8b93,0,.314,0,.332,.29,.155,8);cup(gold,0,.394,0,.297,.188,.056,8);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      rod(gold,.293*Math.sin(a),.288,.293*Math.cos(a),.022,.2,.028,0,a);
    }
    orb(pearl,0,.426,0,.173,.052,.173);
    add(new T.OctahedronGeometry(.152),0x87ffeb,0,.7,0,0,.65,0,.7,1.44,.7);
    ring(gold,0,.7,0,.25,.011,0,0,.22);
  }
  function immortal({orb,ring,cup,line,rod,endField}){
    const mantle=0x25576a;
    cup(0x358899,0,.538,.035,.332,.14,.926,24);
    cup(pearl,0,.589,0,.272,.137,.89,22);cup(gold,0,.148,.042,.329,.325,.038,22);
    cup(pearl,0,1.199,0,.147,.215,.413,18);
    cup(0x306379,0,1.023,0,.168,.164,.107);cup(gold,0,1.06,0,.169,.168,.013);
    orb(0xfbf4dc,0,1.593,.001,.088,.126,.093);orb(ink,0,1.653,-.029,.111,.116,.088);
    orb(ink,0,1.724,-.037,.062,.077,.07);cup(gold,0,1.717,-.04,.075,.063,.034);
    orb(ink,0,1.309,-.136,.106,.403,.049);
    for(const s of [-1,1]){
      line(ink,[[s*.012,1.671,.076],[s*.079,1.624,.058],[s*.10,1.418,.077],[s*.16,1.286,.005]],.011);
      orb(0x254853,s*.042,1.602,.085,.021,.003,.006);
      orb(mantle,s*.187,1.342,0,.103,.104,.118);
      orb(pearl,s*.233,1.173,.033,.093,.244,.126);
      orb(pearl,s*.196,1.047,.115,.143,.301,.133);
      orb(0xffefda,s*.089,1.114,.219,.074,.036,.033);
      line(gold,[[s*.214,1.268,.163],[s*.253,.86,.225],[s*.193,.732,.132],[s*.092,.843,.091]],.013);
      rod(mantle,s*.028,1.246,.184,.054,.376,.021,-s*.48);
      line(pearl,[[s*.12,1.07,-.082],[s*.35,.742,-.318],[s*.39,.337,-.567],[s*.52,.11,-.594]],.019);
    }
    endField();
    ring(gold,0,1.56,-.196,.337,.012);
    ring(pearl,0,1.56,-.196,.356,.004);
  }
  const spirits=new WeakMap();
  window.createImmortalEffigy=T=>{
    if(!spirits.has(T))spirits.set(T,sculpt(T,immortal));
    return spirits.get(T);
  };
  function insignia(id){
    return ({T,add,orb,ring,rod,cup,line,startField,offset})=>{
      const white=0xd9e0eb,silver=0xadc8d1,gold=0xb9894e,mid=0x418c88,bronze=0x765334;
      const {sin,cos,PI}=Math;
      // Small chased leaves catch a different highlight across each fold.
      // They are surfaces with a raised midrib, held against the hair by
      // curved rails. All use the same material as the rest of the crest.
      function leaf(from,end,width,pigment,turn=0){
        const [x,y,z]=from,[a,b,h]=end,dx=a-x,dy=b-y,d=Math.hypot(dx,dy)||1;
        const geo=new T.BufferGeometry(),position=[],index=[],colors=[],tint=new T.Color(pigment);
        for(let j=0;j<=10;j++){
          const v=j*.1,fan=.035+.965*Math.pow(sin(v*PI),.744),bend=sin(v*PI)*turn;
          for(let k=0;k<=6;k++){
            const s=k/3-1,roll=bend+width*s*fan,lux=.64+.47*(1-Math.abs(s))+.21*sin(5*s+2*v);
            position.push(x+dx*v-dy/d*roll,y+dy*v+dx/d*roll,z+(h-z)*v+fan*width*(.58-.276*Math.abs(s)+s*s*.31));
            colors.push(tint.clone().multiplyScalar(lux));
            const start=j*7+k;
            if(j<10&&k<6)index.push(start,start+7,start+1,start+1,start+7,start+8);
          }
        }
        geo.setAttribute('position',new T.Float32BufferAttribute(position,3));geo.setIndex(index);
        add(geo,(_,i)=>colors[i]);
      }
      function pearlDrop(x,y,z,l,g){
        const steps=Math.max(4,Math.round(l/.0116)),q=Math.sign(x);
        line(gold,[[x,y,z],[x+q*.011,y-.44*l,z+.004],[x+q*.013,y-l,z+.009]],.0007,9);
        for(let k=1;k<steps;k++){
          const v=k/steps;
          orb(k%3===0?white:gold,x+q*.013*Math.sin(v*1.571),y-l*v,z+.009*v,k%3===0?.00269:.00168);
        }
        orb(gold,x+q*.013,y-l+.002,z+.009,.0042);
        orb(g,x+q*.013,y-l-.009,z+.009,.0051,.011,.0045);
      }
      function blossom(x,y,z,w,rot){
        for(let j=0;j<5;j++){
          const a=j*1.25664+rot,r=w*(.93+.157*sin(5.31*j));
          leaf([x,y,z],[x+cos(a)*r,y+sin(a)*r,z+.0014],w*.357,j%2?0xe7aeb2:0xffe8e4,.00081);
          line(gold,[[x,y,z+.003],[x+cos(a)*.0047,y+sin(a)*.0047,z+.006]],.00058,3);
        }
        orb(0xffce83,x,y,z+.005,.0027);
      }
      ring(gold,0,1.566,-.209,.337,.0024);ring(0x91bbb9,0,1.566,-.209,.348,.0014);
      startField();
      window.baiyuCeremony(T,id,add);
      if(id!==3){
        cup(id===1?silver:gold,0,1.713,-.012,.071,.065,.008,24);
        orb(id===2?0x961f1b:id===1?white:mid,0,1.731,.063,.014,.019,.014);
        for(const s of [-1,1]){
          line(id===1?white:gold,[[0,1.705,.071],[s*.041,1.734,.063],[s*.026,1.755,.053],[0,1.777,.049]],.0042);
          line(gold,[[s*.017,1.723,.072],[s*.039,1.721,.066],[s*.067,1.744,.033]],.0031);
          line(pearl,[[0,1.713,.069],[s*.024,1.743,.064],[s*.05,1.765,.038],[s*.069,1.739,.009],[s*.071,1.715,-.034]],.00186);
          line(bronze,[[s*.005,1.715,.07],[s*.031,1.717,.064],[s*.043,1.735,.052],[s*.026,1.739,.065]],.0024);
        }
      }
      if(id===0){
        for(const s of [-1,1]){
          for(let j=0;j<4;j++){
            const h=1.724+j*.008;
            const outer=s*(.106-.008*j);
            leaf([s*.021,h+.001,.068],[outer,h+.015+j*.004,.037],.0063,j%2?0xf6d797:0xe3b476,-s*.006);
            leaf([s*.025,h-.003,.075],[s*(.047+.003*j),h+.019,.069],.0049,j%2?0xe0b157:0xffe1a6,-s*.0053);
            line(j%2?0xf0d69d:gold,[[s*.024,h,.069],[s*.059,h+.005,.054],[outer,h+.013+j*.004,.031],
              [s*.057,h-.002,.055],[s*.036,h-.009,.067]],.0021);
          }
          line(gold,[[s*.068,1.562,.011],[s*.071,1.524,.026],[s*.071,1.497,.026]],.0011);
          for(let j=0;j<3;j++)orb(j===2?white:gold,s*.071,1.544-.008*j,.027,.0034);
          orb(mid,s*.071,1.501,.026,.0059,.019,.006);
          offset(-.145);
          for(let j=0;j<3;j++){
            const k=j*.011;
            line(j===1?pearl:gold,[[0,1.284,.309],[s*.058,1.293+k,.307],
              [s*(.126-.009*j),1.355-.022*j,.291],[s*.073,1.311-k,.30],[s*.048,1.326-k,.31],[s*.065,1.31-k,.31]],.0032);
          }
          line(gold,[[s*.021,1.291,.302],[s*.018,.72,.30],[0,.393,.302]],.0021);
          line(mid,[[0,1.315,.324],[s*.016,1.258,.322],[0,1.186,.319]],.0034);
          offset(0);
        }
        for(const s of [-1,1]){
          leaf([0,1.742,.065],[s*.007,1.793,.044],.007,0xf2c276,s*.0085);
          line(gold,[[s*.011,1.744,.066],[s*.028,1.768,.049],[s*.015,1.787,.042],[0,1.777,.064]],.00157);
        }
        line(gold,[[0,1.72,.088],[0,1.634,.107]],.00092);
        orb(mid,0,1.633,.109,.0043,.008,.004);
        for(let j=0;j<5;j++)orb(pearl,0,1.654+.009*j,.102-.001*j,.0018);
        offset(-.145);
        const point=new T.Shape();point.moveTo(-.02,1.29);point.lineTo(.02,1.29);
        point.lineTo(.014,.513);point.lineTo(0,.381);point.lineTo(-.014,.513);point.closePath();
        add(new T.ExtrudeGeometry(point,{depth:.011,bevelSize:.002,bevelThickness:.002,bevelSegments:2}),pearl,0,0,.292);
        rod(mid,0,.872,.305,.006,.756,.002);
        cup(ink,0,1.351,.297,.012,.013,.087,18);
        for(let k=0;k<9;k++)ring(k%2?mid:gold,0,1.318+k*.009,.297,.0132,.00196,PI/2,.12);
        orb(gold,0,1.401,.297,.018,.018,.018);
        orb(mid,0,1.403,.311,.011,.013,.007);
        orb(bronze,0,1.29,.297,.03,.039,.022);orb(mid,0,1.29,.317,.018,.026,.014);
        ring(gold,0,1.29,.328,.018,.0024);
      }else if(id===1){
        rod(silver,0,1.742,.025,.199,.005,.006);
        for(let j=0;j<3;j++)ring(j===1?bronze:0xcadce7,0,1.743,.052,.027+.0081*j,.0025,0,.06*j);
        for(let i=0;i<9;i++){
          const a=2*PI*i/9;
          orb(i%3===0?gold:silver,.033*cos(a),1.743+.033*sin(a),.054,.0039);
        }
        orb(0xb3cad4,0,1.743,.069,.014,.014,.014);
        for(const s of [-1,1]){
          leaf([s*.021,1.729,.072],[s*.086,1.751,.015],.0067,0xccdbe6,s*.009);
          line(silver,[[s*.01,1.729,.074],[s*.058,1.729,.053],[s*.069,1.744,.019],[s*.06,1.747,.018]],.0024);
        }
        for(const s of [-1,1]){
          orb(white,s*.104,1.742,.025,.009);
        }
        ring(gold,0,1.235,.347,.141,.004);ring(pearl,0,1.235,.347,.133,.003,1.15,.11,.7);
        ring(bronze,0,1.235,.347,.125,.0036,-.63,1.15,.19);ring(silver,0,1.235,.347,.136,.0018);
        orb(v=>new T.Color(0x16334d).lerp(new T.Color(0xaacae3),
          .095+.041*Math.sin(51*v.x+23*v.z)+.46*Math.pow(Math.abs(v.y),3)),0,1.24,.347,.059);
        for(let i=0;i<28;i++)orb(i%7?gold:pearl,Math.sin(i*PI/14)*.142,1.235+.142*Math.cos(i*PI/14),.352,i%7?.0032:.0074);
        for(let i=0;i<37;i++){
          const b=2.4*i,x=.062*Math.sqrt(i/37);
          orb(pearl,sin(b)*x,1.24+cos(b)*x,.347+Math.sqrt(.00384-x*x),.0019);
        }
      }else if(id===2){
        cup(0x4e1619,0,1.73,-.027,.059,.066,.038,32);
        for(const s of [-1,1]){
          for(let j=0;j<5;j++){
            const x=s*(.009+j*.012),h=1.819-.005*j-.0035*j*j;
            leaf([s*.019,1.725,.057],[x,h,.026-.003*j],.0167,0x731b22,-s*.007);
            line(gold,[[s*.024,1.725,.063],[s*(.014+j*.01),1.757,.056],[x,h,.03-.003*j]],.00194);
            leaf([s*.013,1.729,.07],[s*(.033+j*.011),1.754-.005*j,.057-.006*j],.006,0xe1af63,s*.008);
          }
          line(gold,[[s*.006,1.752,.072],[s*.015,1.773,.057],[s*.004,1.795,.048],[0,1.82,.033]],.00225);
          leaf([0,1.743,.074],[s*.011,1.801,.044],.0055,0xffce77,s*.007);
        }
        const pot=[[.016,-.079],[.058,-.073],[.065,-.064],[.086,-.055],[.103,-.03],[.109,-.006],
          [.1,.022],[.088,.034],[.089,.051],[.1,.058],[.103,.069],[.084,.071],[.05,.088],[.028,.091],[.007,.097]];
        add(new T.LatheGeometry(pot.map(p=>new T.Vector2(...p)),36),v=>v.y>.052?bronze:0x253d3c,0,1.214,.354);
        for(const [y,r] of [[1.155,.067],[1.177,.101],[1.216,.11],[1.257,.091],[1.274,.104],[1.285,.101],[1.31,.036]])
          ring(gold,0,y,.354,r,.0029,PI/2);
        orb(0x672621,0,1.328,.354,.014,.021,.013);
        for(let k=0;k<12;k++){
          const u=k*PI/6,c=cos(u),f=sin(u);
          line(gold,[[c*.102,1.182,.354+f*.102],[c*.111,1.201,.354+f*.111],[c*.102,1.231,.354+f*.102]],.0017);
          orb(ink,c*.061,1.298,.354+f*.061,.007);
        }
        for(const s of [-1,1]){
          ring(gold,s*.109,1.263,.347,.032,.005);
          line(bronze,[[s*.082,1.254,.352],[s*.118,1.302,.345],[s*.144,1.298,.349],[s*.134,1.266,.35]],.006);
        }
      }else{
        const qin=new T.Shape();
        qin.moveTo(-.34,.048);qin.bezierCurveTo(-.238,.043,-.258,.029,-.19,.04);
        qin.bezierCurveTo(-.12,.049,.094,.049,.187,.061);
        qin.bezierCurveTo(.273,.011,.286,.077,.339,.065);qin.lineTo(.342,-.064);
        qin.bezierCurveTo(.282,-.073,.247,-.021,.187,-.057);
        qin.bezierCurveTo(.066,-.052,-.134,-.048,-.223,-.039);
        qin.bezierCurveTo(-.268,-.019,-.273,-.046,-.339,-.047);qin.closePath();
        add(new T.ExtrudeGeometry(qin,{depth:.043,bevelSegments:3,bevelThickness:.007,bevelSize:.006}),
          v=>v.z<.033?0x472026:0x28191b,0,1.157,.279,0,0,.222);
        const wood=(x,y,z)=>[x*cos(.222)-y*sin(.222),1.157+x*sin(.222)+y*cos(.222),z];
        for(let i=0;i<7;i++){
          const k=i-3;
          line(i%3?0xbfa583:pearl,[wood(-.329,k*.008,.334),wood(-.006,k*.009,.336),wood(.314,k*.011,.34)],.00092,5);
          orb(bronze,...wood(.317,k*.011,.341),.0033,.0028,.0025);
        }
        for(const x of [-.321,.283])rod(bronze,...wood(x,0,.335),.011,x>0?.124:.086,.009,.222);
        for(let i=0;i<13;i++)orb(i%3?pearl:gold,...wood(-.27+.514*i/12,.039,.332),i===6?.0035:.0022);
        for(const s of [-1,1]){
          line(gold,[[s*.01,1.709,.065],[s*.083,1.71,.033],[s*.115,1.686,.036]],.0034);
          for(let j=0;j<3;j++){
            const x=s*(.047+.0215*j),y=1.721+(s>0?.0138*(2-j):.014*Math.cos(j*2.3));
            const z=.061-.012*j;
            const w=s>0?[.024,.016,.011][j]:[.01,.016,.009][j];
            leaf([s*.012,1.737,.065],[s*(.081+.012*j),y-.007,z-.011],.0049,j%2?0xc49453:0xeac28a,s*.012);
            blossom(x,y,z,w,j*1.31+s);
            if(j>0)pearlDrop(x,y,z,.134-.017*(j-1)+s*.006,0xe4eaf0);
          }
        }
      }
    };
  }
  // Regalia uses the same mesh in the field and in the encounter portrait.
  // Do not include the wayfinding pulse used on chests and stone steles.
  const ornaments=new WeakMap();
  function regalia(T,id){
    if(!ornaments.has(T))ornaments.set(T,[]);
    const list=ornaments.get(T);
    if(!list[id]){
      list[id]=sculpt(T,insignia(id));
      window.baiyuContact(T,list[id],'tool'+id,.85);
    }
    return list[id];
  }
  window.prepareBaiyuRegalia=regalia;
  function patina(T){
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.437,metalness:.31,side:T.DoubleSide});
    mat.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        float edge=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
        float metal=smoothstep(.019,.16,diffuseColor.r-diffuseColor.b);
        vec3 polish=mix(vec3(.37,.6,.71),vec3(.92,.722,.483),metal);
        float gleam=pow(1.-abs(dot(normal,normalize(vec3(.12,.43,.74)))),5.);
        outgoingLight=outgoingLight*.68+diffuseColor.rgb*.41+polish*(.087*edge+.038*gleam);
        #include <opaque_fragment>
      `);
    };
    mat.customProgramCacheKey=()=>'antique-gilding-21';
    return mat;
  }
  window.createImmortalMirror=function(T){
    const root=new T.Group(),clock={value:0},identity=new T.Matrix4();
    root.rotation.y=Math.PI;
    const {body,portrait,add}=window.createBaiyuSpirits(T,clock,(g,m,n,name)=>{
      const item=new T.InstancedMesh(g,m,n);
      item.count=0;item.name=name;item.frustumCulled=false;root.add(item);return item;
    });
    const sage=window.createSeaHermit(T,clock),relic=new T.Mesh(regalia(T,0),patina(T));
    root.add(sage,relic);root.visible=false;
    function select(id){
      const single=id===3;
      body.visible=portrait.visible=relic.visible=!single;
      sage.visible=single;body.count=portrait.count=0;
      if(!single){
        add(id,identity,true);
        body.instanceMatrix.needsUpdate=portrait.instanceMatrix.needsUpdate=true;
        relic.geometry=regalia(T,id);
      }
    }
    return {root,select,clock};
  };
  window.createWorldInteractables=function(T,world,camera,nav,practice,quests,reducedMotion){
    const root=new T.Group();root.name='十二楼 · 道藏与仙灵';world.scene.add(root);root.visible=false;
    const all=window.createImmortalSites(T,world,nav,quests);
    const m=practice.state,clock={value:0},stamp=new T.Object3D(),tint=new T.Color();
    const scan=new T.Vector3();
    const base=new T.MeshStandardMaterial({vertexColors:true,metalness:.19,roughness:.38,side:T.DoubleSide});
    const spirit=base.clone();spirit.transparent=true;spirit.opacity=.94;spirit.depthWrite=true;spirit.forceSinglePass=true;
    function finish(mat,ghost){
      mat.onBeforeCompile=s=>{
        s.uniforms.moment=clock;
        s.fragmentShader='uniform float moment;\n'+s.fragmentShader.replace('#include <opaque_fragment>',[
          'float fringe=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.5);',
          'outgoingLight+=diffuseColor.rgb*(.29+.11*sin(moment*2.3+vViewPosition.y*4.))+fringe*vec3(.23,.59,.63);',
          ghost?'diffuseColor.a=.91+fringe*.085;outgoingLight*=.5;outgoingLight+=diffuseColor.rgb*(.13+.049*sin(moment+vViewPosition.y*6.));':'',
          '#include <opaque_fragment>'
        ].join('\n'));
      };
      mat.customProgramCacheKey=()=>ghost?'jade-apparition':'jade-relic';
    }
    finish(base,false);finish(spirit,true);
    const pooled=(geo,mat,n,name)=>{
      const o=new T.InstancedMesh(geo,mat,n);o.name=name;o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(o);return o;
    };
    const slabs=pooled(sculpt(T,stele),base,12,'上古剑碑');
    const boxes=pooled(sculpt(T,chest),base,24,'流光灵匣');
    // Reuse the uploaded meshes with a local draw range. A field LOD change
    // must never remove the physical halo from the gallery or Blender model.
    function field(g){
      const part=new T.BufferGeometry();
      for(const k in g.attributes)part.setAttribute(k,g.attributes[k]);
      part.setIndex(g.index);part.setDrawRange(...g.fieldRange);
      part.boundingSphere=g.boundingSphere;
      return part;
    }
    const friends=pooled(field(window.createImmortalEffigy(T).farMesh),spirit,5,'五方仙灵');
    const nearFriends=window.createBaiyuSpirits(T,clock,pooled);
    const gilt=patina(T);
    const tools=quests.people.map((p,i)=>{
      if(i===3){
        const sage=window.createSeaHermit(T,clock,field);
        sage.visible=false;root.add(sage);return sage;
      }
      const g=regalia(T,i),close=field(g),distant=field(g.farMesh),o=new T.Mesh(close,gilt);
      o.detail=near=>{o.geometry=near?close:distant;};
      o.name=p[0];o.visible=false;root.add(o);return o;
    });
    // Two small patches per spirit, batched together. The lower patch
    // follows the stone under the feet, even on the curved southern bridge.
    // The other filters the thickness of the two gilt wires at pixel scale.
    const planes=new T.BufferGeometry();
    planes.setAttribute('position',new T.Float32BufferAttribute([
      -1,-1,0, 1,-1,0, 1,1,0,-1,1,0,
      -1,-1,1, 1,-1,1, 1,1,1,-1,1,1
    ],3));
    planes.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
    const ground=new T.InstancedBufferAttribute(new Float32Array(5*4),4);
    planes.setAttribute('grade',ground.setUsage(T.DynamicDrawUsage));
    for(const q of all)if(q.kind==='npc'){
      const h=nav.footing.surface,{x,z}=q.p;
      q.dx=(h(x+.36,z)-h(x-.36,z))/.72||0;
      q.dz=(h(x,z+.36)-h(x,z-.36))/.72||0;
      if(!Number.isFinite(q.dx+q.dz))q.dx=q.dz=0;
    }
    const inkShadow=new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,depthWrite:false,extensions:{derivatives:true},
      vertexShader:`
        attribute vec4 grade;
        varying vec3 loc;
        varying float weight;
        void main(){
          loc=position;
          bool sage=grade.z>.35;
          vec3 p;
          if(position.z<.5){
            p=mat3(instanceMatrix)*vec3(.68*position.x,0.,.61*position.y-.067);
            p.y=.014+dot(grade.xy,p.xz);
          }else{
            p=mat3(instanceMatrix)*vec3(position.xy*grade.z*1.34,sage?-.247:-.21);
            p.y+=grade.w+(sage?1.559:1.566);
          }
          vec4 view=modelViewMatrix*vec4(instanceMatrix[3].xyz+p,1.);
          weight=1.-smoothstep(14.,24.,-view.z);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        varying vec3 loc;
        varying float weight;
        void main(){
          float r=length(loc.xy);
          if(loc.z<.5){
            float occlusion=.24*exp(-3.9*r*r)+.47*exp(-9.7*r*r);
            gl_FragColor=vec4(.024,.054,.105,occlusion*weight*(1.-smoothstep(.71,1.,r)));
          }else{
            float radius=1.34*r;
            float pixel=max(.003,fwidth(radius));
            float inner=1.-smoothstep(.002,.008+.81*pixel,abs(radius-1.));
            float outer=1.-smoothstep(.001,.005+.54*pixel,abs(radius-1.034));
            float glow=exp(-abs(radius-1.)*15.);
            float light=clamp(.58*inner+.26*outer+.16*glow+.058*(1.-smoothstep(.72,1.,radius)),0.,1.);
            vec3 gild=mix(vec3(.36,.8,.85),vec3(1.36,.91,.45),.39+.52*inner);
            gl_FragColor=vec4(gild,weight*light);
          }
        }`
    });
    inkShadow.forceSinglePass=true;
    const veils=pooled(planes,inkShadow,5,'五方仙灵 · 月背与衣影');
    // Narrow vertical pennants are camera-aligned in view space. They
    // communicate depth without a full screen-space label pass.
    const beam=new T.ShaderMaterial({uniforms:{moment:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:[
        'varying vec2 st;varying vec3 tint;void main(){',
        'vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);',
        'float r=length(instanceMatrix[0].xyz);',
        'c.xy+=vec2(position.x,position.y+.5)*vec2(1.26,2.74)*r;',
        'st=uv;tint=instanceColor;gl_Position=projectionMatrix*c;}'
      ].join('\n'),
      fragmentShader:[
        'varying vec2 st;varying vec3 tint;uniform float moment;void main(){',
        'float x=abs(st.x-.5),y=st.y;float r=length((st-vec2(.5,.7))*vec2(1.,2.19));',
        'float star=exp(-r*34.)+.9*exp(-x*87.-abs(y-.7)*12.)+.7*exp(-x*17.-abs(y-.7)*154.);',
        'float light=exp(-x*26.)*sin(3.14159*y)*.33+.29*exp(-x*6.-y*4.)+star;',
        'gl_FragColor=vec4(tint,light*(.84+.16*sin(moment*2.3+gl_FragCoord.x*.002)));}'
      ].join('\n')});
    const beacons=pooled(new T.PlaneGeometry(1,1),beam,64,'寻脉萤光');
    const trace=pooled(new T.PlaneGeometry(1,1),beam.clone(),80,'高空神识');
    trace.material.depthTest=false;trace.renderOrder=64;trace.material.uniforms.moment=clock;
    const summit=new T.Group();root.add(summit);summit.name='凌霄楼顶 · 金莲';
    const altar=new T.MeshBasicMaterial({color:0xffdb8d,transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending});
    const wreath=new T.TorusGeometry(2.18,.025,5,72),petal=new T.TorusGeometry(1.06,.018,5,36);
    const halo=new T.Mesh(wreath,altar);halo.rotation.x=Math.PI/2;summit.add(halo);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,p=new T.Mesh(petal,altar);p.scale.set(.36,1,1);p.rotation.set(Math.PI/2,0,a);
      p.position.set(-Math.sin(a)*.97,.04,Math.cos(a)*.97);summit.add(p);
    }
    const top=all[all.length-1];summit.position.copy(top.p);summit.position.y-=.33;
    function add(mesh,point,y,spin,size,hex){
      const i=mesh.count++;
      stamp.position.copy(point);stamp.position.y+=y;stamp.scale.setScalar(size);
      stamp.rotation.set(0,spin,0);stamp.updateMatrix();mesh.setMatrixAt(i,stamp.matrix);
      if(hex!==undefined)mesh.setColorAt(i,tint.set(hex));
    }
    const pools=[slabs,boxes,friends,nearFriends.body,nearFriends.portrait,beacons,trace,veils];
    const milestones=[slabs,boxes].map(mesh=>({mesh,full:mesh.geometry,close:false}));
    let timer=0,nearest=null,prior=null,pin=null;
    const gone=o=>(o.kind==='box'||o.kind==='tablet')?quests.done(o.id,o.k):o.kind==='echo'?m.events[o.id]!==0:
      o.kind==='summit'?m.level<5:false;
    const standing=all.filter(q=>q.kind==='npc'||q.kind==='tablet');
    nav.footing.occupants((x,y,z)=>{
      if(!m.playing)return false;
      for(let i=0;i<standing.length;i++){
        const q=standing[i],a=q.p;
        if(Math.abs(x-a.x)>.82||Math.abs(z-a.z)>.82||Math.abs(y-a.y)>1.53)continue;
        const r=q.kind==='npc'?.81:.66;
        if((x-a.x)**2+(z-a.z)**2<r*r&&!gone(q))return true;
      }
      return false;
    });
    // Labels follow the feet/sword tip each frame. A route pin affects the
    // beacon only, never the F target or the NPC's reach.
    const plant={kind:'plant',id:-1,p:null};
    function closest(p,flowers,herb=-1){
      prior=nearest;nearest=null;
      let best=Infinity;
      if(herb>=0&&flowers?.[herb]){
        const d=p.distanceToSquared(flowers[herb]);
        if(d<=3.8**2){plant.id=herb;plant.p=flowers[herb];nearest=plant;best=d;}
      }
      for(const q of all){
        const d=p.distanceToSquared(q.p);
        if(d>=best||d>(q===top?4.19:q.kind==='echo'?4.6:q.kind==='npc'?3.85:q.air?3.95:3.8)**2||gone(q))continue;
        // Only keep the prior item on an actual tie (sub-centimetre
        // numerical jitter), never give a far quest waypoint priority.
        if(nearest&&nearest===prior&&best-d<.0001)continue;
        nearest=q;best=d;
      }
      if(nearest!==prior)practice.bus.emit('near',nearest);
      return nearest;
    }
    function update(dt,p,flying,flowers,herb=-1){
      root.visible=true;
      closest(p,flowers,herb);
      m.summit=flying&&p.distanceToSquared(top.p)<17.64;
      if(pin&&gone(pin))pin=null;
      if(!reducedMotion)clock.value+=dt;
      if((timer-=dt)>0)return;
      timer=flying?.067:.11;
      m.high=flying&&m.level>=4&&p.y>27;
      for(const obj of pools)obj.count=0;
      for(const item of milestones)item.close=false;
      for(const obj of tools)obj.visible=false;
      summit.visible=m.level>=5;
      let closeup=false;
      for(const q of all){
        if(gone(q))continue;
        const d=p.distanceTo(q.p),isNpc=q.kind==='npc',isEcho=q.kind==='echo';
        const focus=q===pin,roof=q===top;
        if(d>Math.max(isNpc?27:m.stats.reveal,roof?75:0)&&!m.high&&!focus)continue;
        const color=isNpc?quests.people[q.id][4]:q.kind==='tablet'?0x8dfff3:isEcho?0xfebcdf:0xffd281;
        if(d<40||isNpc&&d<58){
          if(isNpc){
            const angle=Math.atan2(p.x-q.p.x,p.z-q.p.z),float=.009+.005*Math.sin(clock.value*1.3+q.id);
            const dy=angle-(q.yaw??angle);
            q.yaw=(q.yaw??angle)+Math.atan2(Math.sin(dy),Math.cos(dy))*.68;
            if(d<30){
              ground.setXYZW(veils.count,q.dx,q.dz,q.id===3?.376:.337,float);
              add(veils,q.p,0,q.yaw,1);
            }
            if(d>19)add(friends,q.p,float,q.yaw,1,color);
            else{
              stamp.position.copy(q.p);stamp.position.y+=float;
              stamp.rotation.set(0,q.yaw,0);stamp.scale.setScalar(1);stamp.updateMatrix();
              const near=camera.position.distanceToSquared(stamp.position)<(q.id===3?32:34);
              tools[q.id].detail(near);
              if(q.id!==3){
                if(near)closeup=true;
                nearFriends.add(q.id,stamp.matrix,true);
              }
            }
            const tool=tools[q.id];tool.position.copy(stamp.position);tool.rotation.y=q.yaw;tool.visible=d<=19;
          }else if(q.kind==='tablet'){
            if(camera.position.distanceToSquared(q.p)<46)milestones[0].close=true;
            add(slabs,q.p,.021,0,1);
          }else if(q.kind==='box'){
            if(camera.position.distanceToSquared(q.p)<36)milestones[1].close=true;
            add(boxes,q.p,.07*Math.sin(clock.value*1.86+q.id),clock.value*.32+q.id,1.12);
          }
        }
        if(!isNpc||d>9)add((m.high||focus)&&!isNpc?trace:beacons,q.p,isNpc?.7:0,0,(m.high||focus?1.27:isEcho?.66:1)*Math.max(1,d*.037),color);
      }
      for(const item of milestones)item.mesh.geometry=item.close?item.full:item.full.farMesh;
      if(veils.count)ground.needsUpdate=true;
      if(nearFriends.body.count)nearFriends.detail(closeup);
      if(m.high&&flowers){
        for(const plant of flowers)if(p.distanceToSquared(plant)<29000)add(trace,plant,.3,0,2,0xa3ffac);
      }
      if(m.high){
        for(const city of world.cities)add(trace,city.position,-7,0,4,0x8fcdff);
      }
      for(const a of pools){
        a.visible=a.count>0;
        if(a.visible){a.instanceMatrix.needsUpdate=true;if(a.instanceColor)a.instanceColor.needsUpdate=true;}
      }
    }
    function locate(type,id,k=0){return all.find(s=>s.kind===type&&s.id===id&&s.k===k);}
    function select(q){pin=q;timer=0;}
    function hide(){
      root.visible=false;nearest=null;m.summit=m.high=false;timer=0;
    }
    function hint(q,p){
      if(!q)return '';
      scan.subVectors(q.p,p);
      const h=scan.y,dir=Math.round(Math.atan2(scan.x,-scan.z)*4/Math.PI+8)%8;
      return q.name+' · '+['北','东北','东','东南','南','西南','西','西北'][dir]+
        (Math.abs(h)>3?(h>0?'上方':'下方'):'')+' '+Math.round(scan.length())+' 米';
    }
    return {all,top,update,closest,locate,select,hide,hint,gone,get pin(){return pin;},get nearest(){return nearest;}};
  };
})();
