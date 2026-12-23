import {crumple,drift,gather} from './form.js';
import {fine,power,skin,stitch} from './sculpt.js';
import {wire} from './sweep.js';
import {smooth} from '../rules.js';

// Clothes that have been worn, hung by the loop inside the neck. All of the
// weight goes to that one point: shoulders slide down, folds fan out from it.
const pi=Math.PI, brass=0xa98249, iron=0x3a3029;
const mix=(a,b,t)=>a+(b-a)*t;
// Closed tubes start at the back, where the wall hides the joint.

export function hook(k,x,y) {
  // Cast double hook: a long prong for coats, a short one for a hat below.
  k.eased('iron',iron,x,y-.017,.006,.026,.108,.011,.004);
  for(const s of [.034,-.036]) k.ball('iron',brass,x,y-.017+s,.0125,.0095,.0095,.005);
  wire(k,'iron',iron,[[x,y+.006,.008],[x,y-.004,.055],[x,y+.006,.105],[x,y+.043,.132]],s=>.0064-.0022*s,{sides:7,step:.012});
  wire(k,'iron',iron,[[x,y-.036,.008],[x,y-.058,.028],[x,y-.046,.052],[x,y-.026,.058]],s=>.0052-.0016*s,{sides:6,step:.01});
  k.ball('iron',iron,x,y+.047,.134,.0155);k.ball('iron',iron,x,y-.023,.0585,.0125);
}

const kinds={
  // Bib overalls by one strap: the bib has turned, the seat sags.
  overalls(k) {
    const color=0x3a4a5b,worn=0x8f9da3,waist=.44,seat=.68,end=1.23;
    const sway=d=>.028*Math.sin(1.7*d)+.02;
    const trunk=(u,v,lift=0)=>{
      const d=mix(waist,seat+.02,v),phi=2*pi*u-pi,p=gather(.95*phi+.4*v,21),o=lift+.011*p*(.4+v)+.007*crumple(phi*.8,d*7,21);
      return [sway(d)+(.142+.026*v)*power(Math.sin(phi),.85)+Math.sin(phi)*o,-d-.02*Math.sin(phi)*(1-v)-.01*Math.cos(phi)*(1-v),
        Math.max(.005,.078+(.058+.01*v)*power(Math.cos(phi),.8)+Math.cos(phi)*o),1-.4*Math.max(0,-p)*v];
    };
    const faded=p=>{p.push(.4*Math.max(0,.2+drift(p[0]*21,p[1]*17)));return p;};
    skin(k,'linen',color,40,12,(u,v)=>faded(trunk(u,v)),{w:.96,h:.28,loop:true,worn});
    for(const s of [-1,1]) {
      const leg=(u,v,lift=0)=>{
        const d=mix(seat-.04,end-(s<0?.03:0),v),phi=2*pi*u-pi,p=gather(.8*phi+.6*v+s,31+s),r=.088-.017*v,knee=Math.exp(-(((v-.45)/.14)**2));
        const o=lift+.0085*p*(.3+v)+.006*knee*Math.sin(d*92+2*Math.sin(phi))+.008*(crumple(phi*.7+s,d*6,s+8)-.3);
        return [sway(d)+s*(.086+.012*v)+(r+o)*Math.sin(phi),-d,Math.max(.005,.08+.01*v+(r*.66+o)*Math.cos(phi)),1-.42*Math.max(0,-p),.6*knee*Math.max(0,Math.cos(phi))+.5*smooth(.94,1,v)];
      };
      skin(k,'linen',color,26,18,(u,v)=>leg(u,v),{w:.54,h:.56,loop:true,worn});
      skin(k,'linen',worn,26,2,(u,v)=>leg(u,.945+.055*v,.003),{w:.5,h:.03,loop:true});
      skin(k,'linen',0x1b1c20,18,2,(u,v)=>{const p=leg(1-u,1-.06*v,-.066*v);p[3]=.6-.5*v;return p;},{w:.4,h:.06});
      // Straps: the brass slides sit where the bib hangs from them.
      const x=s*.052+.012;
      wire(k,'linen',color,[[x+.012,-.235,.142],[x*.8,-.1,.137],[s*.007,.02,.118],[x*.7,-.09,.056],[x*1.3+.01,-.29,.028],[x*1.5+.02,-.45,.024]],.014,{sides:6,step:.03,flat:.14,face:[0,0,1]});
      k.at(x+.012,-.245,.149,0,()=>{
        wire(k,'iron',brass,[[-.017,.012,0],[.017,.012,0],[.017,-.014,0],[-.017,-.014,0],[-.017,.012,0]],.0019,{sides:4,closed:true});
        k.ball('iron',brass,0,-.017,.002,.015,.015,.006);
      },0,s*.08);
    }
    const bib=(u,v,lift=0)=>{
      const a=2*u-1,w=mix(.082,.142,v**1.3);
      return [.012+sway(waist)*v+w*a,-.24-(waist-.215)*v-.006*Math.abs(a)*(1-v),.139-.021*a*a*v+.006*gather(1.6*a+.3,41)*v+lift+.004*Math.sin(v*5),1,.6*smooth(.88,1,Math.max(Math.abs(a),1-v))];
    };
    skin(k,'linen',color,16,10,(u,v)=>bib(u,v),{w:.26,h:.23,worn});
    skin(k,'linen',color,9,6,(u,v)=>bib(.25+.5*u,.2+.62*v,.0035+.006*Math.sin(pi*u)*Math.sin(pi*Math.min(1,v+.2))),{w:.13,h:.13,worn});
    skin(k,'linen',color,34,2,(u,v)=>trunk(u,.07*v-.02,.005),{w:.9,h:.036,loop:true,worn});
    fine(k,()=>{
      for(const u of [.255,.5,.745]) stitch(k,0xc78a45,t=>bib(u,.21+.6*t,.0075),18,.0006);
      stitch(k,0xc78a45,t=>bib(.26+.48*t,.815,.0052),18,.0006);
      for(const o of [.03,.055]) stitch(k,0xc78a45,t=>bib(.03+.94*t,o,.0015),26,.0006);
    });
  },
  // Huckaback towel caught by its middle.
  towel(k,color=0xb9ac90) {
    const cloth=(u,v,lift=0)=>{
      const a=2*u-1,w=.022+.112*smooth(0,.62,v)**.7,p=gather(1.5*a+.5,61)*(.6+.4*v)+.4*gather(3.1*a,66);
      return [a*w+.02*Math.sin(3*v+1),.004-.012*(1-smooth(0,.05,v))-.62*v-.2*a*a*smooth(.0,.35,v)*(a>0?.8:1.25),.108+.022*p*(.5+.5*v)-.012*v+lift,1-.45*Math.max(0,-p)];
    };
    skin(k,'linen',color,30,20,(u,v)=>cloth(u,v),{w:.46,h:.7});
    for(const [t,h,c] of [[.8,.018,0x7a4a3b],[.835,.009,0x7a4a3b],[.86,.018,0x7a4a3b]]) skin(k,'linen',c,30,1,(u,v)=>cloth(u,t+h*v,.0022),{w:.46,h:.012});
    for(const side of [0,1]) wire(k,'linen',color,Array.from({length:17},(_,j)=>cloth(side,j/16).slice(0,3)),.0017,{sides:4});
    fine(k,()=>{for(let i=0;i<34;i++) {const p=cloth((i+.5)/34,1);k.beam('linen',color,p[0],p[1],p[2],p[0]+.003*Math.sin(i*5),p[1]-.018-.006*Math.sin(i*3),p[2]+.002,.0009);}});
  },
};

// Photographed clothes keep the loop or hanger they were shot on: how high it
// sits above the hem and how far the back stands off the wall.
const kept={denim:['denim-coat',.672,.11],shirt:['shirt',.85,.09],dress:['dress',1.094,.135],apron:['apron',.94,.06],
  chore:['canvas-coat',1.11,.13]};

// Origin at the crook of the hook.
export function hang(k,kind,x,y,{color,turn=0,scale=1}={}) {
  hook(k,x,y);
  const scan=kept[kind];
  k.at(x,y,0,turn,()=>scan?k.scan(scan[0],0,.014-scan[1]*scale,scan[2]*scale+.012,0,{scale,tint:color}):kinds[kind](k,color));
}
