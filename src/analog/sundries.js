import * as T from 'three';
import {Bench,circle,levels,plate,polygon} from './bench.js';
import {coat,grain,under} from './matter.js';

const {smooth:plain,stipple,brushed}=grain,HALF=Math.PI/2,TAU=Math.PI*2;
const steel=coat(0xa9a69a,.33,1,brushed,.45,under.steel);
const matt=coat(0x0a0908,.85,0,stipple,1),paper=coat(0xffffff,.82,0,stipple,.2);

// Push finished vertices around and tilt their normals to match.
function deform(bench,field,from=0){
  const {pos,nor}=bench,e=.0002,a=new T.Vector3(),n=new T.Vector3(),q=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),r=new T.Vector3(),s=new T.Vector3();
  for(let i=from*3;i<pos.length;i+=3){
    n.fromArray(nor,i);a.fromArray(pos,i);
    u.set(Math.abs(n.y)<.9?0:1,Math.abs(n.y)<.9?1:0,0).cross(n).normalize();v.crossVectors(n,u);
    field(q.copy(a));r.copy(a).addScaledVector(u,e);field(r);s.copy(a).addScaledVector(v,e);field(s);
    q.toArray(pos,i);r.sub(q).cross(s.sub(q)).normalize().toArray(nor,i);
  }
}

// Two food tins, opened with a hand opener and rinsed. Y is up; the shell is
// centred on its own middle, as the hanging and rolling poses expect.
export function tin(finish,art,index,half){
  const b=new Bench(),far=new Bench(),h=half*2000,r=48.6,lift=-half*1000;
  const body=[[r-.6,.9],[r+1.5,1.1],[r+2.1,2.3],[r+1.7,3.6],[r+.1,4.4],[r,6.4]];
  for(let y=h*.33,i=0;i<5;i++,y+=8.6)body.push([r,y-2.9],[r+.9,y-1.5],[r+1.25,y],[r+.9,y+1.5],[r,y+2.9]);
  body.push([r,h-6],[r+.1,h-4.6],[r+1.7,h-3.7],[r+2.3,h-2.2],[r+1.9,h-.7],[r+.5,h],[r-1.1,h-.5],[r-1.5,h-2.4]);
  // The opener leaves a rolled lip, bare on the inside.
  const rim=[[r-1.5,h-2.4],[r-1.9,h-5],[r-1.2,h-5.6],[r-.9,h-8],[r-.9,2.6],[r-3,1.7]];
  const shell=(b,sides)=>b.at(0,lift,0,()=>{
    b.turn(0,0,0,body,steel,{sides,crease:.5,wear:.8});
    b.turn(0,0,0,rim,{...steel,color:new T.Color(0x8f8a7b),rough:.41},{sides,crease:.5,wear:.9});
    b.turn(0,0,0,[[r-2,1.8],[r-9,1.8],[r-10.5,1.1],[r-17,1.1],[r-18.4,1.8],[.01,1.8]],{...steel,color:new T.Color(0x7d786a)},{sides,wear:.4});
    b.at(0,.9,0,()=>b.turn(0,0,0,[[r-.4,0],[r-3.2,.1],[r-4,-1.2],[r-16,-1.2],[r-17,-.5],[.01,-.5]],steel,{sides,wear:.8}),Math.PI);
  },-HALF);
  shell(b,52);shell(far,18);
  // Wrapper: the same ribs, a hair proud. Its missing part is bare metal.
  for(const [bench,sides] of [[b,64],[far,18]])bench.at(0,lift,0,()=>{
    const [u,v,w,k]=art.tins[index],z0=7,z1=h-7,first=bench.pos.length/3;
    const strip=body.filter(([,z])=>z>6.5&&z<h-7).map(([a,z])=>[a+.16,z]);
    bench.turn(0,0,0,[[r+.16,z0],...strip,[r+.16,z1]],{...steel,rough:.4},{sides,crease:.2,wear:0});
    for(let i=first;i<bench.pos.length/3;i++){
      const y=bench.pos[i*3+1]*1000-lift,column=(i-first)%(sides+1);
      bench.ink[i*3]=u+w*column/sides;bench.ink[i*3+1]=v+k*T.MathUtils.clamp((y-z0)/(z1-z0),0,1);bench.ink[i*3+2]=1;
    }
  },-HALF);
  // Lapped and soldered side seam.
  b.at(0,lift,0,()=>b.at(r+.1,0,0,()=>b.at(0,0,0,()=>b.slab(0,(h-9)/2+4.5,-.1,5.2,h-10,.55,.3,{...steel,color:new T.Color(0x8d897d)}),0,HALF)),0,-.42);
  // Punched from outside with a nail, so the burr stands inwards.
  b.at(0,h+lift-11.5,r+.2,()=>{
    b.turn(0,0,0,[[4.4,-.3],[3.6,-.1],[2.7,-.7],[2.2,-1.6]],steel,{sides:14});b.turn(0,0,-.35,[[2.75,0]],matt,{sides:12,front:true});
  });
  if(index===0)b.at(3,lift+h*.36,-4,()=>{
    // The lid was pushed back inside instead of being thrown away.
    b.sweep(circle(43.5,40),[[0,0],[0,.4]],steel,{front:true,back:true,wear:.9});
    b.turn(0,0,.4,[[36,0],[35,.8],[33,.8],[32,0]],steel,{sides:40});
  },-HALF+.62,.2);
  else for(const [x,z,t] of [[-14,8,.4],[11,-12,1.7],[17,15,2.6]])b.at(x,lift+3.4,z,()=>{
    // Three nuts, for the noise.
    const hex=Array.from({length:6},(_,i)=>[7.6*Math.cos(i*TAU/6),7.6*Math.sin(i*TAU/6)]);
    const rust=coat(0x4a2b1b,.74,.55,plain,1,under.steel);
    b.sweep(polygon(...hex),[[0,0],[0,5.6]],rust,{wear:.6});b.face(plate(polygon(...hex),circle(3.7,14)),5.6,rust);
    b.sweep(circle(3.7,14),[[0,5.6],[0,0]],rust,{wear:.3});
  },-HALF,0,t);
  const dents=index?[[1.1,.52,2.6,13,17],[4.3,.71,1.4,9,8]]:[[2.7,.34,3.4,15,14],[5.2,.63,1.9,8,19]];
  const field=q=>{
    const radius=Math.hypot(q.x,q.z);if(radius<.041)return;
    const a=Math.atan2(q.x,q.z),y=(q.y*1000-lift)/h;
    let push=0;
    for(const [at,level,depth,wide,tall] of dents){
      const d=Math.atan2(Math.sin(a-at),Math.cos(a-at))*r/wide,k=(y-level)*h/tall;push+=depth*Math.exp(-d*d-k*k);
    }
    // Cans stay round only at the seams.
    push+=.5*Math.sin(2*a+index)*Math.sin(Math.PI*T.MathUtils.clamp(y,0,1));
    const s=(radius-push*.001)/radius;q.x*=s;q.z*=s;
  };
  deform(b,field);deform(far,field);
  return levels(b.mesh(finish.solid),far.mesh(finish.solid));
}

// Remains of the paper band round a spool: glued once, torn on one side and
// standing off where the glue has let go.
export function spoolBand(finish,art){
  const b=new Bench(),tear=u=>u<.93?1:1-.19*Math.sin((u-.93)*171)**2-3*(u-.93);
  const at=(u,v)=>{
    const a=-1.05+2.37*u,r=72.9+3.4*Math.max(0,(u-.78)/.22)**2+.4*Math.sin(v*6+u*31),y=51+33*(v-.5)*tear(u)+16.5;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  };
  b.patch(40,4,at,paper,{ink:art.twine});
  b.patch(40,4,(u,v)=>at(1-u,v),{...paper,color:new T.Color(0x9b8258)});
  return b.mesh(finish.solid);
}
