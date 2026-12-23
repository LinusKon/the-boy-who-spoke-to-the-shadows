import * as T from 'three';
import {Batch,point,radial,random,tau,Sector} from './mesh.js';
import {cleared,corn} from './terrain.js';

// Run the midrib down the pale central strip of the husk texture. A pinna,
// ray or glume has two differently lit faces meeting along that raised vein.
function blade(b,p,a,len,w,rise,arch,tint,light) {
  const i=b.pos.length/3,c=Math.cos(a),s=Math.sin(a);
  const n=point(-rise*c,len,-rise*s).normalize();
  const q=radial(p,a,len*.47,rise*.47+arch);
  b.vertex(p,n,.125,.13,tint,.62*light);
  b.vertex(radial(q,a+tau/4,w),n,.025,.39,tint,.86*light);
  b.vertex(radial(p,a,len,rise),n,.125,.77,tint,1.17*light);
  b.vertex(radial(q,a-tau/4,w*.93,w*.18),n,.228,.39,tint,light);
  q.y+=w*.4;
  b.vertex(q,n,.125,.39,tint,1.24*light);
  for(let k=0;k<4;k++)b.index.push(i+k,i+(k+1)%4,i+4);
}

// A rose petal cups at the base, then flares to a soft, nicked lip.
function petal(b,p,a,len,w,rise,color,rows=2) {
  const start=b.pos.length/3,n=point(-rise*Math.cos(a),len,-rise*Math.sin(a)).normalize();
  b.vertex(p,n,.125,.21,color,rows>2?.52:.84);
  for(let row=1;row<=rows;row++) {
    const i=b.pos.length/3,t=row/rows;
    const rose=rows>2,half=rose?2:1,wide=rose?Math.sin(.42+2.05*t):row===1?.84:1;
    for(let j=-half;j<=half;j++) {
      const side=j/half,edge=Math.abs(side);
      const q=radial(p,a,len*t*(1-(rose?.36*edge**2.4*t:edge*.15)),rise*t*t+.008*(rose?edge*edge*t*1.4:edge));
      const v=radial(q,a+tau/4,w*side*wide,row===rows?-.009*edge:0);
      b.vertex(v,n,.125+side*.06,.21+.3*t,color,rose?.55+.68*t-.12*edge*t:1.05+t*.41+side*.09);
    }
    const span=2*half+1;
    for(let k=i;k<i+2*half;k++) {
      if(row===1)b.index.push(start,k,k+1);
      else b.quad(k-span,k-span+1,k+1,k);
    }
  }
}

// A short cane anchored to a real fork, with paired leaves, a bud and an
// open rose. All vertices at the fork have zero wind weight.
export function briar(b,p,a,scale) {
  const from=b.pos.length/3;
  const q=radial(p,a,.093*scale,.124*scale),top=radial(q,a,.096*scale,.046*scale);
  const bud=radial(q,a+1.48,.071*scale,.076*scale);
  b.twig([p,q,top],[.0045,.0032,.002],4,0x6b7040);
  b.twig([q,bud],[.0021,.0017],3,0x6b7a45);
  b.twig([bud,radial(bud,a,.002,.008),radial(bud,a,.004,.019),radial(bud,a,.007,.031)],[.003,.0085,.0075,.0007],6,0x966668);
  for(let i=0;i<5;i++) {
    const dir=a+i*2.4,s=(.8+.09*i)*scale;
    // Five toothed leaflets on a short stalk, never one broad leaf.
    const from=p.clone().lerp(q,.2+i*.17),tip=radial(from,dir,.062*s,.026*s);
    b.twig([from,tip],[.0014,.0009],3,0x6b7a45);
    blade(b,tip,dir,.053*s,.0165*s,-.006,.006,0x55743f,1.12);
    for(const side of [-1,1])for(const f of [.45,.93]) {
      blade(b,from.clone().lerp(tip,f),dir+side*(1.22-.2*f),.041*s,.0135*s,.004-.012*f,.005,f<.5?0x5c7a44:0x4c6b3b,1.06);
    }
    petal(b,top,dir,.05*scale,.0265*scale,.014+.012*Math.sin(dir),0xd9a19d,3);
    petal(b,top,dir+.63,.037*scale,.021*scale,.024,0xe2b0a8,3);
    petal(b,top,dir+1.1,.021*scale,.0135*scale,.028,0xe8c1b2,3);
  }
  b.twig([top,radial(top,a,.002,.013)],[.0065,.0045],6,0xc29a4e);
  for(let i=from;i<b.pos.length/3;i++)b.wind.push(Math.max(0,b.pos[3*i+1]-p.y)*.16);
}

function fern() {
  const b=new Batch(),r=random(402);
  for(let j=0;j<3;j++) {
    const a=j*2.4,h=r(.42,.72),span=r(.32,.59),arch=r(.28,.69);
    const stem=[],radii=[];
    for(let k=0;k<=8;k++) {
      const t=k/8,angle=a+.33*t;
      const p=radial(point(0,-.035,0),angle,span*t*(.51+.49*t),h*t*(1.49-arch*t));
      stem.push(p);radii.push(.006-.005*t);
      if(k<2)continue;
      const len=.17*(1.18-t*t),color=j===1?0x838f4e:0x6b8845;
      for(const side of [-1,1]) {
        const base=side===1?p:p.clone().lerp(stem[k-1],.29);
        blade(b,base,angle+side*(1.46-.67*t),len*r(.81,1.18),.019*(1.27-.6*t),
          len*(.53-.65*t),.017,color,.59+.72*t);
      }
    }
    b.twig(stem,radii,3,0xafa560);
  }
  return b;
}

function fleabane() {
  const b=new Batch(),root=point(0,-.024,0),knee=point(.026,.33,0),tip=point(.022,.65,.07);
  b.twig([root,knee,tip],[.006,.004,.002],4,0x8b9b51);
  for(let i=0;i<6;i++) {
    const p=root.clone().lerp(knee,.24+i*.15);
    blade(b,p,i*2.4,.12-.009*i,.026-.002*i,.065,.027,0x819a43,.68+.09*i);
  }
  for(let j=0;j<3;j++) {
    const q=j?radial(knee,j*2.4,.136,.23-.055*j):tip;
    if(j)b.twig([knee,q],[.003,.002],3,0x859444);
    const head=radial(q,1.57,.003,.008);
    b.twig([q,head,radial(head,0,0,.004)],[.003,.0062,.001],6,j===2?0xaf9353:0xffb542);
    const petals=j===2?7:16;
    for(let i=0;i<petals;i++) {
      const a=i*tau/petals+.034*Math.sin(i*7)+.19*j;
      const open=j!==2;
      petal(b,head,a,open?.0125+.002*Math.cos(5*a):.009,.0024,
        open?.008*Math.cos(a+j)-.003+.004*Math.sin(i*3.61):.017,open?0xfff4dc:0xd8bc87);
    }
  }
  return b;
}

// Open, one-sided panicle. Branch tips hang below the nodes that carry them.
function oats() {
  const b=new Batch(),r=random(510),stem=[point(0,-.04,0),point(.017,.47,0)];
  for(let j=0;j<7;j++) {
    const p=point(.043+.003*j*j,.72+.046*j-.0024*j*j,.006*j);
    stem.push(p);
    const a=2.4*j,len=r(.06,.13)*(1-.09*j),q=radial(p,a,len,.033);
    b.twig([p,q],[.0013,.0006],3,0xb7a87d);
    // Paired glumes hang nearly closed, with a hair-thin awn between them.
    for(const side of [-1,1])blade(b,q,a+side*.34,.011,.0036,-.026,.002,side>0?0xcbbd94:0xb9a87a,1.12);
    b.twig([q,radial(q,a,.014,-.03),radial(q,a+.3,.031,-.043)],[.0007,.0004,.0002],3,0xa3925f);
  }
  b.twig(stem,[.0032,.0027,.0021,.0018,.0016,.0014,.0012,.001,.0005],3,0xa9a06c);
  return b;
}

// Use the same wind, shadowed transmission, contact plane and stereo LOD as
// the maize. Soft plants retreat into the ground over the outer five metres.
function shoots(b,perennial=false) {
  for(let i=1;i<b.pos.length;i+=3)b.wind.push(Math.max(0,b.pos[i])**2*(perennial?.021:.095));
  const g=b.geometry(),fold=new Float32Array(b.pos.length);
  if(!perennial)for(let i=0;i<fold.length;i++)fold[i]=-b.pos[i];
  g.setAttribute('fold',new T.BufferAttribute(fold,3));
  return g;
}

export function cattails(group,mat,field) {
  const b=new Batch(),r=random(630),cells=new Map();
  const base=point(0,-.08,0),knee=point(.013,.48,.014),neck=point(.044,.78,.019);
  b.twig([base,knee,neck],[.009,.007,.005],4,0xa8a35d);
  b.twig([neck,point(.046,.797,.02),point(.061,.909,.023),point(.062,.92,.023)],
    [.006,.016,.015,.004],6,0x69412b,.09,.24);
  b.twig([point(.062,.92,.023),point(.071,1,.025)],[.0036,.0013],3,0xe0af64);
  return {
    spike(x,z,w,h,a,light) {
      const d=r(0,w*.18);
      const X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;
      const id=Math.floor(X/32)+8*Math.floor(Z/32);
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(X,field.surface(X,Z),Z,h*r(.82,1),a,light);
    },
    add(banks) {
      const geometry=shoots(b,true),m=new T.Matrix4(),tint=new T.Color();
      for(const stems of cells.values()) {
        const mesh=new T.InstancedMesh(geometry,mat.maize,stems.length/6);
        for(let i=0;i<stems.length;i+=6) {
          const h=stems[i+3],a=stems[i+4],width=r(.79,1.32),c=Math.cos(a),s=Math.sin(a);
          m.set(c*width,r(-.09,.09),-s*width,stems[i], 0,h,0,stems[i+1], s*width,r(-.09,.09),c*width,stems[i+2], 0,0,0,1);
          mesh.setMatrixAt(i/6,m);
          mesh.setColorAt(i/6,tint.setHex(r()<.27?0xffce8b:0xfffce0).multiplyScalar(stems[i+5]));
        }
        mesh.customDepthMaterial=mat.maizeDepth;mesh.castShadow=mesh.receiveShadow=true;
        mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.65;
        group.add(mesh);banks.push(mesh);
      }
    }
  };
}

export function wildflowers(group,mat,field) {
  // At most three plants per 1.5 m cell intersect the 24 m diameter disc,
  // including one extra cell on each side for jitter and young neighbours.
  const models=[fern(),fleabane(),oats()].map(b=>{
    const mesh=new T.InstancedMesh(shoots(b),mat.maize,3*19*19);
    mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*mesh.count),3).setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    group.add(mesh);
    return mesh;
  });
  const m=new T.Matrix4(),tint=new T.Color(),sector=new Sector(),cells=[];
  return {
    cells,
    seed(tile,worn) {
      const r=random(73491+tile.x*791+tile.z),plants=[];
      for(let i=0;i<64;i++) {
        const x=tile.x+1.5*(i%8+r()),z=tile.z+1.5*((i>>3)+r());
        const woods=field.woods(x,z),trail=field.trail(x,z);
        const colony=.5+.32*Math.sin(.94*x+.8*Math.sin(z))+.18*Math.cos(.63*z-x*.44);
        if(r()>colony+.164+trail*.7)continue;
        const species=woods>.37||field.surface(x,z)<-.28?0:colony>.56&&r()<.64?1:2;
        const count=1+Math.floor(r(0,species===0?1.7:2.99));
        for(let j=0;j<count;j++) {
          const X=x+r(-.41,.41),Z=z+r(-.41,.41),y=field.surface(X,Z);
          if(y<-.54||cleared(X,Z,.43)||corn(X,Z)||field.trail(X,Z)>.45)continue;
          if(tile.paths&&worn(tile.paths,X,Z)<.83)continue;
          const size=(species===2?r(.84,1.52):r(.66,1.31))*(1-.14*j);
          plants.push(species,X,y,Z,r(0,tau),size,r(.8,1.21),r(.84,1.32)*(1-.31*woods));
        }
      }
      return plants;
    },
    update(view,moved) {
      if(!sector.update(view)&&!moved)return;
      for(const mesh of models)mesh.count=0;
      for(const plants of cells)for(let i=0;i<plants.length;i+=8) {
        const x=plants[i+1],z=plants[i+3],dx=x-view.eye.x,dz=z-view.eye.z;
        if(dx*dx+dz*dz>144||!sector.includes(dx,dz,1.7))continue;
        const mesh=models[plants[i]],a=plants[i+4],size=plants[i+5],w=size*plants[i+6];
        const c=Math.cos(a)*w,s=Math.sin(a)*w;
        m.set(c,0,s,x, 0,size,0,plants[i+2], -s,0,c,z, 0,0,0,1);
        mesh.setMatrixAt(mesh.count,m);
        mesh.setColorAt(mesh.count++,tint.setHex(0xfffdeb).multiplyScalar(plants[i+7]));
      }
      for(const mesh of models) {
        mesh.visible=mesh.count>0;
        if(!mesh.visible)continue;
        for(const data of [mesh.instanceMatrix,mesh.instanceColor]) {
          data.clearUpdateRanges();data.addUpdateRange(0,mesh.count*data.itemSize);data.needsUpdate=true;
        }
      }
    }
  };
}
