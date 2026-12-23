import {random} from './mesh.js';

const pi=Math.PI,iron=0x433834,dull=0xa78558,white=0xf1e5c8,canvas=0xb13d2e;

export function landing(k) {
  k.cluster('jetty.last-board',0,()=>k.at(50.303,.222,91.461,0,()=>{
    for(const [x,z,yaw] of [[.066,-.018,.087],[-.067,.013,-.22]])k.at(x,0,z,yaw,()=>{
      k.shade(0,0,.205,.382,.004);
      k.shade(0,-.018,.124,.288,.004);
    });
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
