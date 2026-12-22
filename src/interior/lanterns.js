import {light} from './family.js';

const brass=0xc19654, tin=0x544531, wood=0x916845;

// The same hurricane lamp is used at the gate, in the bedrooms and on the gallery.
// The wick and point source share a position inside the wire cage; the chimney is glass.
export function hurricane(k,x,y,z,power,range,always=false) {
  k.at(x,y,z,always?Math.PI/2:0,()=>{
    k.cyl('iron',tin,0,.034,0,.129,.056,.9,20);
    k.cyl('iron',brass,0,.087,0,.119,.058,.691,20);
    k.cyl('iron',tin,0,.116,0,.089,.033,1.03,18);
    k.cyl('iron',brass,0,.149,0,.043,.045,.63);
    k.cyl('iron',tin,0,.155,.068,.018,.054);
    k.ball('iron',brass,0,.181,.073,.046,.019,.037);
    k.ball('glass',0xffcb78,0,.226,0,.19,.21,.19);
    k.cyl('glass',0xffd9a9,0,.303,0,.085,.157,.691,16,true);
    k.ball('wick',0xffb14e,0,.224,0,.084,.107,.076);
    k.cyl('wick',0xffc36b,0,.276,0,.029,.086,.06,11);
    for(const s of [-1,1]) k.ball('wick',0xfffee9,0,.223,.028*s,.037,.079,.029);
    k.cyl('iron',tin,0,.383,0,.108,.068,.539,20);
    k.cyl('iron',brass,0,.424,0,.067,.03,1.1,18);
    k.cyl('iron',tin,0,.459,0,.089,.057,.343,18);
    for(const s of [-1,1]) {
      k.line('iron',tin,[[s*.087,.087,0],[s*.136,.138,0],[s*.129,.355,0],[s*.108,.391,0],[s*.052,.418,0]],.017);
      k.line('iron',brass,[[s*.123,.351,0],[s*.149,.486,0],[s*.106,.594,0],[0,.659,0]],.006);
      for(const a of [-1,1]) k.line('iron',tin,[[s*.062,.129,0],[0,.241,.098*a],[-s*.081,.368,0]],.004);
    }
    light(k,0,.239,0,power,range,always);
    k.space.lights.at(-1).oil=true;
  });
}

export function porchLamps(k) {
  for(const z of [6.908,8.711]) {
    k.beam('iron',tin,-1.237,2.838,z,-1.237,2.238,z,.011);
    k.cyl('iron',brass,-1.237,2.277,z,.041,.072);
    hurricane(k,-1.237,1.633,z,13.7,6.37,true);
  }
}

// Position the *actual* lamp in the view cone of each hide instead of adding fill lights.
export function refugeLamps(k,id) {
  function sconce(x,z,y,angle,freestanding=false) {
    k.at(x,0,z,angle,()=>{
      if(freestanding) {
        k.box('oak',wood,0,1.705,0,.113,3.41,.128);
        k.block(0,1.705,0,.113,3.41,.128);
      }
      k.box('oak',wood,0,y+.298,.083,.126,.925,.049);
      k.box('oak',wood,0,y-.023,.221,.393,.046,.357);
      k.beam('iron',tin,0,y-.26,.118,0,y-.046,.371,.022,true);
      k.beam('iron',tin,0,y+.716,.091,0,y+.716,.337,.017);
      k.beam('iron',tin,0,y+.716,.255,0,y+.63,.255,.011);
      hurricane(k,0,y,.255,4.7,5.55);
    });
  }
  function stool(x,z) {
    k.at(x,0,z,.108,()=>{
      k.block(0,.368,0,.331,.751,.337,false);
      k.shade(0,0,.82,.78);
      k.cyl('oak',wood,0,.327,0,.184,.049,1,14);
      for(let j=0;j<3;j++) {
        const a=j*Math.PI*2/3;
        k.beam('oak',wood,.149*Math.sin(a),0,.149*Math.cos(a),.099*Math.sin(a),.331,.099*Math.cos(a),.022);
      }
      hurricane(k,0,.352,0,4.15,4.98);
    });
  }
  switch(id) {
    case 'linen': sconce(.961,4.973,1.043,Math.PI);sconce(4.321,4.971,1.162,Math.PI);break;
    case 'bed':
      if(k.house==='farm') stool(3.29,6.471);
      else if(k.house==='white') stool(2.914,3.608);
      else stool(3.722,3.62);
      break;
    case 'aisle': sconce(-.463,18.032,1.823,0);break;
    case 'box2': sconce(1.584,5.97,1.025,Math.PI);break;
    case 'hay': sconce(4.98,4.959,.877,-Math.PI/2);break;
    case 'loft': sconce(8.49,5.667,.943,Math.PI,true);break;
    case 'gallery': sconce(4.68,5.189,.86,Math.PI,true);break;
  }
}
