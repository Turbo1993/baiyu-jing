// Bake two optical profiles at build time. Each sample integrates extinction and sunward density
// through 3D value noise. RG = incident light and variation, A = integrated cloud coverage.
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path');
let seed=4815;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const table=Float32Array.from({length:64*64*64},rnd),mix=(a,b,x)=>a+(b-a)*x;
function sample(i,j,k){return table[(i&63)+((j&63)<<6)+((k&63)<<12)];}
function n(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  x-=i;y-=j;z-=k;
  x*=x*(3-2*x);y*=y*(3-2*y);z*=z*(3-2*z);
  return mix(mix(mix(sample(i,j,k),sample(i+1,j,k),x),mix(sample(i,j+1,k),sample(i+1,j+1,k),x),y),
             mix(mix(sample(i,j,k+1),sample(i+1,j,k+1),x),mix(sample(i,j+1,k+1),sample(i+1,j+1,k+1),x),y),z);
}
const clamp=x=>Math.min(1,Math.max(0,x));
const width=512,h=256,height=2*h,raw=Buffer.alloc(height*(4*width+1));
for(let c=0;c<2;c++){
  const lobes=[[-.69,-.06,.14,.09],[-.48,.01,.21,-.02],[-.20,.04,.265,.07],[.13,.09,.26,-.1],[.46,-.03,.24,.02],[.66,-.06,.125,-.08],[-.11,-.108,.24,-.06],[.21,-.15,.15,.12]];
  if(c)lobes.forEach(p=>{p[1]+=rnd()*.17-.085;p[2]*=rnd()*.45+.72;p[3]+=rnd()*.18-.09});
  function field(x,y,z){
    let d=-1;
    for(let b=0;b<lobes.length;b++){
      const f=lobes[b],i=x-f[0],j=y-f[1],k=z-f[3],r=f[2];
      d=Math.max(d,(r*r-i*i-j*j-k*k)/r*.5);
    }
    if(d<-.19)return 0;
    let u=4.2*x+27+c*16,v=y*4.2+21,w=z*4.2+33;
    let f=(n(u,v,w)-.5)*.29+(n(v*2.13,w*2.13,u*2.13)-.5)*.159+(n(u*4.3,v*4.3,w*4.3)-.5)*.078+(n(w*8.56,u*8.56,v*8.56)-.5)*.039+(n(u*18,v*18,w*18)-.5)*.021;
    return clamp((d+f+.024)*11);
  }
  for(let iy=0;iy<h;iy++)for(let ix=0;ix<width;ix++){
    const x=(ix+.5)/h-1,y=.5-(iy+.5)/h,offset=(iy+c*h)*(width*4+1)+1+ix*4;
    let light=0,a=0;
    for(let z=.55;z>-.55&&a<.998;z-=.018){
      const f=field(x,y,z);
      if(f<.002)continue;
      const shadow=field(x-.029,y+.048,z-.012)*.54+field(x-.072,y+.13,z-.03)*.97+field(x-.148,y+.25,z-.065)*1.32;
      const q=(1-a)*(1-Math.exp(-f*.34));
      light+=q*(.18+.21*(y+.32)+.76*Math.exp(-shadow*1.25));
      a+=q;
    }
    const b=clamp(light/(a+.00001));
    raw[offset]=raw[offset+1]=raw[offset+2]=Math.round(b*255);
    raw[offset+3]=Math.round(255*a*clamp((1-Math.abs(x))*7)*clamp((.5-Math.abs(y))*8));
  }
}
const u32=i=>{const b=Buffer.alloc(4);b.writeUInt32BE(i>>>0);return b;};
function chunk(tag,data){
  const src=Buffer.concat([Buffer.from(tag),data]);let sum=0xffffffff;
  for(const k of src){sum^=k;for(let i=0;i<8;i++)sum=sum&1?(sum>>>1)^0xedb88320:sum>>>1;}
  return Buffer.concat([u32(data.length),src,u32(sum^0xffffffff)]);
}
const file=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u32(width),u32(height),Buffer.from([8,6,0,0,0])])),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
fs.writeFileSync(path.resolve(__dirname,'../dist/art/clouds.png'),file);
console.log(file.length);
