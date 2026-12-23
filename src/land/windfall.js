import {Batch,point,radial,random,tau} from './mesh.js';
import {Skeleton,sweep} from './limbs.js';
import {tiles} from './bark.js';
import {Timber} from './carpentry.js';
import {Leaves} from './canopy.js';
import {hank} from './species.js';
import {waterY} from './terrain.js';

// A floor of burnt hollows and old logging cuts. The two low stumps are
// sawn clean and level, unlike the shattered spars in the standing water.
export const stumps=[[269.75,47.55],[317.85,123.5]];
export const snags=[[342.25,60.35,1.15,10.3,-2.1],[292.2,89.1,.95,7.7,.48],[302.2,105.9,.6,4.3,-.7],
  [256.6,58.9,.8,5.4,-.5],[274.8,135.9,.7,8.6,2.1,true],[346.4,111,.79,9.3,1.8]];

export function windfall(group,space,field,mat) {
  const r=random(3119),up=point(0,1,0);
  // One local batch per landmark so a distant turn cannot draw the whole wood.
  function broken(x,z,rad,height,az,fallen=false) {
    const foot=point(x,field.ground(x,z),z),bark=new Batch(),cuts=new Timber(),veil=new Leaves(),bones=new Skeleton(r);
    function limb(path,radii,color=0xb6b5b7,sides=10) {
      let len=0;
      for(let i=1;i<path.length;i++)len+=path[i].distanceTo(path[i-1]);
      const shape={path,radii,girth:radii[0],seed:r(),len,order:1};
      sweep(bark,shape,{tile:tiles.wet,sides,tint:color,gnarl:.13,ring:.25,collar:.11});
      return shape;
    }
    const w=rad*1.09;
    space.block(x-w,foot.y-.3,z-w,x+w,foot.y+height,z+w).round=rad;
    field.shade(x,z,rad*6.8,.75);field.shade(x,z,rad*2.7,.96);
    // Broad fluted buttresses go underground before the far ends of the
    // roots reappear as little elbows, wet on the lee side of the tree.
    for(let j=0;j<13;j++) {
      const a=tau*(j+r(-.29,.29))/13,l=rad*r(1.9,3.46),q=radial(foot,a,l);
      q.y=field.surface(q.x,q.z)-.17;
      const hip=radial(foot,a,.76*rad,r(.65,1.3)*rad);
      const tip=q.clone().lerp(hip,.38);tip.y=field.surface(tip.x,tip.z)+.035;
      limb([radial(foot,a,.38*rad,Math.min(height*.73,rad*r(1.43,3.13))),hip,
        radial(foot,a+.08,1.2*rad,.34*rad),tip,q],[.38*rad,.35*rad,.27*rad,.14*rad,.023],0x9c9890);
      field.shade(tip.x,tip.z,rad*.83,.77);
      if(j%3) {
        const a2=a+r(-.48,.48),q2=radial(q,a2,r(.5,1.2));q2.y=field.surface(q2.x,q2.z)-.12;
        limb([tip,radial(q,a2,.27,.27),q2],[.116*rad,.087*rad,.016],0xa69d95,6);
      }
    }
    if(height<1) {
      // Same ring centre for all vertices. The stock shader reads the
      // signed cross-cut coordinates to shade the exposed end grain.
      const centre=foot.clone().addScaledVector(up,height);
      const surface=v=>{const u=v.x-x,w=v.z-z;cuts.cut.push(u,w,-rad,rad);cuts.vertex(v,up,u/.67,w/.67,0xf3d4ac,.88);};
      surface(centre);
      const shape=[foot.clone().addScaledVector(up,-.53),foot,centre.clone().addScaledVector(up,-.12),centre];
      bark.twig(shape,[rad*1.18,rad*1.1,rad,rad],36,0xbfc2b7,.034,.78);
      for(let j=0;j<=36;j++) {
        const a=-j*tau/36;
        surface(radial(centre,a,rad*(1+.027*Math.sin(7*a))));
        if(j)cuts.index.push(0,j,j+1);
      }
      for(let j=0;j<7;j++) {
        const a=r(0,tau),q=radial(centre,a,rad*.96,.001);
        cuts.twig([q,radial(q,a+.11,-.06),radial(q,a,-r(.09,.26))],[.006,.004,.0003],4,0x492f1e);
      }
    } else {
      // Two split, hollow spars with a charred rift tapering towards the
      // roots. A few splinters still carry the pale colour of the heartwood.
      const seat=radial(foot,az,.11*rad,1.68*rad),elbow=radial(seat,az,.09*rad,rad*.85);
      limb([radial(foot,az,0,-1),foot,seat,elbow],[rad*1.23,rad*1.12,rad*.87,rad*.54],0x949094,24);
      for(const side of [-1,1]) {
        const a=az+side*1.57,broken=height*(side===1?1:.64);
        const root=radial(foot,a,rad*.42,.58*rad),joint=radial(seat,a,rad*.56,.38*rad);
        const torn=radial(root,a,rad*r(.48,1.33),broken-root.y+foot.y),reach=radial(torn,az,.47*side);
        const fork=joint.clone().lerp(reach,.58);
        const spar=limb([root,joint,radial(fork,a+.31,.09),reach,radial(reach,az,.04,.021)],
          [rad*.52,rad*.48,rad*.34,rad*.197,.002],side>0?0x989693:0x6e6b6a,18);
        for(let j=0;j<11;j++) {
          const b=r(0,tau),chip=radial(reach,b,r(.044,.128)*rad,-.19*rad),t=r(.45,1.61)*rad;
          cuts.twig([chip,radial(chip,b,.07,.24*t),radial(chip,b,.21,t)],
            [.09*rad,.074*rad,.002],5,j%3?0xb8a087:0x5e5448,.16,.72);
        }
        for(let j=0;j<5;j++) {
          const {p}=bones.at(spar,.31+j*.105),a=az+side*.87+j*2.41;
          const len=r(2.4,5.4)*rad*(1-.105*j),b=radial(p,a,len*.52,.37);
          const branch=limb([p,b,radial(b,a+.32,len*.24,-.06),radial(b,a+.14,len*.48,r(-.34,.82))],
            [.216*rad,.139*rad,.094*rad,.023],0x8d8781);
          const tip=branch.path[3];
          limb([b,radial(b,a+.93,len*.19,.26),radial(tip,a+.9,.51,1.17)],[.085,.046,.005],0x8d8277,6);
          if(j%2===0)bones.drape(branch,.14,.94,r(2.1,3.8),{gap:.108,thick:1.41,floor:foot.y+1.74});
        }
      }
      // A storm has laid a second trunk into the southern fork. Keep
      // headroom above the trail; only its grounded end bars the way.
      if(fallen) {
        const trunk=limb([point(265.6,-.46,137.7),point(266.6,.48,137.35),point(268.6,1.94,137),
          point(271,3.33,136.7),point(274.7,4.72,136.32),point(277.1,5.81,136.75)],
          [.57,.51,.44,.34,.27,.17],0x9f9d94,18);
        for(let i=0;i<8;i++) {
          const {p}=bones.at(trunk,.26+.094*i),a=1.72+i*2.41;
          const branch=limb([p,radial(p,a,.7,.53),radial(p,a+.42,1.31,.73),radial(p,a+.21,r(1.4,2.53),1.04)],
            [.13,.08,.047,.007],0x979084,8);
          bones.drape(branch,.18,.72,1.67,{floor:2.52});
        }
        bones.drape(trunk,.42,.86,2.24,{floor:2.43,thick:1.22});
        for(let i=0;i<10;i++) {
          const t=(i+.5)/22,{p,girth}=bones.at(trunk,t);
          const w=girth+.19;
          if(p.y-girth>field.surface(p.x,p.z)+1.82)break;
          space.block(p.x-w,p.y-girth,p.z-girth,p.x+w,p.y+girth,p.z+girth);
          field.shade(p.x,p.z,w*2,.59);
        }
      }
      for(const [i,v] of bones.veils.entries())hank(veil,{...v,rank:0},i%4,false,.93);
      mat.drape(group,veil);
    }
    bark.add(group,mat.willow);cuts.add(group,mat.sawn);
  }
  for(const stem of snags)broken(...stem);
  for(const [x,z] of stumps)broken(x,z,.388,.69,0);
  // Last year's high-water line: clusters of knees rise up in the drowned
  // timber. They sit either side of the ford and never close it.
  const toes=new Batch();
  for(let j=0;j<70;j++) {
    const x=r(281,309),z=r(74,115);
    for(let k=0;k<5;k++) {
      const X=x+r(-.96,.96),Z=z+r(-.96,.96),y=field.surface(X,Z);
      if(y<waterY-.46||y>waterY+.31||Math.abs(Z-94-(X-293)*.23)<2.2)continue;
      const a=r(0,tau),h=r(.22,.72),w=r(.047,.12),p=point(X,y-.24,Z),q=radial(p,a,r(.04,.26),h+.24);
      const knee=radial(p,a,.03,h*.65+.24);
      toes.twig([p,radial(p,a,.03,.25),knee,q,radial(q,a,.01,.057),radial(q,a,.01,.085)],
        [w*2.5,w*1.49,w*1.04,w*.77,w*.68,.001],9,0xafaba5,.18,.74);
      field.shade(X,Z,w*4,.76);
    }
  }
  toes.add(group,mat.willow);
}
