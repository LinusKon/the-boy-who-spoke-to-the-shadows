import {BufferAttribute,BufferGeometry,Quaternion} from 'three';
import {drift} from './form.js';
import {husk,thatch} from './haystack.js';
import {opening,within} from './nook.js';
import {random} from '../land/mesh.js';
import {smooth} from '../rules.js';

const pi=Math.PI, still=new Quaternion();
const ochres=[0xc08a45,0xe8c27a,0x946339,0xcfa65a,0x805a38,0xe9d9a2,0x9c7432,0xb9a066,0x8f8a4e];

// A stem anywhere in the hole: folded along its rib, bowed, frayed at one end.
const straw=new BufferGeometry(), joints=[0,.36,.72,1];
{
  const n=joints.length*3,index=[];
  for(const [id,size] of [['position',3],['normal',3],['uv',2]]) straw.setAttribute(id,new BufferAttribute(new Float32Array(n*size),size));
  for(let j=1;j<joints.length;j++) for(let i=1;i<3;i++) {const c=j*3+i;index.push(c-4,c-1,c-3,c-3,c-1,c);}
  straw.setIndex(index);
}
export function stem(k,r,a,b,thick,color,bend=r(-.09,.09),tip=r(.1,.9)) {
  const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d),t=d.map(v=>v/l);
  // Any frame across the stem will do. It rolls slowly from root to tip.
  const h=Math.abs(t[1])<.9?[0,1,0]:[1,0,0],u=[h[1]*t[2]-h[2]*t[1],h[2]*t[0]-h[0]*t[2],h[0]*t[1]-h[1]*t[0]],m=Math.hypot(...u);
  for(let i=0;i<3;i++) u[i]/=m;
  const v=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]],roll=r(0,pi),twist=r(-1.3,1.3),dir=r(0,2*pi);
  const {position,uv}=straw.attributes;
  for(let j=0,i=0;j<joints.length;j++) {
    const s=joints[j],bow=bend*l*4*s*(1-s),q=roll+twist*s,c=Math.cos(q),e=Math.sin(q),w=thick*(j===3?tip:j===1?1.12:1);
    const x=bow*Math.cos(dir),y=bow*Math.sin(dir);
    for(let f=-1;f<=1;f++,i++) {
      const p=x+w*(f*c-(f?0:-.55)*e),o=y+w*(f*e+(f?0:-.55)*c),fray=j===3&&f?w*2.2:0;
      position.setXYZ(i,a[0]+d[0]*s+u[0]*p+v[0]*o+t[0]*fray,a[1]+d[1]*s+u[1]*p+v[1]*o+t[1]*fray,a[2]+d[2]*s+u[2]*p+v[2]*o+t[2]*fray);
      uv.setXY(i,.5+f*.5,s);
    }
  }
  straw.computeVertexNormals();
  k.stamp(straw,'husk',color,0,0,0,1,1,1,still);
}

// Where he has pushed his fingers through. Nothing was cut: the hole is what
// a few hundred stems happen to leave free, and some cross it anyway.
const peeps={
  box2:[[0,0,.082,.041,.22],[-.156,.052,.036,.017,-.5],[.143,-.064,.05,.015,.3]],
  hay:[[0,.002,.078,.043,-.3],[.15,.046,.041,.018,.6],[-.135,-.062,.044,.016,-.2]],
  loft:[[0,0,.084,.040,-.12],[-.147,-.05,.043,.019,.4],[.158,.057,.034,.016,-.7]],
  gallery:[[0,-.002,.08,.042,.34],[.146,-.047,.048,.017,-.3],[-.15,.06,.037,.017,.2]]
};
export function burrow(k,hide,room) {
  const holes=peeps[room],r=random(room.length*977+room.charCodeAt(0)*31),mid=[.775,.851,1.044];
  // Above one: clear air. Zero and less: matted hay.
  const clear=(x,y)=>{
    let best=-9;
    for(const [cx,cy,a,b,turn] of holes) {
      const u=x-cx,v=y-cy,c=Math.cos(turn),s=Math.sin(turn),p=(u*c+v*s)/a,q=(v*c-u*s)/b,l=Math.hypot(p,q),t=Math.atan2(q,p);
      best=Math.max(best,1+(1+.24*drift(t*2.1+cx*90,cy*50)+.13*drift(t*5.3,cx*70+3)-l)*1.7);
    }
    return best;
  };
  opening(k,hide,mid[2],holes.map(([x,y,a,b])=>({x:mid[0]+x,y:mid[1]+y,w:a*1.75,h:b*1.75})),
    {glow:2.9,cold:2.2,stays:.7,bounce:[mid[0],mid[1]-.06,-.27],ambient:.06});
  k.mats.husk??=husk();
  within(k,hide,3.2,()=>k.at(mid[0],mid[1],0,0,()=>{
    const pick=()=>ochres[Math.floor(r(0,ochres.length))],front=mid[2];
    // Matted rim, set back from every hole so that only stems reach its edge.
    for(const [z,c,start,grow] of [[1.082,0xcdbb90,.2,1.5],[1.125,0x9b8b66,.7,1.36]]) thatch(k,c,44,7,(u,v)=>{
      const t=2*pi*u,c=Math.cos(t),s=-Math.sin(t);
      let near=.03;
      while(near<.33&&clear(near*c,near*s)>.1) near+=.006;
      for(let q=near;q<.3;q+=.012) if(clear(q*c,q*s)>.55) near=q+.012;
      near*=grow*(1+.12*drift(u*31,z*40));
      const far=Math.min(.47/Math.max(.001,Math.abs(c)),.29/Math.max(.001,Math.abs(s))),q=near+(Math.max(far,near+.04)-near)*v;
      return [q*c,q*s,z+.02*drift(q*c*21,q*s*21+z)-.03*v,.55+.45*smooth(.5,0,v)];
    },'fold',2.2,.42,start);
    // Stems across the front, at every depth. The clear air decides who stays.
    const deep=[[1300,1.03,1.125,.05,.21,.0011,.0027],[420,.985,1.05,.07,.26,.001,.0023],[120,.945,1.0,.08,.25,.0009,.0019]];
    for(const [layer,[count,z0,z1,l0,l1,t0,t1]] of deep.entries()) for(let i=0,tries=0;i<count&&tries<count*5;tries++) {
      const scale=(z0-.812)/.232,x=r(-.4,.4)*Math.max(.62,scale),y=r(-.235,.235)*Math.max(.62,scale),l=r(l0,l1),q=r(0,1)<.55?r(-.6,.6)+(r()<.5?0:pi):r(0,2*pi);
      const dx=l*Math.cos(q)/2,dy=l*Math.sin(q)/2,za=r(z0,z1),zb=za+r(-.035,.035);
      let cross=0,inside=-9;
      for(let j=0;j<=6;j++) {
        const s=j/3-1,z=za+(zb-za)*(s*.5+.5),f=(front-.812)/(z-.812),open=clear((x+dx*s)*f,(y+dy*s)*f);
        inside=Math.max(inside,open);if(open>1) cross++;
      }
      // Its tip may lean in; a dozen lie right across.
      const across=layer===0&&cross>3&&r()<.035&&l<.2;
      if(!across&&(cross>1||inside>1.35||inside>.72&&r()<.45)) continue;
      const bright=smooth(-1.6,.9,inside);
      stem(k,r,[x-dx,y-dy,za],[x+dx,y+dy,zb],across?r(.0006,.0012):r(t0,t1),pick(),r(-.08,.08)*(.4+.6*bright));
      i++;
    }
    // A broken head of oats, and the stem he keeps chewing.
    const ear=(a,b,n)=>{
      stem(k,r,a,b,.0011,0xd9b468,.03,.5);
      for(let i=0;i<n;i++) {
        const t=1-i*.024,s=i%2?1:-1,p=a.map((v,c)=>v+(b[c]-v)*t);
        stem(k,r,p,[p[0]+s*r(.004,.009),p[1]+r(.004,.013),p[2]+r(-.006,.006)],.0022,i%3?0xf0cf83:0xd7ab58,0,.12);
        stem(k,r,[p[0]+s*.006,p[1]+.009,p[2]],[p[0]+s*r(.01,.02),p[1]+r(.026,.04),p[2]+r(-.01,.01)],.00035,0xf2dc9c,.05,.2);
      }
    };
    const [sx]=holes[1],lean=Math.sign(sx);
    ear([lean*.12,-.17,1.0],[lean*.062,.012,1.04],11);
    // Walls of the hole: pressed flat by a shoulder, never tidy.
    const wall=(at,strip,w,h,color,start)=>thatch(k,color,18,10,(u,v)=>{
      const lump=.017*drift(u*7+start*9,v*5)+.008*drift(u*19,v*17+start*7);
      return [...at(u,v,lump),.62+.38*(.5+.5*drift(u*7+start*9,v*5))];
    },strip,w,h,start);
    wall((u,v,o)=>[-.275-o,.18-.36*v,1.12-.74*u],'fold',.74,.36,0xb9a67c,.1);
    wall((u,v,o)=>[.275+o,.18-.36*v,.38+.74*u],'fold',.74,.36,0xc2ae82,.5);
    wall((u,v,o)=>[.29-.58*u,.18-.36*v,.385-o],'cut',.58,.36,0xa39270,.3);
    wall((u,v,o)=>[-.3+.6*u,.158+o,1.12-.74*v],'fold',.6,.74,0xa8966c,.8);
    wall((u,v,o)=>[-.3+.6*u,-.158-o,.38+.74*v],'fold',.6,.74,0xcab588,.25);
    const sides=[[-1,0],[1,0],[0,1],[0,-1]];
    for(let i=0;i<760;i++) {
      const [sx,sy]=sides[i%4],back=i%9===0,z=back?.4:r(.42,1.03),a=r(-1,1),l=r(.05,.21),root=[sx?sx*.275:a*.27,sy?sy*.157:a*.15,z];
      if(back){root[0]=r(-.26,.26);root[1]=r(-.15,.15);}
      const into=r(.004,.055),swing=r(-1,1),rise=r(-1,1),n=Math.hypot(swing,rise)||1;
      const tip=back?[root[0]+swing/n*l,root[1]+rise/n*l*.6,z+into]:[root[0]-sx*into+(sx?0:swing/n*l),root[1]-sy*into+(sy?0:swing/n*l*.7),z+rise/n*l];
      // Nothing may poke him in the eye.
      const near=Math.hypot(tip[0],tip[1],tip[2]-.812);
      if(near<.125) continue;
      stem(k,r,root,tip,r(.0009,.0024),pick());
    }
  }),{cast:false});
}
