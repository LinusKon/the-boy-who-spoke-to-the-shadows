import * as T from 'three';

const {PI,sin,cos,abs,max,min,exp}=Math,turn=2*PI;
const bell=x=>exp(-x*x);
const fade=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const vec=(...xyz)=>new T.Vector3(...xyz);
const point=vec(),other=vec(),tint=new T.Color(),edgeTint=new T.Color();
const hide=new T.Color(0x9c7955),rubbed=new T.Color(0xe0b985),indigo=new T.Color(0x485868),frayed=new T.Color(0x949e9e);

// A closed strip with a separate pair of coordinates for the needle path.
// All distances, even stitch spacing, are in the sculpt's millimetres.
function strip(rows,sides,leather=true){
  const count=rows*(sides+1),g=new T.BufferGeometry();
  const attr=(name,n)=>{
    const a=new T.BufferAttribute(new Float32Array(count*n),n);g.setAttribute(name,a);return a;
  };
  const pos=attr('position',3),uv=attr('uv',2),rgb=attr('color',3),cut=attr('cut',3);
  const detail=leather?attr('detail',4):null;
  const index=new Uint16Array((rows-1)*sides*6);
  let k=0;
  for(let i=0;i<rows-1;i++)for(let j=0;j<sides;j++){
    const a=i*(sides+1)+j,b=a+sides+1;
    index[k++]=a;index[k++]=a+1;index[k++]=b+1;
    index[k++]=b+1;index[k++]=b;index[k++]=a;
  }
  g.setIndex(new T.BufferAttribute(index,1));
  function vertex(i,j,u,v,along,distance,strength){
    const n=i*(sides+1)+j;
    pos.setXYZ(n,point.x,point.y,point.z);rgb.setXYZ(n,tint.r,tint.g,tint.b);
    uv.setXY(n,u,v);cut.setXYZ(n,along,distance,strength);
  }
  function finish(put,material){
    g.computeVertexNormals();const normal=g.attributes.normal;
    for(let a=0;a<count;a+=sides+1)join(normal,a,normal,a+sides);
    put(g,material);
    return normal;
  }
  return {pos,rgb,detail,vertex,finish};
}
function join(a,i,b,j){
  point.fromBufferAttribute(a,i).add(other.fromBufferAttribute(b,j)).normalize();
  a.setXYZ(i,point.x,point.y,point.z);b.setXYZ(j,point.x,point.y,point.z);
}

// Transport a flat pattern round the bend without twisting its grain. The
// last two control coordinates are width and thickness, not a fixed radius.
function path(rows,axis){
  const curve=new T.CatmullRomCurve3(rows.map(([x,y,z])=>vec(x,y,z)));
  const profile=new T.CatmullRomCurve3(rows.map((r,i)=>vec(r[3],r[4],i*9)));
  const center=vec(),width=vec(...axis),back=vec(),tangent=vec(),size=vec(),last=vec();
  let length=0;
  return (t,draw)=>{
    curve.getPoint(t,center);curve.getTangent(t,tangent);profile.getPoint(t,size);
    if(t>0)length+=center.distanceTo(last);
    last.copy(center);back.crossVectors(tangent,width).normalize();width.crossVectors(back,tangent);
    draw(center,width,back,size.x,size.y,length);
  };
}

// Four equal arcs: volar face, one gusset, nail side, opposite gusset.
// The free tip closes *along* the tangent. Turning the spline back through
// the pad would reverse the frame and leave a visible ring at the end.
const arc=6,sides=arc*4;
// One repeat of the hide, in millimetres. Pebbles stay below a stitch in width.
const hideRepeat=81;
function digit(rows,axis,seed,seam=.56,thenar=false){
  const last=rows.length-1,steps=last*7,cap=6,grid=strip(steps+cap+1,sides),sample=path(rows,axis);
  const tip=vec(...rows[last]).sub(vec(...rows[last-1])).normalize();
  const radius=rows[last][3];
  for(let i=0;i<=steps;i++)sample(i/steps,(center,width,back,w,h,length)=>{
    const t=i/7,grain=(.46*radius+.27*(w+h))*turn/hideRepeat;
    const turnBack=thenar?1-fade(1.05,2.41,t):0;
    const edge=seam+(Math.sign(seam)*1.16-seam)*turnBack;
    const active=fade(last-3.64,last-3.07,t)*(1-fade(last-.7,last-.29,t));
    for(let a=0;a<=(i===steps?cap:0);a++){
      const angle=a/cap*PI*.5,scale=cos(angle),u=length+.86*radius*angle;
      for(let j=0;j<=sides;j++){
        const phi=turn*j/sides-PI*.25,x=sin(phi),y=-cos(phi);
        // Shallow diagonal pleats gather on one side of a bent joint only.
        const bend=t+.19*x+.084*sin(phi*2+seed+t),d=bend-Math.round(bend);
        const fold=(bell((d+.24)*8)-.53*bell((d+.082)*9)+.35*bell((d-.27)*11))*active;
        const stress=.17+.83*bell((y-.66*sin(seed+t*1.72))*.96),ridge=fold*stress;
        const crown=active*bell(d*5);
        const pad=1+.041*y*sin(t*3.1+seed)-.087*ridge+.067*crown;
        const xx=x*(1+.115*y*y)*pad,yy=y*(1+.13*x*x)*pad;
        point.copy(center).addScaledVector(tip,.86*radius*sin(angle))
          .addScaledVector(width,w*xx*scale).addScaledVector(back,h*yy*scale);
        const wear=.14+.22*active*bell(d*4)+.29*fade(last-.88,last,t)+.088*sin(seed+3*phi+t*4);
        // The pads carry gun oil and lamp black. Knuckles are only rubbed dry.
        const grime=fade(last-1.5,last-.1,t)*(1-fade(-.7,.35,y));
        const web=bell(t*.82)*x*x;
        tint.copy(hide).lerp(rubbed,wear).multiplyScalar(.97-.36*ridge-.17*x*x+.05*cos(t*4.6-phi*3)-.31*grime-.35*web);
        grid.vertex(i+a,j,u/hideRepeat+seed,(j/sides-.625)*grain+seed*.7,
          u,h*(y*scale-edge+.054*sin(t*2+seed)),fade(.05,.67,t));
        grid.detail.setXYZW((i+a)*(sides+1)+j,bend,x,y,-active*stress);
      }
    }
  });
  return grid;
}
export function thumb(put,rows,axis,seam,palm){
  const grid=digit(rows,axis,.73,seam,true);
  grid.normal=grid.finish(put,'leather');inset(grid,palm);
}
// The root of the thumb is let into the palm. Where the two shells cross,
// share one normal and press the hide together, so the join reads as a
// tight fold in one glove and not as two solids with different light.
function inset(thumb,palm){
  const near=11,parts=[thumb,palm],best=parts.map(({pos})=>new Float32Array(pos.count).fill(near*near));
  const mate=parts.map(({pos})=>new Int32Array(pos.count).fill(-1));
  const a=thumb.pos.array,b=palm.pos.array,count=Math.min(thumb.pos.count,(sides+1)*30);
  for(let i=0;i<count;i++){
    const x=a[i*3],y=a[i*3+1],z=a[i*3+2];
    for(let j=0;j<palm.pos.count;j++){
      const dx=b[j*3]-x,dy=b[j*3+1]-y,dz=b[j*3+2]-z,d=dx*dx+dy*dy+dz*dz;
      if(d<best[0][i]){best[0][i]=d;mate[0][i]=j;}
      if(d<best[1][j]){best[1][j]=d;mate[1][j]=i;}
    }
  }
  const old=parts.map(({normal})=>normal.array.slice());
  parts.forEach(({pos,normal,rgb},s)=>{
    const them=parts[1-s].pos.array,facing=old[1-s];
    for(let i=0;i<pos.count;i++){
      const j=mate[s][i]*3;
      if(j<0)continue;
      point.fromBufferAttribute(pos,i);other.fromArray(facing,j);
      const lift=other.x*(point.x-them[j])+other.y*(point.y-them[j+1])+other.z*(point.z-them[j+2]);
      const weight=1-fade(0,near-1,lift),fold=1-.4*exp(-((max(0,lift)/(s?4.6:2.4))**2));
      point.fromArray(old[s],i*3).addScaledVector(other,weight).normalize();
      normal.setXYZ(i,point.x,point.y,point.z);
      rgb.setXYZ(i,rgb.getX(i)*fold,rgb.getY(i)*fold,rgb.getZ(i)*fold);
    }
  });
}
export function pivot(put,rows,axis,seam){digit(rows,axis,.73,seam).finish(put,'leather');}

// Join the side walls in the interdigital webs. The exposed parts of the
// SAME four loops are the palm's last row. Split UVs, but weld the normals.
function roots(digits){
  const rim=[];
  for(let i=0;i<digits.length-1;i++){
    const a=digits[i],b=digits[i+1];
    for(let j=0;j<=arc;j++){
      const l=arc+j,r=sides-j;
      point.fromBufferAttribute(a.pos,l).lerp(other.fromBufferAttribute(b.pos,r),.5);
      a.pos.setXYZ(l,point.x,point.y,point.z);b.pos.setXYZ(r,point.x,point.y,point.z);
      if(!j)b.pos.setXYZ(0,point.x,point.y,point.z);
      a.rgb.setXYZ(l,.124,.078,.051);b.rgb.setXYZ(r,.124,.078,.051);
      if(!j)b.rgb.setXYZ(0,.124,.078,.051);
    }
  }
  const edge=(id,start)=>{for(let j=0;j<arc;j++)rim.push([digits[id],start+j]);};
  const n=digits.length;
  for(let i=0;i<n;i++)edge(i,0);
  edge(n-1,arc);
  for(let i=n-1;i>=0;i--)edge(i,2*arc);
  edge(0,3*arc);
  return rim;
}

export function glove(put,wrist,axis,rows,fingers){
  const {origin,direction}=wrist;
  const row=(u,w,h)=>[...origin.clone().addScaledVector(direction,u).toArray(),w,h];
  const base=[row(47,31,25),row(31,32,25),row(16,30,23),row(0,28,22),...rows];
  const digits=fingers.map((r,i)=>digit(r,axis,.33*i+.076)),rim=roots(digits);
  const steps=(base.length-1)*5,around=rim.length,grid=strip(steps+1,around),sample=path(base,axis);
  const span=arc*fingers.length,step=around+1,from=vec(),to=vec(),start=vec(),end=vec();
  for(let i=0;i<=steps;i++)sample(i/steps,(center,width,back,w,h,u)=>{
    const blend=fade(steps-10,steps,i),wrist=bell((u-34)/14);
    for(let j=0;j<=around;j++){
      const a=j%(around/2),side=j<around/2||j===around?1:-1;
      // Give each knuckle a broad metacarpal ridge that dies into the wrist.
      const t=a<span?a/span:1+(a-span)/arc;
      const x=side*(t<=1?.85*(2*t-1):.85+.15*sin((t-1)*PI));
      const y=side*(t<=1?-.67-.33*sin(t*PI):.67*(2*t-3));
      const theta=Math.atan2(y,x),lobe=sin(PI*j/arc)**2;
      const tendon=fade(47,90,u)*max(0,y)*(.7+1.8*lobe);
      // Flesh has no arris: round the four-sided pattern in its own plane.
      const flesh=(abs(cos(theta))**2.5+abs(sin(theta))**2.5)**-.4;
      const tension=u+4*sin(3*theta+.2)+2*sin(theta*5+u*.12);
      const fold=bell((tension-33)/2.4)+.56*bell((tension-41)/2.3)-.36*bell((tension-37)/2.1);
      const pull=sin(u*.37+3*theta+1.6*cos(theta*2))*wrist;
      const relief=.72*pull-2.1*fold+.64*sin(4*theta+u*.043);
      point.copy(center).addScaledVector(width,cos(theta)*flesh*(w+relief)).addScaledVector(back,sin(theta)*flesh*(h+relief)+tendon);
      const [digit,k]=rim[j%around];
      if(blend){
        // The pinky root is set much further back than the middle. Hermite
        // interpolation avoids a reversal across the staggered knuckle row.
        const a=(steps-10)*step+j,lambda=(i-steps+10)*.1;
        from.fromBufferAttribute(grid.pos,a);to.fromBufferAttribute(digit.pos,k);
        const distance=from.distanceTo(to);
        start.fromBufferAttribute(grid.pos,a-step).sub(from).normalize();
        end.fromBufferAttribute(digit.pos,k+2*(sides+1)).sub(to).normalize();
        point.lerpVectors(from,to,blend)
          .addScaledVector(start,-distance*lambda*(1-lambda)**2)
          .addScaledVector(end,-distance*lambda**2*(1-lambda));
      }
      tint.copy(hide).lerp(rubbed,.14*lobe+.081*cos(theta*3+u*.17))
        .multiplyScalar((.91+.073*pull-.39*fold+.07*sin(x*11+u*.054))*(.47+.53*fade(12,24,u)));
      if(blend)tint.lerp(edgeTint.fromBufferAttribute(digit.rgb,k),blend);
      const dart=(min(j-span-arc,around-arc-j)/arc+.12)*20+1.6*sin(.054*u);
      grid.vertex(i,j,u/hideRepeat,j/around*2.3,u,dart,1-fade(steps-11,steps-1,i));
      grid.detail.setXYZW(i*step+j,u,x,y,1);
    }
  });
  const normals=grid.finish(put,'leather');
  for(const digit of digits)digit.normal=digit.finish(put,'leather');
  for(let j=0;j<around;j++){
    const [digit,k]=rim[j];join(normals,steps*(around+1)+j,digit.normal,k);
  }
  grid.normal=normals;return grid;
}

// A rolled double hem bears down on the glove. The excess shirt length
// fans into diagonal folds, with a different fall all round the forearm.
export function sleeve(put,origin,direction,axis,reach=370,tab){
  origin=vec(...origin);direction=vec(...direction).normalize();
  const width=vec(...axis),back=vec().crossVectors(direction,width).normalize();width.crossVectors(back,direction);
  const profile=[[31,28,23],[29,32,26],[28,36,30],[29,38,32],[31,39,33],[34,39,33],
    [38,38,32],[42,38,32],[55,39,33],[62,40,34],[65,41,35],[67,41,35],[69,38,32],[70,37,31],
    [73,38,33],[76,41,35],[80,44,39],[84,47,42],[89,48,43],[95,47,43],[101,47,43],[108,48,43],
    [116,49,44],[125,49,44],[135,50,45],[148,51,46],[163,51,46],[180,52,47],[205,54,49],[242,55,50],[reach,61,56]];
  // The top leaf overlaps the lower one. Set a real horn button into the
  // depression it makes in the cloth, in the same draw as the sleeve.
  const count=64,grid=strip(profile.length,count,false),centre=vec();
  const clasp=Math.round((tab??Math.atan2(width.z,-back.z))*count/turn);
  for(let i=0;i<profile.length;i++){
    const [u,w,h]=profile[i],loose=fade(69,88,u),fadeOut=1-fade(140,244,u);
    for(let j=0;j<=count;j++){
      const a=turn*j/count,x=sin(a),y=-cos(a);
      const hem=1.9*sin(a*2+.6)+.9*sin(a*5-.3)+.46*cos(a*7);
      const roll=sin(3*a+u*.027)+.48*cos(7*a-u*.035);
      const tuck=u+13*cos(a+.75)+5*sin(3*a+u*.043);
      const crease=bell((tuck-97)/6)+.85*bell((u-122+16*sin(a*2))/8)+.7*bell((tuck-166)/10);
      const cross=((j-clasp+count*1.5)%count/count-.5)*240;
      const seam=cross-14+.018*(u-49)**2;
      const lap=bell((seam+6)/9)-.89*bell((seam-2)/3);
      const pinch=bell(cross/9)*bell((u-50)/10);
      const folds=roll*(1.03+loose*3)+fadeOut*loose*(2.5*cos(a*5-u*.06)-7.6*crease)
        +(1-loose)*(2.5*lap-2*pinch+1.23*cos(4*a+.12*u));
      point.copy(origin).addScaledVector(direction,u);
      if(w)point.addScaledVector(direction,hem*(1+loose))
        .addScaledVector(width,x*(w+folds)).addScaledVector(back,y*(h+folds)-loose*2.1);
      if(j<count&&!cross&&(u===42||u===55))centre.addScaledVector(point,.5);
      const wear=.18*bell((u-31)/3)+.13*bell((u-65)/3)+.058*roll+.035*sin(u*.09+5*a);
      tint.copy(indigo).lerp(frayed,wear).multiplyScalar((.9+.036*folds-.31*loose*crease-.4*bell((u-70)/4))*(.38+.62*fade(0,4,i)));
      grid.vertex(i,j,u/262,(j-clasp)/count,u<69?j/count*240:u,u<69?min(u-31,66-u):x*45+11,
        u<69?fade(2,5,i)*(1-fade(10,12,i)):loose*.76);
    }
  }
  grid.finish(put,'linen');
  const angle=turn*clasp/count;
  const normal=vec().addScaledVector(width,sin(angle)).addScaledVector(back,-cos(angle));
  const tangent=vec().crossVectors(direction,normal);
  const rim=[[4.6,-2],[6.4,.7],[6.6,2.1],[6.1,2.8],[5.1,2.8],[4.4,2],[0,1.8]];
  const horn=strip(rim.length,24,false);
  for(let i=0;i<rim.length;i++)for(let j=0;j<=24;j++){
    const [r,h]=rim[i],x=r*cos(turn*j/24),y=r*sin(turn*j/24);
    point.copy(centre).addScaledVector(normal,h).addScaledVector(tangent,x).addScaledVector(direction,y);
    tint.setHex(i===3||i===4?0xc4a475:0x82694a);
    horn.vertex(i,j,x/18,y/18,x,y,-1);
  }
  horn.finish(put,'linen');
  return {origin,direction};
}
