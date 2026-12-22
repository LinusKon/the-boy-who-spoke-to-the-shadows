import {MeshStandardMaterial,Vector3} from 'three';
import {random,tau} from './mesh.js';

const X=115,Z=31.715;
export function troughFooting(space,field) {
  const y=space.ground(X,Z);
  const body=space.block(X-2.06,y-.18,Z-.765,X+2.06,y+.75,Z+.765);
  field.flattened.push({body});
  for(const x of [-1.4,0,1.4])field.shade(X+x,Z,1.57,.85);
}

// Rain water over a year of leaves. Refract each eye ray into the box and
// shade the zinc, sludge or leaf it meets; the lamp and the low sun then
// light the contents through the ordinary surface response.
function stillWater(origin) {
  const water=new MeshStandardMaterial({roughness:.055});
  water.onBeforeCompile=shader=>{
    shader.uniforms.basin={value:origin};
    shader.fragmentShader=`uniform vec3 basin;
      float sludge(vec2 p) {
        return .5+.2*sin(p.x*7.1+1.7*sin(p.y*4.3))+.17*sin(p.y*11.7-1.3*sin(p.x*9.1))+.13*sin(dot(p,vec2(23.,17.))+sin(p.x*31.));
      }
      // Sunken leaves: one to a cell, faded into the silt with distance.
      vec2 sunken(vec2 p,float px) {
        vec2 id=floor(p/.17),f=p/.17-id-.5;
        vec3 h=fract(vec3(id.xyx)*vec3(.1031,.1030,.0973));
        h+=dot(h,h.yxz+33.33);h=fract((h.xxy+h.yzz)*h.zyx);
        f-=(h.xy-.5)*.42;
        float a=6.2831853*h.z,c=cos(a),s=sin(a);
        f=vec2(c*f.x+s*f.y,c*f.y-s*f.x);
        float along=f.x/.31,w=.125*(1.-along*along)*(1.+.3*along),e=max(px/.17,.012);
        float leaf=(1.-smoothstep(-e,e,abs(f.y)-w))*step(abs(along),1.);
        return vec2(leaf*step(.31,h.y),h.x-.3*exp(-abs(f.y)*90.));
      }\n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 toEye=(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 at=cameraPosition-toEye-basin;
        vec3 up=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
        vec3 ray=refract(-normalize(toEye),up,.7502);
        vec2 side=(mix(vec2(-1.),vec2(1.),step(0.,ray.xz))*vec2(1.955,.67)-at.xz)/(ray.xz+mix(vec2(-1e-4),vec2(1e-4),step(0.,ray.xz)));
        float drop=(at.y-.075)/max(.05,-ray.y),path=min(drop,min(side.x,side.y));
        vec3 bed=at+ray*path;
        float px=length(fwidth(at.xz)),fine=1.-smoothstep(.012,.05,px);
        float mud=mix(.5,sludge(bed.xz),fine);
        vec3 tone;
        if(drop<=min(side.x,side.y)) {
          tone=mix(vec3(.063,.048,.025),vec3(.142,.112,.061),mud);
          vec2 leaf=sunken(bed.xz,px);
          tone=mix(tone,mix(vec3(.22,.115,.037),vec3(.31,.215,.082),leaf.y),leaf.x*.86);
        } else {
          // White lime above, algae hanging down from the water line.
          float run=side.x<side.y?bed.z:bed.x;
          float streak=.5+.27*sin(run*37.+2.*sin(run*9.))+.2*sin(run*83.);
          tone=mix(vec3(.23,.225,.18),vec3(.066,.085,.028),smoothstep(.12,.5,bed.y+.17*streak));
          tone*=.62+.5*streak*fine;
        }
        // The rim shades the near edge of the bed and all four corners.
        float corner=min(1.955-abs(bed.x),.67-abs(bed.z))+.4*(bed.y-.07);
        tone*=.42+.58*smoothstep(.0,.3,corner);
        diffuseColor.rgb=mix(vec3(.026,.024,.0105),tone,exp(-path*vec3(1.72,1.83,2.94)));
      `)
      .replace('#include <aomap_fragment>',`
        // The paddock trees and fence stand between the low sky and this water.
        vec3 bounce=reflect(-normalize(toEye),up);
        float bearing=atan(bounce.z,bounce.x+.0001);
        float crowns=.38+.07*sin(bearing*9.)+.045*sin(bearing*23.+1.)+.03*sin(bearing*51.);
        reflectedLight.indirectSpecular*=mix(.09,.62,smoothstep(crowns-.11,crowns+.17,bounce.y));
        #include <aomap_fragment>
      `);
  };
  return water;
}

// Timber box lined with zinc. Break up the rim with angle plates, washers
// and the wet discoloured band above the water, not another plank texture.
export function trough(k) {
  const iron=0x5d4634,steel=0xa09077,brass=0x99754b;
  const boards=[0x4e392a,0x745c43,0xab8d68,0x947149];
  const r=random(1931);
  k.mats.still=stillWater(new Vector3(X,k.space.ground(X,Z),Z));
  function wall(len) {
    boards.forEach((c,i)=>k.eased('oak',c,0,.031+.205*i,0,len,.208,.093,.006));
    k.eased('iron',steel,0,.746,0,len,.016,.102,.006);
    k.box('iron',steel,0,.61,-.0475,len-.006,.274,.007);
    k.box('iron',0x53603d,0,.512,-.052,len,.09,.002);
    for(let i=0;i<7;i++){
      const x=r(-len*.39,len*.39),l=r(.05,.166);
      k.panel('streaks',0x726049,x,.735-l*.48,-.054,.075,l,Math.PI);
    }
    const t=len/2-.057;
    for(const x of len>3?[-t,-.66,.66,t]:[-t,t]){
      k.eased('iron',iron,x,.358,.051,.107,.762,.011,.003);
      for(let i=0;i<4;i++)k.at(x,.064+.193*i,.058,0,()=>{
        k.cyl('iron',steel,0,0,0,.024,.006,1,12);
        k.cyl('iron',iron,0,.007,0,.016,.011,.968,6);
      },Math.PI/2);
    }
  }
  k.cluster('yard.trough',0,()=>k.at(X,k.space.ground(X,Z),Z,0,()=>{
    for(const s of [-1,1]) {
      k.at(0,0,.715*s,s<0?Math.PI:0,()=>wall(3.923));
      k.at(2*s,0,0,s*Math.PI/2,()=>wall(1.526));
    }
    const waterY=(x,z)=>.535+.003*Math.sin(12*x-8*z)+.002*Math.cos(10*z+3*x)
      +.0024*Math.sin(Math.hypot(x-1.43,z+.23)*41)/(1+3*Math.abs(x-1.43));
    k.drape(0xffffff,78,27,(u,v)=>{const x=3.91*u-1.955,z=1.34*v-.67;return [x,waterY(x,z),z];},'still');
    k.detail(()=>{
      // Duckweed collects at the leeward corners, away from the ballcock.
      for(const [x,z] of [[-1.81,-.44],[-1.83,.49],[-1.51,.62]])for(let j=0;j<33;j++) {
        const a=r(0,tau),d=r(0,.227),X=x+d*Math.sin(a),Z=z+d*Math.cos(a);
        if(X< -1.92||Math.abs(Z)>.64)continue;
        k.ball('foliage',j%4===0?0xaba441:0x809341,X,waterY(X,Z)+.0015,Z,.014,.003,.011);
      }
      k.shade(1.235,-.23,.322,.276,.54);
      k.ball('iron',0xb4662c,1.25,.56,-.23,.198,.154,.154);
      k.beam('iron',brass,1.336,.59,-.23,1.812,.755,-.23,.007);
      k.beam('iron',steel,2.066,-.09,-.23,2.066,.795,-.23,.022);
      k.line('iron',steel,[[2.066,.795,-.23],[2.063,.816,-.23],[2.042,.829,-.23],[1.82,.829,-.23]],.027);
      for(const x of [1.92,2.021])k.beam('iron',brass,x,.829,-.23,x+.031,.829,-.23,.031);
      k.cyl('iron',brass,1.822,.799,-.23,.036,.105);
      k.cyl('iron',brass,1.822,.722,-.23,.025,.057);
      k.ball('iron',iron,1.821,.752,-.23,.078,.036,.106);
      k.cyl('iron',iron,1.822,.872,-.23,.01,.049);
      for(let i=0;i<4;i++)k.at(1.822,.895,-.23,i*tau/4,()=>{
        k.line('iron',0x872b1e,[[0,0,0],[.054,0,0],[.042,0,.013],[.034,0,.034],[.012,0,.043],[0,0,.054]],.0056);
      });
    });
  }));
}
