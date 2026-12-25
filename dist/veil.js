/* 青霓 · a silk tail is pinned to each outer roof bracket. Travelling waves increase
   in amplitude towards the free end. Width and twist are evaluated on the GPU. */
(function(){
  window.createCelestialSilk=function(T,world){
    const time={value:0},night={value:0};
    const geometry=new T.BufferGeometry(),p=[],uv=[],par=[],idx=[];
    const strips=96, ribs=4;
    for(const hand of [-1,1])for(const branch of [0,1,2,3]){
      const first=p.length/3;
      for(let i=0;i<=strips;i++)for(let j=0;j<=ribs;j++){
        p.push(hand*(branch<2?10.55:11.96),branch<2?15.7:26.24,branch<2?22.7:.0);
        uv.push(i/strips,j/ribs);par.push(hand,branch);
        if(i<strips&&j<ribs){
          const k=first+i*(ribs+1)+j,m=k+ribs+1;
          idx.push(k,k+1,m,m,k+1,m+1);
        }
      }
    }
    geometry.setIndex(idx);
    for(const [name,values,n] of [['position',p,3],['uv',uv,2],['tail',par,2]]){
      geometry.setAttribute(name,new T.Float32BufferAttribute(values,n));
    }
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{phase:time,night},
      vertexShader:`
        attribute vec2 tail;
        uniform float phase;
        varying vec4 silk;
        void main(){
          float u=uv.x, v=uv.y-.5, s=tail.x;
          float strand=mod(tail.y,2.), high=step(2.,tail.y);
          float t=phase*.92+tail.y*1.64+s*1.18;
          float a=u*7.12-t*.83;
          float roll=sin(8.4*u-t*.85)*1.8+.64*cos(a*2.1);
          float envelope=smoothstep(.0,.32,u);
          float width=mix(.88,.39,strand)*(.76+.34*u)*(1.-.65*pow(u,9.));
          vec3 pt=position;
          pt.x+=s*(u*(16.2+6.*high-2.4*strand)+v*.34+1.42*envelope*sin(6.1*u-.37*t));
          pt.z+=u*(8.-3.*high)+envelope*2.54*sin(a)+v*width*sin(roll);
          pt.y+=-3.6*sin(u*2.)+envelope*(1.24*sin(a)+.47*cos(a*2.1)+u*sin(t*.49))+
                 v*width*cos(roll)+.065*sin(u*18.-t+v*3.)*envelope;
          vec4 mv=modelViewMatrix*vec4(pt,1.);
          silk=vec4(uv,roll,length(mv.xyz));
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        uniform float phase,night;
        varying vec4 silk;
        void main(){
          float x=silk.x,y=silk.y,s=silk.z;
          float rim=1.-smoothstep(.012,.052,min(y,1.-y));
          float twill=pow(.5+.5*cos(y*20.+s+sin(12.*x)),4.);
          float glint=pow(.5+.5*cos(x*17.-phase*1.25+.5*y),11.);
          vec3 pearl=mix(vec3(.65,1.25,1.41),vec3(.24,.72,1.32),night);
          vec3 col=pearl*(.79+.22*twill+.96*glint)+vec3(.69,.70,.59)*rim;
          float alpha=(.24+.11*twill+.27*rim+.08*glint)*(.49+.51*abs(cos(s)));
          alpha*=1.-smoothstep(.70,1.,x);
          alpha*=smoothstep(.6,4.,silk.w)*(1.-smoothstep(42.,105.,silk.w));
          gl_FragColor=vec4(col,alpha);
        }`
    });
    const veil=new T.Mesh(geometry,material);
    veil.name='青霓';veil.frustumCulled=false;veil.renderOrder=3;
    world.scene.add(veil);
    return {update(clock){time.value=clock;},setNight(v){night.value=+v;}};
  };
})();
