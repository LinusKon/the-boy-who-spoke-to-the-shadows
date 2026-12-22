import * as T from 'three';
import {Batch,point,random,tau} from './mesh.js';
import {waterY} from './terrain.js';
import {litter} from './understory.js';
import {ropes} from './rope.js';
import {troughFooting} from './trough.js';

const rails=[
  [[108,36],[108,29],[143,31],[143,36],[140,38]],[[143,40],[143,46],[133,46]],[[117,46],[108,45],[108,40],[111,38]],
  [[75,110],[75,104],[86,103]],[[92,103],[113,103],[113,110]],[[75,113],[75,130],[86,132]],[[93,133],[107,133]],
  [[136,76],[140,76],[185,73]],[[191,72],[213,71],[204,117]],[[165,47],[155,48],[155,59],[162,61]],
  [[179,60],[185,56],[184,43],[176,43]],[[196,46],[197,38],[217,35],[219,40]]
];

function boundary(space,x,z,X,Z,y,Y,w=.064,opaque=false) {
  const n=Math.max(1,Math.ceil(Math.min(Math.abs(X-x),Math.abs(Z-z))/.24));
  for(let i=0;i<n;i++) {
    const a=x+(X-x)*i/n,b=z+(Z-z)*i/n,c=x+(X-x)*(i+1)/n,d=z+(Z-z)*(i+1)/n;
    space.block(Math.min(a,c)-w,y,Math.min(b,d)-w,Math.max(a,c)+w,Y,Math.max(b,d)+w,{opaque});
  }
}

// A chimney, crossed guards, bent bail, cap and reservoir. The wick remains emissive
// at a distance; nearby point lights are pooled and managed by the game's sky rig.
function lamps(group,space,iron) {
  const mantle=new Batch(),glass=new Batch();
  for(const [x,y,z,power] of [[50.4,1.155,82.2,3.6],[46.72,.77,89.78,2.7],[141.02,6.375,134.03,2.8]]) {
    const p=(h,u=0,v=0)=>point(x+u,y+h,z+v);
    const turn=(b,tint,list)=>b.twig(list.map(([h])=>p(h)),list.map(([,rad])=>rad),16,tint,0,.57);
    turn(iron,0x7f6346,[[0,.09],[.013,.095],[.026,.078],[.066,.07],[.074,.053],[.082,.06],[.089,.001]]);
    turn(iron,0x6a5044,[[.245,.001],[.247,.082],[.257,.083],[.27,.039],[.294,.041],[.301,.068],[.316,.049],[.329,.001]]);
    turn(glass,0xffbb6e,[[.08,.049],[.112,.066],[.142,.068],[.204,.054],[.248,.051]]);
    turn(mantle,0xffb759,[[.089,.021],[.112,.035],[.128,.032],[.161,.018],[.197,.001]]);
    for(const sign of [1,-1]) {
      iron.twig([p(.022,sign*.072),p(.084,sign*.094),p(.25,sign*.094),p(.282,sign*.07),p(.286,sign*.032)],
        [.014,.013,.013,.012,.01],7,0x876948);
      for(const dir of [-1,1]) iron.twig([p(.09,sign*.047,dir*.041),p(.16,0,dir*.071),p(.245,-sign*.045,dir*.032)],
        [.003,.003,.003],4,0x564636);
    }
    const bail=[];
    for(let i=0;i<=14;i++)bail.push(p(.25+.174*Math.sin(i*Math.PI/14),.105*Math.cos(i*Math.PI/14),.053*Math.sin(i*Math.PI/14)));
    iron.twig(bail,bail.map(()=>.004),5,0x564636);
    space.lights.push({x,y:y+.152,z,color:0xffae58,power,range:5.7,always:true});
  }
  mantle.add(group,new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(6,4,2)}),false);
  glass.add(group,new T.MeshStandardMaterial({vertexColors:true,roughness:.13,transparent:true,opacity:.36,
    emissive:0xff7218,emissiveIntensity:1.84,depthWrite:false}),false);
}

// Keep the stock's cross section as well as its grain UV. Signed distances
// across and along each face let chips, damp ends and seams follow the cut,
// even on a raked brace. A negative width marks a cross-cut face.
export class Timber extends Batch {
  cut=[];
  grain=random(380419);
  axis=point(); side=point(); top=point(); local=point();
  stock(a,b,w,h) {
    this.axis.subVectors(b,a);
    this.half=this.axis.length()*.5;
    this.axis.normalize();
    this.side.set(0,1,0);
    if(Math.abs(this.axis.y)>=.97)this.side.set(1,0,0);
    this.side.crossVectors(this.axis,this.side).normalize();
    this.top.crossVectors(this.side,this.axis);
    this.origin=a;
    this.w=w*.5;this.h=h*.5;
    this.u=this.grain();this.v=this.grain();
  }
  beam(a,b,w,h=w,tint,shade,bevel=Math.min(.004,w*.065,h*.065)) {
    this.stock(a,b,w,h);
    super.beam(a,b,w,h,tint,shade,bevel);
    this.origin=null;
  }
  // Hand-split stock: one run of grain, bowed and worn unevenly along its
  // length, with the two weather edges rounded off. `tone` follows t=0..1.
  rail(a,b,w,h,tint,tone,r) {
    this.stock(a,b,w,h);
    const rings=5,bow=r(-.017,.017),sag=r(-.019,.006),phase=r(0,tau),turn=r(-.05,.05);
    const section=[[-1,-1],[1,-1],[1,.72],[.8,1],[-.8,1],[-1,.72]];
    const p=point(),n=point();
    const corner=([x,y],t,i)=>{
      const wear=1+.055*Math.sin(5.3*t+phase+i*1.7)+.035*Math.sin(13*t+2.1*i+phase);
      const s=Math.sin(Math.PI*t),twist=turn*(t-.5);
      return p.lerpVectors(a,b,t).addScaledVector(this.side,x*w*.5*wear+bow*s-twist*y*h)
        .addScaledVector(this.top,y*h*.5*wear+sag*s+twist*x*w);
    };
    for(let i=0;i<6;i++){
      const j=(i+1)%6,u=section[i],v=section[j],start=this.pos.length/3;
      n.copy(this.side).multiplyScalar((v[1]-u[1])*h).addScaledVector(this.top,(u[0]-v[0])*w).normalize();
      const face=(i===0?.55:i===3?1.06:i===2||i===4?1.13:.86);
      for(let k=0;k<rings;k++){
        const t=k/(rings-1);
        this.vertex(corner(u,t,i),n,0,0,tint,face*tone(t));
        this.vertex(corner(v,t,j),n,0,0,tint,face*tone(t));
        if(k){const m=start+2*k;this.quad(m-1,m-2,m,m+1);}
      }
    }
    for(const t of [0,1]){
      const start=this.pos.length/3;
      n.copy(this.axis).multiplyScalar(t?1:-1);
      section.forEach((q,i)=>this.vertex(corner(q,t,i),n,0,0,tint,.8*tone(t)));
      for(let i=1;i<5;i++)t?this.index.push(start,start+i+1,start+i):this.index.push(start,start+i,start+i+1);
    }
    this.origin=null;
  }
  vertex(p,n,u,v,tint,k) {
    if(this.origin){
      const d=this.local.subVectors(p,this.origin);
      const x=d.dot(this.side),y=d.dot(this.top),z=d.dot(this.axis)-this.half;
      if(Math.abs(n.dot(this.axis))>.99) {
        this.cut.push(x,y,-this.w,this.h);
        u=x/.67;v=y/.67;
      }else{
        const broad=Math.abs(n.dot(this.top))>.6;
        this.cut.push(broad?x:y,z,broad?this.w:this.h,this.half);
        u=(broad?x*Math.sign(n.dot(this.top)):-y*Math.sign(n.dot(this.side)))/.67;
        v=z/1.46;
      }
      // Turn half the boards round: one scan has only so many scars.
      u=(this.v>.5?-u:u)+this.u;v=(this.u>.5?-v:v)+this.v;
    }else this.cut.push(0,0,1,1);
    super.vertex(p,n,u,v,tint,k);
  }
  geometry(){
    const g=super.geometry();
    // Sub-millimetre precision on either side of a board centre, ±16 m.
    g.setAttribute('cut',new T.BufferAttribute(Int16Array.from(this.cut,d=>Math.round(d*2048)),4));
    return g;
  }
}

function sawn(mat) {
  const material=mat.wood.clone();
  material.onBeforeCompile=shader=>{
    shader.uniforms.tideTime=mat.weather.time;
    shader.uniforms.tideNight=mat.weather.night;
    shader.vertexShader='attribute vec4 cut; varying vec4 stock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      stock=cut/2048.;
    `);
    shader.fragmentShader='uniform float tideTime,tideNight; varying vec4 stock;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        vec3 sampleWood=texture2D(normalMap,vNormalMapUv).rgb;
        vec3 woodPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 faceDir=(vec4(normal,0.)*viewMatrix).xyz;
        vec2 fibre=sampleWood.rg*2.-.976;
        float stain=texture2D(normalMap,vNormalMapUv*vec2(.37,.61)+.21).b;
        float pore=sampleWood.b;
        vec2 border=abs(stock.zw)-abs(stock.xy);
        float rim=1.-smoothstep(.0,.009+abs(fibre.y)*.05,min(border.x,border.y));
        float end=1.-smoothstep(.0,.08+.19*abs(fibre.x),border.y);
        float pixelSpan=length(fwidth(stock.xy));
        if(stock.z<0.){
          float ring=length(stock.xy+.28*stock.zw)*640.+fibre.x*1.8;
          float lines=cos(ring)*(1.-smoothstep(.002,.009,pixelSpan));
          diffuseColor.rgb*=vec3(.93,.87,.77)*(1.+.22*lines);
          fibre*=.71;
          end=.44;
        }
        float wicking=woodPos.y-(${waterY})+(pore+stain-1.32)*.64;
        float tide=1.-smoothstep(.035,.47,wicking);
        float film=1.-smoothstep(.622,.707,pore*.58+stain*.42+.044*sin(dot(woodPos.xz,vec2(1.2,1.47)))
          +.022*sin(dot(woodPos.zx,vec2(4.6,7.86)))+.047*rim);
        float soaked=max(tide,film*(1.-smoothstep(.38,2.28,woodPos.y))*(.42+.58*max(0.,faceDir.y)));
        // Both shoes are dry. Five bare, wet prints lead back up the pier.
        // Darken the fibres and change their gloss, leaving the gaps between
        // the uneven planks empty. At eye height the toes need an AA edge.
        if(woodPos.z>89.7&&woodPos.z<91.32&&woodPos.x>49.4&&woodPos.x<50.45
            &&woodPos.y<.235&&faceDir.y>.7){
          float i=clamp(floor((91.16-woodPos.z)/.313+.5),0.,4.);
          float side=mod(i,2.)*2.-1.;
          vec2 d=woodPos.xz-vec2(50.30+.067*side-i*.156,91.16-i*.313);
          vec2 forward=normalize(vec2(-.493+side*.144,-1.));
          vec2 p=vec2(side*dot(d,vec2(-forward.y,forward.x)),dot(d,forward));
          float heel=length((p+vec2(.002,.065))*vec2(1.,.84))-.027;
          float ball=length((p-vec2(0.,.038))*vec2(1.,1.52))-.038;
          float arch=length((p-vec2(.016,-.008))*vec2(1.,.34))-.0185;
          float edge=min(heel,min(arch,ball));
          for(int j=0;j<5;j++){
            float k=float(j);
            vec2 toe=vec2(-.0215+k*(.019-.00125*k),.083-.0018*k*k);
            edge=min(edge,length(p-toe)-(j==0?.0115:.0076-.00067*k));
          }
          float aa=.001+.53*pixelSpan;
          float print=(1.-smoothstep(-aa,aa,edge+.008*(pore-.61)))*(1.-.085*i);
          soaked=mix(soaked,1.,print);
          diffuseColor.rgb*=1.-.61*print;
        }
        vec3 salt=mix(vec3(.93,.97,.99),vec3(1.21,1.36,1.51),smoothstep(.53,.71,stain));
        diffuseColor.rgb*=salt*(.59+.69*pore)*(1.-.31*end+.24*rim);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.47,.52,.55),soaked);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.77,.42),tide*smoothstep(-.075,.08,wicking));
        roughnessFactor=mix(.42+.32*pore,.061+.075*stain,soaked);
        normal=normalize(tbn*vec3(fibre*(1.32-soaked*1.15),.91));
      `)
      .replace('#include <opaque_fragment>',`
        // Cool sky return on damp, upward-facing wood in the unlit stretches.
        outgoingLight+=diffuseColor.rgb*vec3(.018,.033,.052)*tideNight*max(0.,faceDir.y)*(.5+soaked);
        // The water carries a cool, shifting bounce up between the joists.
        if(woodPos.x<62. && woodPos.y<.2){
          float crest=sin(9.*woodPos.x+4.*woodPos.z+.88*tideTime)+sin(14.*woodPos.z-1.4*tideTime);
          float bounce=(1.-max(0.,faceDir.y))*(.66+.34*smoothstep(.35,1.68,crest));
          outgoingLight+=diffuseColor.rgb*bounce*mix(vec3(.29,.37,.39),vec3(.024,.048,.068),tideNight);
        }
        #include <opaque_fragment>
      `);
  };
  return material;
}

export function carpentry(group,space,field,mat) {
  const r=random(59241),wood=new Timber(),oak=new Timber(),fence=new Timber(),hardware=new Batch();
  mat.sawn=sawn(mat);
  const scatter=random(2736),iron=new Batch(),split=random(88117);
  // Never painted: silvered by the sun, dark and green where it meets the soil.
  const post=k=>t=>1.9*k*(.42+.58*Math.min(1,t*2.6));
  // Each span follows the local grade; posts and rails remain a single batch.
  for(const chain of rails) {
    for(let k=1;k<chain.length;k++) {
      const [x,z]=chain[k-1],[X,Z]=chain[k];
      const n=Math.ceil(Math.hypot(x-X,z-Z)/2.89);
      let prev;
      for(let i=0;i<=n;i++) {
        const a=x+(X-x)*i/n,b=z+(Z-z)*i/n,y=field.height(a,b);
        const p=point(a,y,b),q=point(a+r(-.07,.07),y+r(1.18,1.36),b+r(-.06,.06));
        if(i||k===1) {
          fence.rail(point(a,y-.12,b),q,.144,.151,0xe9ebe6,post(r(.67,1.03)),split);field.shade(a,b,.78,.72);
        }
        if(prev) {
          for(const h of [.39,.78,1.1]) {
            if(h>.9&&r()<.045) continue;
            const t=point(0,h,0);
            const k=1.86*r(.63,1.02);
            fence.rail(prev.clone().add(t),p.clone().add(t),.055,.115,0xeceae6,()=>k,split);
          }
          boundary(space,prev.x,prev.z,a,b,Math.min(prev.y,y)-.09,Math.max(prev.y,y)+1.14);
        }
        prev=p;
      }
    }
  }
  troughFooting(space,field);
  fence.add(group,mat.sawn);

  // The shanks are buried. A six-triangle crown gives a glancing highlight
  // without spending more geometry on every nail than on its plank.
  const u=point(),v=point(),p=point(),n=point(),up=point(0,1,0);
  function crown(origin,axis,rise,r,tint){
    const first=iron.pos.length/3;
    iron.vertex(p.copy(origin).addScaledVector(axis,rise),axis,.67,.5,tint,1.32);
    u.set(1,0,0);
    if(Math.abs(axis.x)>.5)u.set(0,0,1);
    v.crossVectors(axis,u);
    for(let i=0;i<6;i++){
      const c=Math.cos(i*tau/6),s=Math.sin(i*tau/6);
      p.copy(origin).addScaledVector(u,c*r).addScaledVector(v,s*r);
      n.copy(axis).addScaledVector(u,c*.67).addScaledVector(v,s*.67).normalize();
      iron.vertex(p,n,.67+c*.028,.5+s*.028,tint);
      iron.index.push(first,first+i+1,first+(i+1)%6+1);
    }
  }
  function deck(batch,x,z,X,Z,y,alongX) {
    const len=alongX?X-x:Z-z,n=Math.round(len/.205),step=len/n;
    const anchor=(d,c,h)=>alongX?point(x+d,h,c):point(c,h,z+d);
    const lo=alongX?z:x,hi=alongX?Z:X;
    for(let i=0;i<n;i++) {
      const t=(i+.5)*step,h=y-.044+r(-.004,.004);
      batch.beam(anchor(t,lo-r(0,.035),h),anchor(t,hi+r(0,.035),h),step-r(.004,.013),.088,i===7||i===13?0xfde2bb:0xcdb89e,r(.68,1.18),r(.003,.008));
      for(const c of [lo+.24,hi-.24]) {
        const u=t+scatter(-.027,.027),s=scatter(.007,.011);
        crown(anchor(u,c,h+.0442),up,.0029,s,0x765139);
        if(scatter()<.26) {
          const chip=anchor(u,c+scatter(-.13,.13),h+.051);
          litter(hardware,chip,scatter(0,tau),scatter(.054,.14),scatter()<.5?0xfbb26e:0xd4bf79);
        }
      }
    }
    for(const c of [lo+.18,hi-.18])batch.beam(anchor(0,c,y-.19),anchor(len,c,y-.19),.16,.205,0x96806b);
    space.floor(x,z,X,Z,y);
    if(y<1)space.block(x,waterY,z,X,-.01,Z,{opaque:false});
  }
  // Rusted washers with a hexagonal head in the same batch as the lantern.
  const rust=random(73519);
  function bolt(x,y,z,dx,dz) {
    const axis=point(dx,0,dz),foot=point(x,y,z).addScaledVector(axis,.0006);
    crown(foot,axis,.003,.023,0x9a5833);
    crown(foot.addScaledVector(axis,.0016),axis,.009,.013,0xbe9e72);
  }
  function guards(batch,lines,y,postBase) {
    const posts=new Map();
    for(const [x,z,X,Z,top=.88] of lines){
      const n=Math.ceil(Math.hypot(X-x,Z-z)/2.42);
      const dx=Math.sign(X-x),dz=Math.sign(Z-z);
      for(let i=0;i<=n;i++) {
        const a=x+(X-x)*i/n,b=z+(Z-z)*i/n,key=`${a},${b}`;
        const prior=posts.get(key);
        if(!prior||prior.top<top)posts.set(key,{a,b,top});
        for(const h of [top*.48,top]){
          if(i){
            const start=point(a-(X-x)/n+dx*.053,y+h,b-(Z-z)/n+dz*.053);
            const end=point(a-dx*.053,y+h,b-dz*.053);
            batch.beam(start,end,.093,.078,0xd7bda0,rust(.76,1.19),.005);
          }
          bolt(a+dz*.0635,y+h+rust(-.011,.011),b-dx*.0635,dz,-dx);
        }
      }
      boundary(space,x,z,X,Z,y,y+top);
    }
    for(const {a,b,top} of posts.values()){
      batch.beam(point(a,postBase,b),point(a,y+top+.055,b),.127,.127,0xd3bba4,rust(.81,1.12));
      if(postBase<-.8) {
        batch.beam(point(a,postBase-.07,b),point(a,waterY+.095,b),.138,.138,0x655648);
        field.shade(a,b,.86,.8);
      }
    }
  }
  const pier=.22;
  deck(wood,48,79.8,62,82.2,pier,true);
  deck(wood,48,82.2,50.4,89.6,pier,false);
  deck(wood,46.5,89.6,52,91.6,pier,true);
  guards(wood,[[48,89,48,79.8],[48,79.8,61.75,79.8],[50.4,87.39,50.4,82.2],[50.4,82.2,61.75,82.2]],pier,-1.61);
  for(const x of [46.72,51.78])for(const z of [89.78,91.33])wood.beam(point(x,-1.68,z),point(x,.77,z),.214,.224,0xbda98d);
  // Knee braces lap the joists at the landing. Leave the reed sightline open.
  for(const x of [46.72,51.78])for(const z of [89.78,91.33]){
    const along=x<49?1:-1,side=z<90?-1:1;
    wood.beam(point(x,-.47,z+.11*side),point(x+.74*along,.064,z+.11*side),.09,.12,0xb59770);
    bolt(x,-.44,z+.155*side,0,side);
  }
  // Swim steps lead into the wading shelf. A submerged last step stays within stepHeight.
  for(let i=0;i<8;i++) {
    const z=91.6+i*.34,h=pier-.193*(i+1);
    wood.beam(point(48.46,h-.042,z+.17),point(49.98,h-.042,z+.17),.336,.085,i>3?0x72695c:0xd1b495);
    space.floor(48.46,z,49.98,z+.34,h,i>3?'water':'wood');
  }
  for(const x of [48.58,49.86])wood.beam(point(x,.026,91.4),point(x,-1.52,94.4),.12,.165,0x685a49);
  function crate(batch,x,y,z) {
    for(let i=0;i<4;i++) {
      const Y=y+.096+i*.155;
      for(const a of [-1,1]) {
        batch.beam(point(x-.39,Y,z+a*.312),point(x+.39,Y,z+a*.312),.052,.147,0xffce94);
        batch.beam(point(x+.36*a,Y,z-.29),point(x+.36*a,Y,z+.29),.052,.147,0xdabe90);
      }
    }
    for(let i=0;i<4;i++){
      const Z=z-.252+i*.168;
      batch.beam(point(x-.405,y+.674,Z),point(x+.405,y+.674,Z),.164,.055,0xf2d7b3,rust(.88,1.11));
      for(const a of [-1,1]){
        const X=x+a*.355,D=Z+rust(-.026,.026);
        crown(point(X,y+.7018,D),up,.003,.009,0xb87447);
      }
    }
    for(const a of [-1,1])for(const b of [-1,1]){
      batch.beam(point(x+.27*a,y,z+b*.359),point(x+.27*a,y+.65,z+b*.359),.052,.086,0xddc59d);
      for(const h of [.093,.553])bolt(x+.27*a,y+h,z+b*.385,0,b);
    }
    for(const side of [-1,1]){
      const X=x+side*.403;
      for(const Z of [z-.235,z+.235]){
        batch.beam(point(X,y+.008,Z),point(X,y+.647,Z),.066,.041,0xbfa07f);
        for(const h of [.093,.553])bolt(X+side*.0205,y+h,Z,side,0);
      }
    }
    space.block(x-.39,y,z-.35,x+.39,y+.696,z+.35);
  }
  crate(wood,47.32,pier,90.62);
  space.tapes.push({id:'jetty',x:47.35,y:.923,z:90.57,yaw:.42});
  space.loot.push({kind:'cord',x:47.06,y:.923,z:90.77,yaw:.1},{kind:'can',x:51.38,y:.23,z:90.77,yaw:1.72});
  // A line, a long split cane rod, and several loose turns round the west bollard.
  wood.twig([point(51.24,.28,89.91),point(51.75,.83,91.44),point(52.37,1.27,93.32)],[.029,.019,.006],7,0xeabf75);
  hardware.twig([point(52.37,1.27,93.32),point(52.39,.01,93.34),point(52.4,-.7,93.42)],[.002,.002,.002],3,0xc2b59a);
  for(let j=0;j<5;j++) {
    const loop=[];
    for(let i=0;i<=24;i++)loop.push(point(46.72+.17*Math.cos(i*tau/24),.37+j*.03+i*.00135,91.33+.17*Math.sin(i*tau/24)));
    wood.twig(loop,loop.map(()=>.017),5,0xd2bc98);
  }
  // A weathered whipping on the post at the turn; the last strand has
  // slipped down the side and frayed.
  const tie=[];
  for(let i=0;i<=40;i++){
    const a=i*tau/8,d=.074/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)));
    tie.push(point(48+d*Math.cos(a),.89+i*.00255,89+d*Math.sin(a)));
  }
  tie.push(point(48.08,.99,89.07),point(48.06,.939,89.091),point(48.066,.88,89.077),point(48.053,.764,89.093));
  wood.twig(tie,tie.map(()=>.011),6,0xc9a574);
  for(let i=0;i<5;i++)wood.twig([tie.at(-1),point(48.05+rust(-.018,.018),rust(.695,.735),89.09+rust(-.012,.024))],
    [.004,.0005],3,0xe3c08e);
  space.rattles.push({x:52.63,y:pier,z:81.38,radius:.6,kind:'board'});
  wood.add(group,mat.sawn);

  // Open north-west lookout. The rough low curb on the viewing side does not cut across a child's eye line.
  deck(oak,141,134,145.2,140,6,false);
  guards(oak,[[141,134,145.2,134,.32],[141,134,141,137.4,.83],[141,139.22,141,140,.82],
    [141,140,142.15,140,.87],[143.87,140,145.2,140,.87],[145.2,140,145.2,134,.94]],6,5.61);
  for(const x of [141.14,145.05]) {
    for(const z of [134.16,139.83])oak.beam(point(x,5.6,z),point(x,8.72-(x-141)*.086,z),.157,.157,0xbba58a);
    oak.beam(point(x,8.63-(x-141)*.086,133.79),point(x,8.63-(x-141)*.086,140.32),.18,.22,0xc5ac93);
  }
  for(let i=0;i<26;i++) {
    const z=133.74+i*.264;
    oak.beam(point(140.63,8.81,z),point(145.61,8.38,z),.255,.074,0xac9c89,r(.63,1.14));
    if(i%6===0)oak.beam(point(140.79,8.64,z),point(145.5,8.21,z),.145,.19,0x9b876d);
  }
  // Looking up from the rope and the woodpile: long joists run across
  // the floorboards; two bearers transfer their load to the tree knees.
  for(const z of [134.35,139.61]) {
    oak.beam(point(140.93,5.564,z),point(145.33,5.564,z),.22,.293,0xbca184);
    oak.beam(point(146.4,2.62,137.44),point(141.11,5.491,z),.28,.3,0x907a65);
    oak.beam(point(146.4,3.672,137.44),point(144.99,5.527,z),.211,.23,0xb09980);
    const end=z<137?-1:1;
    for(const x of [141.18,145.02]){
      bolt(x,5.514,z+end*.11,0,end);bolt(x,5.624,z+end*.11,0,end);
    }
  }
  for(let i=1;i<=6;i++){
    const x=141.18+i*.5485;
    oak.beam(point(x,5.81,134.013),point(x,5.81,139.973),.078,.205,i===3?0xcdb18c:0xac9579);
    const z=137+(i%2)*.125;
    oak.beam(point(x-.5485,5.816,z),point(x,5.816,z),.061,.189,0xa28971);
  }
  oak.beam(point(144.47,5.816,137.125),point(145.02,5.816,137.125),.061,.189,0xa28971);
  for(const x of [142.52,143.48])oak.beam(point(x,-.1,140.68),point(x,6.2,140),.09,.095,0xf1d4af);
  for(let i=1;i<=18;i++) {
    const y=i/3,z=140.68-y*.114;
    oak.beam(point(142.47,y,z),point(143.53,y,z),.108,.059,0xf3d4a8);
  }
  boundary(space,142.52,140.42,143.48,140.42,0,5.86,.16);
  for(const x of [142.53,143.47])for(let i=1;i<=18;i++)bolt(x,i/3,140.734-i*.038,0,1);
  // Short knee braces leave the centre clear even when standing on the
  // ladder landing. Through-bolts belong to the same weathered hardware.
  for(const x of [141.14,145.05])for(const z of [134.16,139.83]){
    const h=8.61-(x-141)*.086,dir=z<137?1:-1,s=x<143?1:-1;
    oak.beam(point(x,h-.685,z),point(x,h,z+dir*.83),.105,.14,0xb8966e);
    bolt(x+s*.079,h-.621,z+dir*.025,s,0);
    bolt(x+s*.09,h-.047,z+dir*.757,s,0);
  }
  space.links.push({id:'oak.ladder',name:'Ladder',a:{x:143,y:field.height(143,141.24),z:141.24},b:{x:143,y:6,z:139.42}},
    {id:'oak.rope',name:'Knotted rope',a:{x:140.22,y:field.height(140.22,138.35),z:138.35},b:{x:141.52,y:6,z:138.35}});
  crate(oak,144.57,6,135.32);
  space.tapes.push({id:'oak',x:144.43,y:6.704,z:135.36,yaw:-1.72});
  space.loot.push({kind:'flash',x:144.75,y:6.704,z:135.23,yaw:1.7});
  oak.add(group,mat.sawn);hardware.add(group,mat.bark,false);
  lamps(group,space,iron);
  iron.add(group,new T.MeshStandardMaterial({color:new T.Color(1.8,1.8,1.8),metalness:.58,roughness:.44,vertexColors:true,map:mat.bark.map}),false);
  const swing=new Timber();
  swing.beam(point(-.62,-8.53,0),point(.62,-8.53,0),.42,.078,0xffcd97,1.08,.012);
  // Three grooves showing raw wood where something has caught the front.
  for(let i=0;i<3;i++){
    const x=.228-i*.07,z=.028-i*.005;
    for(const s of [0,1]){
      const u=x+.003*s;
      swing.twig([point(u,-8.49,z),point(u-.037,-8.489,-.116),point(u-.053,-8.49,-.198),
        point(u-.054,-8.501,-.211),point(u-.066,-8.523,-.211)],
        [.0007,.002,.003,.0027,.0003],3,s?0xffdeaa:0x4e2319);
    }
  }
  const seat=swing.add(group,mat.sawn);seat.position.set(135,9.02,133);
  ropes(group,seat);
  space.swingSeat=seat;
  let impulse=0;
  space.rattles.push({x:135,y:.48,z:133,radius:1.05,kind:'swing',shake(){impulse=.155}});
  return (dt,view)=>{
    impulse*=Math.exp(-dt*.61);
    seat.rotation.x=Math.sin(view.time*1.08)*(.036+impulse)+.011*Math.sin(view.time*.67);
  };
}
