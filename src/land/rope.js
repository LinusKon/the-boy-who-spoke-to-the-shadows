import {MeshStandardMaterial} from 'three';
import {Batch,point,tau} from './mesh.js';

// Arc length in circumferences, so rope of any weight gets the same
// three-strand lay. Whipping and eye splices have their own silhouettes.
function strand(b,path,w=.013,c=0xa27a4f) {
  b.twig(path,path.map(()=>w),w>.02?12:8,c,0,tau*w);
}
function coil(b,p,turns,width,thickness) {
  const path=[];
  for(let i=0;i<=turns*14;i++) {
    const angle=i*tau/14;
    path.push(point(p.x+width*Math.cos(angle),p.y-i*thickness/7,p.z+width*Math.sin(angle)));
  }
  strand(b,path,thickness,0xd4a964);
}
// A compact overhand stopper, with a long narrow exit trailing the knot.
function knot(b,p,w,rotation,tail=false) {
  const path=[];
  for(let i=0;i<=36;i++) {
    const a=i*tau/36,u=rotation+a*2,r=w*(1.62+.62*Math.cos(3*a));
    path.push(point(p.x+r*Math.cos(u),p.y+w*1.48*Math.sin(3*a),p.z+r*Math.sin(u)));
  }
  strand(b,path,w*.81,0xaa8659);
  if(tail) {
    const end=path[0];
    strand(b,[end,point(end.x+w,end.y-1.67*w,end.z),point(end.x+.4*w,end.y-w*3.92,end.z)],w*.82);
    for(let j=0;j<6;j++)strand(b,[point(end.x+.4*w,end.y-w*3.89,end.z),
      point(end.x+w*Math.sin(j),end.y-(5+.24*j)*w,end.z+w*Math.sin(2.4*j))],.001,0xbfa478);
  }
}

export function ropes(group,seat) {
  const fixed=new Batch(),moving=new Batch();
  const hemp=new MeshStandardMaterial({vertexColors:true,roughness:.84});
  hemp.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 hemp;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      hemp=uv;`);
    s.fragmentShader='varying vec2 hemp;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float lay=hemp.x+hemp.y*.648;
      float contact=(1.-smoothstep(.04,.19,fwidth(lay)));
      float one=6.283185*3.*lay;
      float fibre=sin((hemp.x*35.-hemp.y*19.)*6.283185);
      diffuseColor.rgb*=.89+contact*(.163*sin(one)-.38*pow4(.5+.5*cos(one)))
        +.088*fibre*(1.-smoothstep(.006,.016,length(fwidth(hemp))));`);
  };
  strand(fixed,[point(140.66,.015,138.35),point(140.68,6.6,138.35),point(140.68,8.59,138.35),
    point(140.738,8.669,138.35),point(141.14,8.72,138.35)],.024);
  for(let i=0;i<13;i++)knot(fixed,point(140.66+i*.0014,.38+i*.49,138.35),.022,i*1.31);
  coil(fixed,point(140.68,8.36,138.35),9,.024,.0047);
  for(const x of [-.46,.46]) {
    // Tie around, not through, the limb. Both lower forks share one
    // stem, meeting above the seat in a whipped eye.
    const width=.365+.05*x;
    const hoop=[];
    for(let j=0;j<=50;j++){
      const a=Math.PI+tau*j/25;
      hoop.push(point(135+x+.032*j/25-.034,9.027+width*Math.cos(a),133-.12*Math.abs(x)+width*Math.sin(a)));
    }
    strand(fixed,hoop,.017,0x957048);
    strand(moving,[point(x,-.32,-.045),point(x,-.46,0),point(x,-7.93,0)],.014);
    coil(moving,point(x,-7.857,0),9,.016,.0045);
    for(const z of [-.134,.134]) {
      strand(moving,[point(x,-7.906,0),point(x,-8.492,z),point(x,-8.608,z)],.011);
      knot(moving,point(x,-8.597,z),.013,z*13+x,true);
      // Dark socket where the end rubs the board.
      strand(moving,[point(x,-8.489,z),point(x,-8.504,z)],.019,0x392815);
    }
  }
  fixed.add(group,hemp);
  moving.add(seat,hemp);
}
