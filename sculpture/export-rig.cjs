/* Export neutral, high-resolution poses from the live JS rig. The resulting
   JSON uses little-endian typed arrays for Blender. It is a build intermediate,
   never needed on the web. Nothing from a player's save is read here. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const dist=path.resolve(__dirname,'../dist');
const out=process.argv[2];
if(!out)throw Error('Usage: node sculpture/export-rig.cjs <temporary json>');
global.window={};
const T=require(path.join(dist,'vendor/three.min.js'));
for(const module of ['head-data','visage','wind-silk','lotus-robes','rider','gestures','immortals','hermit','sites'])
  require(path.join(dist,module));
const {sin,cos,abs,PI,max,min,floor}=Math,tau=2*PI;
const {lerp,smoothstep,clamp}=T.MathUtils;
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
const names=['守阙剑灵','观星长老','赤霄丹师','听澜散人','花间琴仙','归云'];
const files=['','pearl-hero','pearl-profile','pearl-weave','cloud-crane','immortals','sea-hermit','silk-motifs'];
const data={format:'woven-2',files,actors:[]};
const p=new T.Vector3(),c=new T.Color(),tmp=new T.Color();
function exportMesh(actor,m,key,j){
  const g=m.geometry,a=g.attributes,N=a.position.count,id=actor.id;
  const h=id===5,hermit=id===3,maiden=id===0||id===4;
  const cloth=a.chart,face=a.portrait;
  const points=new Float32Array(N*3),paint=new Float32Array(N*8),materials=new Uint8Array(N*2);
  const deck=cloth?a.atlasPose:face;
  const X=deck?.getX(0),Y=deck?.getY(0),S=deck?.getZ(0),D=deck?.getW(0);
  const dye=cloth?new T.Color().fromBufferAttribute(a.dye,0):null;
  const chapter=id===1?1:id===4?3:2;
  function panel(t,u,v){return [.25*(t+clamp(u,.018,.982)),1-clamp(v,.015,.985)];}
  const portrait=(x,y)=>[clamp(x,X-193,X+193)/2098,1-clamp(y,5,744)/749];
  for(let i=0;i<N;i++){
    p.fromBufferAttribute(a.position,i);
    if(a.color)c.fromBufferAttribute(a.color,i);else c.set(0xffffff);
    let u=a.uv?.getX(i)||0,v=a.uv?.getY(i)||0,U=0,V=0,k=0,k2=0,f=0;
    if(h){
      p.applyMatrix4(m.matrixWorld);
      if(a.cameo){
        const b=a.cameo;
        if(u>=-.1){
          k=1;U=b.getX(i);V=b.getY(i);f=b.getZ(i);
          k2=f<0?3:2;
          if(f< -1.00001){k=3;k2=3;[u,U]=[U,u];[v,V]=[V,v];f=-1-f;}
          f=clamp(abs(f),0,1);
        }
      }else if(a.brocade){
        const t=a.brocade.getY(i),q=floor(t*.5);
        u=a.brocade.getX(i);v=t-q*2;
        if(q===1){v=1-clamp((v-.026)/.92,.005,.995);k=4;c.lerp(tmp.set(0xffffff),.77);}
        if(q===2){
          u=.5+(u-.5)/(.18+.11*v);
          f=.79*(1-smoothstep(abs(u-.5),.37,.5))*smoothstep(v,.12,.28);
          U=clamp(u,.003,.997);V=1-clamp((v-.127)/.83,.003,.997);k2=4;
        }
        if(q===3||q===4){
          k=3;
          if(q===3){
            U=abs(2*u-1);V=.21-.19*v;k2=4;f=.39*smoothstep(v,.13,.65);
            u=(270+74*cos(u*tau))/1536;v=1-(273+566*v)/1024;
          }else{u=(768-302*sin(u*tau))/1536;v=1-(956-94*v)/1024;}
          c.lerp(tmp.set(0xffffff),.74);
        }
      }else if(a.thread){
        if(m.name==='系玉'||m.name==='云绦'){
          const t=.5-.5*cos(tau*v);k=3;
          u=(954+58*sin(t*3.75)-38*t+108*(u-.5))/1536;v=1-(96+732*t)/1024;
          c.lerp(tmp.set(0xffffff),.27);
        }else{k=2;u=.303+.053*cos(tau*u)+.023*sin(8*v);v=.59-.22*v;c.set(.99,.99,.99);}
      }else k=1;
    }else if(hermit){
      const type=a.handwork.getX(i),y=447+3000*(1.584-p.y);
      if(type>8.5||type>7.5){
        k=7;[u,v]=panel(type>8.5?1:u>.52?0:1,type>8.5?u:u*2.05,1-v);
        c.multiply(tmp.setRGB(.082,.159,.178));
      }else if(type>6.5){
        const seam=p.x*33+1.3*sin(.006*y+3*p.x);
        const dart=y+32*sin(seam)+22*sin(3.7*seam)-19*(sin(2.1*seam-.0021*y)+.33*sin(6.2*seam-.005*y));
        const weight=(1-smoothstep(dart,1170,1554))*smoothstep(p.z,-.01,.061);
        if(weight>.47)k=6;
        else{
          [u,v]=panel(y>2400?1:0,.5+p.x*1.42,y>2400?(y-1920)/3180:.5-.48*cos(y*.006+p.x*3.3));
          k=7;c.multiply(tmp.setRGB(.063,.105,.128));
        }
      }else if(type>5.5){
        c.multiplyScalar(.79+.098*sin(tau*(u*92+v*29)));
      }else if(type>.5)k=6;
    }else if(face){
      const side=smoothstep(p.z,-.047,.011);
      [u,v]=portrait(X+lerp(-p.x*S*1000,-Math.sign(p.x)*78,side),Y+lerp((.129-p.y)*D*1000,24,side));
      k=5;p.set(-p.x*(maiden?.9:1.064),p.y+1.455,-p.z*(maiden?.94:1.01));
    }else if(cloth){
      const e=a.embroidery,kind=cloth.getZ(i),x=p.x,y=p.y,z=p.z;
      const part=cloth.getX(i),t=cloth.getY(i),ang=part*tau;
      const cut=lerp(.866,1,maiden?.14*smoothstep(y,1.43,1.55):1);
      p.x*=cut;
      const dir=e.getZ(i),b=e.getW(i),w=dir<0?a.sleeveLeft:a.sleeveRight;
      p.x+=b*(w.getX(0)-dir*.113*cut);p.y+=b*(w.getY(0)-1.18-dir*.022);p.z+=b*(w.getZ(0)-.216);
      c.multiply(tmp.set(0xffffff).lerp(dye,e.getX(i)));
      if(kind===1){
        [u,v]=panel(0,.5+1.8*x,.51+.48*cos(y*7+.8*sin(ang)));
        k=7;c.copy(dye).lerp(tmp.set(0xf2f0e8),maiden?.86:.11);
        if(z>.015&&y>1.26&&abs(x)<.12){k=5;
          [u,v]=portrait(X+x*1110,max(669-(y-1.318)*1280,462+850*abs(x)));c.set(0xffffff);
        }
        if(y>1.437){k=5;[u,v]=portrait(X+61,Y+53);c.setRGB(.72,.72,.72);}
      }else if(kind===2||kind===5){
        [u,v]=kind===2?panel(chapter,.96*part,.989-.965*t):panel(chapter,.5+.491*sin(ang),.981-.962*t);
        k=7;c.multiply(tmp.copy(dye).lerp(new T.Color(0xffffff),maiden?.83:.077));
      }else if(kind===3){
        k=5;[u,v]=portrait(X+111+79*part+8*sin(t*7),733-129*t);c.set(0xffffff);
      }else if(kind===4){
        k=3;u=(947+76*sin(t*3.63)+96*(part-.5))/1536;v=1-(107+703*t)/1024;
      }else if(kind===6||kind===9||e.getY(i)>.5){
        k=2;u=.32+.069*cos(ang)+.049*sin(4*t);v=.62-.224*t;c.set(0xffffff);
        if(id===1){k=0;c.set(0xb6c4d5);}
        if(kind===9&&z>.067){
          k=5;[u,v]=portrait(X+x*S*1000,max(114,min(Y+(1.584-y)*D*1000,Y-139+114*smoothstep(abs(x),.044,.083))));
        }
      }else if(kind===7){k=5;[u,v]=portrait(X+61,Y+53);c.set(0xffffff);}
      else if(kind===8){k=3;u=(768+301*sin(ang))/1536;v=1-(951-80*t)/1024;}
      else if(kind===10){
        if(id!==1)p.set(0,1.44,0);
        k=5;[u,v]=portrait(638+(part-.5)*(128-79*t),458+188*t);c.set(0xffffff);
      }
    }
    points.set([h?-p.x:p.x,h?p.z:-p.z,p.y],i*3);
    paint.set([u,v,U,V,c.r,c.g,c.b,f],i*8);
    materials.set([k,k2],i*2);
  }
  if(!points.every(Number.isFinite)||!paint.every(Number.isFinite))throw Error(key+' contains a non-finite value');
  const obj={key,name:m.name||'冠饰与手势',xyz:bytes(points),tri:bytes(Uint32Array.from(g.index.array)),
    paint:bytes(paint),kind:bytes(materials)};
  actor.meshes.push(obj);
}
for(const id of [3,0,1,2,4,5]){
  const actor={id,name:names[id],meshes:[]};data.actors.push(actor);
  if(id===5){
    const model=window.createSwordRider(T,{quality:2,wardrobe:true});
    for(let i=0;i<54;i++)model.ground(1/30,{speed:0,night:false,sit:0});
    model.root.updateMatrixWorld(true);
    let j=0;
    model.root.traverseVisible(o=>{
      if(!o.isMesh||o.name==='足下凝影')return;
      exportMesh(actor,o,'hero'+j,j++);
    });
  }else{
    const mirror=window.createImmortalMirror(T);mirror.select(id);mirror.root.visible=true;
    mirror.root.traverseVisible(o=>{
      if(!o.isMesh)return;
      const a=o.geometry.attributes,tag=a.chart?'coat':a.portrait?'face':a.handwork?'sage':'tool';
      exportMesh(actor,o,tag+id);
    });
  }
}
fs.writeFileSync(out,JSON.stringify(data));
console.log('Exported',data.actors.map(q=>[q.name,q.meshes.length]),fs.statSync(out).size);
