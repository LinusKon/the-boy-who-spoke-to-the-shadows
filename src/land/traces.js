import {shell} from '../interior/form.js';
import {random} from './mesh.js';

const pi=Math.PI,iron=0x433834,dull=0xa78558,rubber=0xd8c996,white=0xf1e5c8,canvas=0xb13d2e;

// All seams, rubber toe and eyelets follow the same boot last as the fabric.
// In profile it falls sharply from the throat to the flex across the toes.
const last=[[.022,.044,.111,0],[.035,.044,.11,0],[.046,.043,.105,-.001],
  [.054,.042,.096,-.007],[.061,.041,.084,-.019],[.066,.04,.073,-.03],
  [.078,.038,.059,-.043],[.098,.037,.051,-.054],[.121,.035,.046,-.055]];
const arc=v=>Math.sign(v)*Math.abs(v)**.69;
const bands=[...last.slice(0,4),[.058,.0414,.0891,-.0139],last[4],[.06214,.0408,.0815,-.0215],...last.slice(5)];
const toe=bands.map(([, ,rz,z])=>Math.acos(Math.min(1,((.060-z)/rz)**(1/.69))));
const eyelets=[4.48,5.05,5.63,6.3,6.96,7.49];
function lastPoint(row,a,lip=0){
  const [y,rx,rz,z]=row;
  return [-arc(Math.sin(a))*(rx+lip),y,arc(Math.cos(a))*(rz+lip)+z];
}
function lace(i,a,lift){
  const j=Math.floor(i),lo=lastPoint(last[j],a,.00088),hi=lastPoint(last[j+1],a,.00088);
  for(let q=0;q<3;q++)lo[q]+=(hi[q]-lo[q])*(i-j);
  lo[1]+=lift;lo[2]+=lift*.71;
  return lo;
}
function shoe(k,s) {
  k.shade(0,0,.24,.398,.005);
  const sole=[[.001,.042,.104],[.005,.047,.113],[.022,.047,.113],[.028,.045,.112],[.031,.043,.11]];
  shell(k,'linen',0xd4b984,0,0,0,sole,.67,32);
  shell(k,'leather',iron,0,0,0,[[.014,.04745,.1135],[.0165,.04745,.1135]],.67,32);
  k.ball('linen',0x312521,0,.031,0,.082,.021,.21);
  k.drape(canvas,32,bands.length-1,(u,v)=>{
    const j=Math.round(v*(bands.length-1));
    return lastPoint(bands[j],toe[j]+2*u*(pi-toe[j]));
  },'linen',.524,.135);
  shell(k,'linen',0x72201c,0,0,0,[[.119,.036,.047,-.055],[.122,.0353,.0465,-.055],
    [.123,.033,.043,-.055],[.109,.032,.042,-.055],[.036,.031,.041,-.053]],.69,32);
  k.drape(white,18,6,(u,v)=>{
    const j=Math.round(v*6);
    return [...lastPoint(bands[j],(2*u-1)*toe[j]),.54+.45*v];
  },'linen',.156,.067);
  // The tongue rises just above the throat and bends back over the well.
  k.drape(0x9c261e,6,6,(u,v)=>[(.5-u)*.049+s*.007*v,.106+.024*v-.006*(u-.39)**2,
    -.014-.007*v*v-.027*(.5-u)**2], 'linen',.048,.027);
  for(const f of [-1,1]){
    const stitch=[],heel=[];
    for(const [i,row] of last.entries()){
      stitch.push(lastPoint(row,f*Math.min(1.24,.69+.172*Math.max(5.34-i,0)),.00056));
      heel.push(lastPoint(row,pi+f*.13,.00071));
    }
    k.line('linen',rubber,stitch,.00063);k.line('linen',rubber,heel,.00072);
    for(const [i,h] of eyelets.entries()){
      const [x,y,z]=lace(h,.51*f,.00048);
      k.ball('iron',dull,x,y,z,.0076,.0068,.0061);
      if(i===0&&f<0)continue;
      const cord=[],lower=i?eyelets[i-1]:h;
      for(let j=0;j<=6;j++){
        const t=j/6,up=.0013+(f<0?.0046:.002)*Math.sin(pi*t);
        cord.push(lace(h+(lower-h)*t,f*(.51-1.02*t),up));
      }
      k.line('linen',white,cord,.00164);
    }
    const tail=f===s?.09:.053;
    k.line('linen',white,[lace(7.49,-f*.51,.001),[f*.032,.108,-.008],
      [f*.039,.097,-.001],[f*.043,.068,.005],[f*.049,.024,.011],
      [f*.054,.008,.018],[f*.058,.003,.025],[f*(tail+.004),.003,.033],
      [f*tail,.003,.054],[f*(tail-.004),.003,.06]],.00156);
  }
  k.at(.038*s,.082,-.057,0,()=>{
    k.cyl('linen',rubber,0,0,0,.013,.004,1,18);
    k.cyl('linen',0x245566,0,.0025,0,.009,.001,1,16);
    k.ball('iron',dull,0,.0035,0,.0037,.001,.0037);
  },0,-s*pi/2);
}

export function landing(k) {
  k.cluster('jetty.last-board',0,()=>k.at(50.303,.223,91.461,0,()=>{
    for(const s of [-1,1])k.at(.067*s,0,.008*s,s*.09-.105,()=>shoe(k,s));
  }));
}

function spyglass(k) {
  k.at(.149,.15,.106,0,()=>{
    k.beam('iron',iron,-.044,0,0,.044,0,0,.017);
    k.cyl('iron',dull,0,-.003,0,.009,.069);
    k.cyl('leather',iron,0,.022,0,.014,.028,1,12);
    for(const s of [-1,1]) {
      const x=.045*s;
      k.cyl('leather',0x313124,x,-.029,0,.04,.109,.707,19);
      for(const [y,r,h] of [[-.077,.041,.022],[.009,.032,.023],[.036,.017,.042],[.062,.024,.018]]){
        k.cyl('iron',iron,x,y,0,r,h,1,18);
        k.cyl('iron',dull,x,y,0,r+.0006,.002,1,18,true);
      }
      k.ball('enamel',0x32616a,x,.07,0,.031,.005,.031);
      k.line('leather',0x734429,[[s*.074,.007,0],[s*.097,.037,.006],[s*.061,.359,-.044],
        [s*.036,.492,-.052],[s*.02,.506,-.061],[0,.51,-.061]],.008,true);
    }
  });
  k.beam('iron',iron,.149,.658,-.017,.149,.658,.056,.0038);
  k.ball('iron',dull,.149,.658,.057,.019,.019,.006);
}

// Approach the fort from the ladder. A pinned survey, Dad's binoculars
// and a third tin receiver echo the string telephone under the boy's bed.
export function lookoutGear(k) {
  k.at(.707,.454,0,pi/2,()=>{
    spyglass(k);
    k.at(-.154,.53,.006,.008,()=>{
      k.panel('print',white,0,0,0,.362,.38,0,0,5);
      k.ball('iron',dull,-.053,.172,.004,.012);
      k.at(-.114,-.19,.004,0,()=>k.panel('print',0xd8c098,0,0,0,.155,.169,0,0,1),0,.158);
      k.ball('enamel',canvas,-.124,-.128,.011,.014);
    },0,-.122);
  });
  // Not standing on the open deck. The receiver lies inside the fort,
  // its line knotted around the sill and going down into the dark.
  k.at(-.406,.024,.089,.518,()=>{
    k.cyl('iron',0xaca385,0,.071,0,.052,.142,1,22,true);
    for(const h of [.004,.049,.059,.11,.137])k.cyl('iron',0xcdbf93,0,h,0,.054,.006,1,22,true);
    k.cyl('iron',iron,0,.006,0,.051,.007,1,22);
    k.label(0xdec18c,0,.074,0,.053,.088,9,1.12);
    k.ball('linen',white,0,.018,0,.014);
  });
  k.line('linen',white,[[-.406,.023,.089],[-.328,.031,.053],[-.238,.013,.045],[-.18,.014,.217],
    [-.234,.021,.465],[-.257,.039,.562],[-.281,.006,.748],[-.31,-.23,.751]],.0022);
  const dye=0x3d241c,r=random(737);
  for(const side of [-1,1])for(let block=0;block<3;block++){
    const x=side*.086,y=.742+block*.066;
    for(let j=-2;j<2;j++){
      const X=x+j*.0088;
      k.beam('oak',dye,X,y+r(-.01,.01),.469,X+r(-.006,.003),y-.041+r(-.006,.006),.469,.0018);
    }
    k.beam('oak',dye,x-.026,y-.035,.468,x+.018,y-.01,.468,.0018);
  }
}
