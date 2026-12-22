import * as T from 'three';
import {Workshop} from './kit.js';
import {blows} from '../traps.js';
import {clamp,smooth} from '../rules.js';

const pi=Math.PI, breach=6.36, last=blows.length+1;
const raw=0xffd497, honey=0xe39c54, bark=0x713b1d;

// Each piece owns a contiguous vertex interval, not an Object3D. Keep the
// original coordinates: a replay, reversed impact or seek is an absolute pose.
class Timber {
  pos=[]; uv=[]; rgb=[]; idx=[]; tint=new T.Color();
  constructor(siding=false){this.siding=siding;}
  get count(){return this.pos.length/3;}
  quad(a,b,c,d,color){
    const i=this.count,t=this.tint.set(color);
    for(const p of [a,b,c,d]){
      this.pos.push(...p);
      if(this.siding)this.uv.push(p[0]/2.02,p[1]/2.02);
      else this.uv.push(p[1]+p[2],p[0]+p[2]);
      const ao=.94*(.56+.44*clamp(p[1]*1.7,0,1));
      this.rgb.push(t.r*ao,t.g*ao,t.b*ao);
    }
    this.idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  mesh(parent,mat,w,h,dynamic=true){
    const g=this.geometry=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    g.setIndex(this.idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);
    mesh.castShadow=mesh.receiveShadow=!mat.transparent;mesh.matrixAutoUpdate=false;
    parent.add(mesh);
    this.pos=this.uv=this.rgb=this.idx=null;
    if(!dynamic)return;
    const {position,normal}=g.attributes;
    position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
    g.boundingSphere=new T.Sphere(new T.Vector3(w/2,h/2,0),h/2+2.6);
    this.p=position.array;this.n=normal.array;
    this.source=this.p.slice();this.normals=this.n.slice();
  }
}

// A forked split with a shadowed centre and a lifted strip of pale sapwood.
// Stop at the edge of the part that stays in the frame, never across a hole.
function crack(batch,rand,x,y,dx,dy,z,r){
  const len=Math.hypot(dx,dy),nx=dy/len,ny=-dx/len,n=Math.ceil(len/.026);
  for(const s of [-1,1]){
    let a,b,c;
    for(let i=0;i<=n;i++){
      const t=i/n,drift=(rand()-.5)*r*1.6,width=r*(.38+rand()*.83)*(1-t*t);
      const point=(u,d)=>[x+t*dx+nx*(drift+u*width*s),y+t*dy+ny*(drift+u*width*s),s*(z+d)];
      const A=point(-.65,.0007),B=point(.5,.0014),C=point(.77,.002+width*.53);
      if(i){batch.quad(a,b,B,A,0x1a0c06);batch.quad(b,c,C,B,i%3?raw:honey);}
      a=A;b=B;c=C;
    }
  }
  if(len>.15){
    const u=.32+rand()*.31;
    crack(batch,rand,x+dx*u,y+dy*u,.22*dx+.034*nx,.22*dy+.034*ny,z,r*.43);
  }
}

// A split fibre, broad and dark at its root, with two differently lit facets
// converging to a needle. Also used for the tufts still pinned by the hinges.
function fibre(batch,x,y,z,dx,dy,dz,r){
  const a=[x-r,y,z],b=[x+r,y,z],c=[x,y,z+r*.9],d=[x,y,z-r*.9];
  const p=[x+dx,y+dy,z+dz],q=[x+dx*.58+r*.37,y+dy*.59,z+dz*.48+r*.65];
  batch.quad(a,c,q,p,raw);batch.quad(c,b,p,q,honey);
  batch.quad(b,d,p,p,raw);batch.quad(d,a,p,p,0xac622d);
  batch.quad(a,d,b,c,bark);
}

function leafParts(k,root,{w,h,barn,gate,screen,hinges,latch},hits){
  const rand=()=>k.rand(),wood=new Timber(),boards=barn?new Timber(true):wood;
  const metal=new Timber();
  const chips=new Timber(),cuts=new Timber(),parts=[],ends=[],scars=[];
  const stress=new Timber(),hairlines=[];
  const paint=barn?0xb48457:screen?0xf1e4c7:0xb39970;
  const frame=new T.Group();root.add(frame);k.scene=frame;
  k.cluster('hardware',0,()=>hinges(k,h,1));
  const handle=k.cluster('lock',0,()=>latch(k,w,1));
  function piece(batch,start,x,y,z,width,length,thick,angle=0,hit=last,knob=false){
    const small=batch===chips,side=!gate&&x>w/2?1:-1;
    // Leave the passage clear. Even the meeting stiles of paired gates fly
    // towards their own jamb, not towards one another through the hunter.
    const margin=small?rand()*1.14-.56:rand()*.62-.18;
    const yaw=(rand()-.5)*(small?3.7:1.86);
    const reach=(knob?.145:width*.5)+length*.59*Math.abs(Math.sin(yaw));
    parts.push({batch,start:start*3,end:batch.count*3,x,y,z,width,length,thick,angle,hit,knob,
      target:(side>0?w:0)+side*margin,depth:.32+length*.6+rand()*(small?1.16:.75),yaw,reach,
      lift:small?.25+rand()*2.64:rand()*1.32-.59,roll:(rand()-.5)*(small?7:2.34),
      delay:hit<last?0:rand()*.054,spin:small?1+2*Math.floor(rand()*2):1,lean:rand()*.14-.07});
  }
  // Adjacent fractions of a rail share *both* torn edges. An offset cut on
  // the reverse face exposes sloped end grain rather than a paper silhouette.
  function plank(x,y,z,width,length,thick,color,angle=0,batch=wood,punch=0,fixed=false,lock=false){
    const u=Math.cos(angle),v=Math.sin(angle),n=width<.025?1:punch?7:6;
    const point=(a,b,d)=>[x+u*a-v*b,y+v*a+u*b,z+d];
    const count=punch?(length>1.5?5:3):fixed?1:Math.ceil(length/.61),step=length/count;
    function line(i){
      const inner=i>0&&i<count,split=inner||fixed&&(i===0?y>h/2:y<h/2);
      let mid=i*step-length/2;
      if(punch&&inner){
        const {y:centre,radius}=hits[punch];
        const upper=centre-y+radius;
        mid=i===1?centre-y-radius:upper+(length/2-upper)*(i-2)/(count-2);
      }
      const size=split?Math.min(step*.54,punch?Math.min(.179,1.4*hits[punch].radius):.205):0;
      return Array.from({length:n+1},()=>{
        const front=mid+size*(rand()-.5);
        return [front,front+size*.35*(rand()-.5)];
      });
    }
    let bottom=line(0);
    for(let i=0;i<count;i++){
      const top=line(i+1),offset=(top[0][0]+bottom[0][0])/2,start=batch.count;
      let a,b,c,d;
      for(let j=0;j<=n;j++){
        const t=width*(j/n-.5),f=thick/2;
        const A=point(t,bottom[j][0],f),B=point(t,top[j][0],f);
        const C=point(t,top[j][1],-f),D=point(t,bottom[j][1],-f);
        if(j){
          batch.quad(a,A,B,b,color);batch.quad(d,c,C,D,color);
          batch.quad(b,B,C,c,j%3?raw:honey);batch.quad(d,D,A,a,j%2?honey:raw);
        }else batch.quad(A,B,C,D,0x845230);
        a=A;b=B;c=C;d=D;
      }
      batch.quad(a,d,c,b,0xd2965e);
      const [cx,cy]=point(0,offset,0),knob=lock&&bottom[0][0]+y<=.973&&top[0][0]+y>.973;
      if(!fixed)piece(batch,start,cx,cy,z,width,top[0][0]-bottom[0][0],thick,angle,punch&&i===1?punch:last,knob);
      bottom=top;
    }
  }
  // Short stubs stay bolted to the hinge plates. The rest of that stile is
  // torn away lengthwise, leaving sheaves of still attached fibres.
  for(const y of [.215,h-.22]){
    plank(.047,y,0,.086,.39,.062,paint,0,wood,0,true);
    const s=y<h/2?1:-1;
    for(let j=0;j<14;j++)fibre(wood,.014+rand()*.071,y+s*.1,(rand()-.5)*.048,
      (rand()-.36)*.034,s*(.11+rand()*.23),(rand()-.5)*.073,.002+rand()*.006);
  }
  plank(.109,h/2,0,.036,h,.063,paint);
  plank(.047,h/2,0,.086,h-.79,.063,paint);
  plank(w-.065,h/2,0,.123,h,.063,paint,0,wood,0,false,true);
  for(const y of [.086,.86,h-.067])plank(w/2,y,0,.131,w-.16,.068,paint,pi/2);
  if(screen){
    plank(w/2,.481,0,.052,w-.16,.06,paint,pi/2);
    // The mesh screen tears away in sections along with its wooden rails.
    for(let col=0;col<3;col++)for(let row=0;row<4;row++){
      const x=.12+col*.256,y=.11+row*.496,start=metal.count;
      for(let u=x+.018;u<x+.256;u+=.032)metal.quad([u,y,0],[u+.002,y,0],[u+.002,y+.496,0],[u,y+.496,0],0x665446);
      for(let v=y+.023;v<y+.496;v+=.032)metal.quad([x,v,0],[x+.256,v,0],[x+.256,v+.002,0],[x,v+.002,0],0x665446);
      for(let i=start;i<metal.count;i+=4)metal.idx.push(i+2,i+1,i,i+3,i+2,i);
      piece(metal,start,x+.128,y+.248,0,.256,.496,.002);
    }
  }
  if(barn)for(const s of [-1,1]){
    plank(w/2,h/2+.025,.06*s,.082,Math.hypot(w-.188,h-.29),.082,paint,-Math.atan2(w-.188,h-.29));
    for(const y of [.18,h-.18])plank(.25,y,.05*s,.07,.49,.023,0x665446,pi/2,metal);
  }
  if(!screen){
    // Recessed panels are solid here: no backing quad to see through the
    // punched-out strips. The second side of the barn also shares these holes.
    for(const [lo,hi] of [[.137,.8],[.913,h-.11]]){
      const cy=(lo+hi)/2,len=hi-lo,impactRow=lo>.9?h>1.5:h<1.5;
      if(!barn)plank(w/2,cy,0,.067,len,.054,paint);
      for(const s of [-1,1]){
        const x=barn?w/2+s*(w-.24)*.25:w*(.5+s*.19),span=barn?(w-.24)*.5:w*.31;
        const pierced=impactRow&&(!gate||s>0);
        const slices=pierced?[0,.083,.18,.355,.61,.79,.907,1]:[0,.5,1];
        const punches=(gate?hits[3].active:s<0)?[0,9,5,3,7,0,0]:[0,0,8,4,6,0,0];
        for(let j=1;j<slices.length;j++){
          const a=slices[j-1],b=slices[j],punch=pierced?punches[j-1]:0;
          const cx=x+span*((a+b)*.5-.5);
          if(punch){hits[punch].x=cx;hits[punch].width=span*(b-a);}
          plank(cx,cy,0,span*(b-a),len,barn?.05:.044,barn?0xfbf4dc:paint,0,boards,punch);
        }
        if(!barn){
          plank(x+s*w*.174,cy,0,.046,len,.032,0x705239);
          for(const t of [-1,1]){
            plank(x+t*w*.157,cy,0,.014,len,.059,0xb48457);
            plank(x,cy+t*(len/2-.044),0,.016,span,.059,0xb48457,pi/2);
          }
        }
      }
    }
  }
  // Append in impact order: one draw range reveals each successive burst.
  for(let hit=1;hit<=last;hit++){
    const final=hit===last,{x,y,radius,width}=hits[hit],z=barn?.025:.022;
    if(hit<3&&!screen){
      const centre=hits[hit+2];
      if(hits[hit].active){
        for(const s of [-1,1])crack(stress,rand,centre.x,centre.y,s*.027,s*(centre.radius+.073),z,.015);
      }
      hairlines[hit]=stress.idx.length;
    }
    if(!hits[hit].active){
      scars[hit]=cuts.idx.length;ends[hit]=chips.idx.length;continue;
    }
    if(!final){
      if(!screen){
        for(const s of [-1,1]){
          const edge=s>0?(h<1.5?.756:h-.17):h<1.5?.178:.975;
          const base=y+s*(radius+.08),dy=(edge-base)*(.62+rand()*.35);
          crack(cuts,rand,x,base,(rand()-.5)*.046,dy,z,.01+rand()*.008);
        }
      }
      if(screen||hit>=4){
        const edge=(hit%2?w-.085:.034)+rand()*.036;
        crack(cuts,rand,edge,.805,.028,(h-.95)*(.33+rand()*.65),.032,.012+rand()*.009);
        crack(cuts,rand,.17+rand()*.19,.819+rand()*.052,w*.49,.017,.034,.013);
      }
      if(hit>=7&&h>1.5&&!screen)crack(cuts,rand,x,.74,.049,-.49,z,.017);
      scars[hit]=cuts.idx.length;
    }
    const n=final?104:hit<3?9:18;
    for(let i=0;i<n;i++){
      const shred=i%4===0,sliver=i%4===1;
      const len=shred?(final?.14:.058)+rand()*(final?.41:.18):sliver?.032+rand()*.079:.006+rand()*.026;
      const r=(shred?.009:sliver?.004:.002)*(.56+rand());
      const px=final?.14+rand()*(w-.28):x+(rand()-.5)*width;
      const py=final?.24+rand()*(h-.44):y+(rand()-.5)*radius*1.8;
      const start=chips.count;
      fibre(chips,px,py-len/2,0,(rand()-.5)*len*.19,len,(rand()-.5)*r*2,r);
      piece(chips,start,px,py,0,2*r,len,2*r,0,hit);
    }
    if(!screen&&hit>=3&&!final){
      for(const s of [-1,1])for(const face of [-1,1])for(let i=0;i<6;i++){
        const px=x+(rand()-.5)*width,py=y+s*(radius+.083),len=.073+rand()*.162;
        const start=chips.count,r=.0018+rand()*.0046;
        fibre(chips,px,py,face*(z-.001),(rand()-.5)*.037,-s*len,face*(.016+.075*rand()),r);
        piece(chips,start,px,py-s*len/2,face*z,r*2,len,r*2);
      }
    }
    ends[hit]=chips.idx.length;
  }
  const mat=k.mats[barn?'timber':'trim'];
  wood.mesh(frame,mat,w,h);if(barn)boards.mesh(frame,k.mats.barn,w,h);
  if(metal.count)metal.mesh(frame,k.mats.iron,w,h);
  chips.mesh(root,k.mats.trim,w,h);cuts.mesh(root,mat,w,h,false);
  if(!screen)stress.mesh(root,mat,w,h,false);
  return {parts,frame,handle,show(hit){
    if(!screen)stress.geometry.setDrawRange(hit===3?hairlines[1]:0,hit<3?hairlines[hit]:hit===3?hairlines[2]-hairlines[1]:0);
    chips.geometry.setDrawRange(0,ends[hit]);cuts.geometry.setDrawRange(0,scars[hit]||0);
  }};
}

// Share one soft, turbulent dust map between leaves. Preserve the house's
// lighting hook so suspended sawdust also goes dark when the torch goes out.
const dustMaterials=new WeakMap();
function dustMaterial(mats){
  if(dustMaterials.has(mats))return dustMaterials.get(mats);
  const pixels=new Uint8Array(64*64*4).fill(255);
  for(let i=0;i<4096;i++){
    const x=(i%64-31.5)/32,y=((i>>6)-31.5)/32;
    const f=.81+.16*Math.sin(14*x+7*y)*Math.cos(12*y)+.1*Math.sin(37*x-29*y)+.07*Math.cos(45*x+41*y);
    pixels[i*4+3]=255*clamp(f*Math.max(0,1-x*x-y*y)**2,0,1);
  }
  const map=new T.DataTexture(pixels,64,64);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=mats.streaks.clone();
  mat.map=map;mat.onBeforeCompile=mats.streaks.onBeforeCompile;
  mat.customProgramCacheKey=mats.streaks.customProgramCacheKey;
  dustMaterials.set(mats,mat);
  return mat;
}
function dust(root,mats,hits,rand){
  const clouds=[],uv=[],index=[],rgb=[];
  for(let hit=1;hit<=last;hit++){
    const final=hit===last,{x,y,width}=hits[hit];
    if(!hits[hit].active)continue;
    for(let i=0;i<(final?58:11);i++){
      const a=rand()*pi,r=.082+rand()*(final?.31:.17);
      clouds.push({hit,x:x+(rand()-.5)*width,y:y+(rand()-.5)*(final?1.42:.13),
        dx:(rand()-.5)*1.03,dy:(rand()-.42)*.46,dz:.12+rand()*(final?1.08:.56),
        r,u:Math.sin(a),v:Math.cos(a),life:(final?1.25:.57)+rand()*.58});
      const k=uv.length/2;
      uv.push(0,0,1,0,1,1,0,1);
      for(let j=0;j<4;j++)rgb.push(1,.71,.41,0);
      index.push(k,k+1,k+2,k,k+2,k+3,k+2,k+1,k,k+3,k+2,k);
    }
  }
  const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(clouds.length*12),3),color=new T.Float32BufferAttribute(rgb,4);
  const n=new T.BufferAttribute(new Float32Array(p.array.length),3);
  for(let i=0;i<n.count;i++)n.setXYZ(i,0,.65,.76);
  g.setAttribute('position',p);g.setAttribute('color',color);g.setAttribute('normal',n);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const mesh=new T.Mesh(g,dustMaterial(mats));mesh.frustumCulled=false;mesh.receiveShadow=true;root.add(mesh);
  return (hit,time,dir)=>{
    let j=0;
    for(const o of clouds){
      if(o.hit>hit)break;
      const age=time-(o.hit===last?breach:blows[o.hit-1]),t=age/o.life;
      if(t>=1||t<0)continue;
      const burst=1-Math.exp(-age*6),r=o.r*(.21+burst*.73+t*.44);
      const x=o.x+o.dx*burst,y=o.y+o.dy*burst-.37*t*t,z=dir*(.047+o.dz*burst);
      const alpha=.27*smooth(0,.045,age)*(1-t)**1.5;
      for(let i=0;i<4;i++,j++){
        const span=(i===0||i===3?-r:r);
        p.setXYZ(j,x+o.u*span,y+(i<2?-r:r),z+o.v*span);color.setW(j,alpha);
      }
    }
    mesh.visible=!!j;
    if(j){g.setDrawRange(0,j*3);p.needsUpdate=color.needsUpdate=true;}
  };
}

// Find the first obstructed section of a flight. A board striking the boy
// drops short; a side wall or furniture stops it before the cut end penetrates.
function landing(space,origin,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw),p=new T.Vector3();
  return (part,dir,player)=>{
    const {x,y,target,depth,reach,length}=part;
    const radius=Math.min(.32,reach+.015),foot=Math.min(.28,length*.49);
    let dx=target-x,dz=depth;
    for(let i=1;i<=7;i++){
      const u=i/7,a=x+dx*u**1.45,b=dir*dz*u;
      p.set(origin.x+a*c+b*s,origin.y,origin.z-a*s+b*c);
      const boy=player&&Math.abs(player.y-origin.y)<.42&&Math.hypot(player.x-p.x,player.z-p.z)<.26+Math.max(foot,radius);
      if(!boy&&(Math.abs(b)<=.15+radius||!space.obstacle(p.x,p.y,p.z,radius,Math.max(.25,y+.22))))continue;
      const limit=(i-1)/7;
      dz=Math.max(.094,limit*depth);dx*=limit**1.45;
      break;
    }
    part.tight=dz<foot+.154;
    part.speed=part.tight?Math.min(part.lift,-1.4):part.lift;
    const a=x+dx,b=dir*dz;
    part.tx=a;part.tz=b;
    part.floor=space.level(origin.x+a*c+b*s,origin.z-a*s+b*c,origin.y)-origin.y;
    if(dz<.26)part.floor=Math.max(part.floor,0);
    const drop=Math.max(0,y-part.floor-part.thick/2);
    part.flight=(part.speed+Math.sqrt(part.speed**2+19.62*drop))/9.81;
  };
}

function motion(k,root,parts,handle,origin,yaw){
  const land=landing(k.space,origin,yaw),matrix=new T.Matrix4(),spin=new T.Matrix4(),p=new T.Vector3();
  const shadows=new Timber();
  for(const o of parts)if(o.width>.012&&o.length>.1){
    const index=shadows.count;
    o.shadow=index;
    shadows.quad([0,0,0],[0,0,0],[0,0,0],[0,0,0],0);
    shadows.uv.splice(index*2,8,0,0,0,1,1,1,1,0);
  }
  shadows.mesh(root,k.mats.shade,0,0,false);
  const contact=shadows.geometry.attributes.position;
  shadows.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),4);
  function transform(o,dy){
    const {batch,start,end,x,y,z,knob}=o,{source,normals,p:pos,n}=batch;
    const m=matrix.elements;
    p.set(-x,-y,-z).applyMatrix4(matrix);
    m[12]=p.x;m[13]=p.y;m[14]=p.z;
    let low=Infinity;
    for(let i=start;i<end;i+=3){
      p.fromArray(source,i).applyMatrix4(matrix).toArray(pos,i);
      low=Math.min(low,p.y);
      const a=normals[i],b=normals[i+1],c=normals[i+2];
      n[i]=a*m[0]+b*m[4]+c*m[8];n[i+1]=a*m[1]+b*m[5]+c*m[9];n[i+2]=a*m[2]+b*m[6]+c*m[10];
    }
    if(low<dy){
      for(let i=start+1;i<end;i+=3)pos[i]+=dy-low;
      m[13]+=dy-low;
    }
    if(knob){handle.matrix.copy(matrix);handle.matrixWorldNeedsUpdate=true;}
    const attr=batch.geometry.attributes;
    attr.position.needsUpdate=attr.normal.needsUpdate=true;
  }
  return (hit,time,dir,player)=>{
    for(const o of parts){
      const {x,y,z,hit:release,angle,knob,shadow}=o;
      const t=hit<release?0:Math.max(0,time-(release===last?breach:blows[release-1])-o.delay);
      if(!t){
        if(!o.age)continue;
        o.age=0;matrix.makeTranslation(x,y,z);transform(o,-Infinity);
        if(shadow!=null){contact.array.fill(0,3*shadow,3*shadow+12);contact.needsUpdate=true;}
        continue;
      }
      if(!o.age||o.dir!==dir) {land(o,dir,player);o.dir=dir;}
      else if(o.age>=o.flight+.29&&t>=o.flight+.29)continue;
      o.age=t;
      const u=Math.min(1,t/o.flight),travel=1-(1-Math.min(1,t/Math.min(.47,o.flight)))**2;
      const bounce=Math.max(0,t-o.flight),kick=Math.sin(pi*Math.min(1,bounce/.18));
      const yaw=o.tight?pi/2:o.yaw,turn=u+.047*kick,dx=x+(o.tx-x)*travel**1.45,dz=z+(o.tz-z)*travel;
      const rest=(knob?o.width:o.thick)*.5;
      const dy=u<1?y+o.speed*t-4.905*t*t:o.floor+rest+.048*kick;
      if(o.tight){
        // At point-blank range a plank collapses parallel to the door. Turn
        // its long axis horizontal *before* tipping it onto the threshold.
        matrix.makeRotationX(dir*(pi*.5+o.lean)*smooth(.63,1,turn));
        matrix.multiply(spin.makeRotationZ((pi*.5-angle)*smooth(0,.63,turn)));
      }else{
        matrix.makeRotationY(yaw*turn).multiply(spin.makeRotationX(dir*(pi*.5*o.spin+o.lean)*turn));
        if(knob)matrix.multiply(spin.makeRotationY(pi*.5*turn));
        matrix.multiply(spin.makeRotationZ(o.roll*Math.sin(pi*turn)-angle*turn));
      }
      matrix.setPosition(dx,dy,dz);transform(o,o.floor+.001);
      if(shadow!=null){
        const grow=smooth(.38,.04,dy-o.floor),c=Math.cos(yaw),s=Math.sin(yaw);
        for(let i=0;i<4;i++){
          const a=(i<2?-1:1)*(o.width+.061)*grow,b=(i===1||i===2?1:-1)*(o.length+.12)*.74*grow;
          contact.setXYZ(shadow+i,dx+c*a+s*b,o.floor+.004,dz-s*a+c*b);
        }
        contact.needsUpdate=true;
      }
    }
  };
}

export function woodfall({space,mats},{moving,side,initial},leaf){
  const {w,h,screen,barn,gate}=leaf,root=new T.Group(),intact=moving.children.slice();
  if(side<0)root.rotation.y=pi;
  moving.add(root);
  const k=new Workshop(root,space,mats),rand=()=>k.rand();
  k.seed+=Math.round(moving.position.x*1741+moving.position.z*293);
  const yaw=initial+root.rotation.y,normal=Math.round(Math.sin(yaw)+Math.cos(yaw));
  const hits=[];
  for(let i=1;i<=last;i++){
    const stall=h<1.5,x=screen?(i%2?w-.072:.06):w*(.5+(gate||!(i%2)?1:-1)*(barn?.25:.19));
    const radius=stall?.11:i===3?.289:i===4?.204:i===9?.11:.123+rand()*.083;
    hits[i]={x:i===last?w/2:x,y:stall?.47:screen?.86:1.32+rand()*.275+(i%2?.064:0),
      active:!gate||i===last||(i%2?1:-1)===side,radius,width:i===last?w*.73:.084};
  }
  const {parts,handle,frame,show}=leafParts(k,root,leaf,hits);
  const plume=dust(root,mats,hits,rand),fall=motion(k,root,parts,handle,moving.position,yaw);
  return (door,amount)=>{
    const {brace,broken,impactSide,bystander}=door,hit=broken?last:brace?.blow||0;
    const original=hit<3||screen&&!broken;
    for(const mesh of intact)mesh.visible=original;
    root.visible=!!hit;frame.visible=!original;
    const time=broken?breach+(door.fall??(amount===1?2:.5*amount)):brace?.wear??blows[hit-1]+.3;
    const dir=normal*(broken||impactSide||1);
    if(hit){show(hit);plume(hit,time,dir);}
    fall(hit,time,dir,bystander);
  };
}
