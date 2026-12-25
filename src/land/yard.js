import * as T from 'three';
import {Batch,point,random,tau} from './mesh.js';
import {Timber} from './carpentry.js';
import {crumple,drift} from '../interior/form.js';
import {hemp} from '../interior/sweep.js';
import {smooth} from '../rules.js';

const {sin,cos,abs}=Math;
const up=point(0,1,0);

function cord(batch,path,r,tint,sides=5) {
  batch.twig(path,path.map(()=>r),sides,tint,0,.46);
}
// Real rope: the lay is measured in circumferences, whatever the thickness.
function laid(batch,path,r,tint,sides=6) {
  batch.twig(path,path.map(()=>r),sides,tint,0,tau*r);
}
function loop(batch,x,y,z,w,d,r,tint,draw=cord) {
  const path=[];
  for(let i=0;i<=36;i++)path.push(point(x+w*cos(i*tau/36),y,z+d*sin(i*tau/36)));
  draw(batch,path,r,tint);
}
// Split oak, flat side out. Its two edges stay visible from inside a trap.
function lath(batch,a,b,out,w,t,tint,shade=1) {
  const along=point().subVectors(b,a).normalize(),side=point().crossVectors(out,along).normalize(),p=point(),n=point();
  const len=a.distanceTo(b),shift=(a.x*3.1+a.y*7.7+a.z*1.3)%1;
  for(const [u,v,U,V,light] of [[-1,1,1,1,1],[1,1,1,-1,.7],[1,-1,-1,-1,.55],[-1,-1,-1,1,.7]]) {
    n.set(0,0,0).addScaledVector(out,u===-U?v:0).addScaledVector(side,u===U?u:0);
    const k=batch.pos.length/3;
    for(const e of [a,b])for(const [q,r] of [[u,v],[U,V]]) {
      p.copy(e).addScaledVector(side,q*w*.5).addScaledVector(out,r*t*.5);
      batch.vertex(p,n,shift+(q*w+r*t)*.7,e===a?shift:shift+len/.93,tint,light*shade);
    }
    batch.quad(k,k+1,k+3,k+2);
  }
}

// A willow hamper: staves, alternately over/under weavers, a bound rim and two handles.
function hamper(batch,linen,x,y,z,color) {
  const hoop=(a,v,r=0)=>point(x+(.305+.066*v+r)*cos(a),y+.44*v,z+(.216+.062*v+r)*sin(a));
  for(let i=0;i<24;i++)cord(batch,[hoop(i*tau/24,0),hoop(i*tau/24,1)],.013,0xceb185);
  for(let j=0;j<16;j++) {
    const row=[];
    for(let i=0;i<=48;i++)row.push(hoop(i*tau/48,(j+.5)/16,.013*cos((i*.5+j)*Math.PI)));
    cord(batch,row,.014,j%3?0xf4c78a:0xd5a976);
  }
  loop(batch,x,y+.44,z,.376,.289,.026,0xebb97e);
  loop(batch,x,y+.015,z,.308,.224,.024,0xb28359);
  for(let i=-3;i<=3;i++)batch.beam(point(x-.28,y+.054,z+i*.053),point(x+.28,y+.054,z+i*.053),.051,.034,0xb48757);
  for(const sign of [-1,1]) {
    const handle=[];
    for(let i=0;i<=10;i++)handle.push(point(x+.342*sign,y+.4+sin(i*Math.PI/10)*.154,z+.108*cos(i*Math.PI/10)));
    cord(batch,handle,.019,0xf4d19e);
  }
  // Two armfuls straight off the line, pushed down with both hands. The upper
  // one has slipped over the near rim and hangs by its own weight.
  bundle(linen,x-.05,y+.4,z-.07,color===0xddd5bf?0x9fb0ae:0xe3d5b8,z*3+1,0);
  bundle(linen,x+.035,y+.425,z+.045,color,z*5,1);
}
function bundle(linen,x,y,z,color,seed,spill) {
  const n=46,heap=.115+.03*spill;
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    const u=i/n,v=j/n,a=2*u-1,b=2*v-1;
    // The square of cloth gathers towards the middle; its edges fold under.
    const edge=Math.max(abs(a),abs(b)),round=Math.hypot(a,b)||1,pull=edge/round;
    const rim=smooth(.7,1,edge),q=smooth(-.55,.75,a)*smooth(.1,.95,b)*spill;
    const px=a*pull*.292+.03*drift(b*2.1,seed),pz=b*pull*.213+.028*drift(a*2.3,seed+4);
    const ridge=crumple(a*3.1+seed,b*2.9,seed%17),fine=crumple(a*7.3,b*6.7+seed,seed%11+3);
    const rise=heap*(1-edge**2.6)+.074*ridge*(1-.6*rim)+.021*fine+.028*drift(a*1.8,b*1.9+seed);
    const over=q*rim+.35*q*smooth(.45,.8,edge),fall=over*over*.235;
    const k=linen.pos.length/3;
    linen.vertex(point(x+px*(1+.2*over)+.02*over*sin(9*a+seed),y+rise*(1-.75*over)-.075*rim*(1-q)-fall,
      z+pz*(1+.62*over)+.016*over*sin(13*a-seed)),up,u,v,color,(.58+.42*smooth(.0,.16,rise+.1*over))*(.8+.2*Math.min(1,2.2*ridge+.5+over)));
    if(i&&j)linen.quad(k-n-2,k-n-1,k,k-1);
  }
}

// Thin, opaque cotton. The sun and torch also scatter through from behind, after
// their shadow tests. A passing figure thus cuts out the transmitted light.
function cotton() {
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.shadowSide=T.DoubleSide;
  // The sheet waves by a hand's width towards the sun. At the scale of a shadow
  // texel its own folds drew a herringbone; only what stands clear of it counts.
  material.defines={SHEER:'.0002'};
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 seam;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      seam=uv;
    `);
    shader.fragmentShader=`varying vec2 seam;
      float fleck(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1021,.1081,.1177));
        q+=dot(q,q.yzx+17.41);
        return fract((q.x+q.y)*q.z);
      }
    `+shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',`
      #include <lights_lambert_pars_fragment>
      #undef RE_Direct
      #define RE_Direct RE_cotton
      void RE_cotton(IncidentLight lamp,vec3 p,vec3 n,vec3 v,vec3 c,LambertMaterial fabric,inout ReflectedLight light){
        float facing=dot(n,lamp.direction);
        float transmission=mix(.47,.19,1.-smoothstep(.05,.08,seam.y));
        float intensity=max(facing,-facing*transmission);
        light.directDiffuse+=lamp.color*BRDF_Lambert(fabric.diffuseColor)*intensity;
      }
    `).replace('#include <color_fragment>',`
      #include <color_fragment>
      float selvedge=min(seam.x,1.-seam.x);
      float edge=min(selvedge,1.-seam.y);
      vec2 thread=seam*vec2(746.,713.);
      vec2 footprint=abs(fwidth(thread));
      vec2 warp=cos(thread*6.283185)*(1.-smoothstep(.2,.86,footprint));
      float nap=1.+dot(warp,vec2(.049,.044));
      nap+=.18*(fleck(floor(thread))-.5)*(1.-smoothstep(.5,2.,footprint.x));
      float fold=1.-smoothstep(.004,.015,edge);
      float stitch=1.-smoothstep(.0008,.0026,abs(edge-.013));
      float faded=.5+.5*sin(seam.x*41.+1.5*cos(5.*seam.y));
      diffuseColor.rgb*=nap*(1.-.2*fold-.32*stitch);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.94,.88,.77),smoothstep(.79,1.,seam.y)*faded);
      float band=1.-smoothstep(.002,.004,min(abs(.947-seam.y),abs(.956-seam.y)));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.44,.53,.63),band*.81);
    `);
  };
  return material;
}

function laundry(group,space,field,mat,manila) {
  const r=random(73124),timber=new Batch(),lines=new Batch(),cloth=new Batch(),pieces=[];
  const tint=[0xf9f5e8,0xc3c4b0,0xede6ce,0xfffbf1,0xfbf0db,0xe7dcc2,0xb9c6c8,0xece4cb];
  for(const [x,z0,span,drop] of [[159.45,49.84,8.8,.225],[162.19,50.76,8.92,.294]]) {
    const z1=z0+span,y0=field.height(x,z0)+2.43,y1=field.height(x,z1)+2.38;
    const line=z=>{const u=(z-z0)/span;return y0+(y1-y0)*u-4*drop*u*(1-u)};
    const rope=[];
    for(let j=0;j<=44;j++) {
      const z=z0+span*j/44;
      rope.push(point(x,line(z),z));
    }
    laid(lines,rope,.0065,0xd9c49a,5);
    for(const z of [z0,z1]) {
      const y=field.surface(x,z),top=line(z);
      timber.beam(point(x,y-.15,z),point(x,top+.132,z),.109,.136,0xd6bd9c,1,.007);
      timber.beam(point(x-.33,top-.09,z),point(x+.33,top-.09,z),.102,.105,0xc9ae91);
      for(let i=-2;i<=2;i++)loop(lines,x,top+.0135*i,z,.079,.086,.0065,0xd9c49a,laid);
      for(const side of [-1,1]){
        timber.beam(point(x,top-.422,z),point(x+side*.275,top-.127,z),.042,.049,0xb4986c,1,.004);
        const stud=point(x+side*.131,top-.088,z-.065);
        cord(timber,[stud,point(stud.x,stud.y,z+.066)],.013,0x836752,6);
      }
      const end=z===z0?1:-1;
      laid(lines,[point(x+.083,top,z),point(x+.116,top-.092,z+.092*end),point(x+.077,top-.156,z+.098*end),
        point(x+.049,top-.243,z+.127*end),point(x+.1,top-.326,z+.137*end)],.0065,0xd9c49a);
      space.block(x-.06,y-.1,z-.072,x+.06,top+.132,z+.072);
      field.shade(x,z,.65,.83);
    }
    let start=z0+.32;
    const east=x>161;
    for(const [width,length,gap] of east?[[1.69,1.88,.14],[2.18,1.7,.72],[1.36,1.51,.19],[2.04,1.82,.35]]:
      [[2.01,1.81,.16],[1.46,1.52,.82],[1.98,1.82,.15],[1.66,1.76,.3]]) {
      const end=start+width,mid=start+width*.5;
      const s={x,kick:0,first:cloth.pos.length/3,seed:r(0,tau),z:mid};
      const color=tint[pieces.length];
      const skew=r(-.106,.106),pleats=r(4.3,6.7),overhang=r(.068,.125);
      const pegU=width>1.96?[.022,.55,.974]:[.028,.976];
      for(const f of pegU) {
        const z=start+width*f,y=line(z);
        const lean=r(-.035,.035);
        for(const sign of [-1,1]){
          const pivot=point(x+sign*.013,y+.023,z+.5*lean);
          timber.beam(point(x+sign*.011,y-.052,z),pivot,.022,.017,0xfbe3ae,1,.003);
          timber.beam(pivot,point(x+sign*.026,y+.087,z+lean),.021,.016,0xe7bf8f,1,.003);
          timber.beam(point(x+sign*.021,y+.023,pivot.z),point(x+sign*.025,y-.006,z),.005,.005,0x837361);
        }
        cord(timber,[point(x,y+.024,z+.5*lean-.017),point(x,y+.024,z+.5*lean+.017)],.009,0xb4a798,6);
      }
      const n=48,m=22;
      for(let j=-3;j<=m;j++)for(let i=0;i<=n;i++) {
        // Return over the line, heel of each cloth lifted and twisted relative to its pins.
        const u=i/n,v=j<0?-j*overhang/3:j/m,z=start+width*u;
        const grip=pegU.reduce((min,f)=>Math.min(abs(u-f),min),1);
        const flute=u*pleats*tau+1.9*sin(v*2.35+s.seed+3.7*u)+s.seed;
        const furrow=sin(flute)*.051+.021*sin(flute*1.74+3*v)+.019*sin(flute*.52+9.4*v);
        const billow=.185*sin(u*Math.PI)*sin(v*2.3)+.084*v*cos(7*u-s.seed);
        const px=x+(1-Math.exp(-v*9))*(furrow+billow)+(j<0?-.026:0);
        const py=line(z)-v*(length+skew*(u-.5))-.085*grip*(1-v)+v*v*(.041*sin(flute)+.105*cos(5*u+s.seed));
        const pz=z+v*.075*sin(3.23*u+s.seed)+.034*v*cos(6*v+3*u);
        const k=cloth.pos.length/3;
        cloth.vertex(point(px,py,pz),up,u,v,color,(j<0?.84:1)*(.96+.056*sin(flute)));
        if(i&&j>-3)cloth.quad(k-n-2,k-n-1,k,k-1);
      }
      s.last=cloth.pos.length/3;
      pieces.push(s);
      // Follow the catenary and unequal hems; these volumes never impede either actor.
      for(let i=0;i<3;i++) {
        const lo=start+width*i/3,hi=start+width*(i+1)/3,h=line((lo+hi)*.5);
        space.block(x-.038,h-length+skew*(.5-(i+.5)/3),lo,x+.087,h,hi,{solid:false,opaque:true});
      }
      space.rattles.push({x,z:mid,y:field.height(x,mid),kind:'sheet',radius:width*.48,shake(){s.kick=1}});
      start=end+gap;
    }
  }
  const load=new Batch(),fabric=cotton();
  for(const [x,z,color] of [[163.79,58.94,0xddd5bf],[163.82,58.22,0x9faeb1]]) {
    const y=field.surface(x,z);
    hamper(timber,load,x,y,z,color);
    space.block(x-.33,y,z-.24,x+.33,y+.46,z+.24);
    field.shade(x,z,.96,.93);
  }
  timber.add(group,mat.wood);lines.add(group,manila,false);
  load.add(group,fabric).geometry.computeVertexNormals();
  const mesh=cloth.add(group,fabric),geom=mesh.geometry;
  const pos=geom.attributes.position,uv=geom.attributes.uv;
  pos.setUsage(T.DynamicDrawUsage);
  geom.attributes.normal.setUsage(T.DynamicDrawUsage);
  geom.boundingSphere.radius+=.69;
  let last=-Infinity;
  return view=>{
    const d=(view.eye.x-161)**2+(view.eye.z-55)**2;
    if(d>79**2)return;
    const t=view.time,elapsed=abs(t-last);
    if(elapsed<(d<19**2?1/48:1/15))return;
    last=t;
    for(const s of pieces) {
      s.kick*=Math.exp(-elapsed*2.63);
      const gust=.22*sin(t*1.21+s.z*.73)+.085*sin(t*2.04-s.seed)+s.kick*.55*sin(t*13.1+s.seed);
      const near=Math.max(0,1-abs(view.eye.x-s.x)*1.64);
      for(let i=s.first;i<s.last;i++) {
        const u=uv.getX(i),v=uv.getY(i),x=cloth.pos[3*i],y=cloth.pos[3*i+1],z=cloth.pos[3*i+2];
        const shove=near*Math.max(0,1-abs(view.eye.z-z)*1.3)*(view.eye.x>s.x?-.47:.47);
        const wave=gust+.11*sin(t*2.87+s.seed+u*6+v*3.6)+.07*sin(u*14-t*2+v*8.6);
        const offset=wave*v+shove*Math.min(1,v*2.3);
        pos.setXYZ(i,x+offset,y+.34*offset*offset,z+v*.081*sin(t*1.42+s.seed+v*2.54));
      }
    }
    pos.needsUpdate=true;
    geom.computeVertexNormals();
  };
}

// A spoon with a raised spine and a narrow copper shoe. The same tangent
// carries the leather sleeve and the blade so the pair can lean differently.
function oar(wood,rig,p,q,turn) {
  const at=f=>p.clone().lerp(q,f);
  const axis=point().subVectors(q,p).normalize();
  const span=point(-axis.y,axis.x,0).normalize().applyAxisAngle(axis,turn);
  const face=point().crossVectors(axis,span);
  wood.twig([p,at(.004),at(.039),at(.052),at(.062),at(.39),at(.71),at(.76)],
    [.003,.034,.031,.034,.025,.036,.039,.024],10,0xfed49e);
  rig.twig([.305,.309,.317,.321,.4,.405].map(at),[.035,.046,.046,.038,.039,.034],10,0x985a32);
  for(const f of [.325,.392])cord(rig,[at(f),at(f+.005)],.041,0xbf9d66,10);
  const profile=[[.684,.035,.036],[.729,.041,.033],[.762,.063,.03],[.816,.091,.024],
    [.903,.103,.019],[.971,.102,.015],[.996,.089,.014],[1,.074,.012],[1.001,.001,.001]];
  const v=point(),normal=point(),sides=10;
  for(let j=0;j<profile.length;j++){
    const [f,w,h]=profile[j],center=at(f).addScaledVector(face,.032*((f-.68)/.32)**3);
    for(let i=0;i<=sides;i++){
      const a=tau*i/sides,c=cos(a),s=sin(a);
      v.copy(center).addScaledVector(span,c*w).addScaledVector(face,s*h);
      normal.copy(span).multiplyScalar(c*h).addScaledVector(face,s*w).normalize();
      const k=wood.pos.length/3;
      wood.vertex(v,normal,c*w+.36,f*3.2,j>=6?0x8bb5a8:j===5?0xb77649:0xf1c599,1+.11*s);
      if(i&&j)wood.quad(k-sides-2,k-sides-1,k,k-1);
    }
  }
}
// The strakes follow one loft from the fine bow to a squared transom. Hull, knees,
// seats, net supports and collision all use the same section profile.
function boat(group,space,field,mat,manila) {
  const r=random(43606),wood=new Timber(),rig=new Batch(),skins=new Batch(),net=new Batch();
  const x0=202.28,z0=55.52,len=5.61,base=field.surface(205,55.52)+.85;
  const breadth=u=>.055+.92*(1-(1-u)**3.61)*(1-.41*u**3);
  const curve=u=>.24*(1-u)**4+.095*u**5;
  const center=u=>z0+.54*(u-.5);
  const sect=(u,v,sign,out=0)=>point(x0+u*len,base+.906*v+curve(u),center(u)+sign*(breadth(u)*(.19+.81*Math.sin(v*1.41)**.72)+out));
  const n=28;
  function strip(sign,v0,v1,outer,inner,color) {
    for(let i=0;i<=n;i++) {
      const u=i/n,k=skins.pos.length/3;
      skins.vertex(sect(u,v0,sign,outer),up,v0*2.3,u*len/1.18+v0*1.42,color,.74);
      skins.vertex(sect(u,v1,sign,inner),up,v0*2.3+.236,u*len/1.18+v0*1.42,color,1);
      if(i)skins.quad(k-2,k-1,k+1,k);
    }
  }
  for(const sign of [-1,1]) {
    for(let j=0;j<7;j++) {
      const tint=j===6?0x387c7b:j===5?0x83b1a4:j===0?0xa33f24:0xe7dfbc;
      strip(sign,j/7,(j+1)/7,.025,.004,tint);
      strip(sign,j/7,j/7,.004,.025,0x776051);
    }
    const rail=[];
    for(let i=0;i<=n;i++)rail.push(sect(i/n,1,sign));
    cord(wood,rail,.051,0xe1cba7,9);
    for(let i=1;i<13;i++) {
      const u=i/13;
      const rib=[];
      for(let j=0;j<=9;j++)rib.push(sect(u,j*.109,sign,-.034));
      cord(wood,rib,.033,0xf0c093,6);
      for(const v of [.09,.47,.87]) {
        const a=sect(u,v,sign,.011),b=sect(u,v,sign,.028);
        rig.twig([a,b,sect(u,v,sign,.033)],[.012,.014,.001],6,0x905438);
      }
    }
    for(const u of [.37,.65]) {
      const p=sect(u,1,sign);
      rig.beam(p,point(p.x,p.y+.133,p.z),.048,.048,0x6e6861);
      const lip=[];
      for(let i=0;i<10;i++)lip.push(point(p.x+.069*cos(i*.347),p.y+.187-.08*sin(i*.347),p.z));
      cord(rig,lip,.012,0x797575);
    }
  }
  for(let i=0;i<9;i++) {
    const lo=i/9,hi=(i+1)/9,mid=(lo+hi)*.5;
    const w=breadth(mid);
    space.block(x0+lo*len,base-.073,center(mid)-w,x0+hi*len,base+.929+curve(mid),center(mid)+w);
    field.shade(x0+mid*len,center(mid),w+.53,.78);
  }
  // Remnants of chalk-white and copper-green marine paint on the raised fibres.
  const paint=mat.wood.clone(),timberShader=mat.wood.onBeforeCompile;
  paint.side=T.DoubleSide;
  paint.onBeforeCompile=(shader,renderer)=>{
    timberShader.call(paint,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 grainTint=diffuseColor.rgb;
      #include <color_fragment>
      float wear=texture2D(normalMap,vNormalMapUv).b;
      float islands=texture2D(normalMap,.32*vNormalMapUv+.194).b;
      float ridges=wear*.68+islands*.32;
      float enamel=smoothstep(.632,.658,ridges);
      vec3 chalk=(.38+grainTint*1.55)*vColor.rgb;
      // The ochre undercoat is exposed in a thin rim around the bare oak.
      vec3 primer=mix(grainTint,vec3(.32,.14,.048),smoothstep(.603,.634,ridges));
      diffuseColor.rgb=mix(primer, chalk, enamel);
    `);
  };
  // Close the run of the keel. The bottom board laps under the garboards.
  for(let i=0;i<=n;i++){
    const u=i/n,k=skins.pos.length/3;
    for(const s of [-1,1])skins.vertex(sect(u,0,s,.018),up,s*.24,u*len/1.18,0x913821,.71);
    if(i)skins.quad(k-2,k,k+1,k-1);
  }
  const shell=skins.add(group,paint);
  shell.geometry.computeVertexNormals();
  for(let i=0;i<7;i++)wood.beam(sect(1,(i+.5)/7,-1),sect(1,(i+.5)/7,1),.052,.131,i===6?0x638e85:0xb9b3a1);
  const stern=(h,d=0,x=.042)=>point(x0+len+x,base+curve(1)+h,center(1)+d);
  wood.beam(stern(.912,-.628,0),stern(.912,.628,0),.116,.059,0xe2bf84,1,.009);
  for(const s of [-1,1]){
    wood.beam(stern(.081,.139*s),stern(.89,.478*s),.063,.072,0xc8a172);
    for(const f of [.17,.57,.93]){
      const p=stern(.081+.809*f,s*(.139+.339*f),.071);
      rig.twig([p,point(p.x+.014,p.y,p.z),point(p.x+.021,p.y,p.z)],[.021,.021,.006],7,0xc18f58);
    }
    wood.beam(stern(.864,.553*s,-.023),sect(.929,.922,s,-.066),.088,.061,0xc09467);
  }
  rig.twig([stern(.073,0,.02),stern(.073,0,.042),stern(.073,0,.05),stern(.073,0,.056)],
    [.047,.047,.032,.001],12,0xab8253);
  rig.beam(stern(.073,-.019,.065),stern(.073,.019,.065),.024,.016,0x726150);
  const stem=sect(0,0,1);wood.beam(stem,point(x0-.112,base+1.31,stem.z),.134,.135,0xb88b64,1,.006);
  wood.beam(stem,stern(0,0,0),.146,.126,0xaa8058);
  // The painter is made fast to an eye through the stem. Slack hangs
  // off a two-horn cleat, close to the hull and above the grass.
  const eye=point(x0-.154,base+.917,stem.z),cleat=sect(.128,1,1);
  rig.twig([point(eye.x+.117,eye.y,eye.z),eye,point(eye.x-.046,eye.y,eye.z)],
    [.018,.034,.012],8,0xbe8a54);
  const ring=[];
  for(let i=0;i<=12;i++)ring.push(point(eye.x-.084+.057*cos(i*tau/12),eye.y+.057*sin(i*tau/12),eye.z));
  cord(rig,ring,.009,0xb89e76);
  const tie=(a,b,c)=>point(cleat.x+a,cleat.y+b,cleat.z+c);
  for(const s of [-1,1])rig.beam(tie(s*.053,0,s*.029),tie(s*.068,.113,s*.04),.039,.039,0x726048);
  rig.twig([tie(-.164,.12,-.087),tie(-.075,.104,-.04),tie(.075,.104,.04),tie(.164,.12,.087)],
    [.009,.028,.028,.009],8,0xb99571);
  laid(net,[ring[8],point(x0-.116,eye.y-.039,eye.z+.114),sect(.037,.719,1,.072),sect(.085,.825,1,.079),
    tie(-.124,-.005,.009),tie(-.081,.079,-.027),tie(.086,.074,.018),tie(.066,.063,.067)],.0105,0xd4bb8c);
  const coils=[];
  for(let i=0;i<=60;i++) {
    const a=tau*i/20,v=(1-cos(a))*.5;
    coils.push(tie(.061+.152*sin(a)+.036*v,.078-v*(.603+.0017*i),.069+.058*sin(a)+.011*cos(2*a)+.0016*i));
  }
  coils.push(tie(.122,-.094,.18),tie(.185,-.292,.198),tie(.168,-.512,.19),tie(.22,-.778,.206));
  laid(net,coils,.0105,0xd4bb8c);
  for(const u of [.23,.51,.81])wood.beam(sect(u,.72,-1,-.012),sect(u,.72,1,-.012),.32,.054,0xe0c199,1,.008);
  for(const u of [.24,.77]) {
    const x=x0+len*u,z=center(u),y=field.surface(x,z),top=base+curve(u)-.04;
    wood.beam(point(x,top,z-1.04),point(x,top,z+1.04),.154,.133,0xb78459);
    for(const sign of [1,-1]) {
      for(const dir of [1,-1])wood.beam(point(x+.33*dir,y-.08,z+.86*sign),point(x+.048*dir,top,z+.64*sign),.094,.087,0xcdbba5);
      wood.beam(point(x-.246,y+.25,z+.78*sign),point(x+.246,y+.25,z+.78*sign),.096,.074,0xbda585);
      wood.beam(point(x,top,z+.39*sign),point(x,top+.35,z+.69*sign),.117,.122,0x9b8869);
    }
    space.block(x-.29,y-.05,z-.91,x+.29,top+.07,z+.91);
  }
  // Overlapping ash oars, pale grips and broad copper-tipped blades.
  for(const side of [-1,1]) {
    const p=point(206.37+.32*side,base+1.68,z0+.87);
    const q=point(208.42+.14*side,field.surface(208.42,57.01)+.043,57.01+.18*side);
    oar(wood,rig,p,q,.33*side);
  }
  space.block(206.8,base-.77,56.28,207.79,base+1.22,56.88,{opaque:false});
  space.block(207.79,base-.81,56.62,208.63,base+.23,57.17,{opaque:false});

  // A knotted cast net caught across the near gunwale. Each diagonal traverses
  // successive folds, including the portion spilling onto the grass.
  function meshPoint(i,j) {
    const u=.258+.476*(i/24)+.028*sin(j*.39+i*.22);
    const v=j/20,a=sect(u,1,1);
    a.z+=.087+.33*v+.106*sin(i*.81+v)+.48*Math.max(0,v-.89);
    a.y=Math.max(field.surface(a.x,a.z)+.025,a.y+.088-v*(1.86+.146*sin(.31*i))-.149*sin(v*Math.PI));
    return a;
  }
  for(const sign of [-1,1])for(let seed=-20;seed<=44;seed+=2) {
    const strand=[];
    for(let j=0;j<=20;j++) {
      const i=seed+j*sign;
      if(i>=0&&i<=24)strand.push(meshPoint(i,j));
    }
    if(strand.length>1)laid(net,strand,.0038,0xb09c7c,4);
  }
  for(let j=1;j<20;j++)for(let i=j%2;i<25;i+=2) {
    const a=meshPoint(i,j);
    net.twig([point(a.x,a.y-.016,a.z),a,point(a.x,a.y+.016,a.z)],[.004,.0095,.004],4,0xbba684);
  }
  for(const j of [0,20]) {
    const border=[];
    for(let i=0;i<=24;i++) {
      const a=meshPoint(i,j);border.push(a);
      if(i%3===0&&j===0) {
        const b=meshPoint(i+.93,j);
        rig.twig([a,a.clone().lerp(b,.16),a.clone().lerp(b,.36),a.clone().lerp(b,.7),a.clone().lerp(b,.88),b],
          [.012,.046,.054,.054,.043,.012],9,i%2?0xfbc475:0xbd5638);
        const u=.258+.476*(i/24)+.028*sin(i*.22);
        const rail=sect(u,1,1);
        laid(net,[a,point(rail.x,rail.y+.076,rail.z),sect(u,.94,1,-.069),sect(u,.84,1,-.121)],.0055,0xb5a07b,4);
      }else if(j===20&&i%2===0&&i<24){
        const b=meshPoint(i+.57,j);
        rig.twig([a,a.clone().lerp(b,.14),a.clone().lerp(b,.86),b],[.012,.024,.024,.012],6,0x888780);
      }
    }
    laid(net,border,.0085,0xc3ab80);
  }
  // Split-cane funnel traps with a narrow inward throat.
  for(const [x,z,a,lift] of [[209.88,54.99,.37,.32],[210.74,55.48,-.22,.32],[210.17,55.18,.14,.88]]) {
    const y=field.surface(x,z)+lift;
    const trap=(u,v,w)=>point(x+sin(a)*u+cos(a)*v,y+w,z+cos(a)*u-sin(a)*v);
    for(let i=0;i<25;i++) {
      const t=i*tau/25,c=cos(t),s=sin(t);
      const grey=r(.7,1.2);
      lath(wood,trap(-.56,c*.306,s*.306),trap(.56,c*.306+r(-.006,.006),s*.306),point(cos(a)*c,s,-sin(a)*c),.036,.011,i%4===1?0xd9c8ab:i%4?0xf0d2a4:0xc7b08c,grey);
      laid(net,[trap(.56,c*.31,s*.31),trap(.22,c*.08,s*.08)],.0042,0xa8987a,4);
    }
    // Cane hoops brace the funnel and close the blind end of the trap.
    for(const t of [0,.35,.72]){
      const band=[],rad=.08+.23*t;
      for(let i=0;i<=20;i++)band.push(trap(.22+.34*t,rad*cos(i*tau/20),rad*sin(i*tau/20)));
      laid(net,band,t?.0045:.0085,0xb39d77,4);
    }
    for(let i=-4;i<=4;i++){
      const dx=i*.061,h=Math.sqrt(.31**2-dx**2);
      lath(wood,trap(-.541,dx,-h),trap(-.541,dx,h),point(-sin(a),0,-cos(a)),.032,.01,0xd8bd92);
    }
    if(lift>.5){
      const lead=[];
      for(let i=0;i<=40;i++){
        const t=i*tau/20;
        const v=.172*sin(t);
        lead.push(trap(.159*cos(t),v,Math.sqrt(.338**2-v*v)+.001*i));
      }
      lead.push(trap(.3,-.11,.337),trap(.45,-.236,.262),trap(.476,-.339,.075),trap(.481,-.349,-.112));
      laid(net,lead,.0085,0xcdb486,5);
      rig.twig([trap(.483,-.348,-.092),trap(.483,-.346,-.14),trap(.482,-.344,-.221),trap(.482,-.344,-.263)],
        [.012,.046,.046,.009],8,0xcc6238);
    }
    for(const u of [-.53,-.22,.22,.53]) {
      const band=[];
      for(let i=0;i<=26;i++)band.push(trap(u,.323*cos(i*tau/26),.323*sin(i*tau/26)));
      cord(rig,band,.018,0x735847);
    }
    field.shade(x,z,1.36,.77);
  }
  space.block(209.46,base-.92,54.38,211.16,base+.32,56.06);
  wood.add(group,mat.sawn);
  net.add(group,manila,false);
  rig.add(group,new T.MeshStandardMaterial({map:mat.wood.map,color:new T.Color(3.4,3.4,3.4),roughness:.57,vertexColors:true}));
}

export function yards(group,space,field,mat) {
  const manila=hemp(1);
  boat(group,space,field,mat,manila);
  return laundry(group,space,field,mat,manila);
}
