/* 听澜散人 · 独钓沧海。A single indexed character with two index buffers.
   The face, hands, fishing cane and the underside of the hat are visible
   in the round. All coordinates are relative to the middle of the eyes,
   3000 tracing units per metre. The atlas is also used in the dialogue. */
(function(){
  'use strict';
  window.SeaHermitArt='art/sea-hermit.webp';
  const {sin,cos,abs,PI,sqrt,max,min,pow,exp}=Math,tau=2*PI;
  let cache;
  function sculpture(T){
    const {lerp,clamp,smoothstep:step}=T.MathUtils;
    const flax=0xccad75,honey=0xad7944,leather=0x61412f,night=0x1d2a31,
      brass=0xbe995a,jade=0x779988,shell=0xd2bda1,white=0xffffff;
    const xyz=[],uv=[],pigment=[],kind=[],index=[],reduced=[],rgb=new T.Color(),tmp=new T.Vector3();
    const V=(...p)=>new T.Vector3(...p);
    function lines(r,v){
      let j=1;while(j<r.length-1&&r[j][0]<v)j++;
      const a=r[j-1],b=r[j],l=r[max(0,j-2)],h=r[min(r.length-1,j+1)];
      const span=b[0]-a[0],q=clamp((v-a[0])/span,0,1),p=1-q,result=[];
      for(let i=1;i<a.length;i++){
        const da=span*(b[i]-l[i])/(b[0]-l[0]),db=span*(h[i]-a[i])/(h[0]-a[0]);
        result.push(p*p*((1+2*q)*a[i]+q*da)+q*q*((1+2*p)*b[i]-p*db));
      }
      return result;
    }
    // x, y, depth, atlas x, atlas y, illumination, tint, wind weight
    function patch(n,m,type,at,loop=true){
      const stride=n+(loop?0:1),start=xyz.length/3;
      window.baiyuCoarseGrid(reduced,start,n,m,loop,true);
      for(let j=0;j<=m;j++)for(let i=0;i<stride;i++){
        const [x,y,z,u=520+x,v=y,light=1,c=white,bend=0]=at(i/n,j/m);
        xyz.push(x/3000,1.584-(y-447)/3000,z/3000);
        uv.push(u/1024,1-v/1536);kind.push(type,bend);
        rgb.set(c).multiplyScalar(light);
        pigment.push(rgb.r,rgb.g,rgb.b);
        if(j===m||i===n)continue;
        const a=start+j*stride+i,b=i===stride-1?a-i:a+1;
        index.push(a,b,a+stride,b,b+stride,a+stride);
      }
    }
    function cord(points,width,paint,rows=13,cols=6,type=0){
      const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)),false);
      const frame=curve.computeFrenetFrames(rows,false);
      patch(cols,rows,type,(u,v)=>{
        const k=Math.round(rows*v),r=typeof width==='number'?width:width(v);
        curve.getPointAt(v,tmp).addScaledVector(frame.normals[k],r*sin(tau*u))
          .addScaledVector(frame.binormals[k],r*cos(tau*u));
        return typeof paint==='function'?paint(tmp.x,tmp.y,tmp.z,u,v):
          [tmp.x,tmp.y,tmp.z,0,0,.78+.22*cos(tau*u-1.2),paint];
      });
    }
    function bead(cx,cy,d,w,h,f,c,high=1,segments=12){
      patch(segments,9,0,(u,v)=>{
        const a=u*tau,b=(v-.5)*PI;
        return [cx+w*sin(a)*cos(b),cy+h*sin(b),d+f*cos(a)*cos(b),0,0,
          high*(.69+.31*cos(a)*cos(b)-.17*sin(b)),c];
      });
    }
    const brow=[
      [76,5,30,-33],[121,121,164,-179],[178,190,231,-245],[252,225,274,-288],
      [340,232,289,-307],[397,230,302,-293],[423,224,296,-282],
      [449,222,282,-264],[490,221,281,-253],[525,216,280,-239],
      [582,210,275,-202],[636,202,282,-142],[669,192,282,-91],
      [707,165,277,-4],[735,139,279,77],[763,97,278,143],
      [779,61,268,189],[791,27,255,218],[795,2,241,239]
    ];
    function B(x,y,s,t){return exp(-((x*x)/(s*s)+(y*y)/(t*t)));}
    function shape(x,y){
      const t=abs(x);
      return 12*B(t-125,y-508,57,47)-9*B(t-152,y-612,47,68)
        -16*B(t-99,y-447,59,39)+10*B(t-101,y-411+.14*t,72,17)
        +13*B(t-93,y-448,36,17)-5*B(t-84,y-470,38,11)
        +23*B(t,y-479,34,72)+48*B(t,y-542,31,63)+31*B(t,y-572,37,25)
        +21*B(t-39,y-574,16,22)-11*B(t-30,y-589,9,7)+10*B(t,y-591,13,15)
        +6*B(t-55,y-619,48,44)+9*B(t,y-647,60,14)-6*B(t,y-661,54,6.4)
        +12*B(t,y-674,46,15)-6*B(t,y-698,42,18)+3*B(t,y-741,73,29);
    }
    patch(90,65,1,(u,v)=>{
      const a=tau*u,c=cos(a),y=76+719*(v+.085*sin(v*PI*1.82));
      const [w,front,back]=lines(brow,y),x=w*sin(a);
      const z=lerp(back,front,.5+.5*c)+.23*(front-back)*c*(1-c)*step(c,0,.15)+shape(x,y)*step(c,0,.53);
      const sx=min(abs(x),154+18*(1-exp(-max(0,abs(x)-154)/27)));
      const cheek=1-step(c,.18,.47);
      const sy=lerp(y,540+53*sin(y*.011),cheek);
      return [x,y,z,520+Math.sign(x)*lerp(sx,140,cheek),sy,.93-.31*cheek];
    });
    // Volumes of silver at the temples roll back under the hat. A broad
    // strand is surrounded by independent, finer twists toward the jaw.
    const coif=[
      [46,16,0,13,5,-21],[90,158,0,156,6,-177],[147,227,0,229,7,-237],
      [212,267,0,284,5,-286],[236,278,53,300,5,-301],
      [253,282,145,257,5,-310],[295,285,167,237,5,-320],[348,286,177,212,2,-322],
      [414,282,186,168,-13,-317],[452,275,197,121,-31,-316],
      [518,256,217,60,-68,-304],[574,237,196,13,-104,-297],
      [653,211,157,-12,-148,-298],[735,187,131,-42,-162,-297]
    ];
    for(const s of [-1,1]){
      patch(28,36,2,(u,v)=>{
        const y=46+689*v,[w,x0,front,mid,back]=lines(coif,y);
        const open=Math.asin(clamp(x0/w,0,.94)),a=lerp(open,PI,u);
        const wave=(2.2*cos(43*u-11*v)+1.68*sin(87*u+8*v))*sin(PI*u);
        const z=mid+wave+cos(a)*(a<PI*.5?(front-mid)/cos(open):mid-back);
        const ear=step(y,403,462)*(1-step(y,511,600))*(1-step(abs(z),46,104));
        const x=sin(a)*w+wave-53*ear;
        let px=clamp(x,0,265);
        let py=max(y,107+max(0,px-169)*1.24);
        if(y>340)py=min(y,410);
        if(y>=410)px=clamp(px,209,251);
        const rear=step(a,1.32,2.16);
        px=lerp(px,82+72*cos(3*a+3.1*v),rear);
        py=lerp(py,107+82*v,rear);
        return [s*x,y,z,520+s*px,py,.87+.15*cos(57*u-9*v)];
      },false);
      patch(22,14,1,(u,v)=>{
        const b=(v-.5)*PI,a=tau*u,x=216+35*sin(a)*cos(b)+19*sin(b);
        const z=1+49*cos(a)*cos(b)-17*sin(b),y=523-86*sin(b);
        return [s*x,y,z,520+s*clamp(244-.57*z,218,268),y,.84+.11*sin(a)];
      });
      for(let i=0;i<11;i++){
        const k=i/10,j=i%3;
        const points=[[69+79*k,163,249],[114+63*k,179,295],[163+25*k,233,269],
          [179+33*k,334,231],[187+42*k,450,165],[206+28*k,518,107],[209+36*k,613,76],
          [181+67*k,726,67],[211+92*k,851,101],[251+96*k,963,205],[281+92*k,1133,301]]
          .slice(0,7+i%5).map(([x,y,d],l)=>[s*(x+5*sin(l*1.23+i)),y+i*1.3*cos(i*2.3+l),d+6*sin(l+i*.76)]);
        cord(points,v=>(i<3?9.4:1.24+j*.7)*(.52+.61*sin(PI*v))*(1-.997*v**3),
          (x,y,z,u,v)=>[x,y,z,520+s*(202+5*sin(tau*u)+i*2.9),clamp(380+315*v,354,700),
            .78+.4*cos(tau*u+.71)+.14*j,white,v*v*.26],20,i<3?7:4,2);
      }
      // Lots of unevenly cut ends, carried behind the collar.
      for(let i=0;i<10;i++){
        const k=i/9;
        const path=[[179-161*k,301,-159],[211-192*k,464,-223-61*k],[186-167*k,649,-166-114*k],
          [213-208*k,803,-186-116*k],[302-288*k,1017,-256-107*k],
          [399-356*k,1370,-311-149*k],[361-351*k,1754,-365-139*k],[415-371*k,2090+364*sin(i*3.63),-415-151*k]]
          .map(([x,y,d])=>[s*x,y,d]);
        cord(path,v=>(56+16*cos(i*2.32))*sin(.54+PI*v*.802)*(1-.996*v**3),
          (x,y,z,u,v)=>[x,y,z,520+s*(263+26*cos(u*tau)+17*sin(5*v+i)),650+138*v,
            .69+.28*sin(a0(u,v,i)),white,v*v],18,7,2);
      }
    }
    function a0(u,v,i){return tau*u+v*4.2+i*1.78;}
    // The blue plait follows the brow into the hair.
    patch(76,7,2,(u,v)=>{
      const a=tau*u,x=286*sin(a),y=273+32*v+41*sin(a)**2;
      const r=6.2*sin(v*PI)+1.5*sin(a*42+v*4.3);
      return [x,y,(307+r)*cos(a),520+x*.533,280+21*v,.86+.17*sin(v*PI)];
    });
    // Split salt-and-pepper moustache and a tapered beard in relief.
    for(const s of [-1,1])for(let i=0;i<5;i++){
      const k=i*2.7;
      const p=[[17,605+k,314],[53,616+k,300],[96,638+k,280],[125,670+k,251],[147,707+k,220]].map(([x,y,d])=>[x*s,y,d+k*.26]);
      cord(p,v=>(i<2?8:2.31)*(1-.992*v*v),(x,y,z,u,v)=>[x,y,z,520+x*.93,min(y,623+v*36),.74+.213*sin(tau*u)],11,5,3);
    }
    const beard=[[677,16,295,260],[712,63,296,250],[754,106,303,189],[794,110,317,183],
      [852,96,339,212],[947,75,386,279],[1054,47,421,326],[1151,27,435,392],[1223,1,436,432]];
    patch(40,30,3,(u,v)=>{
      const y=677+546*v,[w,d,back]=lines(beard,y),a=tau*u;
      const x=w*sin(a)+7*sin(v*4.8)*v,f=3.6*cos(19*a+v*3);
      const z=lerp(back,d,.5+.5*cos(a))+f;
      return [x,y,z,520+.842*x,clamp(y,695,1116),.856+.16*cos(23*a+v*5.39),white,v*v*.72];
    });
    for(let i=-12;i<=12;i++){
      const k=i/12,p=[];
      for(let j=0;j<=6;j++){
        const v=j/6,y=729+v*(505-122*abs(k)+48*sin(i*3.78));
        const [w,d,b]=lines(beard,y);
        p.push([k*(w+13)+5*sin(i*.7+j)+9*v,y,d-(d-b)*k*k*.39+3.8*sin(j+i)]);
      }
      cord(p,v=>(i%3?1.69:3.32)*(1-.997*v*v),(x,y,z,u,v)=>[x,y,z,520+x*.73,min(1100,756+v*356),.91+.22*sin(tau*u)+.27*sin(5*i),white,v*v*.72],11,4,3);
    }
    // Neck, mantle and long overskirt are one surface. The clavicle
    // remains covered on both sides even when viewed steeply from below.
    const sections=[[496,162,128,-161],[642,166,178,-164],[735,168,176,-179],
      [826,189,159,-194],[896,254,202,-223],[948,418,249,-272],
      [1007,567,294,-313],[1076,621,342,-345],[1165,648,370,-362],
      [1272,645,402,-389],[1427,598,406,-431],[1553,547,394,-412],
      [1734,498,386,-402],[1961,454,374,-357],[2170,477,396,-392],
      [2539,533,449,-479],[3347,650,586,-649],[4069,801,688,-848],[4693,904,781,-924],
      [5076,990,806,-972]];
    function cut(x,y,front,h=0){
      const [w,d,b]=lines(sections,y);
      const a=Math.asin(clamp(x/w,-1,1)),c=(front?1:-1)*sqrt(max(0,1-(x/w)**2));
      const fold=sin(16*a+.0029*y)+.43*sin(32*a-.0035*y)+.23*cos(53*a+.002*y);
      const rumple=step(y,901,1211)*(9+17*step(y,1620,2727))*fold;
      const z=lerp(b,d,.5+.5*c)+c*rumple+h;
      return [x,y,z,.89+.125*fold*step(y,885,1747)];
    }
    patch(86,79,7,(u,v)=>{
      const a=tau*u,c=cos(a),y=496+4580*(.407*v+.593*v*v);
      const w=lines(sections,y)[0],x=w*sin(a);
      const [,,z,lit]=cut(x,y,c>=0);
      const t=abs(x),s=Math.sign(x);
      let px=520+clamp(.835*x,-484,464),py=y;
      const neck=y<768||t<max(0,167-.557*(y-777))&&y<1079;
      let l=lit;
      if(neck&&c>0){
        px=520+s*(136+clamp(t*.123,0,18));
        py=clamp(746+.31*(y-600),731,837);l=.54+.39*step(y,742,930);
      }else{
        py=min(1502,max(y,803+max(0,t*.36-51),1003-199*step(t,0,161)));
        l*=1.-.15*step(y,1489,1667);
      }
      return [x,y+step(v,.87,1)*26*cos(a*12),z,px,py,l,white,step(y,2113,5029)];
    });
    const piped=(p,x0,y0,l=.91)=>[p[0],p[1],p[2],x0,y0,l];
    for(const s of [-1,1]){
      // Each lapel crosses the chest on its own path, tucked under the belt.
      const line=[[0,161,760,33],[.107,142,852,66],[.288,82,939,104],[.437,16,1092,132],
        [.58,-49,1272,143],[.73,-111,1488,197],[1,-221,1987,233]];
      function collar(u,v,h=0){
        const [off,y,width]=lines(line,v);
        const x=s*(off+width*u),yy=y+u*(v<.41?37:47);
        const p=cut(x,yy,true,11+6*sin(PI*u)+3*cos(PI*u*4.6)+h+(s>0?12:0));
        let px,py;
        if(u<.208){
          const yc=905+154*sin(v*3.45);
          px=520+s*(144-.59*(yc-855)+26*(u/.208-.5));py=yc;
        }else{
          py=976+475*(.5-.5*cos(PI*v));
          const q=(u-.208)/.792;
          px=276+.38*(py-976)+52*(q-.5);
          if(s>0)px=728-.492*(py-976)+61*(q-.5);
        }
        return piped(p,px,py,.76+.19*sin(u*PI)+.05*cos(21*u));
      }
      patch(16,36,4,collar,false);
      for(const k of [.012,.218,.95]){
        patch(2,32,0,(u,v)=>{
          const a=collar(k+u*.019,v,2.8);
          return [a[0],a[1],a[2],0,0,.78,k===.012?shell:brass];
        },false);
      }
      // Heavy side panels over the lighter inner layer.
      const placket=(u,v,lift=0)=>{
        const y=2005+2991*v+29*cos(u*9*PI)*v;
        const [w,d,b]=lines(sections,y),a=s*(.159+.858*v+u*(2.99-.838*v));
        const wave=sin(34*u+v*2.6)+.71*sin(66*u-v*3);
        const h=19+32*v+wave*(6+16*v)+lift;
        const x=(w+h)*sin(a),z=lerp(b,d,.5+.5*cos(a))+h*cos(a);
        return [x,y,z,253+165*cos(u*6.4+v*.7),1151+297*(.5-.5*cos(v*PI*3)),.67+.158*wave,white,v*v];
      };
      patch(34,22,8,(u,v)=>{
        const p=placket(u,v);p[3]=u*1024;p[4]=v*1536;return p;
      },false);
      for(const k of [.006,.026,.054]){
        patch(2,25,0,(u,v)=>{
          const p=placket(k+u*(k===.026?.022:.002),v,7.4);
          return [p[0],p[1],p[2],0,0,.85,k===.026?night:brass,p[7]];
        },false);
      }
    }
    // The higher hand curls around the bamboo rod. The other thumb holds
    // a single bead against the index while the lower fingers relax inwards.
    const pole=(y)=>[727-.19*(y-1650)-.000022*(y-1650)**2,y,857+.003*(1650-y)];
    const skin=(x,y,z,u,v)=>[x,y,z,648+24*cos(u*tau),511+26*v,
      .727+.202*cos(tau*u-.2)-.067*sin(v*14)-.092*exp(-((v-.316)**2)*380)-.091*exp(-((v-.581)**2)*341)];
    for(const s of [-1,1]){
      const grip=s>0;
      const seam=grip?[[0,406,985,-36,29],[.19,535,1139,1,193],[.48,631,1589,154,223],
        [.68,682,1743,365,207],[.84,673,1679,547,162],[1,659,1646,707,131]]:
        [[0,406,985,-36,29],[.19,535,1139,1,193],[.48,604,1591,79,233],
        [.68,592,1886,286,215],[.824,474,1891,420,165],[1,311,1848,488,127]];
      function sleeve(u,v,h=0){
        const a=tau*u,q=step(v,.31,.798);
        const [cx,cy,cz,r]=lines(seam,v);
        const drop=.5-.5*cos(a);
        const fold=sin(7*a+3.37*v)+.41*cos(16*a-2*v)+.17*sin(29*a+7.16*v);
        const f=r*(1+.087*fold)+h;
        const angle=grip?-.024:1.016*q,arm=.105+.82*q;
        const silk=step(v,.32,1)*pow(drop,1.34);
        const x=s*(cx+f*(sin(a)*cos(angle)+cos(a)*sin(angle)*.09)+87*silk);
        const y=cy-f*cos(a)*arm+717*silk+19*silk*fold;
        const z=cz+f*cos(a)*(1-q)+f*sin(a)*sin(angle)-.39*silk*r;
        const py=1032+407*v+55*cos(a);
        const px=748-.396*(py-1030)+39*sin(a);
        return [x,y,z,px,py,.89+.20*fold-.20*silk,white,.156*silk];
      }
      patch(42,31,9,(u,v)=>{
        const p=sleeve(u,v);p[3]=512+496*sin(tau*u);p[4]=(1-v)*1536;return p;
      });
      for(const [k,w] of [[.811,.013],[.855,.046],[.964,.011],[.989,.01]]){
        patch(43,2,0,(u,v)=>{
          const a=sleeve(u,k+w*v,7);
          return [a[0],a[1],a[2],0,0,.61+.19*cos(tau*u*6),w>.02?night:brass,a[7]];
        });
      }
      patch(42,5,0,(u,v)=>{
        const a=sleeve(u,1,-41*v);
        const centre=lines(seam,1);
        return [lerp(a[0],s*centre[0],v),lerp(a[1],centre[1],v),
          a[2]-84*v,0,0,.46+.21*cos(u*tau)+.09*sin(v*24),0x324651,a[7]];
      });
      if(grip){
        cord([[656,1647,558],[629,1641,695],[626,1652,777]],v=>104-26*v,night,12,14);
        cord([[627,1651,729],[626,1655,750]],v=>84+4*sin(v*PI),brass,4,14);
        cord([[631,1649,734],[640,1642,819],[668,1657,855],[681,1656,863]],v=>(67+23*sin(v*PI))*(1-.993*step(v,.67,1)),skin,17,15,1);
        cord([[652,1597,849],[660,1653,857],[640,1714,858]],v=>53*(.01+sin(v*PI)**.42),skin,12,14,1);
        for(let j=0;j<4;j++){
          const y=1594+j*41,[x,,z]=pole(y);
          cord([[x-85,y-4,z-26],[x-67,y-6,z+27],[x-17,y,z+52],[x+23,y+4,z+48],[x+45-1.4*j,y+6,z+9],
            [x+39,y+6,z-25]],v=>(25.3-5*v-.84*j)*(1-.98*step(v,.925,1)),skin,16,10,1);
        }
        cord([[613,1647,814],[626,1592,850],[667,1563,899],[711,1573,923],[736,1607,931]],
          v=>(35-14*v)*(1-.96*step(v,.878,1)),skin,16,11,1);
      }else{
        cord([[-403,1855,412],[-347,1851,465],[-260,1857,518]],v=>82-14*v,0x27373a,11,13);
        cord([[-285,1856,506],[-273,1857,511]],73,brass,3,13);
        cord([[-271,1857,511],[-223,1838,531],[-172,1839,548],[-134,1845,547]],
          v=>(61+17*sin(PI*v))*(1-.98*step(v,.71,1)),skin,14,14,1);
        for(let i=0;i<4;i++){
          const y=1796+i*36,k=i*11+(i===3?9:0),curl=i*9;
          cord([[-184,y+3,573],[-141-.67*k,y,595-i*3],[-100-.59*k,y+4+2*i,599-4*i],
            [-69-.61*k,y+7+4*i,568-curl],[-69-k,y+6+5*i,526-curl],[-101-k,y+3+3*i,511-curl]],
            v=>(21.3-4.1*v-i*.96+1.36*cos(5*PI*v))*(1-.97*step(v,.89,1)),skin,15,9,1);
        }
        cord([[-241,1843,541],[-207,1791,538],[-169,1764,521],[-126,1765,515],[-103,1782,513]],
          v=>(29-9*v)*(1-.98*step(v,.87,1)),skin,14,10,1);
      }
    }
    // The other hand gathers the pendant braid at the waist.
    const loop=[[-119,1796,540],[-113,1862,524],[-64,2102,494],[-103,2306,520],[-195,2345,536],
      [-248,2261,522],[-221,2072,544],[-193,1916,591],[-119,1796,540]];
    cord(loop,6,leather,32,5);
    bead(-119,1796,540,21,19,21,jade);
    const chain=new T.CatmullRomCurve3(loop.map(p=>V(...p)));
    for(let i=0;i<29;i++){
      chain.getPointAt(i/29,tmp);
      if(tmp.y<1873)continue;
      bead(tmp.x,tmp.y,tmp.z,17,19,17,i%5?jade:brass,.77+.124*sin(4*i),8);
    }
    // Sash, brass edge, braided cord and jade annulus.
    patch(65,9,0,(u,v)=>{
      const a=tau*u,w=501+7*cos(7*v+sin(a));
      return [w*sin(a),1938+161*v+13*sin(a*3),(.84*w)*cos(a),0,0,.75+.19*sin(v*PI),v<.09||v>.91?brass:night];
    });
    const pin=cut(-455,1057,true,33);
    patch(36,9,0,(u,v)=>{
      const a=tau*u,b=tau*v,w=52+15*cos(b);
      return [pin[0]+w*cos(a),pin[1]+48*sin(a)+17*cos(b)*sin(a),pin[2]+17*sin(b)+36*cos(a)+16*sin(a),0,0,
        .766+.25*sin(b)+.18*cos(4*a+b),jade];
    });
    for(let k=0;k<2;k++){
      const points=[];
      for(let i=0;i<16;i++){
        const y=1054+i*28,x=-455+10*cos(2*i+3*k)-18*sin(.12*i);
        points.push(cut(x,y,true,51+9*sin(2*i+3*k)).slice(0,3));
      }
      cord(points,12,0x242942,34,8);
    }
    for(let j=0;j<3;j++)bead(...cut(-467,1176+j*19,true,57).slice(0,3),24,13,21,j===1?brass:night);
    // Split-bamboo hat. Its pitch lifts the front brim and brings the rear
    // down to the knot. Reinforcing cane runs on the underside as well.
    function bamboo(u,v,h=0){
      const a=tau*u,r=56+735*v;
      const x=sin(a)*r,z=cos(a)*r;
      const ripple=(5*cos(a*7)+3.7*sin(a*16)+12*sin(a*3-.72))*v*v;
      const y=-218+478*pow(v,.819)-.114*z+.029*x+ripple+h;
      return [x,y,z];
    }
    for(const inside of [false,true]){
      patch(92,21,6,(u,v)=>{
        const p=bamboo(u,v,inside?12:0);
        return [...p,u*1024,1536*(1-v),inside?.272+.36*v:.77+.088*cos(u*tau),0xc59760];
      },false);
    }
    function hoop(v,h,size,paint){
      patch(94,7,0,(u,j)=>{
        const a=tau*u,b=tau*j;
        const p=bamboo(u,v,h);
        return [p[0]+size*cos(b)*sin(a),p[1]+size*sin(b),p[2]+size*cos(b)*cos(a),
          0,0,.812+.15*cos(a*4)+.22*sin(b),paint];
      });
    }
    hoop(1,5,13.8,leather);hoop(.986,-5,5.8,honey);hoop(.996,16,4.7,flax);
    hoop(.944,-3,6.6,leather);hoop(.93,-7,3.8,flax);hoop(.948,14,4.7,leather);
    hoop(.607,17,7.2,leather);hoop(.43,15,7.3,honey);hoop(.203,17,7.3,honey);
    for(let i=0;i<32;i++){
      const pts=[],u=i/32;
      for(let j=0;j<7;j++)pts.push(bamboo(u,j/6,14));
      cord(pts,i%2?4.7:7.2,i%3?honey:leather,9,5);
      if(i%2===0)cord(pts.map(([x,y,z])=>[x,y-17,z]),3.77,honey,8,4);
    }
    for(let i=0;i<86;i++){
      const t=i/86;
      cord([bamboo(t-.001,.961,-6),bamboo(t,1.016,-6),bamboo(t+.001,1.017,14),bamboo(t+.002,.979,19)],4,i%4?flax:leather,5,4);
    }
    bead(0,-210,0,86,37,86,leather,.86,24);hoop(.045,-5,9,night);hoop(.017,-8,8,brass);
    // A shadowed inner band seats the hat on the temples.
    patch(60,6,0,(u,v)=>{
      const a=tau*u,w=238+36*v,top=bamboo(u,.25+.038*cos(a)**2,8)[1];
      return [w*sin(a),lerp(top,196-24*cos(a),v),w*1.12*cos(a),0,0,.43+.29*sin(v*11),leather];
    });
    for(const s of [-1,1]){
      // Hang the cord from the underside of the second inner hoop. Both ends
      // follow the actual tilted brim, including its uneven weave.
      const tie=bamboo(.5-.258*s,.43,17);
      const strand=[tie,[s*325,431,19],[s*298,736,84],[s*310,886,142],[s*403,1014,264]];
      cord(strand,6,leather,24);
      const hanging=new T.CatmullRomCurve3(strand.map(p=>V(...p)));
      for(const [u,c,h] of [[.282,honey,23],[.312,jade,15]]){
        hanging.getPoint(u,tmp);
        bead(tmp.x,tmp.y,tmp.z,13,h,13,c);
      }
    }
    // Worn bamboo fishing pole, dark cord-wrapped grip and a jade float.
    const rod=[];
    for(let i=0;i<=20;i++)rod.push(pole(3280-i*228));
    cord(rod,v=>33-23*v,(x,y,z,u,v)=>[x,y,z,0,0,.71+.16*cos(6.28*u)+.14*cos(19*u),v<.403?leather:0x9b6c3d],44,12,-1);
    for(let i=0;i<11;i++){
      const y=3219-428*i,r=36-2.16*i;
      cord([pole(y-8),pole(y+9)],r,i%2?brass:leather,3,10);
    }
    for(let i=0;i<18;i++){
      const y=1406+i*26;
      cord([pole(y-12),pole(y),pole(y+12)],v=>29+3*sin(v*PI),i%8===0?brass:night,3,10);
    }
    const tip=pole(-1280);
    cord([tip,[1460,-843,1021],[1792,281,1039],[1918,1911,1031],[1892,3381,1031]],2.42,flax,25,4);
    bead(1892,3389,1031,46,97,46,jade);bead(1892,3356,1031,48,16,48,brass);
    // In portraits the backlight is made of two turned metal rings. The
    // distant field uses their filtered outline, with the very same body.
    const fieldLength=index.length,farLength=reduced.length;
    for(const r of [1129,1152]){
      patch(100,5,0,(u,v)=>{
        const a=tau*u,b=v*tau,k=(r===1129?6:3);
        return [(r+k*cos(b))*cos(a),523+(r+k*cos(b))*sin(a),-740+k*sin(b),0,0,.61+.28*cos(8*a),r===1129?brass:jade];
      });
    }
    const full=new T.BufferGeometry(),far=new T.BufferGeometry();
    full.fieldRange=[0,fieldLength];far.fieldRange=[0,farLength];
    full.setIndex(index);far.setIndex(reduced);
    for(const [key,a,k] of [['position',xyz,3],['color',pigment,3],['uv',uv,2],['handwork',kind,2]]){
      full.setAttribute(key,new T.Float32BufferAttribute(a,k));
    }
    window.baiyuContact(T,full,'sage3',.744);
    full.computeVertexNormals();full.computeBoundingSphere();
    for(const [key,a] of Object.entries(full.attributes))far.setAttribute(key,a);
    far.boundingSphere=full.boundingSphere;
    const texture=typeof Image!=='undefined'?new T.TextureLoader().load(window.SeaHermitArt):null;
    if(texture){texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;}
    return {full,far,texture};
  }
  window.prepareSeaHermit=T=>{if(!cache)cache=sculpture(T);};
  window.createSeaHermit=function(T,clock,field){
    const {full,far,texture}=cache||(cache=sculpture(T));
    const mat=new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,roughness:.72,vertexColors:true});
    const pixelHeight={value:0};
    mat.onBeforeCompile=s=>{
      s.uniforms.listen=clock;
      s.uniforms.pixelHeight=pixelHeight;
      s.uniforms.motifs={value:window.baiyuSilkSources(T).motifs};
      const attrs='uniform float listen;varying float htype;varying vec3 tailor;\n';
      s.vertexShader=attrs+'attribute vec2 handwork;uniform float pixelHeight;\n'+s.vertexShader
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          htype=handwork.x;tailor=position;
          // The rod follows a shallow parabola. Keep its projected diameter
          // just over one pixel on a low-resolution field render. Portrait
          // and workshop keep the original taper all the way to the tip.
          if(htype<-.5 && pixelHeight>0.){
            float t=3000.*(1.584-position.y)-1203.;
            vec2 centre=vec2(727.-.19*t-.000022*t*t,857.-.003*t)/3000.;
            vec2 spoke=position.xz-centre;
            float r=max(.00001,length(spoke));
            float depth=-(modelViewMatrix*vec4(position,1.)).z;
            float width=min(.016,1.52*depth/(pixelHeight*projectionMatrix[1][1]));
            transformed.xz+=spoke*(max(1.,width/r)-1.);
          }
          float tide=listen*1.35+position.y*4.2;
          transformed.x+=handwork.y*(.016*sin(tide)+.009*sin(tide*1.67+4.*position.x));
          transformed.z+=handwork.y*.011*cos(tide*.841);
          float chest=smoothstep(.82,1.34,position.y)*(1.-smoothstep(1.4,1.555,position.y));
          transformed.z+=.003*chest*sin(1.47*listen);
        `);
      s.fragmentShader=attrs+window.baiyuJacquard+s.fragmentShader
        .replace('#include <map_fragment>',`
          vec3 albedo=vec3(1.);
          if(htype>8.5){
            float v=vMapUv.y,u=vMapUv.x;
            vec3 wave=scrollwork(1.,vec2(u,1.-v),vec3(.034,.075,.089),.86);
            float seam=1.-smoothstep(.001,.037,abs(.852-v));
            albedo=mix(wave,vec3(.098,.135,.137),seam*.59);
          }else if(htype>7.5){
            vec2 st=vec2(vMapUv.x,1.-vMapUv.y);
            vec3 fabric=scrollwork(0.,vec2(st.x,st.y),vec3(.034,.072,.086),.18);
            vec3 pattern=scrollwork(1.,vec2(st.x*2.05,st.y),vec3(.054,.094,.103),.81);
            albedo=mix(pattern,fabric,smoothstep(.41,.52,st.x));
          }else if(htype>6.5){
            vec3 chart=texture2D(map,vMapUv).rgb;
            float y=447.+3000.*(1.584-tailor.y);
            vec2 st=vec2(.5+tailor.x*1.42,clamp((y-1920.)/3180.,0.,1.));
            float seam=tailor.x*33.+1.3*sin(.006*y+3.*tailor.x);
            float fold=sin(2.1*seam-.0021*y)+.33*sin(6.2*seam-.005*y);
            vec3 under=scrollwork(0.,vec2(st.x+.009*fold,.5-.48*cos(y*.006+tailor.x*3.3)),vec3(.037,.07,.087),.36);
            under*=.944+.107*fold+.054*cos(tailor.x*643.+.013*y);
            vec3 wave=scrollwork(1.,st,vec3(.035,.061,.073),.91);
            under=mix(under,wave,smoothstep(2190.,3670.,y));
            float dart=y+32.*sin(seam)+22.*sin(3.7*seam)-19.*fold;
            float detail=(1.-smoothstep(1170.,1554.,dart))*smoothstep(-.01,.061,tailor.z);
            albedo=mix(under,chart,detail);
          }else if(htype>5.5){
            vec2 loom=vec2(92.,62.)*vMapUv;
            float x=loom.x+loom.y*.515;
            float y=loom.x-loom.y*.515;
            float over=sin(3.1415926*x)*sin(3.1415926*y);
            float reed=over>0.?x:y;
            float twist=sin(6.283*reed);
            float weave=smoothstep(.125,.48,abs(twist));
            float fibre=.74+.23*weave+.106*cos(12.566*reed)+.081*sin(70.*reed);
            float resolved=1.-smoothstep(.36,1.3,fwidth(x)+fwidth(y));
            float toast=.81+.101*cos(7.*loom.x+sin(loom.y))+.099*cos(3.37*loom.y-.25*loom.x);
            float wicker=.84+.14*cos(loom.y*1.19+.33*sin(loom.x*2.1))+.11*sin(loom.x*1.47);
            albedo=vec3(1.,.89,.73)*mix(wicker,fibre*toast,resolved);
          }else if(htype>.5){
            vec2 px=vec2(vMapUv.x,1.-vMapUv.y)*vec2(1024.,1536.);
            float side=px.x>520.?1.:-1.;
            float ex=side*(px.x-520.)-96.;
            float eye=px.y-447.+.119*ex;
            float lid=1.-smoothstep(.58,1.,length(vec2(ex/54.,eye/23.)));
            float blink=1.-smoothstep(.01,.125,abs(mod(listen,5.21)-2.974));
            if(htype<1.5)px.x+=1.54*lid*sin(listen*.93);
            albedo=texture2D(map,vec2(px.x/1024.,1.-px.y/1536.)).rgb;
            if(htype<1.5&&lid>.001){
              vec3 skin=texture2D(map,vec2(px.x/1024.,1.-(479.+.24*eye)/1536.)).rgb;
              skin*=.76-.67*(1.-smoothstep(1.1,3.2,abs(eye-5.+.003*ex*ex)));
              albedo=mix(albedo,skin,lid*blink);
            }
          }
          diffuseColor.rgb*=albedo;
        `)
        .replace('#include <opaque_fragment>',`
          float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
          float pin=1.-step(.5,htype);
          outgoingLight=outgoingLight*(.352+.183*pin)+diffuseColor.rgb*mix(vec3(.625,.62,.65),vec3(.353,.341,.324),pin);
          outgoingLight+=vec3(.088,.133,.19)*rim*(.54+.32*pin);
          #include <opaque_fragment>
        `);
    };
    mat.customProgramCacheKey=()=>'sea-hermit-21';
    const close=field?field(full):full,distant=field?field(far):far;
    const mesh=new T.Mesh(close,mat);
    if(field)mesh.onBeforeRender=renderer=>{pixelHeight.value=renderer.domElement.height;};
    mesh.name='听澜散人 · 沧海钓叟';mesh.receiveShadow=true;
    mesh.detail=near=>{mesh.geometry=near?close:distant;};
    return mesh;
  };
})();
