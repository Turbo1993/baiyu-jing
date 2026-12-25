/* 五城灵植 · hand-placed clumps with curved, veined leaves and luminous stamens.
   Each species shares a single indexed mesh across its three growing places. */
(function(){
  'use strict';
  const pi=Math.PI,tau=pi*2,{sin,cos,abs,max,min,pow,hypot}=Math;
  // Grouped by distance from each of the five arrivals. The y coordinate is
  // always sampled from the same surface used by the walk controller.
  const beds=[
    [1.54,29.85],[-6.5,-57.75],[55.01,-8.1],[.7,53],[-58.45,-.4],
    [-1.78,25.76],[-3.5,-62.17],[60.33,-5.2],[3.6,57.52],[-62.97,1.9],
    [1.67,20.88],[-4.07,-66.35],[63.6,-8.06],[.99,61.89],[-66.69,-.5]
  ];
  function specimen(T,id){
    const v=[],rgb=[],idx=[],tint=new T.Color(window.BaiyuDao.herbs[id].hue);
    const stem=new T.Color(0x287868),leaf=new T.Color(0x55c4a0),gold=new T.Color(0xffbb5b);
    const ivory=new T.Color(1.34,1.37,1.23),tmp=new T.Color();
    const grid=(n,m,fn)=>{
      const start=v.length/3;
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        fn(i/n,j/m);
        if(i&&j){const k=start+j*(n+1)+i;idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);}
      }
    };
    function pt(x,y,z,c,light=1){v.push(x,y,z);rgb.push(c.r*light,c.g*light,c.b*light);}
    function orb(x,y,z,r,ry,c,b=1,n=8){
      grid(n,6,(u,t)=>{
        const a=tau*u,rr=r*sin(pi*t);
        pt(x+rr*cos(a),y-ry*cos(pi*t),z+rr*sin(a),tmp.copy(c).lerp(ivory,t*t*.49),(.48+.73*t+.09*sin(2*a))*b);
      });
    }
    function stalk(x,z,h,rad=.012){
      grid(6,7,(u,t)=>{
        const a=tau*u,r=rad*(1-.45*t);
        pt(x*t*t+r*cos(a),h*t,z*t*t+r*sin(a),tmp.copy(stem).lerp(leaf,t),.7+.18*sin(a)+t*.27);
      });
    }
    function petal(x,y,z,a,len,width,rise,bow,bend,c,isLeaf=false){
      const dx=cos(a),dz=sin(a);
      grid(6,8,(u,t)=>{
        const g=2*u-1,w=width*pow(max(0,sin(t*pi)),isLeaf?.76:.62),wobble=bend*sin(t*pi);
        const r=len*t,side=g*w+wobble,tip=pow(t,1.6);
        const h=y+t*rise+sin(t*pi)*bow+w*(.27*g*g+(isLeaf?.13:.065)*(1-abs(g)));
        if(isLeaf)tmp.copy(stem).lerp(leaf,t*.8).lerp(tint,tip*.24);
        else tmp.copy(c).lerp(ivory,tip*.66+abs(g)*.12);
        const shine=(1-.18*abs(g)+.07*cos(g*6*pi))*(.54+.7*t+.08*cos(a+.2));
        pt(x+dx*r-dz*side,h,z+dz*r+dx*side,tmp,shine+(g===0?.15:0));
      });
    }
    const grassy=id===3||id===4;
    for(let k=0;k<(grassy?13:9);k++){
      const a=k*2.4,reach=.24+.119*sin(k*1.7)+Number(grassy)*.09;
      petal(0,.014,0,a,reach,(grassy?.03:.073)+.013*cos(k*4),
        (grassy?.22:.08)+.062*sin(k*3),.12+.059*cos(k*2.3),.03*sin(a),leaf,true);
    }
    function bloom(x,h,z,r,c,n,up){
      for(let j=0;j<n;j++){
        const a=tau*j/n+.43;
        petal(x,h,z,a,r*(.93+.08*sin(j*2.3)),r*(n>10?.164:.37),
          up*(1+.33*cos(j*3.1)),r*(id===2?.16:-.18),.017*sin(j*2),c);
      }
    }
    function heart(x,y,z,r){
      orb(x,y,z,r,r*.83,gold,1.6,10);
      for(let k=0;k<10;k++){
        const a=k*tau/10;orb(x+r*cos(a),y+r*.8,z+r*sin(a),.009,.017,ivory,1.45,4);
      }
    }
    if(id===0){
      stalk(0,0,.32,.021);
      bloom(0,.29,0,.305,tint,9,.093);
      bloom(0,.31,0,.206,tint,7,.159);
      bloom(0,.33,0,.13,tint,6,.194);
      heart(0,.434,0,.055);
    }else if(id===1){
      for(let k=0;k<3;k++){
        const x=[-.07,.197,-.214][k],z=[.036,.09,.165][k],h=[.53,.315,.227][k],size=[.305,.179,.145][k];
        stalk(x,z,h,.032);
        grid(34,14,(u,t)=>{
          const a=tau*u,rr=t*size*(.86+.087*cos(4*a+.5)+.057*sin(7*a)+.14*sin(a));
          const y=h+.044*cos(t*4)+t*.027*sin(a*3.1)+.006*sin(8*pi*t);
          pt(x+rr*cos(a),y,z+rr*sin(a),tmp.copy(tint).lerp(ivory,.28+.23*sin(t*17)+.42*pow(t,5)),.8+.32*t);
        });
        orb(x,h-.023,z,size*.67,.036,leaf);
      }
    }else if(id===2){
      stalk(.01,.013,.65,.019);
      for(let k=0;k<4;k++)petal(0,.17+k*.072,0,k*2.39,.249,.074,.11,.072,.032,leaf,true);
      bloom(.01,.65,.013,.318,tint,16,-.048);
      bloom(.01,.65,.013,.224,gold,13,.045);
      heart(.01,.703,.013,.096);
    }else if(id===3){
      for(let i=0;i<5;i++){
        const x=.16*cos(i*2.4),z=.124*sin(i*2.4),h=.589+.17*sin(i*1.51);
        stalk(x,z,h);
        for(let k=0;k<4;k++){
          const a=i*3+k*2.1,t=1-k*.079;
          const xx=x*t*t+.039*cos(a),zz=z*t*t+.039*sin(a);
          orb(xx,h*t,zz,.04,.054,tint,1.2);
          petal(xx,h*t-.052,zz,a,.074,.021,.035,.027,.013,leaf,true);
        }
      }
    }else{
      for(let i=0;i<3;i++){
        const x=.23*cos(i*2.5),z=.125*sin(i*2.5),h=.53+.14*sin(i*1.8);
        stalk(x,z,h);
        bloom(x,h,z,.166,tint,5,.073);
        bloom(x,h+.024,z,.113,tint,3,.136);
        heart(x,h+.063,z,.037);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(idx);geo.computeBoundingSphere();
    return geo;
  }
  window.createHerbarium=function(T,world,foot,bag,quiet){
    const root=new T.Group();root.name='五城灵植';world.scene.add(root);
    const types=[],herbs=window.BaiyuDao.herbs,ready=Array(15).fill(true),meshes=[];
    const points=beds.map(([x,z])=>{
      const y=foot.surface(x,z);
      if(!Number.isFinite(y)||y<0)throw Error('Invalid herb site '+x+', '+z);
      return new T.Vector3(x,y+.027,z);
    });
    const body=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:true});
    const geo=new T.PlaneGeometry(1,1);geo.rotateX(-pi/2);
    const glazes=[],cols=herbs.map(h=>new T.Color(h.hue));
    function make(slot){
      const id=slot%5;
      if(!types[id])types[id]=specimen(T,id);
      const flower=meshes[slot]=new T.Mesh(types[id],body);
      flower.rotation.y=slot*1.364;flower.position.copy(points[slot]);root.add(flower);
      if(!glazes[id])glazes[id]=new T.ShaderMaterial({
        transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{tint:{value:cols[id]}},
        vertexShader:'varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'varying vec2 p;uniform vec3 tint; void main(){float r=length(p);float rim=exp(-pow(abs(r-.28)*92.,2.));gl_FragColor=vec4(tint*(.025+.77*smoothstep(.12,.48,r)+.69*rim),.68*(1.-smoothstep(.06,.48,r))+.23*rim);}'
      });
      const pool=new T.Mesh(geo,glazes[id]);pool.scale.setScalar(1.3);flower.add(pool);
      return flower;
    }
    // All pollen in view is streamed into one small reusable buffer.
    const capacity=15*15+44,vert=new Float32Array(capacity*3),light=new Float32Array(capacity*3);
    const buffer=new T.BufferGeometry();
    buffer.setAttribute('position',new T.BufferAttribute(vert,3).setUsage(T.DynamicDrawUsage));
    buffer.setAttribute('color',new T.BufferAttribute(light,3).setUsage(T.DynamicDrawUsage));
    const dust=new T.Points(buffer,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
      vertexShader:'varying vec3 v;void main(){v=color;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(82./max(.3,-q.z),1.,25.);}',
      fragmentShader:'varying vec3 v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(v, .34*exp(-d*d*27.)+1.8*exp(-d*d*460.));}'
    }));
    dust.frustumCulled=false;dust.renderOrder=45;root.add(dust);
    let puff=-1,age=2,clock=0,tick=0,n=0;
    function scatter(slot){puff=slot;age=0;tick=0;}
    function dot(x,y,z,c,l){
      vert[n]=x;vert[n+1]=y;vert[n+2]=z;
      light[n++]=c.r*l;light[n++]=c.g*l;light[n++]=c.b*l;
    }
    function update(dt){
      root.visible=true;tick-=dt;age+=dt;clock+=quiet?0:dt;
      const p=foot.state.position;
      n=0;
      for(let i=0;i<points.length;i++){
        const q=points[i],d=q.distanceToSquared(p);
        if(tick<=0)ready[i]=bag.regrowth(i)===0;
        const visible=ready[i]&&d<18*18;
        if(meshes[i])meshes[i].visible=visible;
        if(!visible)continue;
        const plant=meshes[i]||make(i);
        if(!quiet)plant.rotation.z=.025*sin(clock*1.8+i);
        const amount=(world.quality===0||d>100)?8:15;
        for(let j=0;j<amount;j++){
          const h=(j*.381+clock*(.183+.043*sin(j*2))+i*.37)%1;
          const a=j*2.4+clock*(.39+.09*cos(j)),r=(.14+.21*abs(sin(j*4)))*(1.1-h*.56);
          dot(q.x+cos(a)*r,q.y+.31+h*.91,q.z+sin(a)*r,cols[i%5],sin(h*pi)*(.82+.41*sin(a*5)));
        }
      }
      if(age<1.03&&puff>=0&&!quiet){
        const a=points[puff];for(let j=0;j<44;j++){
          const u=max(0,min(1,age*1.61-j*.013)),r=.56*sin(pi*u),w=j*2.4+u*3;
          dot(a.x+(p.x-a.x)*u+r*cos(w),a.y+.32+(p.y+.87-a.y)*u+r*(.6+.84*sin(j)),a.z+(p.z-a.z)*u+r*sin(w),j%3?cols[puff%5]:cols[2],2.2*sin(pi*u));
        }
      }
      if(tick<=0)tick=.24;
      buffer.setDrawRange(0,n/3);buffer.attributes.position.needsUpdate=buffer.attributes.color.needsUpdate=true;
    }
    return {points,update,scatter,hide(){root.visible=false;puff=-1;age=2;tick=0;}};
  };
  window.createHerbarium.beds=beds;
})();
