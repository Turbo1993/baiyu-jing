/* 五方手势 · The sleeve mouth, wrist, fingers and held object are laid out
   in the same coordinates. Millimetres here become metres in the scene.
   All of the hand work is baked into the one existing regalia batch. */
(function(){
  'use strict';
  const ends=window.baiyuSleeves=[
    [[-123,1256,223],[111,1195,217]],
    [[-149,1132,234],[149,1132,234]],
    [[-151,1148,239],[151,1148,239]],
    null,
    [[-144,1202,218],[164,1135,209]]
  ];
  window.baiyuCeremony=function(T,id,add){
    const {cos,sin,PI,max,min,abs,exp}=Math,tau=2*PI,k=T.MathUtils;
    const pos=[],rgb=[],ix=[],distant=[],V=(...a)=>new T.Vector3(...a);
    const tone=hex=>new T.Color(hex),ink=tone([0x315d65,0x263a5c,0x812425,0x376c6f,0xba8287][id]);
    const gold=tone(0xc19862),silk=tone(0xded9bf),edge=tone(0x496461);
    const skin=tone([0xd6aca1,0xb98e7c,0xc89c8d,0xbb886c,0xdbafa7][id]);
    const rose=skin.clone().multiply(new T.Color(1.03,.798,.749)),nail=skin.clone().lerp(tone(0xf4d0bf),.56);
    const c=new T.Color(),tint=c.clone();
    // Cross sections are elliptical at the wrist, flattened over the
    // metacarpals, and transition to a soft cap beyond the last knuckle.
    function loft(data,span,paint,rows=12,cols=10){
      const path=new T.CatmullRomCurve3(data.map(p=>V(...p)),false,'catmullrom',.4);
      const guide=V(...span),axis=V(),d=V(),up=V(),side=V(),pt=V(),rim=V(),last=V();
      const start=pos.length/3;
      window.baiyuCoarseGrid(distant,start,cols,rows,true,true);
      for(let j=0;j<=rows;j++){
        const v=j/rows,f=v*(data.length-1),l=min(data.length-2,Math.floor(f)),q=f-l;
        const A=data[l],B=data[l+1],radius=k.lerp(A[3],B[3],q),depth=k.lerp(A[4]||A[3],B[4]||B[3],q);
        path.getPoint(v,axis);path.getTangent(v,d);
        if(j===0||abs(d.dot(guide))<.96)up.crossVectors(d,guide);
        else up.crossVectors(d,last);
        if(up.lengthSq()<.0001)up.crossVectors(d,V(0,0,1));
        up.normalize();side.crossVectors(up,d).normalize();
        if(j&&last.dot(side)<0){side.negate();up.negate();}
        last.copy(side);
        for(let i=0;i<cols;i++){
          const u=tau*i/cols,x=cos(u),y=sin(u);
          rim.copy(up).multiplyScalar(y).addScaledVector(side,x);
          pt.copy(axis).addScaledVector(side,x*radius).addScaledVector(up,y*depth);
          pos.push(pt.x*.001,pt.y*.001,pt.z*.001);
          paint(c,v,rim,u);
          rgb.push(c.r,c.g,c.b);
          if(j<rows){
            const a=start+j*cols+i,b=i+1===cols?a+1-cols:a+1;
            ix.push(a,b,a+cols,b,b+cols,a+cols);
          }
        }
      }
    }
    function warmth(out,v,normal){
      out.copy(skin).multiplyScalar(.813+.166*normal.y+.109*normal.z+.039*sin(v*12));
    }
    function palm(rows,wide){
      loft(rows,wide,(color,v,n,u)=>{
        warmth(color,v,n);
        color.lerp(rose,.17+.24*v).multiplyScalar(.83+.14*k.smoothstep(v,0,.23)+.043*sin(15*u+v*1.3));
      },15,20);
    }
    function digit(path,w,wide=[0,1,0],dorsal=[0,0,1]){
      const gaze=V(...dorsal).normalize(),L=path.length;
      const end=V(...path[L-1]),away=end.clone().sub(V(...path[L-2])).normalize();
      const bone=path.map((p,i)=>[...p,w*(1.04-.283*i/(L-1)+(i===1?.044:0))]);
      function cap(t,r){bone.push([...end.clone().addScaledVector(away,w*t).toArray(),w*r]);}
      cap(.42,.62);cap(.703,.365);cap(.816,.07);
      loft(bone,wide,(color,v,n)=>{
        const f=v*(bone.length-1),b=Math.floor(f+.5),val=exp(-((f-b)**2)*49);
        const tip=k.smoothstep(f,L-2.07,L-.93)*(1-k.smoothstep(f,L-.18,L+1.58));
        warmth(color,v,n);
        const seam=exp(-((f-b+.095)**2)*113);
        color.lerp(rose,.23+.31*val+.16*tip).multiplyScalar(.97+.047*val-.156*exp(-v*17)-.11*seam);
        const facing=n.dot(gaze);
        const polish=tip*k.smoothstep(facing,.64,.775);
        color.lerp(nail,.72*polish).multiplyScalar(1-.083*tip*exp(-((facing-.68)**2)*226));
      },(L+2)*3,10);
    }
    function sleeve(s,wrist){
      const opening=ends[id][s<0?0:1],x=V(...opening),y=V(...wrist),dir=y.clone().sub(x).normalize();
      const guide=[0,1,0],under=x.clone().addScaledVector(dir,-38);
      const cut=(a,d,r,h)=>[...a.clone().addScaledVector(dir,d).toArray(),r,h];
      const inner=[cut(under,0,1,1),cut(x,-27,23,21),cut(x,-6,32,30),cut(y,-28,34,28),cut(y,-12,30,25),
        cut(y,-6,29,23),cut(y,-4,24,18),cut(y,-6,1,1)];
      loft(inner,guide,(out,v,n,u)=>{
        const thread=.65+.16*cos(12*u+4*v)+.075*sin(27*u+v*2)+.12*n.y+.036*sin(v*151);
        out.copy(ink).lerp(edge,.096).multiplyScalar(thread);
        if(v>.69)out.lerp(silk,.55);
      },21,19);
      for(const z of [-19,-12,-7])loft([cut(y,z-1.1,33+(z===-19?1:0),26),cut(y,z,33.5,27),cut(y,z+1.2,32.5,26)],
        guide,(o,v,n,u)=>o.copy(z===-12?silk:gold).multiplyScalar(.81+.21*sin(7*u)+.18*n.y),3,18);
      loft([cut(y,-16,20,15),cut(y,-1,23,17),cut(y,7,20,15),cut(y,15,9,8),cut(y,17,.1,.1)],guide,warmth,8,16);
    }
    if(id===0){
      // The pommel is at 1258. The lower hand encircles the leather grip
      // of radius 14 and the opposite fingers rest over its jade button.
      sleeve(1,[68,1202,265]);
      palm([[81,1200,254,21,13],[60,1199,274,26,16],[41,1200,290,34,17],
        [26,1199,309,33,14],[16,1198,316,29,9],[13,1198,316,19,2]],[0,1,0]);
      for(let j=0;j<4;j++){
        const y=1226-j*17,k=j*j*.51;
        digit([[33,y-2,304],[20,y,315+k*.42],[1+k,y,321],[k-16,y-2,316],[k-23,y-4,304],[k-19,y-5,290+k]],9.35-.53*j);
      }
      digit([[51,1212,275],[33,1230,278],[6,1237,280],[-17,1234,290],[-26,1226,308]],12.2,[0,1,0],[-1,.2,.55]);
      sleeve(-1,[-77,1274,263]);
      palm([[-89,1273,255,22,13],[-69,1279,273,27,14],[-48,1286,287,33,14],
        [-25,1289,296,35,13],[-16,1289,302,30,6],[-11,1288,304,19,2]],[0,0,1]);
      for(let j=0;j<4;j++){
        const z=322-16*j,y=1284+3*sin(j*1.85),end=38-abs(j-1)*6;
        digit([[-36,y, z-7],[-17,y+4,z],[8,y+3,z+1],[end-11,y-3,z],[end,y-15,z-2]],
          8.6-.35*j,[0,0,1],[.4,.8,.4]);
      }
      digit([[-65,1272,287],[-47,1269,307],[-22,1268,320],[-5,1262,322]],11.3,[0,1,0]);
    }
    if(id===1){
      // Both palms turn upwards, on opposite sides of the meridian ring.
      for(const s of [-1,1]){
        sleeve(s,[s*121,1126,282]);
        palm([[s*128,1127,271,24,14],[s*116,1124,296,26,16],[s*93,1114,316,34,16],
          [s*79,1108,332,33,15],[s*71,1106,344,25,7],[s*70,1107,345,18,2]],[s*.72,0,.68]);
        for(let j=0;j<4;j++){
          const x=49+14*j,d=314+j*11,depth=360+12*j;
          digit([[s*(x+24),1106+j,d-10],[s*(x+11),1101+j*3,d+7],
            [s*(x-4),1099+j*3,d+21],[s*(x-12),1106+3*j,depth-14],[s*(x-13),1118+3*j,depth]],
            9.9-.52*j,[0,1,0],[s*.28,.19,1]);
        }
        digit([[s*124,1121,309],[s*118,1130,329],[s*109,1147,346],[s*103,1158,363]],
          12,[s,0,0],[s*.84,.29,.28]);
      }
    }
    if(id===2){
      // On the censer the long fingers support the foot. The thumbs sit
      // either side of the bronze shoulder, leaving both handles clear.
      for(const s of [-1,1]){
        sleeve(s,[s*127,1152,278]);
        palm([[s*134,1150,272,23,14],[s*118,1156,299,29,15],[s*97,1153,318,37,18],
          [s*81,1142,340,35,15],[s*64,1135,349,28,10],[s*60,1134,351,19,2]],[s*.34,.76,.77]);
        for(let j=0;j<4;j++){
          const z=359-14*j,y=1159-11*j;
          digit([[s*96,y,z-22],[s*78,y-7,z],[s*61,1138-5*j,z+19],[s*(34+3*j),1133-4*j,z+25],
            [s*(11+4*j),1135-3*j,z+22]],10.7-.53*j,[0,1,0],[s*.56,.08,.9]);
        }
        digit([[s*117,1155,305],[s*113,1174,327],[s*109,1187,356],[s*103,1196,378]],
          13.5,[s,0,0],[s*.7,0,.46]);
      }
    }
    if(id===4){
      // Left hand reaches over the seven strings. Right hand cups the
      // shaped lower edge of the zither, around the seventh marker.
      sleeve(-1,[-121,1200,257]);
      palm([[-130,1202,241,22,12],[-118,1201,270,24,16],[-105,1197,295,30,15],
        [-94,1192,319,32,13],[-87,1181,335,25,7],[-84,1179,335,17,1]],[1,0,0]);
      for(let j=0;j<4;j++){
        const x=-117+16*j,drop=[41,58,68,57][j];
        digit([[x,1194+2*j,310],[x+3,1183+2*j,331],[x+7,1167+3*j,346],
          [x+12,1191-drop+12,350],[x+15,1191-drop,344]],7.52+.24*j,[1,0,0],[0,.1,1]);
      }
      digit([[-95,1204,267],[-79,1211,286],[-58,1213,303],[-41,1208,312]],
        10,[0,1,0],[.56,.75,.51]);
      sleeve(1,[155,1122,253]);
      palm([[161,1127,241,21,12],[154,1122,264,22,15],[143,1121,289,28,15],
        [129,1121,313,31,12],[120,1126,331,25,8],[119,1127,331,21,2]],[1,.17,.11]);
      for(let j=0;j<4;j++){
        const x=98+16*j,h=1172+8*sin(j*1.37);
        digit([[x+17,1119+j*2,308],[x+10,1123+2*j,333],[x,1136+j*3,346],
          [x-8,1153+j*2,348],[x-11,h,342]],8.61-.43*j,[1,0,0],[0,0,1]);
      }
      digit([[157,1121,269],[132,1118,279],[111,1117,297],[98,1125,315]],10,[1,0,0]);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.farFaces=distant;
    const pick=tone(0xffffff);
    add(g,(_,i)=>pick.fromArray(rgb,i*3));
  };
})();
