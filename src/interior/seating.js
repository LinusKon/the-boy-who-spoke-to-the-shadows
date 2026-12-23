import {drift} from './form.js';
import {limb,skin} from './sculpt.js';
import {smooth} from '../rules.js';

// Country joinery: legs run through from floor to crest, turned parts have a
// square block left where a rail is mortised in, arrises are worn unevenly.
const pi=Math.PI, pale=0xc9a877;
const mix=(a,b,t)=>a+(b-a)*t;

// A board with rounded edges that have lost a little more in some places than
// in others. y is the top face; the grain runs along x.
function plank(k,mat,color,x0,x1,z0,z1,y,thick,{r=.007,worn=pale,seed=1,rub=.4,nu=22,nv=6}={}) {
  const w=x1-x0,d=z1-z0;
  const ring=[[0,0],[.35,.05],[.72,.3],[1,1],[1,2],[.8,2.6],[0,3]];
  const edge=(t,i,cut)=>{
    // Around the board: long front, end grain, back, end grain.
    const n=2*(nu+nv),q=t*n;
    const [a,b,nx,nz]=q<nu?[q/nu,1,0,1]:q<nu+nv?[1,1-(q-nu)/nv,1,0]:q<2*nu+nv?[1-(q-nu-nv)/nu,0,0,-1]:[0,(q-2*nu-nv)/nv,-1,0];
    const lost=cut*(1+.9*drift(a*w*9+seed,b*d*9))*(1+(a===0||a===1)*(b===0||b===1)*1.2);
    const [o,h]=ring[i],inset=lost*(i<4?1-Math.sqrt(1-(1-o)**2):i>4?1-o:0);
    return [x0+a*w-nx*inset-(a===0?-1:a===1?1:0)*(nz?inset*.7:0),y-(h<=1?h*lost:h===2?thick*.55:h===2.6?thick-r*.5:thick),z0+b*d-nz*inset-(b===0?-1:b===1?1:0)*(nx?inset*.7:0),
      1,h>0&&h<=1?rub*(.65+.8*drift(a*w*13+seed,b*d*7+h)):0];
  };
  const top=(u,v)=>{
    const a=u,b=v;
    return [mix(x0+r,x1-r,a),y+.0009*drift(a*w*3+seed,b*d*8),mix(z0+r,z1-r,b),1,rub*.75*smooth(.35,.95,drift(a*w*2.3+seed,b*d*3.7))];
  };
  skin(k,mat,color,nu,nv,top,{w,h:d,worn});
  skin(k,mat,color,2*(nu+nv),6,(u,v)=>edge(u%1,Math.round(v*6),r),{w:2*(w+d),h:thick+.02,worn});
}

const lathe=[[.0,.0],[.017,.0],[.021,.004],[.021,.014],[.017,.03],[.0145,.05],[.021,.062],[.024,.075],[.0215,.089],[.0165,.098],[.0165,.106],[.0195,.112],
  [.0205,.2],[.0235,.29],[.026,.375],[.0235,.41],[.0165,.43],[.0165,.437],[.0245,.446],[.027,.46],[.0245,.474],[.017,.483],[.0175,.49],[.024,.5]];
// Scaled so the turning ends where the square block of the joint begins.
function leg(k,mat,color,x,z,h,block,{size=1,out=0,sides=14}={}) {
  const turn=h-block;
  k.at(x,0,z,0,()=>{
    k.turned(mat,color,0,0,0,lathe,1.24*size,turn/.5,sides);
    k.eased(mat,color,0,turn+block/2,0,.062*size,block,.062*size,.006);
    if(out) for(const s of [-1,1]) k.ball('varnish',0x4e3020,s*.012,turn+block*.55,out*.0312*size,.0105,.0105,.004);
  });
}

const swell=(w,h=w,f=.32)=>t=>[w*(1-f+f*Math.sin(pi*t)),h*(1-f+f*Math.sin(pi*t))];

// Side table, desk or settle: boards with a hairline between them on a frame
// of rails. Old barn benches keep their stouter build in family.js.
export function deskFrame(k,w,d,h,color,seed) {
  const boards=d>.7?4:3,wood='varnish';
  let z=0;
  for(let i=0;i<boards;i++) {
    const wide=d/boards*(1+.13*Math.sin(i*2.4+seed)*(i<boards-1?1:0)),end=i===boards-1?d:z+wide;
    plank(k,wood,color,0+.0015*(i%2),w-.0015*(i%2),z,end-.0016,h-.0004*(i%2),.034,{seed:seed+i*7,r:.0062,nu:Math.round(w*9),nv:2,rub:.42});
    z=end;
  }
  k.box('varnish',0x20130c,w/2,h-.03,d/2,w-.06,.012,d-.05);
  const rail=.104,y=h-.034-rail/2;
  for(const s of [-1,1]) {
    k.box(wood,color,w/2,y,d/2+s*(d/2-.076),w-.17,rail,.02);
    k.box(wood,color,w/2+s*(w/2-.076),y,d/2,.02,rail,d-.17);
    // A scratched bead along the lower edge catches the lamp.
    limb(k,wood,color,[[.1,y-rail/2+.004,d/2+s*(d/2-.0655)],[w-.1,y-rail/2+.004,d/2+s*(d/2-.0655)]],()=>[.0042],{n:1,sides:6,worn:pale});
  }
  for(const x of [.078,w-.078]) for(const at of [.078,d-.078]) leg(k,wood,color,x,at,h-.034,Math.min(.17,h*.27),{size:h>.7?1.1:.98,out:at>d/2?1:-1,sides:12});
  if(h<.7) for(const x of [.078,w-.078]) limb(k,wood,color,[[x,.16,.09],[x,.162,d/2],[x,.16,d-.09]],swell(.0125),{n:4,sides:7,worn:pale});
}
