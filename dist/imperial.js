/* 玉京 · 凌霄楼与两翼宫城. Self-contained architectural assets, in scene units. */
(function () {
  'use strict';
  window.createImperialCourt = function (T, world) {
    const scene = world.scene, root = new T.Group();
    root.name = '凌霄楼 · 九重天阙';
    scene.add(root);
    const PI = Math.PI, TAU = 2 * PI, sign = [-1, 1];
    const vec = (x, y, z) => new T.Vector3(x, y, z);
    const col = (color, extra) => new T.MeshStandardMaterial({ color, roughness: .40, ...extra });
    const marble = col('#e9eeea'), pearl = col('#bbcfd0'), plinth = col('#779da9'), jade = col('#659caf');
    const wood = col('#f3f0e7', { roughness: .29, emissive: '#7daeb8', emissiveIntensity: .18 });
    const dark = col('#274a5c', { roughness: .52, emissive:'#20637b',emissiveIntensity:.11 }), cedar = col('#79a4ac');
    const gold = col('#e1cfa6', { metalness: .35, roughness: .36, emissive: '#bc9a65', emissiveIntensity: .23 });
    const brass = col('#c5b791', { metalness: .31, roughness: .43 });
    gold.userData.inlay=brass.userData.inlay=true;
    const light = col('#fff2d8', { emissive: '#ffe6b7', emissiveIntensity: 2.1, roughness: .8 });
    const windowLight = col('#f8edd9', { emissive: '#ffe6bc', emissiveIntensity: .95 });
    function painting(w, h, paint) {
      if (typeof document === 'undefined') return null;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const c = canvas.getContext('2d');
      if (!c || !c.bezierCurveTo || !c.createLinearGradient || !c.fillText) return null;
      paint(c, w, h);
      const t = new T.CanvasTexture(canvas);
      t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
      return t;
    }
    function strokes(c, color, width, points, close = false) {
      c.strokeStyle = color; c.lineWidth = width; c.beginPath();
      for (let i = 0; i < points.length; i++) c[i ? 'lineTo' : 'moveTo'](...points[i]);
      if (close) c.closePath(); c.stroke();
    }
    function rosette(c, x, y, r, lobes) {
      c.save(); c.translate(x, y); c.scale(r, r); c.strokeStyle = '#e8f9fa'; c.lineWidth = .031;
      for (let i = 0; i < lobes; i++) {
        c.rotate(TAU / lobes); c.beginPath(); c.moveTo(.11, 0);
        c.bezierCurveTo(.36, -.27, .74, -.16, .98, 0); c.bezierCurveTo(.66, .13, .44, .29, .11, 0);
        c.fillStyle = i % 2 ? '#719eb1' : '#b7dace'; c.fill(); c.stroke();
        strokes(c, '#fff1cf', .019, [[.32,0],[.81,0]]);
      }
      c.beginPath(); c.arc(0, 0, .21, 0, TAU); c.fillStyle = '#f0d096'; c.fill(); c.stroke(); c.restore();
    }
    function fret(c, w, y, step) {
      for (let i = 0; i < w; i += step) {
        const a = step / 8;
        strokes(c, '#afdbd7', a * .69, [[i,y],[i+7*a,y],[i+7*a,y+5*a],[i+a,y+5*a],[i+a,y+2*a],[i+5*a,y+2*a],[i+5*a,y+3.2*a],[i+3.2*a,y+3.2*a]]);
      }
    }
    const tileTex = painting(512,512,(c,w,h)=>{
      c.fillStyle='#427995'; c.fillRect(0,0,w,h);
      for(let x=0;x<w;x+=64) {
        for(let y=0;y<h;y+=64) {
          const grad = c.createLinearGradient(x,0,x+64,0);
          ['#588799','#75adb8','#a4d7d6','#76b3bd','#5997a6','#95c9ca','#d7efeb','#72a4b1'].forEach((color,i)=>grad.addColorStop(i/7,color));
          c.fillStyle=grad; c.fillRect(x,y,64,64);
          c.strokeStyle='#346075'; c.lineWidth=3; c.beginPath(); c.moveTo(x,y+57); c.quadraticCurveTo(x+22,y+67,x+44,y+57); c.lineTo(x+63,y+59); c.stroke();
          c.strokeStyle='#d3ece8'; c.lineWidth=1.2; c.stroke();
        }
      }
    });
    const silkTex = painting(1024,128,(c,w,h)=>{
      c.fillStyle='#446577'; c.fillRect(0,0,w,h); c.fillStyle='#9ebbbe'; c.fillRect(0,19,w,90);
      c.fillStyle='#518292'; c.fillRect(0,24,w,80);
      for(const y of [5,14,21,105,112,121]){ c.fillStyle=y%2?'#88b8bd':'#e8d1a9'; c.fillRect(0,y,w,3); }
      for(let i=0;i<4;i++) {
        const x=128+i*256; rosette(c,x,64,38,10);
        for(const side of sign) {
          c.save(); c.translate(x,64); c.scale(side,1);
          for(const flip of sign) {
            c.save(); c.scale(1,flip); c.beginPath(); c.moveTo(25,-21);
            c.bezierCurveTo(74,-61,87,37,126,-10); c.bezierCurveTo(131,-27,99,-31,99,-18);
            c.bezierCurveTo(98,-5,112,-12,106,-15); c.lineWidth=3; c.strokeStyle='#d5ebe6'; c.stroke();
            c.beginPath(); c.moveTo(35,-12); c.bezierCurveTo(70,-17,65,-42,78,-30); c.bezierCurveTo(82,-12,44,-6,35,-12); c.fillStyle='#99c7c4'; c.fill(); c.restore();
          }
          c.restore();
        }
      }
    });
    const panelTex = painting(384,768,(c,w,h)=>{
      const g=c.createRadialGradient(160,343,8,195,383,380);
      g.addColorStop(0,'#fff6dd');g.addColorStop(.48,'#faeac4');g.addColorStop(.82,'#d6c59e');g.addColorStop(1,'#769991');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      // Dappled light behind the woven silk, darker where it meets the recessed muntins.
      for(let stripe=0;stripe<4;stripe++){
        const x=stripe*80+32, grad=c.createLinearGradient(x,0,x+80,0);
        for(const [t,v] of [[0,.22],[.092,.07],[.24,0],[.7,.015],[.95,.17],[1,.26]])grad.addColorStop(t,'rgba(65,45,23,'+v+')');
        c.fillStyle=grad;c.fillRect(x,0,80,h);
      }
      for(let y=41;y<h;y+=4){
        c.fillStyle='rgba(111,68,35,'+(.054+.032*Math.sin(y*.431))+')';c.fillRect(0,y,w,1.15);
      }
      for(const [offset,line,color] of [[3,15,'#253f50'],[11,4,'#f1d2a6'],[19,9,'#285363'],[29,3,'#a2c8c2']]){
        c.strokeStyle=color;c.lineWidth=line;c.strokeRect(offset,offset,w-2*offset,h-2*offset);
      }
      c.save(); c.beginPath(); c.rect(31,31,w-62,h-62);c.clip();
      c.shadowColor='#6c513078';c.shadowBlur=6;c.shadowOffsetY=3;
      for(let x=32;x<=352;x+=80)for(let y=24;y<=h;y+=80){
        strokes(c,'#325c68',6,[[x-40,y],[x-19,y-19],[x-19,y-40],[x+19,y-40],[x+19,y-19],[x+40,y],[x+19,y+19],[x+19,y+40],[x-19,y+40],[x-19,y+19]],true);
        strokes(c,'#396374',5,[[x-12,y],[x,y-12],[x+12,y],[x,y+12]],true);
      }
      c.restore();
      for(const y of [49,194,564,709]){c.fillStyle='#3c6774';c.fillRect(20,y,w-40,11);c.fillStyle='#ebcc9c';c.fillRect(25,y+4,w-50,2);}
      for(const y of [65,576]){
        const frame=c.createLinearGradient(0,y,0,y+115);
        frame.addColorStop(0,'#31596a');frame.addColorStop(.5,'#719c9b');frame.addColorStop(1,'#335a69');
        c.fillStyle=frame;c.fillRect(30,y,324,115);
        for(const x of [38,194]){
          c.strokeStyle='#e1c390';c.lineWidth=3;c.strokeRect(x,y+5,152,105);
          rosette(c,x+76,y+57,43,8);
          for(const s of sign)for(const t of sign){
            const u=x+76+s*65,v=y+57+t*41;
            strokes(c,'#badeda',3,[[u-41*s,v],[u,v],[u,v-29*t],[u-14*s,v-29*t],[u-14*s,v-14*t]]);
          }
        }
      }
      for (const x of [26,181,346]){c.fillStyle='#2c596d';c.fillRect(x,25,12,h-50);c.fillStyle='#d3be93';c.fillRect(x+1,25,2,h-50);}
    });
    // Ceiling behind the rafters, once per two bays. Painted layers retain the pattern in the distance.
    const eaveTex=painting(512,256,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      ['#183c52','#37647a','#48879a','#86b6bb','#306176'].forEach((v,i)=>g.addColorStop(i*.25,v));
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let j=0;j<4;j++){
        const x=j*128;
        for(const [off,thick,color] of [[0,14,'#244858'],[3,7,'#93bfc6'],[4,2,'#d5ece3']]){
          c.fillStyle=color;c.fillRect(x+off,0,thick,h);
        }
        for(const [off,color] of [[21,'#99c0bd'],[28,'#45738a']]){
          c.lineWidth=3;c.strokeStyle=color;c.strokeRect(x+off,28,142-off*2,160);
        }
        rosette(c,x+71,112,33,8);
        for(const y of [57,163])strokes(c,'#eccd91',3,[[x+48,y],[x+72,y-9],[x+94,y],[x+72,y+9]],true);
      }
      c.fillStyle='#284b5e';c.fillRect(0,207,w,49);
      fret(c,w,214,51.2);
      c.fillStyle='#ead4a6';c.fillRect(0,201,w,4);c.fillRect(0,249,w,4);
    });
    const cofferTex = painting(512,512,(c,w,h)=>{
      c.fillStyle='#244f67';c.fillRect(0,0,w,h);
      for(let k=0;k<4;k++) {fret(c,512,10,64);c.translate(w,0);c.rotate(PI/2);}
      for(let n=0;n<5;n++) {
        const v=4+n*13; c.strokeStyle=n===3?'#619eb2':'#d7ecde';c.lineWidth=n%2?7:3;c.strokeRect(v,v,w-2*v,h-2*v);
      }
      for(let n=0;n<6;n++){
        c.strokeStyle=n%2?'#d2ba91':'#8acac8';c.lineWidth=n%2?4:2;c.beginPath();c.arc(256,256,126+n*10,0,TAU);c.stroke();
      }
      rosette(c,256,256,132,16);
      for(let a=0;a<TAU-.01;a+=TAU/16) rosette(c,256+148*Math.cos(a),256+148*Math.sin(a),13,6);
      for(const x of [106,406])for(const y of [106,406])rosette(c,x,y,35,8);
    });
    const tabletTex=painting(1024,320,(c,w,h)=>{
      c.fillStyle='#15405a'; c.fillRect(0,0,w,h);
      for(let i=0;i<4;i++) {const off=10+i*9;c.lineWidth=i%2?3:7;c.strokeStyle=i%2?'#90babc':'#e9d5ad';c.strokeRect(off,off,w-2*off,h-2*off);}
      for(const s of sign) {rosette(c,512+s*400,160,58,9);}
      c.fillStyle='#effff4';c.textAlign='center';c.textBaseline='middle';
      c.font='bold 196px KaiTi, STKaiti, SimSun, serif'; c.shadowColor='#9be6f1';c.shadowBlur=8;
      ['凌','霄','楼'].forEach((t,i)=>c.fillText(t,274+i*238,168));
    });
    const surfaceMat = (map, fallback, intensity, tint='#e4faff') => {
      if(!map)return fallback;
      return col('#ffffff',{map,emissiveMap:map,emissive:tint,emissiveIntensity:intensity,side:T.DoubleSide,roughness:.36});
    };
    // Six leaves share one horizon. The centre bay stays open to the actual mountain vista.
    const mountainPanels=Array.from({length:6},(_,index)=>surfaceMat(painting(352,768,(c,w,h)=>{
      const start=index*w, end=start+w;
      let seed=743+index*197;
      function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
      c.save();c.translate(-start,0);
      const sky=c.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,'#245365');sky.addColorStop(.24,'#93bbbb');sky.addColorStop(.48,'#f9efd3');
      sky.addColorStop(.7,'#b7d0c5');sky.addColorStop(1,'#336878');
      c.fillStyle=sky;c.fillRect(start,0,w,h);
      const mx=w*2.53,my=247;
      const halo=c.createRadialGradient(mx,my,45,mx,my,315);
      halo.addColorStop(0,'#fff5ccde');halo.addColorStop(1,'#fff2c500');
      c.fillStyle=halo;c.fillRect(start,0,w,h);
      c.fillStyle='#fffae2';c.beginPath();c.arc(mx,my,61,0,TAU);c.fill();
      function vapour(level,base,amp,phase){
        for(let k=0;k<level;k++){
          const xx=start-125+random()*(w+250);
          const yy=base+amp*Math.sin(xx*.008+phase)+(random()-.5)*73;
          const len=25+random()*173;
          const cloud=c.createLinearGradient(xx-len,0,xx+len,0);
          cloud.addColorStop(0,'#fffcec00');cloud.addColorStop(.5,'#fffce633');cloud.addColorStop(1,'#fffcec00');
          c.beginPath();c.ellipse(xx,yy,len,1+random()*6,-.065,0,TAU);
          c.fillStyle=cloud;c.fill();
        }
      }
      vapour(59,238,54,1.5);
      function pine(x,y,size){
        c.save();c.translate(x,y+3);c.scale(size,size);c.rotate(random()*.44-.22);
        strokes(c,'#214755',1.8,[[0,1],[-1,-8],[1,-14],[0,-23]]);
        for(let k=0;k<6;k++){
          const xx=(k%2?1:-1)*(6.1-k*.91),yy=-8-k*2.85;
          strokes(c,'#264c58',1,[[0,yy+3],[xx,yy]]);
          c.fillStyle=k%2?'#2e5a60':'#183f51';
          c.beginPath();c.ellipse(xx,yy,6.3-.48*k,2.6,-.18,0,TAU);c.fill();
        }
        c.restore();
      }
      // Vary each cliff's height, shoulders and fine brushwork independently.
      const ridges=[
        [[36,185,160],[420,100,230],[636,115,115],[1190,131,154],[1340,118,228],[1440,114,174],[1770,208,121],[2077,115,145]],
        [[52,125,98],[215,125,140],[498,117,295],[581,84,200],[1063,125,91],[1318,162,129],[1640,149,246],[1774,85,156],[2120,124,292]],
        [[0,187,341],[117,91,215],[340,110,89],[666,118,159],[805,98,82],[1154,106,125],[1273,56,100],[1579,162,119],[1928,130,276],[2048,106,198]],
        [[57,127,113],[245,99,235],[363,101,150],[564,173,80],[961,122,117],[1356,155,194],[1477,89,110],[1852,201,58],[2111,128,200]],
        [[0,197,201],[149,158,82],[397,165,113],[814,146,94],[1000,142,177],[1175,107,109],[1563,198,75],[1777,177,151],[1988,145,208]]
      ];
      for(let i=0;i<ridges.length;i++){
        function rim(x){
          let lift=0;
          for(const [peak,radius,height] of ridges[i]){
            const dist=Math.abs(x-peak)/radius;
            if(dist<1.8)lift=Math.max(lift,height*Math.exp(-1.75*Math.pow(dist,2.46)));
          }
          const t=x+187*i;
          return 401+i*89-lift+14*Math.sin(t*.048)+8*Math.sin(t*.117)+4*Math.sin(t*.304)+2*Math.sin(t*1.32);
        }
        const grad=c.createLinearGradient(0,175+i*84,0,445+i*92);
        grad.addColorStop(0,['#87a7ab','#528b91','#397681','#285867','#163b52'][i]);
        grad.addColorStop(1,i===4?'#23576b':'#d7e2cd');
        c.beginPath();c.moveTo(start,h);
        for(let x=start;x<=end;x++)c.lineTo(x,rim(x));
        c.lineTo(end,h);c.closePath();c.fillStyle=grad;c.fill();
        c.save();c.clip();
        for(let x=start-18;x<end+18;x+=.9+random()*2.4){
          const y=rim(x),a=13+random()*92,b=15*Math.sin(x*.04+i);
          c.strokeStyle=random()>.63?'#ffedbd35':'#12394e23';c.lineWidth=.5+random()*2.7;
          c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+b,y+a*.42,x-b*.36,y+a*.52,x+b*1.42,y+a);c.stroke();
        }
        c.restore();
        c.strokeStyle='#f6dab0b3';c.lineWidth=1.65;c.beginPath();
        for(let x=start;x<=end;x++)c.lineTo(x,rim(x));c.stroke();
        if(i>1)for(let j=0;j<39;j++){
          const x=start+random()*w,y=rim(x);
          if(Math.abs(y-rim(x-7))<9&&y<h-38)pine(x,y,(.22+random()*.32)*(i-1));
        }
        if(i<4)vapour(64,393+i*91,23,i);
      }
      for(const [x,y,r] of [[1081,263,.6],[1134,227,.93],[1181,248,.55],[1218,196,.71],[1290,176,.4],[620,329,.5],[655,319,.34]]){
        c.save();c.translate(x,y);c.scale(r,r);
        c.fillStyle='#2d6068';c.beginPath();c.moveTo(-29,-7);c.quadraticCurveTo(-12,-13,0,1);
        c.quadraticCurveTo(6,-14,24,-14);c.quadraticCurveTo(7,-9,0,6);c.quadraticCurveTo(-12,-8,-29,-7);c.fill();c.restore();
      }
      c.restore();
      for(let i=0;i<8500;i++){
        c.fillStyle=i%3?'#f9e7ba18':'#153f4c19';c.fillRect(random()*w,random()*h,1,1+random()*4);
      }
      for(const inset of [5,16,24]){
        c.lineWidth=inset===5?9:2;c.strokeStyle=inset===16?'#356c7e':'#f0dfb8';
        c.strokeRect(inset,inset,w-2*inset,h-2*inset);
      }
      for(const z of [63,h-63])rosette(c,w/2,z,23,8);
    }),marble,.57));
    const underside=surfaceMat(eaveTex,dark,.25,'#c6eef4');
    const tiles = surfaceMat(tileTex,jade,.20,'#bcdde5');
    const brocade=surfaceMat(silkTex,jade,.38),panels=surfaceMat(panelTex,windowLight,1.22,'#ffebc7');
    if(panelTex&&world.windowSurface){
      const screen=world.windowSurface;
      screen.map=screen.emissiveMap=panelTex;
      screen.color.set('#fcfcf4');screen.emissive.set('#ffe6bf');
      screen.userData.mirrorPainting=1.29;
    }
    if(panels!==windowLight){
      panels.userData.mirrorPainting=1.48;
      panels.roughness=.61;
      panels.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec2 vLeaf; varying vec3 vPanel;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
          '#include <begin_vertex>','vLeaf=uv;',
          '#ifdef USE_INSTANCING','vPanel=instanceMatrix[3].xyz;','#else','vPanel=vec3(0.);','#endif'
        ].join('\n'));
        shader.fragmentShader='varying vec2 vLeaf; varying vec3 vPanel;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',[
          '#include <emissivemap_fragment>',
          'float shade=dot(vPanel,vec3(.88,.7,-.45));',
          'vec2 spread=vLeaf-vec2(.5+.14*sin(shade),.49+.115*cos(shade*1.75));',
          'float silkGlow=exp(-7.*dot(spread,spread));',
          // The woven screen scatters warm lamplight. A cooler shadow pools
          // at the frame, while each luminous patch sits at a different depth.
          'vec2 edge=min(vLeaf,1.-vLeaf);',
          'float recess=smoothstep(.0,.114,min(edge.x,.39*edge.y));',
          'float mottling=sin(dot(vLeaf,vec2(14.7,7.2))+shade)*sin(vLeaf.y*9.16-shade);',
          'totalEmissiveRadiance*=mix(vec3(.42,.48,.58),vec3(1.,.926,.806),recess);',
          'totalEmissiveRadiance*=.47+.129*sin(shade*1.72)+1.19*silkGlow+.079*mottling;'
        ].join('\n'));
      };
    }
    const coffer=surfaceMat(cofferTex,dark,.28),tablet=surfaceMat(tabletTex,gold,.58);
    // The world shader reads jade as an optical weight. Keep inscriptions and the light sources clear.
    marble.userData.jade = pearl.userData.jade = wood.userData.jade = 1;
    for (const m of [tiles, jade, plinth, cedar, brocade]) m.userData.jade = .55;
    if (tiles !== jade) {
      tiles.userData.glaze=1;
      tiles.userData.tileGrid=[8,8];
      tiles.bumpMap = tileTex; tiles.bumpScale = .03; tiles.roughness = .38;
      brocade.bumpMap = silkTex; brocade.bumpScale = .041;
      coffer.bumpMap = cofferTex; coffer.bumpScale = .08;
    }
    const barrels=tiles.clone();
    barrels.userData.barrel=barrels.userData.glaze=1;
    barrels.userData.tileGrid=[8,8];
    barrels.bumpScale=.012;
    const stamp=painting(192,192,(c,w,h)=>{
      c.translate(w/2,h/2);
      const radial=c.createRadialGradient(0,0,0,0,0,96);
      for(const [r,tone] of [[0,'#f5eed1'],[.14,'#e5cb95'],[.21,'#75b8ba'],[.61,'#477d8f'],[.72,'#477283'],[.76,'#ebd3a2'],[.84,'#bededa'],[.93,'#94b6b4'],[1,'#446175']])radial.addColorStop(r,tone);
      c.fillStyle=radial;c.fillRect(-96,-96,192,192);
      for(let i=0;i<8;i++){
        c.rotate(PI/4);c.beginPath();c.moveTo(14,0);
        c.bezierCurveTo(27,-21,42,-13,61,0);c.bezierCurveTo(42,13,27,21,14,0);
        c.fillStyle='#c6e1dc';c.fill();c.strokeStyle='#ffe7ac';c.lineWidth=2;c.stroke();
      }
    });
    const roundel=surfaceMat(stamp,jade,.16);
    if(stamp){roundel.userData.jade=.61;roundel.bumpMap=stamp;roundel.bumpScale=.028;}
    const pavingTex=painting(768,768,(c,w,h)=>{
      c.fillStyle='#e3ebe6';c.fillRect(0,0,w,h);
      c.translate(w/2,h/2);
      for(const [r,clr,sw] of [[354,'#8caaac',4],[345,'#c2ac78',5],[340,'#688fa1',4],[314,'#8caaac',4],[301,'#d0b681',8],[290,'#91aeb4',3],[175,'#c6aa76',3],[163,'#678c9d',5],[109,'#a9c6c3',4]]){
        c.strokeStyle=clr;c.lineWidth=sw;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
      }
      for(let i=0;i<16;i++){
        c.rotate(TAU/16);
        strokes(c,'#709ba4',2,[[183,0],[202,-19],[219,-19],[245,-31],[284,0],[245,31],[219,19],[202,19]],true);
        strokes(c,'#b6a179',4,[[212,0],[242,-14],[258,0],[242,14]],true);
        rosette(c,326,0,10,6);
        for(const s of sign)strokes(c,'#a1b8ae',4,[[305,s*18],[331,s*23],[331,s*49],[310,s*48],[310,s*34],[321,s*33]]);
      }
      rosette(c,0,0,145,12);
    });
    const paving=pavingTex?col('#eff4f2',{map:pavingTex,roughness:.24,bumpMap:pavingTex,bumpScale:.05}):marble.clone();
    paving.userData.jade=1;
    const galleryFloor=marble.clone();
    galleryFloor.roughness=.255;
    galleryFloor.userData.jadeFloor=1;
    paving.userData.jadeFloor=1;

    // The ground-storey doors sit in deep reveals. Silk, the pierced grille and
    // the lotus panels have separate planes. Their silhouettes change up close.
    const lattice=col('#275661',{roughness:.34,emissive:'#357783',emissiveIntensity:.15});
    const paperTex=painting(384,960,(c,w,h)=>{
      const light=c.createRadialGradient(173,482,40,197,477,550);
      for(const [i,tone] of [[0,'#fff8e7'],[.45,'#ffe7bd'],[.78,'#e5bc88'],[1,'#ac8d78']])light.addColorStop(i,tone);
      c.fillStyle=light;c.fillRect(0,0,w,h);
      for(let x=0;x<w;x+=3){
        c.fillStyle='rgba(146,102,41,'+(.029+.017*Math.sin(x*1.983))+')';c.fillRect(x,0,1,h);
      }
      // The actual openwork is offset from the silk. Its blurred umbra lies
      // just behind the bars and does not shift with the viewer.
      c.save();
      c.shadowColor='rgba(112,65,27,.43)';c.shadowBlur=12;c.shadowOffsetX=4;c.shadowOffsetY=7;
      for(let j=0;j<5;j++)for(let i=0;i<2;i++){
        const x=4+188*i,y=3+j*190.8,a=56,b=188-a;
        strokes(c,'rgba(133,77,34,.27)',9,[[x+a,y],[x+b,y],[x+188,y+a],[x+188,y+190.8-a],
          [x+b,y+190.8],[x+a,y+190.8],[x,y+190.8-a],[x,y+a]],true);
      }
      c.restore();
      for(let y=0;y<h;y+=5){
        c.fillStyle='rgba(110,74,41,'+(.047+.027*Math.cos(y*6.1))+')';c.fillRect(0,y,w,1.25);
      }
      for(let k=0;k<9;k++){
        c.lineWidth=1.35;c.strokeStyle='#b7986736';
        c.beginPath();c.moveTo(-34,690+12*k);c.bezierCurveTo(103,711+7*k,115,564+11*k,278,607+11*k);
        c.bezierCurveTo(309,617+11*k,366,571+13*k,399,556+5*k);c.stroke();
      }
      for(let i=0;i<10;i++){
        c.lineWidth=11;c.strokeStyle='rgba(64,55,48,'+(.126-.012*i)+')';
        c.strokeRect(i*5,i*5,w-i*10,h-i*10);
      }
    });
    const rice=surfaceMat(paperTex,windowLight,.79,'#ffe3b1');
    for(const m of mountainPanels)if(m.map)m.userData.mirrorPainting=.87;
    if(cofferTex)coffer.userData.mirrorPainting=.72;
    if(tabletTex)tablet.userData.mirrorPainting=1.31;
    if(paperTex)rice.userData.mirrorPainting=1.56;
    if(paperTex){rice.onBeforeCompile=panels.onBeforeCompile;rice.roughness=.8;}
    const jewelTex=painting(416,352,(c,w,h)=>{
      const fade=c.createRadialGradient(208,164,44,208,176,237);
      fade.addColorStop(0,'#689796');fade.addColorStop(.57,'#3d797d');fade.addColorStop(1,'#17475c');
      c.fillStyle=fade;c.fillRect(0,0,w,h);
      for(const d of [8,13,27]){
        c.strokeStyle=d===13?'#ceb689':'#83bab8';c.lineWidth=d===13?2:4;c.strokeRect(d,d,w-2*d,h-2*d);
      }
      for(const s of sign)for(const t of sign){
        c.save();c.translate(w/2,h/2);c.scale(s,t);
        strokes(c,'#9ac8c0',4,[[74,126],[159,126],[159,54],[127,54],[127,80],[142,80]]);
        c.strokeStyle='#e5d9ae';c.lineWidth=2;
        c.beginPath();c.moveTo(182,23);c.bezierCurveTo(121,25,84,139,31,137);c.stroke();
        c.restore();
      }
      c.lineWidth=3;
      for(const r of [102,111,123]){
        c.strokeStyle=r===111?'#dec897':'#bddbd2';c.beginPath();c.arc(208,176,r,0,TAU);c.stroke();
      }
    });
    const jewel=surfaceMat(jewelTex,jade,.22);
    if(jewelTex){jewel.bumpMap=jewelTex;jewel.bumpScale=.069;}
    const silkLamp=painting(1024,256,(c,w,h)=>{
      for(let i=0;i<8;i++){
        const x=i*128;
        const g=c.createRadialGradient(x+64,121,8,x+64,128,153);
        for(const [stop,tint] of [[0,'#fff7d9'],[.46,'#ffdd9f'],[.7,'#edbc83'],[1,'#866046']])g.addColorStop(stop,tint);
        c.fillStyle=g;c.fillRect(x,0,128,h);
        for(let y=0;y<h;y+=4){c.fillStyle='#7954381a';c.fillRect(x,y,128,.91);}
        const seam=c.createLinearGradient(x,0,x+128,0);
        for(const [s,a] of [[0,.54],[.06,.19],[.18,0],[.82,0],[.94,.16],[1,.52]])seam.addColorStop(s,'rgba(95,46,22,'+a+')');
        c.fillStyle=seam;c.fillRect(x,0,128,h);
        for(let j=0;j<128;j+=3){c.fillStyle='rgba(108,64,33,'+(.046+.023*Math.cos(j*3.7+i))+')';c.fillRect(x+j,0,.81,h);}
        c.strokeStyle='#997450';c.lineWidth=2;c.strokeRect(x+6,42,116,172);
        c.save();c.translate(x+64,128);c.scale(.82,1);
        for(const r of [36,40]){c.strokeStyle='#875336';c.lineWidth=2.2;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();}
        for(let j=0;j<8;j++){
          c.rotate(PI/4);c.beginPath();c.moveTo(4,0);c.bezierCurveTo(9,10,22,6,32,0);
          c.bezierCurveTo(22,-6,9,-10,4,0);c.stroke();
        }
        for(const flip of sign)strokes(c,'#ad8151',2,[[0,46*flip],[11,60*flip],[0,74*flip],[-11,60*flip]],true);
        c.restore();
      }
    });
    const lantern=surfaceMat(silkLamp,light,1.39,'#ffe9be');
    if(silkLamp){
      lantern.roughness=.79;
      lantern.bumpMap=silkLamp;lantern.bumpScale=.012;
    }
    // Shallow carved clouds are periodic around the shaft, with two paired scrolls at each end.
    const cloudCuts=[
      [[0,160,88,207,68,320,133,322,185,324,180,265,151,265,123,264,123,288,138,291],.84],
      [[0,186,65,239,29,347,143,359,181,364,183,417,151,429,127,438,114,402,135,399],.47],
      [[0,234,21,261,6,318,48,358,87,394,105,399,88,435,42,502,8,457,21,427],.52],
      [[0,258,12,365,26,367,45,389,94,442,42,460,38,437],.37],
      [[0,293,5,393,65,411,51,427],.26],
      [[0,354,5,394,8,396,15,407],.36]
    ];
    const pillarTex = painting(384,1024,(c,w,h)=>{
      const pearl=c.createLinearGradient(0,0,0,h);
      ['#d1e5e4','#f1f7f4','#fffef9','#f0f6f6','#c9e3e3'].forEach((a,i)=>pearl.addColorStop(i*.25,a));
      c.fillStyle=pearl;c.fillRect(0,0,w,h);
      function carve(line,depth) {
        for(const [dy,color,w] of [[2,'#ffffff',4],[0,'#83aeb2',4],[-.5,'#c4dfdf',1]]){
          c.save();c.translate(0,dy);c.globalAlpha=depth;c.strokeStyle=color;c.lineWidth=w;
          c.beginPath();c.moveTo(line[0],line[1]);
          for(let i=2;i<line.length;i+=6)c.bezierCurveTo(...line.slice(i,i+6));
          c.stroke();c.restore();
        }
      }
      for(let t=0;t<2;t++){
        c.save();c.translate(0,t*h);c.scale(1,1-t*2);
        for(let j=-1;j<=1;j++)for(let s of sign){
          c.save();c.translate(w*.5+w*j,0);c.scale(s,1);
          for(const [line,depth] of cloudCuts)carve(line,depth);
          c.restore();
        }
        c.restore();
      }
    });
    const carved=pillarTex?col('#dceae3',{map:pillarTex,bumpMap:pillarTex,bumpScale:.12,roughness:.29,emissive:'#7daeb8'}):wood;
    carved.userData.jade=1;

    // Turned profiles are shared by every column and preserve continuous highlights along a curved shoulder.
    const lathe=(pairs,segments)=>{
      const points=pairs.map(([r,y])=>new T.Vector2(r,y));
      const surface=new T.LatheGeometry(points,segments);
      if(segments>=16)surface.userData.distant=new T.LatheGeometry(points,9);
      return surface;
    };
    const foot=lathe([[1.,0.],[1.68,.015],[1.78,.07],[1.81,.16],[1.76,.21],[1.57,.24],
      [1.4,.32],[1.36,.43],[1.42,.53],[1.5,.57],[1.49,.61],[1.31,.68],[1.25,.79],[1.16,.86],[.97,.95]],24);
    const neck=lathe([[.96,0],[1.17,.04],[1.31,.21],[1.38,.37],[1.39,.43],[1.32,.54],
      [1.35,.64],[1.47,.73],[1.63,.78],[1.68,.9],[1.,.94]],24);
    const armShape=new T.Shape();
    armShape.moveTo(-.5,.2);armShape.lineTo(.5,.2);armShape.lineTo(.5,.03);
    armShape.bezierCurveTo(.4,.03,.34,-.022,.29,-.11);
    armShape.lineTo(.22,-.16);armShape.lineTo(-.22,-.16);armShape.lineTo(-.29,-.11);
    armShape.bezierCurveTo(-.34,-.022,-.4,.03,-.5,.03);armShape.closePath();
    // The bevel and the face of an extruded carving normally have separate
    // vertices. Reunite them on the same shoulder for a continuous highlight.
    // Only used for untextured, instanced reliefs with a real bevel.
    function polishedRelief(outline,depth,r,steps){
      const source=new T.ExtrudeGeometry(outline,{depth:depth-2*r,curveSegments:steps,
        bevelSize:r,bevelThickness:r,bevelSegments:steps>4?2:1});
      const g=new T.BufferGeometry(),sourcePos=source.attributes.position;
      const lookup=new Map(),p=[],uv=[],ix=[];
      for(let i=0;i<sourcePos.count;i++){
        const x=sourcePos.getX(i),y=sourcePos.getY(i),z=sourcePos.getZ(i);
        const key=Math.round(x*1e5)+','+Math.round(y*1e5)+','+Math.round(z*1e5);
        if(!lookup.has(key)){
          lookup.set(key,p.length/3);
          p.push(x,y,z-depth*.5+r);uv.push(x,y);
        }
        ix.push(lookup.get(key));
      }
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(ix);g.computeVertexNormals();
      // A triangulated cap may share one long edge and many small arcs.
      // Its colour should not reveal the triangulation. Follow the quarter
      // circle of the actual bevel, exactly normal to the polished flats.
      const normals=g.attributes.normal;
      for(let i=0;i<normals.count;i++){
        const z=p[i*3+2],x=normals.getX(i),y=normals.getY(i);
        let nz=T.MathUtils.clamp((Math.abs(z)-depth*.5+r)/r,0,1);
        if(nz>.9999)nz=1;
        const radial=Math.sqrt(1-nz*nz)/Math.max(1e-7,Math.hypot(x,y));
        normals.setXYZ(i,x*radial,y*radial,Math.sign(z)*nz);
      }
      source.dispose();return g;
    }
    const arm=polishedRelief(armShape,1,.018,4);
    const cube=new T.BoxGeometry(1,1,1),plane=new T.PlaneGeometry(1,1),stem=new T.CylinderGeometry(1,1,1,16);
    const oct=new T.CylinderGeometry(1,1,1,8,1,true),pearlGeo=new T.SphereGeometry(1,7,4);
    const batches = new Map(), custom = new Map(), dummy = new T.Object3D(), tmp = new T.Vector3(), up = vec(0,1,0);
    let X=0,Y=0,Z=0,S=1;
    function place(x,y,z,s=1){X=x;Y=y;Z=z;S=s;}
    function put(g,m,x,y,z,w,h,d,a=0,roll=0,pitch=0){
      let mats=batches.get(g);if(!mats)batches.set(g,mats=new Map());
      let instances=mats.get(m);if(!instances)mats.set(m,instances=[]);
      dummy.position.set(X+x*S,Y+y*S,Z+z*S);dummy.scale.set(w*S,h*S,d*S);
      if(a&&a.isQuaternion)dummy.quaternion.copy(a);else dummy.rotation.set(pitch,a,roll,'YXZ');
      dummy.updateMatrix();instances.push(dummy.matrix.clone());
    }
    const box=(m,x,y,z,w,h,d,a=0,roll=0)=>put(cube,m,x,y,z,w,h,d,a,roll);
    const post=(m,x,y,z,r,h,faceted=false)=>put(faceted?oct:stem,m,x,y,z,r,h,r);
    const ball=(m,x,y,z,r,h=r)=>put(pearlGeo,m,x,y,z,r,h,r);
    const panel=(m,x,y,z,w,h,a=0)=>put(plane,m,x,y,z,w,h,1,a);
    const beamQ=new T.Quaternion();
    function rod(m,p,q,r){
      tmp.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);const len=tmp.length();
      if(len<.00001)return;
      beamQ.setFromUnitVectors(up,tmp.normalize());
      put(oct,m,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,r,len,r,beamQ);
    }
    function solid(x,y,z,w,h,d){
      if(!world.solids)return;
      world.solids.push({min:vec(X+(x-w/2)*S,Y+(y-h/2)*S,Z+(z-d/2)*S),max:vec(X+(x+w/2)*S,Y+(y+h/2)*S,Z+(z+d/2)*S)});
    }
    // Parametric faces share indexed vertices, including long, curved hip tiles.
    function mesh(m,nu,nv,fn,repeatU=1,repeatV=1,reverse=false,uvAt=null){
      let a=custom.get(m);if(!a)custom.set(m,a={p:[],uv:[],ix:[],col:[]});
      const offset=a.p.length/3;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
        const u=i/nu,v=j/nv,p=fn(u,v);a.p.push(X+p[0]*S,Y+p[1]*S,Z+p[2]*S);
        if(uvAt)a.uv.push(...uvAt(i,j));else a.uv.push(u*repeatU,(1-v)*repeatV);
        if(m.vertexColors){const v=p[3]??1;a.col.push(v,v,v);}
        if(i===nu||j===nv)continue;const k=offset+i+j*(nu+1),b=k+nu+1;
        if(reverse)a.ix.push(k,k+1,b,b,k+1,b+1);else a.ix.push(k,b,k+1,b,b+1,k+1);
      }
    }
    function path(m,fn,steps,r,ns=5){
      // A strip along a smooth 3D arc. The reference axis is chosen once for each arc.
      const start=fn(.002),end=fn(.998),axis=Math.hypot(end[0]-start[0],end[2]-start[2])>.12?up:vec(1,0,0);
      let uu=-1,p,n,t;
      mesh(m,ns,steps,(u,v)=>{
        if(uu!==v){
          uu=v;p=fn(v);const a=fn(Math.max(0,v-.0001)),b=fn(Math.min(1,v+.0001));
          const d=vec(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();n=vec(0,0,0).crossVectors(d,axis).normalize();
          t=vec(0,0,0).crossVectors(d,n).normalize();
        }
        const c=Math.cos(u*TAU)*r,s=Math.sin(u*TAU)*r;
        return [p[0]+n.x*c+t.x*s,p[1]+n.y*c+t.y*s,p[2]+n.z*c+t.z*s];
      },1,1,true);
    }
    const ringGeo=new T.TorusGeometry(1,.087,6,30);
    function hoop(m,x,y,z,r){put(ringGeo,m,x,y,z,r,r,r);}
    // A rounded, tapering section swept through a sequence of cubic cuts.
    // The normal stays in the carving plane even at a vertical tangent.
    // Each knot specifies the local half-width; the gold follows the crest.
    function relief(q,face,z,stone,start,arcs,inlay=false){
      const rows=[];
      let [x,y,w]=start;
      for(const [ax,ay,bx,by,ex,ey,ew,n=7] of arcs){
        const curve=new T.CubicBezierCurve(new T.Vector2(x,y),new T.Vector2(ax,ay),
          new T.Vector2(bx,by),new T.Vector2(ex,ey));
        for(let i=rows.length?1:0;i<=n;i++){
          const t=i/n,p=curve.getPoint(t),d=curve.getTangent(t);
          const r=w+(ew-w)*t*t*(3-2*t);
          rows.push({p,d,r,h:Math.min(.172,.019+1.12*r)});
        }
        x=ex;y=ey;w=ew;
      }
      const last=rows.length-1;
      const section=(t,u,v)=>{
        const {p,d}=rows[Math.round(t*last)];
        return [q*(p.x-d.y*u),p.y+d.x*u,face*(z+v)];
      };
      // Paired grooves give the gilded rib a narrow shadow on either side.
      const flutes=[[0,-1],[.73,-.76],[1,-.09],[.92,.56],[.77,.82],[.53,.62],[.32,.89],[0,1],
        [-.32,.89],[-.53,.62],[-.77,.82],[-.92,.56],[-1,-.09],[-.73,-.76],[0,-1]];
      mesh(stone,14,last,(u,t)=>{
        const {r,h}=rows[Math.round(t*last)],[x,y]=flutes[Math.round(u*14)];
        return section(t,r*x,h*y);
      },1,1,q*face>0);
      if(inlay)mesh(gold,2,last,(u,t)=>{
        const {r,h}=rows[Math.round(t*last)],f=2*u-1;
        return section(t,.166*r*f,h*(1.095-.164*Math.abs(f)));
      },1,1,q*face<0);
    }
    // Closed petals turn under at the lip. Their undersides are visible from
    // the passage, so the same cut can face out from a lintel or down from a well.
    function blossom(project,face,lobes,stone,offset,r0,r1,height,bend){
      for(let k=0;k<lobes;k++){
        const a=TAU*(k+offset)/lobes;
        mesh(stone,8,7,(u,t)=>{
          const theta=(u-.25)*TAU,c=Math.cos(theta),s=Math.sin(theta);
          const wave=.024+.976*Math.pow(Math.max(0,Math.sin(PI*t)),1.04);
          const angle=a+c*(3.88/lobes)*wave,r=r0+(r1-r0)*t;
          const d=height(t)+bend*wave*(.52*s+.36*s**3-.22*c*c);
          return project(r*Math.cos(angle),r*Math.sin(angle),d);
        },1,1,face>0);
      }
    }
    function lintelClouds(q,side){
      const cut=(m,z,p,arcs,goldLine=true)=>relief(q,side,z,m,p,arcs,goldLine);
      // The load-bearing arch returns into the jade columns. The scalloped
      // rim and two counter-turning volutes are separated by open air.
      cut(pearl,5.724,[-.006,16.19,.14],[
        [.61,16.19,1.54,16.26,1.93,16.14,.14],
        [2.68,15.94,2.99,15.09,3.14,14.19,.135,12]
      ]);
      cut(marble,5.82,[-.006,15.97,.113],[
        [.51,15.97,.61,15.55,1.13,15.62,.102],
        [1.62,15.7,1.78,15.39,2.02,15.24,.113],
        [2.28,15.09,2.42,15.24,2.51,14.84,.11],
        [2.61,14.39,2.74,14.15,3.12,14.05,.069]
      ]);
      cut(marble,5.846,[.32,15.83,.065],[
        [.72,16.18,1.36,16.35,1.55,15.99,.075],
        [1.69,15.73,1.24,15.59,1.17,15.86,.056],
        [1.13,16.02,1.37,16.02,1.33,15.9,.017]
      ],false);
      cut(marble,5.887,[2.05,15.225,.047],[
        [1.77,15.47,1.81,15.91,2.15,15.96,.093],
        [2.55,16.02,2.74,15.36,2.32,15.35,.079],
        [2.06,15.34,2.06,15.68,2.27,15.65,.047],
        [2.36,15.63,2.35,15.54,2.31,15.51,.013,4]
      ]);
      cut(pearl,5.775,[3.12,14.19,.082],[
        [2.78,14.17,2.54,14.66,2.71,14.87,.058],
        [2.85,15.02,3.03,14.69,2.82,14.69,.014]
      ],false);
      // A folded leaf with a raised vein under each return of the arch.
      cut(marble,5.924,[3.06,14.1,.019],[
        [2.65,14.26,2.47,14.52,2.34,14.76,.112],
        [2.27,14.9,2.09,14.94,1.9,14.92,.008]
      ]);
      cut(marble,5.98,[2.86,17.67,.084],[
        [3.16,18.13,3.5,18.06,3.65,17.79,.11],
        [3.81,17.44,3.4,17.34,3.41,17.64,.028]
      ]);
      // The returns disappear into a petalled boss on the shaft.
      const seat=(x,y,d)=>[q*(3.12+x),14.11+y,side*(5.818+d)];
      blossom(seat,q*side,6,marble,.5,.026,.239,t=>.171-.245*t*t,.066);
      put(pearlGeo,gold,...seat(0,0,.181),.073,.073,.053);
    }
    // Two overlapping tiers of lotus petals. The front and rear bays share the same geometry.
    function lotusCollar(x,y,z,r,flipped){
      for(let k=0;k<10;k++){
        const a=TAU*k/10;
        const dx=Math.cos(a),dz=Math.sin(a);
        const height=flipped?-.31:.31;
        const pt=(u,t)=>{
          const angle=a+(u-.5)*.64*(.03+.97*Math.sin(Math.pow(t,1.35)*PI));
          const length=(1.14+.27*Math.sin(t*PI)-.12*t-.12*Math.abs(u-.5))*r;
          return [x+length*Math.cos(angle),y+height*t,z+length*Math.sin(angle)];
        };
        mesh(k%2===0?marble:pearl,4,5,pt,1,1,flipped);
        rod(gold,[x+1.38*r*dx,y+height*.38,z+1.38*r*dz],[x+1.25*r*dx,y+height*.77,z+1.25*r*dz],.011);
      }
    }
    const mainDrum=new T.CylinderGeometry(1,1,1,48,1,true);
    // Follow the same Bezier cuts used by the pillar painter. The jade rises
    // into a rounded crest and eases into the cylinder at each tip.
    function shaftRelief(x,y,z,r,h){
      const scaleX=TAU*r/384,scaleY=h/1024;
      for(let j=0;j<3;j++){
        const [line]=cloudCuts[j],points=[];
        for(let k=0;k<line.length-2;k+=6){
          const q=[];
          for(let i=k;i<k+8;i+=2)q.push(new T.Vector2(line[i]*scaleX,line[i+1]*scaleY));
          const curve=new T.CubicBezierCurve(...q);
          points.push(...curve.getPoints(k?6:10).slice(k?1:0));
        }
        for(const flip of sign)for(const hand of sign){
          const coords=points.map(p=>new T.Vector2(hand*p.x,flip*(h*.5-p.y)));
          mesh(j===0?marble:pearl,coords.length-1,4,(t,v)=>{
            const k=Math.round(t*(coords.length-1)),origin=coords[k];
            const flow=coords[Math.min(coords.length-1,k+1)].clone().sub(coords[Math.max(0,k-1)]).normalize();
            const taper=.08+.92*Math.pow(Math.max(0,Math.sin(PI*t)),.52);
            const radius=(j?.017:.027)*taper,lateral=(v-.5)*2*radius;
            const a=PI+(origin.x-flow.y*lateral)/r;
            const depth=r-.0017+(.013+.008*(j===0))*Math.sin(PI*v)*taper;
            return [x+depth*Math.sin(a),y+h*.5+origin.y+flow.x*lateral,z+depth*Math.cos(a)];
          },1,1,true);
        }
      }
    }
    // A narrow bevel catches the sidelight on each edge. A single grille
    // mesh serves all twenty-four silk leaves in the entrance hall.
    function grilleShape(w,h){
      const p=[],ix=[];
      function bar(x1,y1,x2,y2,rise){
        const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy);
        const first=p.length/3,normalX=-dy/l,normalY=dx/l;
        for(const end of [0,1]){
          for(const [t,d] of [[-.021,0],[-.021,rise-.008],[-.013,rise],[.013,rise],[.021,rise-.008],[.021,0]]){
            p.push(x1+end*dx+t*normalX,y1+end*dy+t*normalY,d);
          }
        }
        for(let i=0;i<5;i++){
          const a=first+i;
          ix.push(a,a+6,a+1,a+6,a+7,a+1);
        }
      }
      const cw=w/2,ch=h/5,trim=.163;
      for(let row=0;row<5;row++)for(let col=0;col<2;col++){
        const x=col*cw-w*.5,y=row*ch-h*.5;
        for(const side of sign)for(const j of sign){
          const X=x+(side<0?0:cw),Y=y+(j<0?0:ch);
          bar(X-side*trim,Y,X,Y-j*trim,.051);
        }
        if(row)bar(x+trim-.013,y,x+cw-trim+.013,y,.055);
        if(col)bar(x,y+trim-.013,x,y+ch-trim+.013,.055);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
      return g;
    }
    const screenWidth=1.098,screenHeight=2.739;
    const grille=grilleShape(screenWidth,screenHeight);
    grille.userData.mirrorLattice=true;
    const gemRing=new T.TorusGeometry(1,.044,4,22);
    function carvedDoor(x,y,z,s,w,h){
      const yaw=s<0?PI:0;
      const zAt=v=>z+s*v;
      const inner=(w/2-screenWidth)*.5;
      const frame=(m,x0,y0,width,height,offset,thick,depth)=>{
        for(const side of sign){
          box(m,x0+side*width*.5,y0,zAt(offset),thick,height+thick,depth);
          box(m,x0,y0+side*height*.5,zAt(offset+.002),width-thick,thick,depth);
        }
      };
      for(const q of sign){
        const cx=x+q*w*.25;
        box(lattice,cx,y,zAt(.108),w*.5-.01,h,.018);
        frame(cedar,cx,y,w*.5-.092,h-.12,.168,.077,.12);
        frame(brass,cx,y,w*.5-.16,h-.202,.198,.015,.035);
        panel(rice,cx,y,zAt(.123),screenWidth+.022,screenHeight+.014,yaw);
        put(grille,lattice,cx,y,zAt(.12),1,1,1,yaw);
        frame(lattice,cx,y,screenWidth,screenHeight,.172,.057,.108);
        frame(gold,cx,y,screenWidth-.059,screenHeight-.059,.191,.011,.027);
        for(let k=-2;k<=2;k++){
          if(k===0)continue;
          const yy=y+Math.sign(k)*(Math.abs(k)-.5)*screenHeight/5;
          box(lattice,cx,yy,zAt(.143),.341,.025,.035);
          put(cube,brass,cx,yy,zAt(.153),.09,.09,.035,0,PI/4);
          put(pearlGeo,marble,cx,yy,zAt(.184),.036,.036,.027);
        }
        for(const b of sign){
          const yy=y+b*h*.339;
          box(cedar,cx,y+b*h*.246,zAt(.19),w*.5-.09,.091,.118);
          box(roseStone,cx,y+b*h*.436,zAt(.182),w*.5-.14,.098,.102);
          panel(jewel,cx,yy,zAt(.136),screenWidth+.017,.934,yaw);
          frame(lattice,cx,yy,screenWidth,.926,.168,.059,.098);
          frame(pearl,cx,yy,screenWidth+.045,.972,.205,.016,.034);
          put(gemRing,brass,cx,yy,zAt(.145),.287,.287,.287);
          // Folded leaves are cupped across the vein, with tips turning back into the plaque.
          for(let i=0;i<8;i++){
            const angle=i*PI/4,reach=i%2?.222:.264;
            mesh(i%2?pearl:marble,4,5,(u,t)=>{
              const a=angle+(u-.5)*(.012+.73*Math.sin(t*PI));
              const r=.035+t*(reach-.035);
              const profile=Math.sin(t*PI)*(.035+.031*(1.-Math.abs(2*u-1)));
              return [cx+r*Math.cos(a),yy+r*Math.sin(a),zAt(.139+profile)];
            },1,1,s<0);
          }
          put(pearlGeo,gold,cx,yy,zAt(.17),.067,.067,.041);
          put(pearlGeo,roseStone,cx,yy,zAt(.199),.043,.043,.025);
          box(jade,cx,y+b*h*.469,zAt(.172),w*.5-.168,.221,.055);
          for(const t of sign){
            box(brass,cx+t*(w*.25-inner*.86),y+b*h*.242,zAt(.218),.096,.125,.078);
          }
        }
        const fx=x+q*.114,fy=y-.39;
        put(pearlGeo,brass,fx,fy,zAt(.22),.076,.095,.036);
        put(pearlGeo,gold,fx,fy,zAt(.26),.037,.037,.041);
        put(gemRing,brass,fx,fy-.077,zAt(.279),.074,.091,.145);
      }
    }
    // Fired end pieces. The central boss and the rolled bead are turned in
    // the same plane as the painted seal, with a recessed outer shoulder.
    const tileEnd=(()=>{
      const p=[0,0,.101],uv=[.5,.5],ix=[],n=14;
      for(const [r,z] of [[.067,.082],[.086,.095],[.102,.082],[.106,-.073]]){
        const base=p.length/3;
        for(let k=0;k<n;k++){
          const x=r*Math.cos(k*TAU/n),y=r*Math.sin(k*TAU/n);
          p.push(x,y,z);uv.push(.5+x/.221,.5+y/.221);
          const a=base+k,b=base+(k+1)%n;
          if(base===1)ix.push(0,a,b);else ix.push(a-n,a,b,b,b-n,a-n);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(ix);g.computeVertexNormals();return g;
    })();
    // On the first roof each pan and cover tile is a single continuous
    // section. The highlight of the painted barrel sits at .86 of a repeat.
    // A pair of closely spaced rings models the thickness of each lap.
    function layTiles(coord,side,horizontal,count){
      const profile=[[0,0],[.284,.019],[.338,.066],[.5,.089],[.662,.066],[.716,.019]];
      const courses=horizontal?(side>0?11:9):8;
      const rows=[[0,0],[1,.009],[2,.009]];
      for(let i=3;i<courses;i++)rows.push([i-.128,.021],[i-.058,0]);
      rows.push([courses,.021]);
      const risers=profile.length*count,run=rows.length-1;
      const distance=i=>Math.floor(i/profile.length)+profile[i%profile.length][0];
      mesh(barrels,risers,run,(tu,tv)=>{
        const i=Math.round(tu*risers),j=Math.round(tv*run);
        const u=distance(i)/count,v=rows[j][0]/courses;
        const crown=profile[i%profile.length][1];
        const lift=crown*(.72+.28*v)+rows[j][1];
        return coord(u,v,lift);
      },1,1,false,(i,j)=>[(.36+distance(i))/8,(courses-rows[j][0])/8]);
      for(let j=0;j<count;j++){
        const [x,y,z]=coord((j+.5)/count,1,.003);
        const turn=horizontal?(side<0?PI:0):side*PI/2;
        put(tileEnd,roundel,x+(horizontal?0:side*.05),y,z+(horizontal?side*.05:0),1,1,1,turn);
      }
    }
    // The two flutes and the gilt crest share a section perpendicular to
    // the cubic spine, so the wing edge stays tapered even from the side.
    function finialWing(cx,cy,cz,sx,sz,reach,detail){
      const ux=.765*sx,uz=.644*sz;
      const spine=new T.CubicBezierCurve(new T.Vector2(-1.23,-.591),new T.Vector2(.14,-.034),
        new T.Vector2(1.03,.217),new T.Vector2(.918,1.785));
      const n=detail?20:9,rows=[];
      for(let i=0;i<=n;i++){
        const t=i/n,p=spine.getPoint(t),d=spine.getTangent(t);
        rows.push({p,d,r:(.16+.081*Math.sin(PI*t))*(1-t**3.5)+.002});
      }
      const at=(v,theta,raised)=>{
        const {p,d,r}=rows[Math.round(v*n)];
        const width=Math.cos(theta)*r*raised,depth=Math.sin(theta)*r*.82;
        const along=reach*(p.x-d.y*width);
        return [cx+ux*along-uz*depth,cy+reach*(p.y+d.x*width),cz+uz*along+ux*depth];
      };
      mesh(detail?marble:pearl,detail?10:6,n,(u,t)=>at(t,TAU*u,1),1,1,true);
      mesh(gold,detail?4:2,n,(u,t)=>at(t,PI+(u-.5)*1.36,1.08+.085*Math.sin(PI*u)),1,1,true);
      if(!detail)return;
      // A second leaf rises from the inner shoulder, with a rolled tip.
      for(const face of sign){
        const curl=t=>{
          const a=t*PI*1.62,r=.73*(1-t)**2+.163;
          const x=.152+r*Math.sin(a)-.82*(1-t)**3;
          const z=face*(.123-.057*t);
          return [cx+ux*x-uz*z,cy+.66-r*Math.cos(a),cz+uz*x+ux*z];
        };
        path(gold,curl,21,.046,5);
        ball(marble,...curl(1),.074);
      }
    }
    function roof(y,a,b,h,ia,ib,detail=0,tile=tiles,variant=0) {
      world.eaveShelters.push([X,Y+y*S,Z,a*S,b*S,.12]);
      const curl=Math.min(2.15,b*(detail?.26:.227+.061*Math.sin(variant*2.54))), heightSeg=detail?12:6;
      for(let i=0;i<4;i++){
        const horizontal=i%2===0,side=i<2?1:-1;
        // Draw the centre of the entrance roof forward and up. The soffit,
        // glaze and all fascia mouldings follow the same uninterrupted curve.
        const canopy=detail===2&&horizontal,seg=canopy?Math.round(a*.79)*4:detail?42:22;
        const swell=(x,v)=>canopy?1.24*Math.exp(-.164*x*x)*v*v:0;
        const coord=(u,v,dy=0)=>{
          const s=u*2-1,ax=ia+(a-ia)*v,az=ib+(b-ib)*v,rise=swell(s*ax,v);
          return [side*ax*(horizontal?s:1),y+dy+h*Math.pow(1-v,1.64)+curl*(.14*v**5+s**6*v**2.4)+rise,side*(az*(horizontal?1:-s)+.56*rise)];
        };
        const span=horizontal?a:b;
        const rolls=Math.max(1,Math.round(span*.79));
        if(detail===2)layTiles(coord,side,horizontal,rolls*8);
        else mesh(tile,seg,heightSeg,coord,rolls,Math.max(1,h*.68));
        // Continuous swept soffit remains sealed at the hip. Deep painted recesses
        // sit behind the actual projecting rafters and their pale end blocks.
        const below=(u,t,lift=0)=>{
          const [x,,z]=coord(u,.31+.69*t);
          const rise=curl*(.14*t*t+(2*u-1)**6*t**2.4)+swell(x,.31+.69*t);
          return [x,y-.30+rise-.18*Math.sin(PI*t)+lift,z];
        };
        const bayCount=Math.max(2,Math.round(span*.66));
        mesh(underside,seg,detail?6:4,(u,t)=>below(u,t),bayCount,1,true);
        if(detail){
          const count=bayCount*4;
          for(let j=1;j<count;j++){
            const u=j/count,p=below(u,.03,-.02),q=below(u,.69,-.045),r=below(u,.994,-.05);
            if(canopy)path(cedar,t=>below(u,.03+t*.964,-.058),5,.067,4);
            else{rod(cedar,p,q,.059);rod(cedar,q,r,.061);}
            box(pearl,...r,.123,.15,.158,horizontal?0:PI/2);
          }
          path(dark,u=>below(u,.78,-.056),seg,.093,5);
        }
        mesh(brocade,seg,1,(u,v)=>coord(u,1,-.035-v*.283),Math.ceil(span*.45),1);
        const edge=(mat,level,size)=>path(mat,u=>coord(u,1,level),seg,size,detail?6:4);
        if(detail===2)edge(gold,-.017,.048);else edge(gold,.052,.11);
        edge(dark,-.156,.15);
        if(detail){edge(brass,-.28,.057);edge(gold,-.37,.041);}
        if(canopy){
          const [cx,cy,cz]=coord(.5,1);
          // A low flame pearl and spreading leaves crown the arched eave.
          // Both feet are let into the ceramic ridge, clear of the balcony.
          for(const q of sign){
            relief(q,side,Math.abs(cz)-.135,marble,[.12,cy+.11,.113],[
              [.44,cy+.15,.84,cy+.58,1.08,cy+.24,.084],
              [1.29,cy-.06,.82,cy-.18,.84,cy+.104,.022]
            ],true);
            relief(q,side,Math.abs(cz)-.212,gold,[.18,cy+.022,.072],[
              [.41,cy+.35,.38,cy+.64,.76,cy+.611,.021]
            ]);
          }
          hoop(gold,cx,cy+.496,cz,.356);
          mesh(marble,16,9,(u,t)=>{
            const a=(t-.5)*3.13,r=.205*Math.cos(a);
            return [r*Math.sin(TAU*u),cy+.495+.244*Math.sin(a),cz+r*Math.cos(TAU*u)];
          },1,1,true);
          ball(gold,cx,cy+.892,cz,.071,.142);
          ball(marble,cx,cy+.113,cz,.28,.171);
        }
        path(gold,v=>coord(0,v,.11),detail?28:heightSeg,.14,detail?10:6);
        if(detail===1) {
          const ribs=Math.round(span*2.4);
          for(let j=1;j<ribs;j++){
            const u=j/ribs;
            path(j%8===0?gold:jade,v=>coord(u,.03+.97*v,.021),7,.047,3);
            const e=coord(u,1,-.036);
            if(j%2===0) ball(gold,...e,.071);
          }

        }
        const [cx,cy,cz]=coord(0,1);
        const sx=Math.sign(cx),sz=Math.sign(cz);
        if(!detail){
          // Deep shadow line, glazed drip tiles and bells below the ridge ends.
          path(cedar,t=>below(t,.76,-.088),12,.113,4);
          edge(pearl,-.31,.064);
          for(let j=1;j<bayCount*2;j++){
            const u=j/(bayCount*2);
            const p=below(u,.72,-.079),q=below(u,.993,-.075);
            rod(roseStone,p,q,.083);
            box(gold,...q,.149,.124,.139,horizontal?0:PI/2);
          }
          const tip=coord(0,.947,-.11),drop=.81+.25*Math.sin(variant*2.1);
          post(brass,tip[0],tip[1]-drop*.5,tip[2],.026,drop,true);
          ball(gold,tip[0],tip[1]-drop,tip[2],.138,.196);
          ball(light,tip[0],tip[1]-drop-.209,tip[2],.086,.142);
        }
        finialWing(cx,cy,cz,sx,sz,detail?1:.69+.177*Math.cos(variant*2.07),detail);
        if(detail) {
          for(let k=1;k<=4;k++){
            const p=coord(0,1-k*.062,.197);
            put(finial,k%2?gold:marble,...p,.765,.93-.092*k,.765);
          }
          const p=coord(0,.92,-.25);
          post(brass,p[0],p[1]-.4,p[2],.018,.8,true);ball(gold,p[0],p[1]-.84,p[2],.15,.205);
          post(cedar,p[0],p[1]-1.28,p[2],.036,.59,true);
          hoop(marble,p[0],p[1]-1.24,p[2],.223);
          ball(light,p[0],p[1]-1.25,p[2],.105,.119);
          ball(pearl,p[0],p[1]-1.63,p[2],.078,.135);
        }
      }
      if(ib===0){
        path(gold,u=>[(u*2-1)*ia,y+h+.15+Math.pow(u*2-1,6)*.45,0],18,.24,8);
        for(const s of sign) {
          const x=s*ia,base=y+h+.33;
          if(!detail)relief(s,1,0,gold,[ia-.361,base,.153],[
            [ia+.19,base+.18,ia+.83,base+.53,ia+.64,base+1.18,.113,5],
            [ia+.51,base+1.62,ia+.27,base+1.42,ia+.39,base+1.94,.004,5]
          ]);
          for(let j=0;j<4;j++)ball(gold,x-s*(.3+j*.42),base+.28-j*.06,0,.14,.31-j*.04);
        }
        // Chiwen end ornaments: a scrolling neck, a fan of carved feather lobes and pale pearl eyes.
        const ridge=y+h;
        if(detail)for(const s of sign){
          const q=(x,dy,z=0)=>[s*(ia+x),ridge+dy,z];
          for(let j=0;j<3;j++){
            const tip=ia+.23+.273*j,lift=ridge+1.61+.362*j;
            relief(s,1,.076*j,j===1?pearl:marble,[ia-.89,ridge+.397,.095],[
              [ia+.21,ridge+.41,tip+.55,lift-.793,tip,lift,.134,12],
              [tip-.361,lift+.374,tip-.493,lift-.12,tip-.518,lift+.34,.003,9]
            ],true);
          }
          path(marble,t=>q(.03-.72*t-.38*Math.sin(t*TAU),.59+t+.27*Math.sin(t*TAU)),19,.12,6);
          ball(pearl,...q(-.65,1.07),.36,.32);
          ball(marble,...q(-.97,1.04),.26,.18);
          for(const f of sign)ball(gold,...q(-.76,1.17,.305*f),.072);
          path(marble,t=>q(-.65-1.01*t,.90+.6*t*t+.16*Math.sin(t*TAU)),13,.057);
          for(const f of sign)path(gold,t=>q(-1.07-.54*t,1.04+.093*Math.sin(t*PI),f*.133*t),8,.035);
          for(const f of sign)path(pearl,t=>[s*(ia-.52-t*2.51),ridge+.53+.17*Math.sin(t*PI*2)-.13*t,.32*f],16,.09);
        }
        if(detail){
          const center=ridge+1.11;
          post(brass,0,ridge+.36,0,.26,.35,true);
          hoop(marble,0,center,0,.835);
          hoop(gold,0,center,0,.659);
          ball(light,0,center,0,.261,.286);
          for(const s of sign)for(let k=0;k<3;k++){
            const tine=(t,dy=0)=>[s*(.26+(1.27+k*.27)*t),ridge+.28+.31*Math.sin(PI*t)+(.49+k*.34)*t**4+dy,0];
            path(k===1?gold:pearl,t=>tine(t),13,.083-k*.014,6);
            path(marble,t=>tine(t,.085),13,.029);
          }
        }else{
          if(variant===1||variant===3||variant===6||variant===8){
            post(jade,0,ridge+1.26,0,.15,2.47,true);
            for(const q of sign)path(pearl,t=>[q*1.7*(1-t),ridge+.24+.78*t+.48*Math.sin(PI*t),0],10,.095,5);
            for(const [r,yy] of [[.89,.61],[.65,.97],[.49,1.36],[.315,1.88]]){
              post(brass,0,ridge+yy,0,r,.11,true);
              ball(marble,0,ridge+yy+.15,0,.63*r,.2);
            }
            ball(light,0,ridge+2.51,0,.224,.325);
          }else if(variant===5||variant===7){
            hoop(gold,0,ridge+1.09,0,.96);hoop(pearl,0,ridge+1.09,0,.71);
            ball(light,0,ridge+1.1,0,.322);
          }else{
            post(pearl,0,ridge+.86,0,.085,1.7,true);
            ball(marble,0,ridge+.42,0,.54,.34);ball(gold,0,ridge+.9,0,.29,.4);
            ball(light,0,ridge+1.5,0,.18,.24);
          }
        }
      }
    }
    function rail(x,y,z,w,count,side=0,loft=false){
      const dx=Math.cos(side),dz=-Math.sin(side);
      box(marble,x,y+.073,z,w,.145,.3,side);
      if(!loft)box(roseStone,x,y+.56,z,w,.18,.22,side);
      if(loft)put(coping,marble,x,y+1,z,w,.219,.296,side);
      else box(marble,x,y+1,z,w,.15,.24,side);
      box(gold,x,y+1.088,z,w,.044,.21,side);
      for(let i=0;i<=count;i++) {
        const l=w*(i/count-.5),px=x+dx*l,pz=z+dz*l;
        if(loft){
          const half=w/(count*2);
          if(i<count)put(moonScreen.userData.distant,pearl,px+dx*half,y,pz+dz*half,half*1.32,1,1.16,side);
          post(marble,px,y+.618,pz,.168,1.23,true);
          post(pearl,px,y+.192,pz,.217,.144,true);
        }else box(marble,px,y+.618,pz,.225,1.23,.225,side);
        box(gold,px,y+1.18,pz,.265,.085,.265,side);
        if(count<13)ball(marble,px,y+1.35,pz,.117,.155);
      }
    }
    const roseStone=col('#a2bdbe');
    roseStone.userData.jade = .75;
    // The moon openings and the curved shoulders are pierced right through.
    // One cut is shared across the entire upper gallery, including its returns.
    const moonCut=new T.Shape();
    moonCut.moveTo(-.67,.24);
    moonCut.bezierCurveTo(-.32,.24,-.48,.09,0,.09);
    moonCut.bezierCurveTo(.48,.09,.32,.24,.67,.24);
    moonCut.lineTo(.67,.385);
    moonCut.bezierCurveTo(.49,.385,.49,.68,.67,.68);
    moonCut.lineTo(.67,.825);
    moonCut.bezierCurveTo(.32,.825,.48,.975,0,.975);
    moonCut.bezierCurveTo(-.48,.975,-.32,.825,-.67,.825);
    moonCut.lineTo(-.67,.68);
    moonCut.bezierCurveTo(-.49,.68,-.49,.385,-.67,.385);
    moonCut.closePath();
    const opening=new T.Path();
    opening.moveTo(0,.21);
    opening.bezierCurveTo(.26,.21,.22,.36,.36,.36);
    opening.bezierCurveTo(.52,.36,.52,.705,.36,.705);
    opening.bezierCurveTo(.22,.705,.26,.855,0,.855);
    opening.bezierCurveTo(-.26,.855,-.22,.705,-.36,.705);
    opening.bezierCurveTo(-.52,.705,-.52,.36,-.36,.36);
    opening.bezierCurveTo(-.22,.36,-.26,.21,0,.21);
    moonCut.holes.push(opening);
    const moonScreen=polishedRelief(moonCut,.171,.024,8);
    moonScreen.userData.distant=new T.ExtrudeGeometry(moonCut,{depth:.171,curveSegments:3,bevelEnabled:false}).translate(0,0,-.0855);
    // A last cut for the pierced galleries. Keep the hole even when the
    // arch occupies fewer than twenty pixels and the bevel is invisible.
    const skyline=new T.ExtrudeGeometry(moonCut,{depth:.171,curveSegments:1,bevelEnabled:false}).translate(0,0,-.0855);
    moonScreen.userData.horizon=moonScreen.userData.distant.userData.horizon=skyline;
    // One thin wire sits on the solid land around each pierced opening.
    const insetPath=opening.getPoints(8).slice(0,-1).map(p=>vec(p.x*1.066,.5325+(p.y-.5325)*1.096,.086));
    const inset=new T.TubeGeometry(new T.CatmullRomCurve3(insetPath,true),60,.012,5,true);
    inset.userData.distant=new T.TubeGeometry(new T.CatmullRomCurve3(insetPath,true),24,.012,3,true);
    const cabochon=new T.SphereGeometry(1,16,9);
    cabochon.userData.distant=pearlGeo;
    // Low relief in the four spandrels of each crabapple opening. Fade the
    // leaf into the stone at both ends so it has no open-cut tube caps.
    function moonLeaves(steps,slices){
      const pos=[],uv=[],faces=[];
      for(const sx of sign)for(const sy of sign){
        const start=pos.length/3;
        const vine=new T.CubicBezierCurve(
          new T.Vector2(.255,.261),new T.Vector2(.435,.285),
          new T.Vector2(.575,.219),new T.Vector2(.506,.392));
        for(let k=0;k<=steps;k++){
          const t=k/steps,p=vine.getPoint(t),d=vine.getTangent(t);
          const form=Math.sin(PI*t)*(.55+t);
          for(let j=0;j<=slices;j++){
            const u=2*j/slices-1,dx=u*(.001+.038*form);
            const rise=(1-u*u)*(.026+.014*Math.abs(u))-.006;
            pos.push(sx*(p.x-d.y*dx),.5325+sy*(p.y+d.x*dx-.5325),.084+form*rise);
            uv.push(t,j/slices);
            if(!k||!j)continue;
            const i=start+k*(slices+1)+j,q=i-slices-1;
            if(sx===sy)faces.push(q-1,i-1,i,i,q,q-1);
            else faces.push(q-1,q,i,i,i-1,q-1);
          }
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(faces);g.computeVertexNormals();
      return g;
    }
    const sprig=moonLeaves(10,4);
    sprig.userData.distant=moonLeaves(4,2);
    const collar=lathe([[.138,-.069],[.153,-.058],[.166,-.036],[.168,.003],[.161,.034],[.138,.062],[.092,.077],[0,.077]],20);
    const finial=lathe([[.155,0],[.15,.039],[.094,.067],[.085,.09],[.101,.119],[.135,.151],
      [.141,.193],[.119,.242],[.067,.277],[.002,.34]],20);
    const poppy=new T.Shape();
    for(let i=0;i<32;i++){
      const theta=i*PI/16,r=.103+.024*Math.cos(theta*4);
      poppy[i?'lineTo':'moveTo'](r*Math.cos(theta),r*Math.sin(theta));
    }
    poppy.closePath();
    const flowerSeal=polishedRelief(poppy,.075,.016,3);
    flowerSeal.userData.distant=new T.ExtrudeGeometry(poppy,{depth:.075,bevelEnabled:false}).translate(0,0,-.0375);
    const coping=new T.CylinderGeometry(.5,.5,1,24).rotateZ(PI/2);
    const newel=lathe([[.143,.191],[.147,.244],[.137,.286],[.116,.317],[.107,.353],[.114,.476],
      [.122,.543],[.112,.681],[.109,.883],[.122,.959],[.149,1.012],[.153,1.082],[.137,1.141]],18);
    function upperGallery(s,short){
      const count=short?6:14,w=short?9.42:21.48,r=short?10.74:4.71;
      const angle=(short?PI/2:0)+(s>0?0:PI);
      const point=(u,v,d=0)=>short?[s*(r+d),22.56+v,-s*u]:[s*u,22.56+v,s*(r+d)];
      const span=w/count;
      // Set the painted flower scroll into stepped white jade mouldings.
      const band=short?9.84:21.85;
      for(let j=0;j<count/2;j++){
        panel(brocade,...point(band*((j+.5)*2/count-.5),-.399,short?.191:.216),band*2/count,.447,angle);
      }
      for(const [m,level,thickness,reach] of [[pearl,-.584,.083,.242],[gold,-.532,.027,.254],
        [marble,-.192,.09,.258],[brass,-.132,.035,.29],[pearl,-.063,.092,.25]]){
        box(m,...point(0,level,reach),w+2*reach+(short?-.067:.067),thickness,.067,angle);
      }
      box(marble,...point(0,.068),w,.144,.28,angle);
      box(brass,...point(0,.158),w,.036,.206,angle);
      box(pearl,...point(0,.929),w,.07,.158,angle);
      put(coping,marble,...point(0,1.005),w,.163,.263,angle);
      put(coping,gold,...point(0,.965),w,.031,.246,angle);
      for(let i=0;i<=count;i++){
        const x=i*span-w*.5;
        if(i<count){
          put(moonScreen,marble,...point(x+span*.5,0),span/1.53,1,1,angle);
          put(inset,gold,...point(x+span*.5,0),span/1.53,1,1,angle);
          put(sprig,pearl,...point(x+span*.5,0),span/1.53,1,1,angle);
        }
        put(flowerSeal,marble,...point(x,.534,.132),1,1,1,angle);
        put(cabochon,gold,...point(x,.534,.173),.074,.074,.037,angle);
        put(cabochon,pearl,...point(x,.534,.192),.053,.053,.032,angle);
        if(short&&(i===0||i===count))continue;
        put(newel,pearl,...point(x,0),1,1,1,angle);
        put(collar,marble,...point(x,.195),1,1,1);
        put(collar,brass,...point(x,.258),.91,.26,.91);
        put(collar,marble,...point(x,1.138),1,1,1);
        put(collar,gold,...point(x,1.18),1.035,.26,1.035);
        if(i%2===0)put(finial,marble,...point(x,1.193),1,1,1);
        else put(cabochon,pearl,...point(x,1.211),.119,.115,.119);
      }
    }
    // One profile serves every standing lamp along the first flight of steps.
    const bevelTrim=new T.CylinderGeometry(1,1,1,24);
    const candleStand=lathe([[.08,.48],[.355,.54],[.347,.63],[.308,.67],[.242,.78],
      [.227,1.14],[.199,1.34],[.157,1.4],[.136,1.65],[.118,2.25],[.143,2.65],
      [.204,2.76],[.328,2.83],[.389,2.889],[.404,2.952],[.08,2.97]],20);
    candleStand.userData.lampStand=true;
    const drumCap=lathe([[.002,.532],[.42,.532],[.512,.56],[.548,.60],[.527,.651],
      [.466,.69],[.44,.755],[.328,.817],[.203,.88],[.128,.895],[.002,.898]],16);
    const pendant=lathe([[.002,-1.71],[.05,-1.697],[.095,-1.596],[.074,-1.52],
      [.028,-1.461],[.037,-1.14],[.08,-1.095],[.113,-1.045],[.088,-.99],[.04,-.91],[.002,-.90]],12);
    // Thin silk stretched over eight uprights bows softly between them.
    // Each painted flower remains at the centre of its own panel.
    const silkBody=new T.CylinderGeometry(1,1,1,24,4,true);
    {
      const p=silkBody.attributes.position,uv=silkBody.attributes.uv;
      for(let i=0;i<p.count;i++){
        const a=uv.getX(i)*TAU,across=((i%25)%3)/3;
        const bow=Math.sin(across*PI)*Math.sin(uv.getY(i)*PI);
        const r=Math.cos(PI/8)/Math.cos((across-.5)*PI/4)+.047*bow;
        p.setX(i,Math.sin(a)*r);p.setZ(i,Math.cos(a)*r);
      }
      silkBody.computeVertexNormals();
    }
    const flames=[];
    function lamp(x,y,z,s,standing=false) {
      const close=S===1&&Z===-4&&y<20&&Math.abs(x)<5&&Math.abs(z)<23;
      if(standing){
        if(close){
          box(pearl,x,y+.22*s,z,.949*s,.437*s,.949*s);
          box(roseStone,x,y+.45*s,z,.883*s,.084*s,.883*s);
          put(candleStand,wood,x,y,z,s,s,s);
          for(const [level,rad] of [[.615,.364],[1.344,.213],[1.53,.159],[2.757,.242],[2.86,.411]]){
            put(bevelTrim,brass,x,y+level*s,z,rad*s,.036*s,rad*s);
          }
        }else{
          box(marble,x,y+.24*s,z,.97*s,.48*s,.97*s);
          post(marble,x,y+1.86*s,z,.137*s,2.64*s,true);
          post(roseStone,x,y+.99*s,z,.232*s,.82*s,true);
          for(const level of [1.36,1.67,2.62,2.94])post(gold,x,y+level*s,z,.218*s,.096*s,true);
        }
        box(gold,x,y+.53*s,z,.81*s,.09*s,.81*s);
        y+=3.66*s;
      }
      const h=1.22*s,r=.47*s;
      if(close)put(silkBody,lantern,x,y,z,r,h,r);
      else post(light,x,y,z,r,h,true);
      for(let i=0;i<8;i++){
        const angle=i*PI/4,px=x+Math.cos(angle)*r,pz=z+Math.sin(angle)*r;
        post(brass,px,y,pz,.032*s,h,true);
      }
      for(const ss of sign){
        if(close){
          put(drumCap,pearl,x,y,z,s,s,s,0,ss<0?PI:0);
          post(gold,x,y+ss*.612*s,z,.554*s,.034*s);
          put(bevelTrim,brass,x,y+ss*.751*s,z,.461*s,.034*s,.461*s);
        }else{
          post(pearl,x,y+ss*h*.51,z,r*1.13,.15*s,true);
          post(gold,x,y+ss*h*.61,z,r*1.21,.077*s,true);
        }
        post(brass,x,y+ss*h*.34,z,r*1.03,.034*s,true);
      }
      if(close){
        put(pearlGeo,roseStone,x,y+.947*s,z,.168*s,.171*s,.168*s);
        post(brass,x,y+1.067*s,z,.127*s,.048*s,true);
        if(!standing){
          put(pendant,jade,x,y,z,s,s,s);
          post(brass,x,y-.949*s,z,.083*s,.18*s,true);
          post(brass,x,y-1.452*s,z,.049*s,.074*s,true);
        }else{
          ball(gold,x,y+1.152*s,z,.074*s,.117*s);
        }
      }else{
        post(roseStone,x,y+.82*s,z,.36*s,.15*s,true);
        ball(gold,x,y+.99*s,z,.13*s,.22*s);
        if(!standing){
          ball(brass,x,y-.86*s,z,.17*s,.18*s);
          post(wood,x,y-1.33*s,z,.063*s,.89*s,true);
        }else for(const a of sign)for(const b of sign)rod(gold,[x+a*.25*s,y+.82*s,z+b*.25*s],[x+a*.59*s,y+1.04*s,z+b*.59*s],.04*s);
      }
      if(!standing)post(gold,x,y+1.31*s,z,.025*s,.7*s,true);
      flames.push(X+x*S,Y+y*S,Z+z*S);
    }
    function brackets(x,y,z,scale) {
      for(let i=0;i<3;i++) {
        put(arm,i===1?wood:jade,x,y+i*.22*scale,z,(1.14+.57*i)*scale,.73*scale,.61*scale);
        put(arm,i===1?jade:cedar,x,y+(.095+i*.22)*scale,z,(1.1+i*.58)*scale,.67*scale,.46*scale,PI/2);
        for(const s of sign){
          box(i===1?brass:pearl,x+s*(.47+i*.26)*scale,y+(.134+i*.22)*scale,z,.23*scale,.16*scale,.65*scale);
          box(i===2?gold:pearl,x,y+(.213+i*.22)*scale,z+s*(.47+i*.27)*scale,.53*scale,.125*scale,.22*scale);
        }
      }
    }
    function storey(y,w,d,h,bays,detail,through=false,pattern=''){
      const hh=y+h,span=w/bays,ceiling=hh-.27;
      box(dark,0,hh-.015,0,w+.82,.34,d+.66);
      if(detail) {
        for(let i=0;i<bays;i++)for(let j=0;j<3;j++) {
          const px=(i-(bays-1)/2)*span,pz=d*(j-1)/3;
          put(plane,coffer,px,ceiling,pz,span,d/3,1,0,0,PI/2);
          // Raise alternating leaves on the painted ceiling. The central
          // coffer already holds the two-tier lotus and pendant pearl.
          if(through&&(px||pz)){
            const raised=(i+j)%2===1;
            put(pearlGeo,raised?marble:gold,px,ceiling-.046,pz,.183,raised?.124:.081,.183);
            if(!raised)continue;
            for(let k=0;k<8;k++){
              const angle=(k+.5)*PI/4;
              mesh(pearl,4,5,(u,t)=>{
                const wave=Math.sin(PI*t),a=angle+(u-.5)*(.022+.375*wave);
                const r=.14+t*.756,roll=.55+.45*Math.sin(PI*u);
                return [px+r*Math.cos(a),ceiling-.007-.12*roll*wave-.05*(1-t),pz+r*Math.sin(a)];
              });
            }
          }
        }
        for(let i=0;i<=bays;i++){
          const x=-w/2+span*i;
          box(cedar,x,ceiling-.02,0,.208,.17,d+.32);
          box(brass,x,ceiling-.113,0,.084,.04,d+.32);
        }
        for(let i=0;i<=3;i++){
          const z=d*(i/3-.5);
          box(jade,0,ceiling-.05,z,w+.18,.197,.236);
          box(gold,0,ceiling-.161,z,w+.18,.042,.083);
        }
      }
      for(const s of sign){
        const z=s*d/2;
        box(cedar,0,hh-.52,z,w+.47,.87,.46);
        if(detail) {
          const n=Math.max(1,Math.round(w/6.5)),sw=(w+.37)/n;
          for(let k=0;k<n;k++)panel(brocade,(k-(n-1)/2)*sw,hh-.55,z+s*.236,sw,.77,s<0?PI:0);
        }
        for(const q of [.11,.97])box(gold,0,hh-q,z,w+.56,.087,.54);
        box(jade,s*w/2,hh-.48,0,.44,.82,d+.17);
        if(detail)panel(brocade,s*(w/2+.227),hh-.48,0,d+.12,.78,s*PI/2);
        for(let i=0;i<=bays;i++) {
          let x=(i-bays*.5)*span;
          if(through&&Math.abs(x)<span)x=Math.sign(x)*3.32;
          const r=through?.37:.28;
          if(through){
            put(mainDrum,carved,x,y+h/2,z,r,h,r);
            if(Math.abs(x)<3.5)shaftRelief(x,y,z,r,h);
          }else post(detail?carved:wood,x,y+h/2,z,r,h);
          if(detail) {
            put(foot,marble,x,y,z,r,.60,r);
            post(roseStone,x,y+.361,z,r*1.54,.055);
            put(neck,pearl,x,hh-1.85,z,r,.47,r);
            for(const v of [.56,.77,h-1.79,h-1.54])post(gold,x,y+v,z,r*(v>1?1.38:1.15),.074);
            if(through){
              lotusCollar(x,y+.77,z,r,false);
              lotusCollar(x,hh-1.82,z,r,true);
              post(roseStone,x,y+.657,z,r*1.084,.13);
            }
            brackets(x,hh-1.44,z,.94);
            solid(x,y+h/2,z,r*2,h,r*2);
          }else{
            box(pearl,x,y+.12,z,r*2.9,.24,r*2.9);
            post(gold,x,y+.291,z,r*1.25,.114,true);
            box(pearl,x,hh-1.053,z,r*3.25,.25,r*3.03);
          }
        }
        for(let i=0;i<bays;i++){
          const x=(i-(bays-1)*.5)*span;
          if(through&&Math.abs(x)<3.01)continue;
          const paneZ=through?s*(d/2-1.16):s*(d/2-.5);
          const paneW=through?span*.76:span*.83;
          if(detail){
            box(cedar,x,y+h*.435,paneZ,paneW+.15,h*.84,.19);
            if(through)carvedDoor(x,y+h*.443,paneZ,s,paneW,h*.69);
            else panel(panels,x,y+h*.443,paneZ+s*.11,paneW,h*.69,s<0?PI:0);
            for(const q of sign)box(gold,x+q*paneW*.5,y+h*.435,paneZ+s*.12,.058,h*.805,.068);
            box(gold,x,y+.56,paneZ,paneW+.12,.125,.28);
            if(!through){
              const face=paneZ+s*.143;
              box(jade,x,y+h*.443,face,paneW*.037,h*.696,.079);
              for(const q of sign)box(cedar,x,y+h*(.443+.165*q),face,paneW,.104,.127);
            }
            if(through){
              const back=paneZ-s*.119;
              const sheet=i<3?i:i-1;
              const leaf=mountainPanels[s>0?5-sheet:sheet];
              panel(leaf,x,y+h*.436,back,paneW*.92,h*.646,s>0?PI:0);
              for(const q of sign){
                const bx=x+q*paneW*.476;
                post(roseStone,bx,y+h*.417,back,.095,h*.81);
                for(const v of [.12,.741])post(gold,bx,y+h*v,back,.138,.102);
                panel(brocade,x,y+h*(.44+q*.363),back,paneW*.906,.52,s>0?PI:0);
              }
              solid(x,y+h*.435,paneZ,paneW+.15,h*.84,.19);
            }
          }else {
            box(cedar,x,y+h*.46,paneZ,paneW+.14,h*.74,.19);
            // Each court has a separate lantern plan. A reading room stays
            // lit across several bays, with a dark margin near the stairs.
            const index=s>0?i:pattern.length-1-i;
            const pane=pattern[index]==='o'?lowScreen:pattern[index]==='*'?panels:amberScreen;
            panel(pane,x,y+h*.46,paneZ+s*.105,paneW,h*.68,s<0?PI:0);
            box(dark,x,y+h*.462,paneZ+s*.126,.067,h*.68,.051);
            box(jade,x,y+h*.728,paneZ+s*.127,paneW+.08,.085,.079);
            box(roseStone,x,y+h*.117,paneZ+s*.18,paneW+.163,.182,.303);
            for(const q of sign)box(brass,x+q*paneW*.5,y+h*.46,paneZ+s*.12,.055,h*.72,.05);
            box(gold,x,y+h*.12,paneZ+s*.12,paneW+.08,.065,.07);
          }
        }
        if(!through){
          box(wood,s*(w*.5-.37),y+h*.46,0,.31,h*.92,d-1.05);
          for(let j=-1;j<=1;j++){
            if(detail)panel(panels,s*(w*.5-.2),y+h*.45,j*d*.27,d*.243,h*.67,s*PI/2);
            else {
              panel(pattern[1+j]!=='o'?amberScreen:lowScreen,s*(w*.5-.19),y+h*.43,j*d*.27,d*.215,h*.62,s*PI/2);
              for(const q of sign)box(brass,s*(w*.5-.17),y+h*.43,j*d*.27+q*d*.11,.06,h*.66,.05);
            }
          }
        }
      }
      if(!through){
        box(cedar,0,y+h*.45,0,w-1.35,h*.89,d-1.4);
        if(detail)solid(0,y+h*.45,0,w-.57,h*.89,d-1.05);
      }
      if(detail)solid(0,hh-.08,0,w+.82,.33,d+.66);
    }
    // A seven-bay marble dais with ascending treads and an unobstructed central passage.
    place(0,0,-4);
    for(let i=0;i<4;i++){
      box(i%2?marble:pearl,0,8.77+i*.491,0,30-i*.72,.52,16.5-i*.665);
      box(i%2===0?gold:roseStone,0,9.02+i*.491,0,30.02-i*.72,.048,16.53-i*.665);
    }
    const deck=10.551;
    for(let i=-7;i<8;i++) for(let k=-3;k<4;k++)box(galleryFloor,i*1.81,deck-.025,k*2.015,1.795,.095,1.996);
    for(const s of sign){
      // Paired stone and metal inlays frame the processional path.
      box(roseStone,s*2.71,deck+.019,0,.223,.028,14.07);
      box(brass,s*2.71,deck+.027,0,.057,.026,14.07);
      for(let i=0;i<8;i++){
        const z=s*(10.9-i*.48);
        box(galleryFloor,0,8.84+i*.23,z,7.3,.262,.529);
        box(roseStone,0,8.93+i*.23,z+s*.258,7.37,.04,.049);
      }
      for(const t of sign){
        rail(t*8.81,deck+.035,6.81*s,9.32,6);
        lamp(t*3.94,deck+.01,s*6.79,1.07,true);
        put(cube,pearl,t*3.57,9.64,s*9.27,.435,.74,4.23,0,0,s*.453);
        rod(marble,[t*3.57,9.11,s*11.17],[t*3.57,10.96,s*7.37],.219);
        rod(brass,[t*3.35,8.91,s*11.17],[t*3.35,10.76,s*7.37],.039);
        for(const [y,z] of [[9.11,11.17],[10.96,7.37]]){
          box(marble,t*3.57,y-.149,s*z,.505,.65,.508);
          box(gold,t*3.57,y+.148,s*z,.52,.068,.52);
          ball(pearl,t*3.57,y+.19,s*z,.23,.21);
        }
        lamp(t*3.67,8.78,s*11.58,.81,true);
      }
    }
    const base=deck+.025;
    storey(base,24.7,10.85,8.47,7,true,true);
    // Two interleaved tiers carry the pendant pearl below the central coffer.
    put(plane,paving,0,deck+.038,0,5.04,5.04,1,0,0,-PI/2);
    const well=(x,z,d)=>[x,18.68-d,z];
    for(const [m,r,yy,h] of [[pearl,1.49,18.67,1.43],[gold,1.45,18.56,.38],
      [jade,1.16,18.47,.97],[gold,1.08,18.40,.49],[gold,.325,17.985,.63]]){
      put(ringGeo,m,0,yy,0,r,r,h,0,0,PI/2);
    }
    blossom(well,1,12,pearl,.5,.19,1.53,t=>.47-.40*t*t,.159);
    blossom(well,1,12,marble,0,.16,1.31,t=>.65-.49*t*t,.185);
    for(let k=0;k<12;k++){
      const a=k*TAU/12;
      mesh(gold,2,7,(u,t)=>{
        const angle=a+.021*(u-.5),r=.16+1.15*t;
        const wave=.024+.976*Math.pow(Math.max(0,Math.sin(PI*t)),1.04);
        return well(r*Math.cos(angle),r*Math.sin(angle),.65-.49*t*t+.185*.88*wave+.009-.02*Math.abs(u-.5));
      });
      ball(light,1.43*Math.cos(a),18.505,1.43*Math.sin(a),.052,.085);
    }
    ball(light,0,18.03,0,.333,.23);
    flames.push(0,18.03,-4);
    for(const side of sign){
      const z=side*5.83;
      box(brass,0,17.19,z,5.74,1.91,.25);
      panel(tablet,0,17.19,z+side*.132,5.63,1.79,side<0?PI:0);
      panel(brocade,0,17.18,z-side*.141,5.64,1.84,side>0?PI:0);
      box(pearl,0,16.223,z,5.74,.108,.308);
      // Rounded returns merge the moulding into the arched cloud bracket.
      for(const m of [pearl,gold]){
        const lip=m===gold;
        path(m,t=>{
          const x=2*t-1;
          return [x*2.946,16.221+.159*x**12-(lip?.062:0),z+side*(lip?.19:.135)];
        },26,lip?.024:.071,8);
      }
      const bud=(x,y,d)=>[x*1.47,15.919+y,side*(5.923+d)];
      blossom(bud,side,10,pearl,.5,.045,.36,t=>.023-.13*t*t,.089);
      blossom(bud,side,8,marble,0,.043,.308,t=>.136-.129*t*t,.122);
      put(pearlGeo,pearl,...bud(0,0,-.142),.321,.246,.196);
      put(pearlGeo,gold,...bud(0,0,-.309),.121,.11,.074);
      put(pearlGeo,gold,...bud(0,0,.151),.144,.138,.107);
      put(pearlGeo,marble,...bud(0,0,.201),.104,.1,.095);
      for(const s of sign){
        lamp(s*2.63,16.31,side*4.45,.78);
        post(brass,s*2.63,18.18,side*4.45,.027,1.21,true);
        box(marble,s*2.92,17.24,z,.133,1.83,.271);
        rod(pearl,[s*2.92,16.331,z+side*.121],[s*2.92,18.14,z+side*.121],.072);
        for(const yy of [16.348,18.121]){
          put(gemRing,gold,s*2.92,yy,z+side*.203,.146,.146,.206);
          put(pearlGeo,marble,s*2.92,yy,z+side*.151,.158,.16,.098);
        }
      }
      for(const ex of sign){
        lamp(ex*3.04,16.02,side*6.54,.82);
        rod(brass,[ex*3.04,17.353,side*6.54],[ex*3.04,18.31,side*5.49],.039);
        for(let j=1;j<=2;j++){
          const x=ex*(4+j*3.48);
          lamp(x,16.82,side*5.93,.70);
          rod(brass,[x,17.963,side*5.93],[x,18.37,side*5.47],.03);
        }
      }
      for(const q of sign){
        box(gold,q*3.17,17.22,z,.14,1.73,.16);
        lintelClouds(q,side);
      }
    }
    roof(19.04,16.62,8.22,3.31,9.61,3.85,2);
    box(cedar,0,22.19,0,21.85,.55,9.84);
    box(pearl,0,22.47,0,21.91,.15,9.88);
    storey(22.54,19.78,7.97,5.58,5,true);
    for(const s of sign){upperGallery(s,false);upperGallery(s,true);}
    roof(28.05,13.68,6.56,2.58,6.92,2.94,1);
    box(cedar,0,30.46,0,14.69,.41,6.78);
    box(gold,0,30.7,0,14.73,.131,6.84);
    storey(30.76,13.11,5.94,4.39,5,true);
    roof(35.12,10.27,5.88,4.55,5.21,0,1);
    for(const s of sign)for(const t of sign){
      lamp(s*8.15,26.04,t*4.51,.59);
      rod(brass,[s*8.15,27.008,t*4.51],[s*8.15,27.39,t*4.03],.031);
    }
    for(const side of sign)for(let i=0;i<4;i++){
      const z=12.45+i*3.4;
      lamp(side*2.84,world.roadLevel(z+Z)-.055,z,.67,true);
    }
    // The stone foot of each court narrows into the rock. A straight coping
    // above a chamfered plinth leaves room for the trail and hanging branches.
    const terraces=world.terraces=[],feet=world.bridgeFeet=[];
    const substructure=col('#96b4b8',{side:T.DoubleSide,roughness:.74});
    const valleyTiles=['#94b8c1','#acd5c4','#98baca','#bfdccf'].map(tint=>{
      const m=tiles.clone();m.color.set(tint);m.userData.jade=.42;m.userData.glaze=.84;
      return m;
    });
    const lowScreen=panels.clone();
    lowScreen.color.set('#8ba8a6');lowScreen.emissive.set('#b6e6ff');
    const amberScreen=panels.clone();
    amberScreen.emissive.set('#ffce81');amberScreen.color.set('#ffedd6');
    if(panelTex)lowScreen.onBeforeCompile=amberScreen.onBeforeCompile=panels.onBeforeCompile;
    panels.userData.lightSpread=1;
    rice.userData.lightSpread=.76;
    lowScreen.userData.lightSpread=.115;
    amberScreen.userData.lightSpread=.84;
    function terrace(x,y,z,w,d){
      place(x,y,z);
      const half=w*.5,depth=d*.5;
      function octagon(gap,cutY,cut){
        const a=half+gap,b=depth+gap;
        return [[-a+cut,cutY,b],[a-cut,cutY,b],[a,cutY,b-cut],[a,cutY,-b+cut],
                [a-cut,cutY,-b],[-a+cut,cutY,-b],[-a,cutY,-b+cut],[-a,cutY,b-cut]];
      }
      let lower=octagon(-1.23,-3.54,Math.min(3.1,d*.31));
      const tiers=[[substructure,-.49,-2.06,2.29],[jade,-.43,-1.88,2.17],
        [pearl,-.14,-1.61,1.93],[plinth,.03,-.93,1.61],[brass,.14,-.85,1.51],
        [marble,.33,-.62,1.3],[roseStone,.58,-.44,.84],[pearl,.635,-.19,.33]];
      for(const [m,gap,cutY,cut] of tiers){
        const upper=octagon(gap,cutY,cut);
        for(let i=0;i<8;i++){
          const j=(i+1)%8;
          mesh(m,1,1,(u,v)=>(v?lower:upper)[u?j:i]);
        }
        lower=upper;
      }
      box(substructure,0,-1.72,0,w-3.8,3.33,d-2.82);
      box(galleryFloor,0,-.102,0,w+1.34,.22,d+1.34);
      const bellCourt=terraces.length===4;
      for(const s of sign){
        rail(0,0,s*(depth+.42),w+.83,Math.max(5,Math.round(w/2.6)));
        rail(s*(half+.39),0,0,d+.81,Math.max(4,Math.round(d/2.6)),PI/2);
        for(const t of sign){
          lamp(s*(half-.15),0,t*(depth-.14),.58,true);
          const px=s*(half-.65),pz=t*(depth-.65);
          rod(pearl,[px,-.3,pz],[px-s*2.1,-2.77,pz-t*1.81],.338);
          box(brass,px,-.38,pz,.84,.125,.84);
          const tipx=s*(half+.46),tipz=t*(depth+.34);
          post(brass,tipx,-1.05,tipz,.047,1.9,true);
          ball(gold,tipx,-1.25,tipz,.129,.235);
          ball(marble,tipx,-1.94,tipz,.224,.43);
          ball(gold,tipx,-2.36,tipz,.094,.183);
        }
        const count=Math.max(4,Math.round((w-4)/2.35)),reach=w-4.24;
        // Rolled lips around the inset silk and paired cloud-scroll brackets
        // below the rim, in silhouette from the ledge beside the waterfall.
        if(bellCourt){
          for(const y of [-.974,-1.484]){
            const edge=u=>[(u-.5)*(reach+.26),y,s*(depth+.13)];
            path(pearl,edge,3,.052,8);
            path(gold,u=>[edge(u)[0],y+.019,s*(depth+.18)],3,.017,6);
          }
        }
        for(let i=0;i<=count;i++){
          const p=(i/count-.5)*reach;
          box(pearl,p,-1.22,s*(depth+.023),.29,.693,.26);
          box(brass,p,-.956,s*(depth+.077),.455,.113,.26);
          if(bellCourt){
            const reachZ=depth+.184;
            ball(roseStone,p,-1.23,s*reachZ,.15,.199);
            ball(gold,p,-1.23,s*(reachZ+.123),.064,.102);
            for(const q of sign){
              const leaf=t=>[p+q*(.08+.51*t),-.937+.405*Math.sqrt(t+.01),s*(reachZ+.1*t)];
              path(marble,leaf,11,.077,7);
              path(brass,t=>{const [a,b,c]=leaf(t);return [a,b,c+s*.072];},11,.019,5);
              const lobe=t=>[p+q*(.234+.19*t-.115*Math.sin(t*PI*2)),
                -.831+.201*t+.091*Math.cos(PI*2*t),s*(reachZ+.064)];
              path(pearl,lobe,16,.046,6);
            }
          }
          if(i<count)panel(brocade,p+reach/(2*count),-1.223,s*(depth+.084),reach/count-.26,.442,s>0?0:PI);
        }
      }
      terraces.push([x,y,z,w,d]);
    }
    // Tented roofs over the bell court and the high observatory. Each bay
    // is swept from one hip to the next so rafters meet at a raised tip.
    const bellAngle=-.23;
    function tent(y,rx,rz,h,throat,sides,tone){
      world.eaveShelters.push([X,Y+y*S,Z,rx*S,rz*S,.87]);
      const phase=sides===6?bellAngle:PI/sides;
      const corner=(i,r)=>[Math.sin(TAU*i/sides+phase)*r*rx,Math.cos(TAU*i/sides+phase)*r*rz];
      for(let i=0;i<sides;i++){
        const [ax,az]=corner(i,1),[bx,bz]=corner(i+1,1);
        const at=(u,v,lift=0)=>{
          const w=throat+(1-throat)*v,tip=(2*u-1)**4;
          return [(ax+(bx-ax)*u)*w,y+h*(1-v)**1.87+lift+(.14+tip*.81)*v**3.1,(az+(bz-az)*u)*w];
        };
        mesh(valleyTiles[tone],12,9,at,Math.max(1,Math.hypot(ax-bx,az-bz)*.43),1.64);
        mesh(underside,12,4,(u,v)=>at(u,v,-.265),2,1,true);
        mesh(brocade,12,1,(u,v)=>at(u,1,-v*.271),1);
        path(gold,u=>at(u,1,.01),12,.102,6);
        path(marble,u=>at(u,1,-.26),12,.086);
        path(brass,v=>at(0,v,.064),11,.131,6);
        const [x,b,z]=at(0,1);
        const stem=t=>[x*(.956+.12*t),b+.95*t*t*t-.17*(1-t),z*(.956+.12*t)];
        path(pearl,stem,8,.111);
        ball(gold,...stem(1),.109,.163);
        rod(brass,[x,b-.22,z],[x,b-1.04,z],.034);
        ball(gold,x,b-1.04,z,.149,.213);
        ball(light,x,b-1.31,z,.094,.119);
      }
    }
    // Keep the cast body, its raised decoration and the tongue on one
    // fulcrum. The shaft at the top remains part of the fixed pavilion.
    function suspendedBell(){
      const pivot=new T.Group(),hem=-4.07;
      pivot.name='云钟 · 悬环';pivot.position.set(X,Y+6.88*S,Z);pivot.scale.setScalar(S);root.add(pivot);
      const anchor=vec(X,Y+4.5*S,Z);
      const wave={value:new T.Vector4(anchor.x,anchor.y,anchor.z,-1)};
      const bronze=col('#4b827d',{roughness:.39,metalness:.35,emissive:'#4e6254',emissiveIntensity:.39,side:T.DoubleSide});
      const gilt=col('#d8bb80',{roughness:.34,metalness:.39,emissive:'#ffd386',emissiveIntensity:.22});
      gilt.userData.inlay=true;
      const profile=[[1.45,.19],[1.58,.066],[1.66,.048],[1.734,.078],[1.778,.14],[1.79,.20],[1.76,.28],
        [1.705,.35],[1.54,.57],[1.39,.93],[1.29,1.48],[1.19,2.97],[1.12,3.33],[1.04,3.422],[.94,3.48],
        [.55,3.66],[.45,3.68],[.39,3.73],[0,3.73],[0,3.5],[.54,3.46],[.96,3.25],[1.05,2.94],
        [1.15,1.45],[1.24,.87],[1.34,.47],[1.45,.19]];
      const shell=new T.Mesh(lathe(profile,80).translate(0,hem,0),bronze);
      shell.name='云钟 · 铜胎';shell.receiveShadow=true;pivot.add(shell);
      // Stippled verdigris follows the casting when the bell rocks.
      bronze.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 castP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\ncastP=position;');
        shader.fragmentShader=`
          varying vec3 castP;
          float flaw(vec2 p){
            vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
            v+=dot(v,v.yzx+33.33);
            return fract((v.x+v.y)*v.z);
          }
          float pit(vec2 p){
            vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
            return mix(mix(flaw(i),flaw(i+vec2(1.,0.)),u.x),mix(flaw(i+vec2(0.,1.)),flaw(i+1.),u.x),u.y);
          }
        `+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 uvCast=vec2(castP.x+.618*castP.z,castP.y);
          float scaleCast=.51*pit(uvCast*3.)+.31*pit(uvCast*14.)+.18*pit(uvCast*68.);
          diffuseColor.rgb*=mix(vec3(.51,.55,.54),vec3(1.04,1.47,1.34),scaleCast);
          diffuseColor.rgb+=vec3(.132,.046,.008)*smoothstep(.56,.73,scaleCast);
        `).replace('#include <opaque_fragment>',`
          vec3 eyeCast=normalize(vViewPosition);
          vec3 shineCast=reflect(-eyeCast,normal);
          float rimCast=1.-abs(dot(eyeCast,normal));
          float sunCast=pow(max(dot(shineCast,vec3(.74,.57,.35)),0.),20.);
          outgoingLight+=vec3(.43,.83,.88)*rimCast*rimCast*.29+vec3(.47,.35,.21)*sunCast;
          #include <opaque_fragment>
        `);
      };
      // Merge the gold ribs, bosses, cloud scrolls and paired lip wires.
      // All of them move together and share a single draw call.
      const pos=[],idx=[];
      function append(g){
        const base=pos.length/3;
        for(const a of g.attributes.position.array)pos.push(a);
        for(const i of g.index.array)idx.push(base+i);
        g.dispose();
      }
      const band=(r,y,width)=>append(new T.TorusGeometry(r,width,7,76).rotateX(PI/2).translate(0,hem+y,0));
      for(const b of [[1.758,.137,.048],[1.744,.3,.028],[1.53,.645,.035],
        [1.333,1.257,.046],[1.315,1.374,.016],[1.216,2.67,.023],[1.213,2.759,.042],
        [1.154,3.21,.032],[.619,3.64,.043]])band(...b);
      const radial=(a,y,r)=>vec(r*Math.sin(a),hem+y,r*Math.cos(a));
      const outline=(r,fn,n=10)=>{
        const pts=Array.from({length:n+1},(_,i)=>fn(i/n));
        append(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,5,false));
      };
      for(let j=0;j<12;j++){
        const a=TAU*j/12;
        const boss=radial(a,2.02,1.25);
        append(new T.SphereGeometry(1,12,8).scale(.101,.168,.087).rotateY(a).translate(...boss.toArray()));
        for(const s of sign){
          outline(.022,t=>radial(a+s*.261*t,.65+.56*t*t,1.517-.164*Math.sin(PI*.5*t)));
          outline(.017,t=>{
            const y=1.39+1.277*t;
            return radial(a+s*(.015+.158*Math.pow(Math.sin(PI*t),1.6)),y,1.402-.067*y);
          });
          outline(.015,t=>{
            const curl=t*PI*2.34,y=2.02+.29*(1-.81*t)*Math.sin(curl);
            return radial(a+s*(.241-.079*(1-.91*t)*Math.cos(curl)),y,1.398-.067*y);
          },16);
          outline(.018,t=>radial(a+s*.255*t,2.77+.41*t*t,1.219-.066*t*t),7);
        }
      }
      append(new T.TorusGeometry(.534,.091,10,36));
      append(new T.CylinderGeometry(.058,.04,1.64,14).translate(0,hem+.7,0));
      const decoration=new T.BufferGeometry();
      decoration.setAttribute('position',new T.Float32BufferAttribute(pos,3));decoration.setIndex(idx);decoration.computeVertexNormals();
      const wires=new T.Mesh(decoration,gilt);
      wires.name='云钟 · 错金卷云';wires.receiveShadow=true;pivot.add(wires);
      const tongue=new T.Mesh(new T.SphereGeometry(1,28,18),light);
      tongue.position.y=hem-.1;tongue.scale.set(.388,.454,.388);pivot.add(tongue);
      world.bell={pivot,shell,wires,tongue,anchor,wave,screens:[world.windowSurface,panels,lowScreen,amberScreen,rice,lantern]};
    }
    // The cliff-side open belfry carries a single suspended bronze bell.
    // The two tiers share a hexagonal drum, with daylight between columns.
    function belfry(){
      const foot=.55,beam=8.49;
      // Aim an open bay down the pass, not a post in front of the bell.
      const node=i=>[5.81*Math.sin(i*PI/3+bellAngle),3.56*Math.cos(i*PI/3+bellAngle)];
      suspendedBell();
      // Visibility for picking through the open bays. These small bounds
      // stay stable when distant architecture batches change their LOD.
      const shade=(x,lo,z,w,hi,d)=>new T.Box3(vec(X+(x-w)*S,Y+lo*S,Z+(z-d)*S),
        vec(X+(x+w)*S,Y+hi*S,Z+(z+d)*S));
      const stops=world.bell.stops=[shade(0,-3.1,0,10.6,.48,5.46),shade(0,beam,0,6.,beam+2.9,4.3)];
      post(brass,0,7.75,0,.121,1.74);
      box(cedar,0,beam,0,10.25,.55,.54);
      for(let i=0;i<6;i++){
        const [x,z]=node(i),[bx,bz]=node(i+1),dx=bx-x,dz=bz-z;
        const side=Math.atan2(-dz,dx),span=Math.hypot(dx,dz);
        const mid=(u,v)=>[x+dx*u,v,z+dz*u];
        stops.push(shade(x,foot,z,.254,beam,.254));
        post(wood,x,(foot+beam)*.5,z,.294,beam-foot);
        for(const [t,r,h] of [[.69,.59,.37],[1.06,.458,.46],[7.29,.408,.34],[7.61,.591,.31]])
          post(marble,x,t,z,r,h);
        for(const t of [1.32,7.07,7.84])post(gold,x,t,z,.397,.123);
        box(jade,...mid(.5,8.04),span+.37,.72,.49,side);
        box(brass,...mid(.5,7.64),span+.39,.091,.52,side);
        box(pearl,...mid(.5,beam),span+.44,.32,.68,side);
        for(const q of sign){
          const rise=t=>mid(.5+q*(.49-.33*t),6.24+1.36*Math.sqrt(.01+t));
          path(pearl,rise,10,.168,6);
        }
        rod(gold,[x,7.82,z],[x*1.2,8.31,z*1.2],.097);
        post(gold,x,8.32,z,.72,.41,true);
        if(i%3!==0)rail((x+bx)*.5,foot,(z+bz)*.5,span,3,side,true);
      }
      tent(beam,8.11,5.83,2.24,.413,6,0);
      const rim=beam+2.24;
      const drum=new T.CylinderGeometry(1,1,1,6,1,false,bellAngle);
      put(drum,cedar,0,rim+.58,0,3.22,1.24,2.31);
      for(let i=0;i<6;i++){
        const [x,z]=node(i),[bx,bz]=node(i+1);
        const dx=(bx-x)*.59,dz=(bz-z)*.69,bays=Math.abs(dx)>1?4:3;
        const angle=Math.atan2(-dz,dx),w=Math.hypot(dx,dz)/bays;
        post(wood,x*.59,rim+.58,z*.69,.187,1.37);
        for(let j=0;j<bays;j++){
          const f=(j+.5)/bays;
          panel(j===0?lowScreen:amberScreen,x*.59+dx*f,rim+.58,z*.69+dz*f,w-.045,1.02,angle);
        }
      }
      for(const t of [rim,rim+1.19])put(drum,gold,0,t,0,3.62,.23,2.61);
      tent(rim+1.23,6.25,4.71,3.64,.027,6,1);
      const peak=rim+4.87;
      post(gold,0,peak+1,0,.126,2.13);
      for(const [h,r] of [[.15,.81],[.53,.63],[1.13,.412],[1.61,.25]])ball(h<.5?brass:marble,0,peak+h,0,r,r*.61);
      ball(light,0,peak+2.19,0,.133,.28);
    }
    // Each entry follows the bays of one court, from ground to ridge.
    // o is shaded silk, + is amber, * is the brightest warm paper.
    const windowPlans=[
      ['oo+*+oo'],['+*+'],['o++**+o','***'],['oo+*o','o++'],[],
      ['+*++*+o'],['o+*+o','+*+','*o+'],['o+***+o','o++*o'],['++*++','+*o'],['+*++o','o**']
    ];
    // Roof palette, steepness, ridge length and upper-storey recession.
    const profiles=[
      [1,3.02,5.81,.82],[0,2.57,2.36,.84],[2,3.18,4.62,.77],[1,3.13,1.23,.69],
      null,[3,2.78,5.52,.86],[2,3.71,2.64,.74],[0,3.13,5.16,.86],
      [1,3.72,1.65,.73],[2,3.37,3.68,.74]
    ];
    // A short, illuminated clerestory separates the roofs of four courts.
    // Broad, low hips follow the terraces. The steeper loft sits further back.
    const lofts={
      2:[1.8,.78,.69,5],5:[2,.83,.81,7],7:[1.8,.75,.73,3],9:[2.4,.68,.66,5]
    };
    function doubleEave(profile,cap,a,b,h,ridge,tone){
      const [extra,w,d,bays]=lofts[profile],rise=.39*h;
      const x=a*w-1.06,z=b*d-.82,wall=.72*extra;
      const sill=cap+rise,lintel=sill+wall;
      roof(cap,a,b,rise,x-.28,z-.19,0,valleyTiles[tone],profile);
      box(dark,0,sill+wall*.5,0,x*2,wall,z*2);
      for(const [m,y,g,thick] of [[pearl,sill,.13,.21],[brass,sill+.111,.16,.048],
        [jade,lintel-.138,.145,.221],[pearl,lintel-.042,.263,.124]]){
        box(m,0,y,0,2*(x+g),thick,2*(z+g));
      }
      for(const side of sign)for(const lateral of [false,true]){
        const width=lateral?z:x,panes=lateral?3:bays;
        const along=u=>lateral?[side*(x+.025),sill+wall*.5,u]:[u,sill+wall*.5,side*(z+.025)];
        const angle=lateral?side*PI/2:(side>0?0:PI);
        for(let i=0;i<=panes;i++){
          const u=width*(2*i/panes-1);
          if(i<panes){
            const v=u+width/panes;
            panel((i+profile)%3?amberScreen:lowScreen,...along(v),width*2/panes-.153,wall-.304,angle);
            box(cedar,...along(v),.078,wall-.243,.127,angle);
          }
          if(lateral&&(i===0||i===panes))continue;
          box(wood,...along(u),.179,wall,.202,angle);
        }
      }
      roof(lintel,a*w,b*d,h-rise+extra-wall,ridge,0,0,valleyTiles[tone],profile);
    }
    // A three-bay reading room steps back from the upper balcony. Low
    // sloping galleries grow out of the sides, open towards the valley.
    function libraryGalleries(floor){
      for(const s of sign){
        const canopy=(u,v,dy=0)=>{
          const t=2*u-1;
          const lip=.84*t**4*v**3+.18*(1-v);
          return [s*(3.42+6.11*v),floor+3.18+1.24*(1-v)**1.56+lip+dy,s*t*(3.15+v*.87)];
        };
        mesh(valleyTiles[1],16,8,canopy,3,1,true);
        mesh(underside,16,4,(u,v)=>canopy(u,v,-.24),2);
        mesh(brocade,16,1,(u,v)=>canopy(u,1,-.255*v),2,1,true);
        path(brass,t=>canopy(t,1,.043),16,.092);
        path(pearl,t=>canopy(t,1,-.243),16,.088);
        box(wood,6.69*s,floor+3.13,0,.44,.33,5.72);
        for(const q of sign){
          const end=q>0?1:0;
          const x=6.69*s,z=2.64*q;
          post(wood,x,floor+1.61,z,.193,3.22);
          post(gold,x,floor+.52,z,.233,.083);
          post(marble,x,floor+.21,z,.341,.418);
          post(pearl,x,floor+2.86,z,.37,.3,true);
          box(cedar,5.42*s,floor+3.14,z,3.78,.34,.37);
          path(marble,t=>[s*(6.73-1.65*t),floor+2.14+.93*Math.sqrt(t),z],10,.126);
          path(pearl,t=>canopy(end,t,-.198),12,.187);
          path(gold,t=>canopy(end,t,.064),12,.122);
          const [tx,y,tz]=canopy(end,1);
          path(pearl,t=>[tx+s*(t-.23)*.48,y+.98*t**2,tz+.45*s*q*t],8,.127);
          rod(brass,[tx,y,tz],[tx,y-1.37,tz],.04);
          ball(light,tx,y-1.56,tz,.17,.268);
          // Rolled silk and a suspended lamp mark the sheltered window seat.
          put(coping,brass,s*5.25,floor+2.88,z,2.62,.21,.23);
          post(brass,s*5.29,floor+2.62,z,.052,.661);
          put(cabochon,lantern,s*5.29,floor+2.119,z,.249,.377,.249);
          for(const t of [-1,1])post(brass,s*5.29,floor+2.119+t*.321,z,.18,.098);
          post(brass,s*5.29,floor+1.624,z,.033,.27);
          ball(gold,s*5.29,floor+1.436,z,.07,.1);
        }
      }
    }
    function shrine(x,y,z,scale,levels,seed) {
      const profile=terraces.length;
      const w=22*scale,d=11*scale;
      terrace(x,y,z,w,d);place(x,y,z,scale);
      box(galleryFloor,0,.21,0,18,.42,8.23);box(brass,0,.48,0,17.47,.12,8.12);
      if(profile===4){belfry();return;}
      const [tone,pitch,crown,ratio]=profiles[profile];
      let floor=.54;
      for(let i=0;i<levels;i++) {
        const a=ratio**i,top=i===levels-1;
        const library=profile===2&&top;
        const setback=profile===3?.44:profile===6?.56:profile===2?.26:0;
        const height=4.57+(top?.16:0)+.19*Math.sin(seed*3+i)-setback;
        const half=library?3.68:profile===1?5.38:7.585*a,depth=3.455*a;
        const plan=windowPlans[profile][i],bays=plan.length;
        const cap=floor+height;
        storey(floor,2*half,2*depth,height,bays,false,false,plan);
        if(library)libraryGalleries(floor);
        for(const side of sign){
          const face=side*depth;
          panel(brocade,0,cap-.53,face+side*.24,half*2+.21,.68,side<0?PI:0);
          // Projecting bracket arms throw a broken shadow over the outer galleries.
          for(let q=0;q<=bays;q++){
            const px=half*(2*q/bays-1);
            box(jade,px,cap-1.07,face,.71,.27,.78);
            box(pearl,px,cap-.86,face+side*.115,.89,.18,1.025);
            box(dark,px,cap-.622,face+side*.278,.31,.212,1.635);
            box(gold,px,cap-.618,face+side*1.098,.202,.181,.063);
            box(wood,px,cap-.423,face+side*.742,1.45,.188,.349);
            box(cedar,px,cap-.285,face+side*1.007,.272,.17,1.245);
          }
          if(i===0||top){
            for(const q of sign){
              const px=q*(half-.25);
              post(wood,px,floor+height*.409,face+side*.882,.121,height*.818,true);
              post(gold,px,floor+.334,face+side*.882,.214,.144,true);
            }
            box(dark,0,cap-.236,face+side*1.372,2*half+1.85,.186,.346);
            box(brass,0,cap-.339,face+side*1.382,2*half+1.94,.065,.362);
          }
          for(const q of sign){
            const px=q*half*.78,out=face+side*1.275;
            const drop=.91+.27*Math.sin(2.7*seed+i);
            post(brass,px,cap-.26-drop*.5,out,.035,drop,true);
            post(light,px,cap-.52-drop,out,.162,.53,true);
            post(gold,px,cap-.824-drop,out,.197,.093,true);
            ball(jade,px,cap-1.079-drop,out,.085,.219);
          }
        }
        const hip=top?pitch:2.48+.18*i;
        const roofX=half+2.57,roofZ=depth+2.03;
        const up=top?crown*a:half*ratio*.94,deep=top?0:depth*ratio*.92;
        if(top&&profile===6){
          tent(cap,roofX,roofZ,hip,.03,8,tone);
          const apex=cap+hip;
          post(gold,0,apex+.83,0,.141,1.77);
          for(const [r,dy] of [[.83,.24],[.61,.68],[.26,1.22]])ball(pearl,0,apex+dy,0,r,r*.6);
          ball(light,0,apex+1.86,0,.209,.281);
        }else if(top&&lofts[profile])doubleEave(profile,cap,roofX,roofZ,hip,up,tone);
        else roof(cap,roofX,roofZ,hip,up,deep,0,valleyTiles[tone],profile);
        if(!top) {
          floor=cap+hip+.114;
          const bx=profile===2?15.89:2*half*ratio+2.16,bz=2*depth*ratio+1.65;
          box(dark,0,floor-.37,0,bx-.42,.44,bz-.4);
          box(pearl,0,floor-.146,0,bx,.27,bz);
          box(gold,0,floor-.011,0,bx+.08,.082,bz+.08);
          for(const s of sign){
            rail(0,floor,s*(bz*.5-.18),bx-.31,6,0,true);
            rail(s*(bx*.5-.15),floor,0,bz-.36,3,PI/2,true);
          }
        }
      }
    }
    shrine(-24.2,15.9,-29.7,.83,1,2.7);
    shrine(24.1,18.1,-30.8,.93,1,1.4);
    shrine(-44.8,25.4,-40.8,1.21,2,4.2);
    shrine(48.5,32.6,-44.5,1.38,2,1.9);
    shrine(-71.5,21.7,-31.1,.76,2,5.7);
    shrine(77,23.8,-36.7,.87,1,2.8);
    shrine(-62,37,-76,1.16,3,.12);
    shrine(37,45,-85,1.03,2,.91);
    shrine(82,39,-91,.88,2,2);
    shrine(-31.6,51.1,-103,.91,2,2.2);
    // Footbridges use connected arch spandrels, pierced below the promenade.
    const bridgeFace = col('#d1e0df', {side:T.DoubleSide});
    bridgeFace.userData.jade=.88;
    // The crown of each granite spur can be narrower than the bridge.
    // Extend a flared socket into the rock, leaving the pendant visible
    // on the long sides of the pier even on the downhill face.
    const socket=lathe([[.14,-4.75],[.46,-3.88],[.74,-2.27],[.76,-1.41],
      [.81,-1.06],[.92,-.72],[1,-.59],[1,-.48],[.91,-.4],[.96,-.19],[.96,-.04],[0,-.04]],14);
    function viaduct(a,b,count,clearance){
      const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
      const px=-dz/len,pz=dx/len,span=len/count;
      const p=(t,drop=0,off=0)=>[a[0]+t*dx+px*off,a[1]+(b[1]-a[1])*t+Math.sin(t*PI)*1.17-drop,a[2]+t*dz+pz*off];
      const coll=(m,t,drop,off,w,h,d)=>box(m,...p(t,drop,off),w,h,d,yaw);
      place(0,0,0);
      for(let i=0;i<count;i++){
        const h=Math.min(clearance,span*.67);
        const floor=(u,extra=0)=>1+extra+h*(1-Math.pow(Math.max(0,1-Math.pow(2*u-1,2)),.5));
        for(const s of sign){
          mesh(bridgeFace,24,1,(u,v)=>p((u+i)/count,v*floor(u),s*1.64));
          path(marble,u=>p((i+u)/count,floor(u)-.07,1.65*s),20,.159);
          path(brass,u=>p((i+u)/count,floor(u)-.37,1.654*s),20,.081);
          path(marble,u=>p((i+u)/count,-1.1,1.51*s),6,.12);
          path(gold,u=>p((i+u)/count,-1.2,1.51*s),6,.055);
          for(let j=0;j<6;j++) {
            const t=(i+j/6)/count;coll(marble,t,-.61,s*1.53,.23,1.22,.23);
            if(j===0)ball(light,...p(t,-1.51,s*1.53),.178,.35);
          }
        }
        mesh(bridgeFace,24,1,(u,v)=>p((i+u)/count,floor(u),1.64*(2*v-1)));
        mesh(bridgeFace,8,1,(u,v)=>p((i+u)/count,0,1.64*(2*v-1)));
        for(const o of sign)path(marble,u=>p((i+u)/count,.09,o*1.62),8,.22);
        if(i){coll(marble,i/count,h*.48+1.4,0,1.13,h+2.8,3.29);
          for(const yy of [1.4,2.2,h+1.21,h+2.7])coll(yy>h?marble:brass,i/count,yy,0,1.83,.245,3.53);
          const from=p(i/count,h+2.72);
          feet.push([...from,yaw]);
          put(socket,substructure,...from,.92,1,1.86,yaw);
          // Compact openwork cloud-scroll pendants replace the oversize pointed buttresses.
          const pendant=(u,v,off=0)=>[from[0]+dx/len*u+px*off,from[1]-v,from[2]+dz/len*u+pz*off];
          coll(brass,i/count,h+2.86,0,1.45,.12,2.85);
          for(const face of sign)for(const curl of sign){
            path(gold,t=>{
              const angle=t*PI*1.55;
              const reach=.15+.51*Math.sin(angle);
              return pendant(curl*reach,.18+t*1.46,face*(1.76-.42*t));
            },14,.047,4);
            path(brass,t=>pendant(curl*(.14+.29*Math.sin(t*PI)),.32+t*1.12,face*(1.73-.39*t)),10,.029,4);
          }
          for(const face of sign){
            rod(brass,pendant(0,.075,face*1.72),pendant(0,1.33,face*1.46),.062);
            ball(jade,...pendant(0,1.49,face*1.45),.27,.36);
            ball(gold,...pendant(0,1.91,face*1.45),.12,.14);
            for(const curl of [-1,0,1])path(brass,t=>pendant(curl*(.045+.08*t),2.02+t*.56,face*1.45),4,.019,3);
          }
        }
      }
    }
    const viaducts=[[0,2,2],[1,3,2],[2,4,2],[3,5,2],[2,6,3],[3,7,3],[7,8,4],[6,9,3],[7,9,5]];
    viaducts.forEach(([a,b,n])=>viaduct(terraces[a],terraces[b],n,8.4));
    viaduct([-15,8.95,-17],[-24.2,15.9,-29.7],1,10.3);
    viaduct([16.2,8.93,-17],[24.1,18.1,-30.8],1,9.2);
    // An instanced halo for every lantern; additive light, no per-lamp shadow passes.
    const glowData = new Uint8Array(64*64*4);
    for(let i=0;i<4096;i++){
      const d=Math.hypot((i%64)-31.5,Math.floor(i/64)-31.5)/31.5;
      glowData.set([255,255,255,Math.round(255*Math.pow(Math.max(0,1-d),3))],i*4);
    }
    const glowTex=new T.DataTexture(glowData,64,64);glowTex.magFilter=T.LinearFilter;glowTex.needsUpdate=true;
    for(let i=0;i<flames.length;i+=3)(world.jadeLamps??=[]).push([flames[i],flames[i+1],flames[i+2],.78]);
    const glows=new T.BufferGeometry();glows.setAttribute('position',new T.Float32BufferAttribute(flames,3));
    const haze=new T.PointsMaterial({map:glowTex,color:'#fff1cc',size:6.8,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending});
    root.add(new T.Points(glows,haze));
    // Warm pools of lantern light on marble, without one forward-light pass per lamp.
    const spill=new T.MeshBasicMaterial({map:glowTex,color:'#f2e5bc',transparent:true,opacity:.29,depthWrite:false,blending:T.AdditiveBlending});
    place(0,0,-4);
    for(const s of sign)for(const t of sign){
      put(plane,spill,3.9*s,deck+.07,5.93*t,6.5,5.2,1,0,0,-PI/2);
      put(plane,spill,10.9*s,deck+.07,5.5*t,5.6,4.2,1,0,0,-PI/2);
    }
    for(const [g,batch] of batches)for(const [m,mats] of batch){
      const obj=new T.InstancedMesh(g,m,mats.length);
      obj.userData.fixedArchitecture=true;
      mats.forEach((matrix,i)=>obj.setMatrixAt(i,matrix));
      obj.castShadow=g!==plane&&m!==light&&m!==windowLight&&m!==lantern;
      obj.receiveShadow=m!==light&&m!==windowLight&&m!==lantern;
      root.add(obj);
    }
    for(const [m,a] of custom){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));
      if(m.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(a.col,3));g.setIndex(a.ix);g.computeVertexNormals();g.computeBoundingSphere();
      const obj=new T.Mesh(g,m);
      obj.userData.roofMirror=m===tiles||m===barrels||valleyTiles.includes(m);
      obj.userData.soffitMirror=m===underside&&!!m.map;
      obj.castShadow=obj.userData.roofMirror||m===bridgeFace;obj.receiveShadow=true;root.add(obj);
    }
    batches.clear();custom.clear();
    let night=false;
    function setNight(value) {
      night=!!value;
      windowLight.emissiveIntensity=night?1.33:.47;
      light.emissiveIntensity=night?1.92:.94;
      if(silkLamp)lantern.emissiveIntensity=night?1.71:.59;
      if(paperTex)rice.emissiveIntensity=night?1.16:.57;
      if(jewelTex)jewel.emissiveIntensity=night?.23:.085;
      spill.opacity=night?.23:.125;
      gold.emissive.set(night?'#ffdfae':'#bc9a65');gold.emissiveIntensity=night?.32:.11;
      brass.emissive.set('#ffe5bd');brass.emissiveIntensity=night?.21:0;
      wood.emissiveIntensity=night?.19:.019;
      dark.emissive.set(night?'#a5bfcb':'#20637b');dark.emissiveIntensity=night?.17:.11;
      lattice.emissive.set(night?'#a89e89':'#357783');lattice.emissiveIntensity=night?.37:.15;
      if(underside!==dark)underside.emissiveIntensity=night?.4:.21;
      carved.emissiveIntensity=wood.emissiveIntensity;
      if(panels!==windowLight)panels.emissiveIntensity=night?1.86:.36;
      if(brocade!==jade)brocade.emissiveIntensity=night?.29:.11;
      if(tiles!==jade)tiles.emissiveIntensity=night?.22:.025;
      barrels.emissiveIntensity=night?.22:.025;
      for(const m of valleyTiles)m.emissiveIntensity=night?.12:.014;
      amberScreen.emissiveIntensity=night?1.28:.31;lowScreen.emissiveIntensity=night?.46:.12;
      if(coffer!==dark)coffer.emissiveIntensity=night?.47:.24;
    }
    setNight(false);
    return {setNight,update(time){
      const flicker=.031*Math.sin(time*2.12)+.017*Math.cos(time*3.19);
      haze.opacity=(night?.193:.096)+flicker*.38;
      if(silkLamp)lantern.emissiveIntensity=(night?1.71:.59)*(1.+flicker);
    }};
  };
})();
