import {DoubleSide, Euler, MeshStandardMaterial, PlaneGeometry, Quaternion} from 'three';
import {random} from '../land/mesh.js';
import {drift} from './form.js';
import {rope,settled} from './sweep.js';

const pi=Math.PI, spin=new Quaternion(), axes=new Euler();
const cutouts=[];

// The upper bands have a continuous root. The four islands below them are
// broken handfuls and loose bedding, with transparent edges all around.
export function chaff(k,tile,c,x,y,z,w,h,yaw=0,tilt=0,turn=0) {
  let card=cutouts[tile];
  if(!card) {
    card=cutouts[tile]=new PlaneGeometry(1,1);
    const uv=card.attributes.uv, half=tile>=2;
    const u=half?.5*(tile%2):0, v=tile===0?.75:tile===1?.5:tile<=3?.25:0;
    for(let i=0;i<4;i++) uv.setXY(i,u+uv.getX(i)*(half?.5:1),v+.003+.244*uv.getY(i));
  }
  k.stamp(card,'chaff',c,x,y,z,w,h,1,spin.setFromEuler(axes.set(tilt,yaw,turn,'YXZ')));
}

export function litter(k,x,z,r,n) {
  for(let i=0;i<n;i++) {
    const a=k.rand()*pi*2, d=Math.sqrt(k.rand())*r, w=.21+.55*k.rand();
    chaff(k,i%5===4?4+i%2:2+i%2,[0xe9dab2,0xb7a578,0xcdbd90][i%3],x+d*Math.cos(a),.011+.009*k.rand(),z+d*Math.sin(a),w,w*(i%5===4?.36:.42),k.rand()*pi,-pi/2);
  }
}

// Atlas of assets/interior/bale.py: 1.35 m along the bale, then it repeats.
// Rows are the knife-cut side, the flat of a flake, and the folded tops.
const span=1.35, seams=[0,.087,.197,.307,.416,.524,.608,.693,.786,.873,.953,1.048,1.157,1.263];
const strips={cut:[.7275,.9965],end:[.4517,.7207],fold:[.0034,.4448]};
const tones=[0xfff8ea,0xece0c8,0xf7f0d6,0xd8cfb6,0xe9e2c4,0xdccbab];
const across=[-1,-.84,-.5,0,.5,.84,1], upright=[-1,-.76,.12,.8,1];

const patches=new Map();
function patch(nx,ny) {
  const key=nx*64+ny;
  if(!patches.has(key)) {
    const g=new PlaneGeometry(1,1,nx,ny);
    g.userData.tone=new Float32Array((nx+1)*(ny+1));
    patches.set(key,g);
  }
  return patches.get(key);
}
// Loose hay drawn over a form. Same strips, laid anywhere along them.
export function thatch(k,color,nx,ny,point,strip,width,height,start=0) {
  const g=patch(nx,ny),{position,uv}=g.attributes,[lo,hi]=strips[strip],rise=Math.min(1,height/(span*(hi-lo)));
  for(let j=0,i=0;j<=ny;j++) for(let l=0;l<=nx;l++,i++) {
    const [x,y,z,light=1]=point(l/nx,j/ny);
    position.setXYZ(i,x,y,z);g.userData.tone[i]=light;
    uv.setXY(i,start+l/nx*width/span,hi-(hi-lo)*rise*j/ny);
  }
  g.computeVertexNormals();
  k.stamp(g,'bale',color,0,0,0,1,1,1,spin.identity());
}

// A real three-wire bale: about 1.06 x .52 x .36 m, some ninety pounds. The
// plunger leaves a dozen flakes; each stands a little proud of its seam, and
// the twine has cut into the two ends. `show` names the faces that can be seen.
function bale(k,rand,l,w,h,show,{tied=true,color=tones[Math.floor(rand(0,tones.length))]}={}) {
  const start=rand(0,span),marks=[0];
  for(let turn=0;turn*span<l+span;turn++) for(const s of seams) {
    const x=s+turn*span-start;
    if(x>.034&&x<l-.034) marks.push(x);
  }
  marks.push(l);
  const cols=[];
  for(let i=0;i<marks.length;i++) {
    if(i) {
      const wide=marks[i]-marks[i-1];
      cols.push({x:(marks[i]+marks[i-1])/2,seam:0,out:rand(-.007,.009)*Math.min(1,wide*11),up:rand(-.006,.008),light:rand(.9,1.08)});
    }
    const edge=i===0||i===marks.length-1;
    cols.push({x:marks[i],seam:edge?0:1,edge,out:rand(-.003,.003),up:0,light:edge?.95:.62});
  }
  const last=cols.length-1,phase=rand(0,40),bow=rand(-.013,.013),lean=rand(-.012,.012);
  // Columns run along the bale; b goes across it and c upwards, both -1 to 1.
  const form=(i,b,c)=>{
    const {x,seam,out,up,edge}=cols[i],u=2*x/l-1;
    const side=b*b*b*b*b*b,lid=c*c*c*c*c*c,corner=side*lid;
    const cord=tied?Math.exp(-(((Math.abs(b)-.5)*w/.047)**2)):0;
    const swell=edge?.021*(1-b*b)*(1-c*c)-.013*cord*(1-lid)-.012*(side+lid)-.01*corner:0;
    return [x-l/2+Math.sign(u)*swell+lean*c+.006*drift(b*2.1+phase,c*1.7),
      c*(h/2+(up-.011*seam)*lid-.012*corner-(edge?.011*lid:0)-(.012+(edge?.012:0))*cord*lid)+.006*drift(x*4+phase,b*1.8),
      b*(w/2+(out-.012*seam)*side-.012*corner-(edge?.012*side:0))+bow*(1-u*u)+.007*drift(x*3.1,phase+c)];
  };
  const face=(nx,ny,at,tex,light,normal)=>{
    const g=patch(nx,ny),{position,uv,normal:nor}=g.attributes;
    for(let j=0,i=0;j<=ny;j++) for(let m=0;m<=nx;m++,i++) {
      position.setXYZ(i,...at(m,j));uv.setXY(i,...tex(m,j));g.userData.tone[i]=light(m,j);
    }
    g.computeVertexNormals();
    // Neighbouring faces keep their own strip of the atlas but share the
    // roundness of the shoulder between them.
    for(let j=0,i=0;j<=ny;j++) for(let m=0;m<=nx;m++,i++) {
      if(m&&j&&m<nx&&j<ny) continue;
      const [x,y,z]=normal(m===0?-1:m===nx?1:0,j===0?1:j===ny?-1:0);
      nor.setXYZ(i,nor.getX(i)+x,nor.getY(i)+y,nor.getZ(i)+z);
    }
    k.stamp(g,'bale',color,0,0,0,1,1,1,spin.identity());
  };
  const along=x=>(start+x)/span;
  const wide=across.length-1,tall=upright.length-1;
  for(const s of [-1,1]) if(show.includes(s>0?'front':'back')) {
    const [lo,hi]=strips[s>0?'cut':'fold'],reach=s>0?hi-lo:h/span,from=lo+rand(0,hi-lo-reach),flip=rand()<.5;
    face(last,tall,(m,j)=>form(s>0?m:last-m,s,-upright[j]),
      (m,j)=>[along(cols[s>0?m:last-m].x),from+reach*(flip?.5+upright[j]/2:.5-upright[j]/2)],
      (m,j)=>cols[s>0?m:last-m].light*(j===tall?.74:j===0?1.04:1),(e,t)=>[e*s*.9,t*.9,0]);
  }
  if(show.includes('top')) {
    const [lo,hi]=strips.fold,reach=Math.min(hi-lo,w/span),from=lo+rand(0,hi-lo-reach),flip=rand()<.5;
    face(last,wide,(m,j)=>form(m,across[j],1),(m,j)=>[along(cols[m].x),from+reach*(flip?.5+across[j]/2:.5-across[j]/2)],
      (m,j)=>cols[m].light*(j===2||j===4?.84:1.03),(e,t)=>[e*.9,0,-t*.9]);
  }
  for(const s of [-1,1]) if(show.includes(s>0?'right':'left')) {
    const [lo,hi]=strips.end,off=rand(0,1),flip=rand()<.5;
    face(wide,tall,(m,j)=>form(s>0?last:0,-s*across[m],-upright[j]),
      (m,j)=>[off+across[m]*w/2/span,lo+(hi-lo)*(flip?.5+upright[j]/2:.5-upright[j]/2)],
      (m,j)=>(j===tall?.72:1)*(m===2||m===4?.83:1),(e,t)=>[0,t*.9,-s*e*.9]);
  }
  if(tied) for(const b of [-.5,.5]) {
    const path=[];
    if(show.includes('left')) path.push(form(0,b,-.94),form(0,b,0),form(0,b,.8));
    if(show.includes('top')) for(let i=0;i<last;i+=i?4:1) path.push(form(i,b,1));
    if(show.includes('top')) path.push(form(last,b,1));
    if(show.includes('right')) {
      if(!show.includes('top')) path.push(form(last,b,.98));
      path.push(form(last,b,.8),form(last,b,0),form(last,b,-.94));
    }
    if(path.length<3) continue;
    const orange=color===tones[1];
    // Bridges the hollows between flakes; only the shoulders press into it.
    rope(k,orange?0xc98a55:0xd9bc86,path.map(([x,y,z])=>[x+(Math.abs(x)>l*.47?Math.sign(x)*.0035:0),y+.0025,z]),.0027,{smooth:false,sides:3});
    if(show.includes('top')&&rand()<.7) knot(k,rand,form(3+2*Math.floor(rand(0,(last-6)/2)),b,1),orange?0xc98a55:0xd9bc86);
  }
  return {form,last};
}
// Left by the knotter: a tight bill and two ends cut at different lengths.
function knot(k,rand,[x,y,z],color) {
  k.ball('linen',color,x,y+.006,z,.017,.012,.011);
  for(const s of [-1,1]) {
    const reach=rand(.028,.066),turn=rand(-.8,.8);
    rope(k,color,[[x+s*.004,y+.007,z],[x+s*reach*.5,y+.015,z+turn*reach*.5],[x+s*reach,y+.004,z+turn*reach]],.0023,{sides:4,step:.02});
  }
}

// Stems that work loose at the shoulders. They are drawn one by one, but only
// for the few bales within reach of an outstretched arm.
function strays(k,rand,parts) {
  k.mats.husk??=husk();
  for(const {frame,form,last,show} of parts) k.at(...frame,()=>{
    const tuft=(i,b,c,out,count)=>{
      const [x,y,z]=form(i,b,c);
      for(let j=0;j<count;j++) {
        const reach=rand(.022,.092),swing=rand(-1.5,1.5),lift=rand(-.35,.9);
        const [u,v,w]=out,side=Math.abs(u)>.5?[0,0,1]:[1,0,0];
        const d=[u+side[0]*swing,v+lift*(1-Math.abs(v)*.7),w+side[2]*swing],n=reach/Math.hypot(...d);
        const X=x+rand(-.045,.045)*side[0],Z=z+rand(-.045,.045)*side[2],Y=y+rand(-.02,.012);
        stalk(k,rand,X-d[0]*n*.4,Y-d[1]*n*.4,Z-d[2]*n*.4,X+d[0]*n,Y+d[1]*n-reach*.12,Z+d[2]*n,
          rand(.0007,.0021),ochres[Math.floor(rand()*ochres.length)],rand(-.012,.012),rand(.05,.7));
      }
    };
    const some=()=>Math.floor(rand(0,last+1));
    if(show.includes('top')) {
      for(let j=0;j<13;j++) tuft(some(),rand(-.93,.93),1,[0,1,0],2);
      for(const s of [-1,1]) if(show.includes(s>0?'front':'back')) for(let j=0;j<11;j++) tuft(some(),s,1,[0,.45,s],3);
      for(const s of [-1,1]) if(show.includes(s>0?'right':'left')) for(let j=0;j<7;j++) tuft(s>0?last:0,rand(-1,1),1,[s,.45,0],3);
    }
    for(const s of [-1,1]) {
      if(show.includes(s>0?'front':'back')) for(let j=0;j<9;j++) tuft(some(),s,rand(-.95,.85),[0,0,s],2);
      if(show.includes(s>0?'right':'left')) for(let j=0;j<7;j++) tuft(s>0?last:0,rand(-.95,.95),rand(-.95,.9),[s,0,0],2);
    }
  });
}

// Bricklayer's courses. Three lie into the pile, the next two bridge them with
// a third across their ends. Only outward faces are built.
function course(k,rand,parts,y,h,cross,top,side,skip=-1) {
  const l=1.066,w=.528,z=.531;
  const lay=(index,x,z,yaw,show)=>{
    if(index===skip) return;
    const loose=top?1:.45,frame=[x+rand(-.012,.012)*loose,y+rand(-.004,.004),z+rand(-.018,.022)*loose,yaw+rand(-.026,.026)*loose];
    if(top) show=[...show,'top'];
    k.at(...frame,()=>{
      const b=bale(k,rand,l,w,h,show);
      parts.push({frame,show,...b});
      // A few whole locks at the long shoulders carry the outline further off.
      for(const s of [-1,1]) if(show.includes(s>0?'front':'back')) for(let j=0;j<(top?3:1);j++) {
        const [X,Y,Z]=b.form(Math.floor(rand(1,b.last)),s,top?.97:rand(-.9,.4));
        chaff(k,2+j%2,j%2?0xd5c49c:0xf0e2bd,X,Y,Z+s*.004,rand(.2,.36),rand(.07,.12),s>0?0:pi,top?-.72+rand(-.3,.3):rand(-.2,.2),rand(-.24,.24));
      }
      if(top) for(let j=0;j<2;j++) {
        const [X,Y,Z]=b.form(Math.floor(rand(2,b.last-1)),rand(-.7,.7),1);
        chaff(k,2+j,0xead9b0,X,Y+.012,Z,rand(.24,.42),rand(.1,.17),rand(-pi,pi),-1.42);
      }
    });
  };
  if(!cross) for(let i=0;i<3;i++) {
    const show=['left','right'];
    if(i===0||i-1===skip) show.push('back');
    if(i===2||i+1===skip) show.push('front');
    lay(i,(i-1)*.52,z,pi/2,show);
  } else {
    const inner=side>0?'right':'left',outer=side>0?'left':'right';
    for(const s of [0,1]) lay(s,-side*.247,.267+s*.531,0,[outer,s?'front':'back',...(skip===2?[inner]:[]),...(skip===1-s?[s?'back':'front']:[])]);
    lay(2,side*.523,z,pi/2,['left','right',side>0?'front':'back',...(skip>=0?[side>0?'back':'front']:[])]);
  }
}

// Twine cut, a few flakes still lean together and the rest have slid.
function broken(k,rand,x,y,z,yaw) {
  k.at(x,y,z,yaw,()=>{
    let lean=0,at=-.27;
    for(let i=0;i<4;i++) {
      const thick=rand(.075,.115),h=rand(.29,.35);lean+=rand(.13,.34);
      k.at(at,h*.5*Math.cos(lean)+thick*.5*Math.sin(lean),rand(-.03,.03),rand(-.12,.12),()=>
        bale(k,rand,thick,rand(.44,.5),h,['front','back','left','right','top'],{tied:false}),0,-lean);
      at+=thick*1.08+.055*lean;
    }
    for(let i=0;i<5;i++) chaff(k,2+i%4,0xeadbb4,rand(-.42,.42),.018+.01*i,rand(-.2,.2),rand(.3,.52),rand(.16,.25),rand(-pi,pi),-pi/2+rand(-.14,.14));
  });
}

// Broad ribs run lengthwise along a split dry stalk. The collar and the shaded
// root stay registered to it as either eye moves.
export function husk() {
  const m=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.62});
  m.defines.USE_UV='';
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float rib=1.-smoothstep(.01,.16,abs(vUv.x-.42));
      float node=1.-smoothstep(.008,.025,abs(vUv.y-.62));
      float fibre=.36+.61*rib+.32*node+.38*vUv.x;
      diffuseColor.rgb*=fibre*(.25+.75*smoothstep(.04,.72,vUv.y));
    `);
  };
  return m;
}

// One folded, bowed strip with a swollen joint and a torn tip. The template
// is scratch space: all stalks in reach of one hide cost one indexed draw.
const blade=new PlaneGeometry(1,1,2,4), joints=[0,.32,.62,.79,1];
const ochres=[0xc88039,0xf4c26e,0x996238,0xd5a451,0x845537,0xefd99f,0x926528];
function stalk(k,rand,x,y,z,X,Y,Z,r,c,bend,tip) {
  // Bow in the plane of the page where there is one; a stem that points at the
  // viewer borrows the vertical instead.
  const dx=X-x,dy=Y-y,dz=Z-z,flat=Math.hypot(dx,dy),steep=flat<.35*Math.abs(dz);
  const len=steep?Math.hypot(dx,dz):flat,e=steep?dx/len:-dy/len,f=steep?0:dx/len,g=steep?-dz/len:0;
  const {position,uv}=blade.attributes;
  const roll=rand(-.8,.8), twist=rand(-1.4,1.4);
  for(let j=0,i=0;j<5;j++) {
    const t=joints[j], bow=bend*4*t*(1-t), angle=roll+t*twist;
    const width=r*(j===4?tip:j===2?1.18:1-.23*t);
    for(let s=-1;s<=1;s++,i++) {
      // Across the blade, then out of its plane; the frayed end runs on.
      const d=bow+s*width*Math.cos(angle),out=width*(s?s*Math.sin(angle):-.52);
      const fray=j===4?s*width*1.78:0;
      if(steep) position.setXYZ(i,x+dx*t+g*d+dx/len*fray,y+dy*t+out,z+dz*t+e*d+dz/len*fray);
      else position.setXYZ(i,x+dx*t+e*d+f*fray,y+dy*t+f*d-e*fray,z+dz*t+out);
      uv.setXY(i,.5+s*.5,t);
    }
  }
  blade.computeVertexNormals();
  k.stamp(blade,'husk',c,0,0,0,1,1,1,spin.identity());
}
// Draws the old single-block piles made. Later rooms are laid out after them.
const planned={one:290,two:512,refuge:822};
export function stack(k,count,room) {
  const from=k.seed;
  settled(k,room?planned.refuge:count>1?planned.two:planned.one,()=>k.at(.775,0,0,0,()=>{
    const rand=random(from),parts=[],turn=rand()<.5?1:0,side=rand()<.5?-1:1;
    // Whatever shows between two bales is more hay, not the room behind.
    const core=(y,h)=>k.box('bale',0x8f8260,0,y,.531,1.46,h,.985);
    if(room) {
      core(.33,.66);core(1.176,.327);
      course(k,rand,parts,.176,.352,0,false,side);
      course(k,rand,parts,.528,.352,1,true,side);
      k.at(0,.853,.198,0,()=>bale(k,rand,1.53,.4,.303,['left','right','back','front']));
      for(const side of [-1,1]) k.at(side*.531,.853,.716,pi/2+side*.03,()=>bale(k,rand,.64,.497,.303,['left','front','back']));
      // The long front bale carries the course over the opening.
      course(k,rand,parts,1.19,.364,1,true,-side);
      broken(k,rand,side*.34,1.366,.46,rand(-.5,.5));
    } else {
      const rows=count*2,h=count>1?.356:.366,skip=count>1&&rand()<.42?[2,0][Math.floor(rand()*2)]:-1;
      core((rows-(skip<0?0:1))*h/2-.015,(rows-(skip<0?0:1))*h-.03);
      for(let i=0;i<rows;i++) {
        const last=i===rows-1;
        course(k,rand,parts,(i+.5)*h,h,(i+turn)%2,last||skip>=0&&i===rows-2,i%4<2?side:-side,last?skip:-1);
        if(!last||skip<0) continue;
        const cross=(i+turn)%2,s=i%4<2?side:-side;
        if(cross) broken(k,rand,skip===2?s*.5:-s*.24,i*h,skip===2?.5:.27,skip===2?pi/2:rand(-.2,.2));
        else broken(k,rand,(skip-1)*.5,i*h,.52,pi/2+rand(-.2,.2));
      }
    }
    const p=k.point(0,0,0);
    k.cluster(`barn.hay.${p.x.toFixed(1)}.${p.z.toFixed(1)}`,3.1,()=>strays(k,rand,parts));
    // Trodden skirt: long locks against the lowest course, broken bits further out.
    for(const s of [-1,1]) {
      for(let i=0;i<4;i++) chaff(k,4+i%2,i%2?0xb9a77a:0xe6d5a7,s*.752,.052,.13+i*.265,.5,.2,s*pi/2,-1.2,rand(0,.34));
      for(let i=0;i<5;i++) chaff(k,2+i%2,i%2?0xcfc09a:0xa89464,s*rand(.35,.86),.012+.004*i,1.07+rand(-.05,.36),rand(.25,.5),rand(.12,.21),rand(-pi,pi),-pi/2);
    }
    for(let j=0;j<5;j++) {
      const x=(j-2)*.312+rand(-.07,.07),reach=rand(.092,.243);
      chaff(k,j%2,0xcfc097,x,.03,1.072,.465,reach*.8,.017,rand(-1.3,-1),rand(-.13,.13));
      chaff(k,2+j%2,j%2?0xb5a478:0xe9dab0,x,.014,1.065+reach*.6,.5,.2,rand(-1,1),-pi/2);
    }
  }));
}
