import {random} from '../land/mesh.js';
import {drift} from './form.js';
import {buckle,holes,ring,rope,strap,whipping,wire} from './sweep.js';

// Draught harness and riding tack for two mules and a saddle horse, as it hangs
// after work: every strap folds over its peg, carries its own hardware and
// falls to where its weight takes it. Origin: the top of the peg, wall at z=0.
const pi=Math.PI, black=0x6d5e54, brown=0x8d6f5b;
const brass=0xb08a4e, steel=0x9b958a, rust=0x6b4d3a;
const out=[0,0,1];

// Forged harness hook on a plate, or a whittled peg driven in at a slope.
export function peg(k,x,y,wood=false) {
  if(wood) {
    wire(k,'oak',0x9a7650,[[x,y-.035,.03],[x,y-.012,.12],[x,y+.012,.215]],s=>.019-.003*s,{sides:8});
    return;
  }
  k.eased('iron',rust,x,y-.03,.058,.052,.135,.007,.002);
  for(const s of [-1,1]) k.ball('iron',steel,x,y-.03+s*.048,.063,.014,.014,.007);
  wire(k,'iron',rust,[[x,y-.072,.06],[x,y-.076,.11],[x,y-.05,.158],[x,y-.008,.17],[x,y+.022,.176],[x,y+.036,.187]],s=>.0095-.0025*s,{sides:7,step:.022});
  k.ball('iron',rust,x,y+.038,.189,.021);
}

// A photographed collar hangs open side to the wall, the roll towards the room.
export function collar(k,x,y,{turn=-.12,tint=0xb9a08a}={}) {
  k.scan('collar',x,y-.6,.29,turn,{tint});
}

// Headstall over the peg, reins and bit wherever they came to rest.
export function bridle(k,x,y,{turn=0,size=1.18,tint=0xffffff}={}) {
  k.scan('bridle',x,y+.03-.7*size,.115,turn,{scale:size,tint});
}

// Breeching, hip straps and crupper: the wide band that lets a mule hold a
// wagon back. Doubled over the hook, so that all its rings meet at one side.
export function breeching(k,x,y,z,seed=9) {
  const rand=random(seed);
  k.at(x,y,z,0,()=>{
    const loops=[[.128,.94,.046,true,.118],[-.104,.71,.029,false,.144],[.052,.55,.024,true,.17],[-.158,1.02,.025,false,.092]];
    loops.forEach(([side,fall,w,sewn,depth],i)=>{
      const s=Math.sign(side),r=Math.abs(side);
      const path=strap(k,i%2?brown:black,[[-s*.012,-.16,depth-.02],[-s*.008,-.01,depth],[s*.008,.016,depth+.006],[s*.03,-.012,depth+.002],[s*r*.82,-fall*.38,depth+rand(-.008,.012)],[s*r,-fall*.76,depth],[s*r*.74,-fall*.97,depth+.008],
        [s*r*.28,-fall,depth+.018],[-s*r*.12,-fall*.86,depth+.01],[-s*r*.21,-fall*.5,depth-.006],[-s*.012,-.12,depth-.018]],w,
        u=>[Math.sin(u*5.4+i)*.62*s,.22-.5*u,1],{sewn,step:.034,thick:sewn?.0058:.004});
      if(i<3) {
        const p=path[Math.floor(path.length*(.62+.08*i))];
        ring(k,i?steel:brass,p[0],p[1],p[2]+.012,.027+.004*i,.0042,{yaw:rand(-.4,.4)});
        const q=path[Math.floor(path.length*.34)];
        buckle(k,q[0],q[1],q[2]+.008,w*1.42,w*1.3,{yaw:.25*s,roll:-s*.16,leather:i%2?brown:black});
        holes(k,path,out,.4,.5,4,.0024);
      }
    });
    // Rolled crupper, stitched round flax and stiff with age.
    wire(k,'strap',black,[[-.03,-.5,.168],[-.072,-.565,.172],[-.079,-.632,.17],[-.042,-.676,.173],[.001,-.637,.176],[-.004,-.565,.176],[-.03,-.5,.17]],s=>.0095+.0045*Math.sin(pi*s),{sides:7,step:.018});
    strap(k,brown,[[-.02,-.02,.17],[-.026,-.24,.172],[-.03,-.5,.174]],.022,out,{sewn:true});
    k.ball('iron',brass,-.027,-.31,.18,.034,.034,.011);
  });
}

// A rope halter and its lead, made up the way everybody does it: long loops,
// three turns round the middle and the end pulled through.
export function halter(k,x,y,z,{color=0xc9ad7c,seed=3,turns=5}={}) {
  const rand=random(seed);
  k.at(x,y,z,0,()=>{
    const path=[[-.004,-.31,.1]],fall=rand(.5,.6);
    for(let i=0;i<=turns*14;i++) {
      const a=2*pi*i/14,t=(1-Math.cos(a))/2,n=i/14;
      const w=.041+.0115*(n%3)+.008*drift(n*1.7,seed);
      path.push([w*Math.sin(a)*(.45+1.1*t)+.006*drift(n*3,1),.012-(fall+.022*drift(n*2.3,seed+4))*t,.097+.0135*n+.004*Math.sin(a*2)]);
    }
    rope(k,color,path,.0062,{step:.036,sides:5});
    for(let i=0;i<4;i++) {
      const h=-.21-.0135*i,band=[];
      for(let j=0;j<=12;j++) band.push([.05*Math.cos(2*pi*j/12),h+.0135*j/12,.136+.043*Math.sin(2*pi*j/12)]);
      rope(k,color,band,.0062,{smooth:false,sides:5});
    }
    rope(k,color,[[.046,-.25,.14],[.064,-.32,.166],[.052,-.44,.176],[.063,-.57,.168],[.057,-.665,.162]],.0062,{step:.026,sides:6,frayed:.06,seed});
    // The noseband hangs open below, eye-spliced and whipped.
    rope(k,color,[[-.03,-.02,.115],[-.073,-.2,.128],[-.106,-.38,.135],[-.094,-.55,.14],[-.03,-.64,.152],[.024,-.57,.154],[.02,-.42,.15],[-.05,-.34,.148],[-.1,-.36,.142]],.0072,{sides:6,step:.026});
    whipping(k,0x6a4b30,-.097,-.4,.138,.008,.03);
    ring(k,rust,-.03,-.655,.153,.021,.0036,{yaw:.5});
  });
}

// Leather driving lines, twenty feet of them, hung in a figure of four bights.
export function lines(k,x,y,z,seed=4) {
  const rand=random(seed);
  k.at(x,y,z,0,()=>{
    const path=[];
    for(let i=0;i<=60;i++) {
      const a=2*pi*i/12,t=(1-Math.cos(a))/2,n=i/12;
      path.push([(.033+.012*n)*Math.sin(a)*(.5+t)+.007*drift(n*2.1,seed),.017-(.8+.075*drift(Math.floor(n)*1.7,seed))*t,.092+.0165*n]);
    }
    strap(k,brown,path,.0215,u=>{const a=2*pi*u*5;return [Math.sin(a)*1.1,Math.cos(a)>.72?1:0,.55];},{smooth:true,step:.036});
    strap(k,brown,[[-.05,-.36,.13],[-.03,-.352,.193],[.036,-.36,.196],[.062,-.372,.14],[.03,-.38,.086],[-.04,-.366,.084],[-.054,-.352,.13],[-.03,-.337,.2],[.05,-.4,.2],[.063,-.54,.19]],.0215,u=>[Math.cos(u*9),.1,1],{step:.02,point:.04});
    buckle(k,.056,-.47,.203,.033,.036,{roll:-.12,leather:brown});
    const [e]=[[-.062,-.81-rand(0,.05),.14]];
    strap(k,brown,[[-.036,-.4,.15],[-.06,-.62,.152],e],.0215,out,{sewn:true});
    wire(k,'iron',steel,[[e[0],e[1]-.004,.143],[e[0]+.014,e[1]-.026,.15],[e[0]+.008,e[1]-.052,.152],[e[0]-.011,e[1]-.05,.15],[e[0]-.014,e[1]-.024,.147],[e[0]-.002,e[1]-.008,.147]],.0036,{sides:6,step:.012});
  });
}
