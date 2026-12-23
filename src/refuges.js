import {Workshop} from './interior/kit.js';
import {blind} from './land/blind.js';
import {cordwood} from './land/cordwood.js';
import {crates} from './land/crates.js';
import {fieldCover} from './land/field-cover.js';
import {henhouse} from './land/henhouse.js';
import {hollow} from './land/hollow.js';
import {lookout} from './land/lookout.js';
import {skiff} from './land/tarpaulin.js';
import {landing} from './land/traces.js';
import {trough} from './land/trough.js';

const half=Math.PI/2;
// Local +Z faces the approach. Where he crouches, and where he gets out again.
function lair(k,hide,{kind,y,z,front,back}) {
  const anchor=d=>{
    const p=k.point(0,0,d);
    p.y=k.space.level(p.x,p.z,p.y);
    return p;
  };
  const m=k.frame.elements;
  Object.assign(hide,{kind,eye:k.point(0,y,z),yaw:Math.atan2(-m[8],-m[10]),entry:anchor(front)});
  if(back) hide.exit=anchor(back);
}

const sites=[
  ['oak.lookout','Shutter fort',lookout,144.446,137.55,-half,{kind:'screen',y:1.087,z:.263,front:1.107},6],
  ['oak.logs','Under the woodpile',cordwood,141.6,135,0,{kind:'crawl',y:.343,z:.105,front:1.32,back:-1.34}],
  ['orchard.bin','Picking crates',crates,92,119.2,-half,{kind:'screen',y:1.054,z:.356,front:1.32,back:-1.36}],
  ['backwater.skiff','Overturned skiff',skiff,62,75,half,{kind:'crawl',y:.323,z:.188,front:1.41,back:-1.41}],
  ['woods.hollow','Hollow log',hollow,224.75,111.75,-half,{kind:'crawl',y:.337,z:1.193,front:2.553,back:-2.52}],
  ['pen.coop','Under the henhouse',henhouse,131,35,0,{kind:'crawl',y:.314,z:.203,front:1.369}],
  ['woods.blind','Hunting blind',blind,217.5,81.6,half,{kind:'screen',y:1.079,z:.351,front:1.426,back:-1.44}]
];

export function makeRefuges(scene,space,mats) {
  const k=new Workshop(scene,space,mats);
  for(const [id,name,build,x,z,yaw,pose,y=space.ground(x,z)] of sites) {
    const hide={id,name};
    k.base=y;
    k.at(x,y,z,yaw,()=>k.cluster(id,0,()=>{lair(k,hide,pose);build(k,hide);space.hides.push(hide);}));
  }
  fieldCover(k);
  landing(k);
  trough(k);
}
