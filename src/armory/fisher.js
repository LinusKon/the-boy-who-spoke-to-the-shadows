import * as T from 'three';

const blue=0x545b67,edge=0xb3b4b0,black=0x1c1c1f,copper=0xc27b4e,worn=0xe0a76f;
const chamber=14.5,bore=11.7,muzzle=-473,half=Math.PI/2;

function stock({loft,box,disk,ring,wire,sweep}){
  // A short, straight English grip with a dropped comb and a horn toe.
  loft('walnut',[[84,19,-36,9],[95,18,-36,8],[112,17,-40,5],[136,16,-53,-1],
    [161,17,-72,-9],[181,17,-82,-14],[194,17,-79,-14],[211,17,-66,-9],[220,18,-60,-6],
    [230,18,-58,-6],[268,19,-66,-10],[341,19,-86,-14],[406,18,-116,-22]],0xf0dbc5,.75);
  loft('steel',[[401,18,-114,-21],[406,18,-116,-22,copper],[409,18,-116,-22,worn],
    [411,18,-116,-22],[423,17,-115,-23],[426.8,14,-112,-26],[427,0,-66,-66]],0x322523,.79);
  loft('blued',[[79,21,-36,10],[91,19,-36,10],[94,18,-37,9],[96,18,-37,9,copper],[97,18,-37,9,worn]],blue,.64);
  loft('copper',[[0,28,-35,13],[6,29,-36,14],[17,29,-36,14],[46,28,-36,13],
    [68,25,-36,11],[81,21,-36,10],[90,19,-36,9]],0xffffff,.48,40);
  box(0,-10,1,55,46,3,1.5,blue);
  box(0,-30,-28,43,10,72,4,blue);
  for(const s of [-1,1]){
    const x=chamber*s;
    disk(x,0,-.6,11.9,.65,edge);disk(x,0,-1,11,.4,blue);disk(x,0,-1.3,2,.5,black);
    wire([[s*24,-22,3],[s*22,-23,-21],[s*22,-24,-58]],4.6,blue);
    wire([[s*25,-27,4],[s*25,-29,-30],[s*24,-29,-58]],.8,worn);
    for(const [z,y,r,d] of [[-56,-28,7.8,25],[9,-11,4.4,29],[76,-10,3.5,23]]){
      disk(s*d,y,z,r,2.8,black,half);ring(s*(d+1.2),y,z,r,.65,copper,half);
      disk(s*(d+1.4),y,z,r*.78,1.2,edge,half);
      box(s*(d+2.2),y,z,.65,1,r*1.32,0,black,z*.058);
    }
    wire([[s*12,13.8,1],[s*13,13.9,22],[s*12,13.2,39],[s*11,11.7,64],[s*8,9.3,90]],.79,worn);
    box(s*19,13.8,12,9,3.1,15,1.4,blue);
    disk(s*19,15.7,19,2.6,1,copper);
  }
  sweep('steel',[[0,-33,19,7,3],[0,-51,26,5,2.2],[0,-65,43,5,2],[0,-66,79,5,2],
    [0,-57,98,6,2],[0,-41,116,6,2],[0,-46,133,5,2]],blue,[1,0,0]);
  wire([[2,-36,62],[2,-49,66],[2,-56,57],[2,-55,52]],2.4,worn);
  box(0,10,86,13,4,27,2,blue,.113);
  for(let i=0;i<5;i++)box(0,12.6-i*.3,79+i*2.45,10,1.35,1,0,i?edge:copper);
}
function latch({loft,box,put}){
  put(new T.CylinderGeometry(7,7.8,3.5,24),'steel',copper,0,14.8,0);
  loft('blued',[[0,6,14,16],[7,4,13,16.2],[21,3.6,12,16],[31,7,12,17],
    [41,7,11,16],[46,4,11,15],[47,0,13,13]],blue,.6);
  for(let i=0;i<8;i++)box(0,17-.14*i,29+i*2,11,.9,.9,0,i===7?worn:edge);
}
function hammer({sweep,disk,box}){
  sweep('blued',[[0,3,0,4,4],[0,11.2,2,3.7,4],[0,15,7,3,3],[0,16.4,14,4.5,2.6],
    [0,17,17,4,2],[0,17,19,.1,.1]],blue,[1,0,0],.58);
  sweep('steel',[[0,11,2,3.2,4],[0,14,-3,3.2,3.6],[0,14,-12,3,3.4]],edge,[1,0,0],.58);
  disk(0,14,-12,3.25,2,copper);
  for(let i=0;i<5;i++)box(0,18.9+i*.09,9+i*2,7.3,.85,1,0,i===4?worn:edge);
}
function front({loft,box,ring,wire,put}){
  // A continuous pair of tapered tubes. Each bore returns inwards at both
  // ends: the open breech and the mounted gun are visible from either side.
  for(const s of [-1,1]){
    const a=bore*s,b=chamber*s;
    const profile=[[muzzle,10.1,edge,a],[-472.4,11.4,edge,a],[-470,11.6,blue,a],[-434,11.6,blue,a],
      [-250,12.1,blue,12.2*s],[-149,12.8,blue,12.9*s],[-101,13.9,blue,14*s],
      [-84,14.4,blue,b],[-23,14.4,blue,b],[-9,14.4,blue,b],[-2,14.3,edge,b],[-1,14,edge,b]];
    loft('blued',profile.map(([z,r,col,x])=>[z,r,-r,r,col,x]),blue,1,40);
    loft('steel',[[-1,14,-14,14,edge,b],[-1.1,12.4,-12.4,12.4,worn,b],[-2,12,-12,12,black,b],
      [-15,11.4,-11.4,11.4,blue,b],[-76,10.8,-10.8,10.8,black,b],[-115,0,0,0,black,b]]);
    loft('steel',[[-405,0,0,0,black,a],[-438,9,-9,9,black,a],[-472,9.2,-9.2,9.2,black,a],
      [muzzle,10.1,-10.1,10.1,edge,a]]);
    for(const z of [-83,-78,-19,-14,-7])ring(b,0,z,14.38,z===-14?.77:.38,z===-14?copper:z===-83?edge:black);
    // Inlaid copper wire terminates in short bright cuts either side of the rib.
    wire([[s*3.2,12.6,-466],[s*3.6,13.1,-295],[s*4,13.9,-135],[s*4.5,15.4,-80],[s*4.8,15.6,-3]],.45,copper);
    wire([[s*14.5,14.4,-25],[s*14.5,14.4,-45],[s*14.5,14.4,-70]],.46,edge);
  }
  loft('blued',[[-471,3.7,-4,12.7],[-308,4,-5,13.2],[-150,4.5,-6,14.1],
    [-79,5,-7,15.6],[-2,5.2,-8,15.8]],blue,.31,16);
  for(let i=0;i<12;i++)box(0,15.88-.019*i,-6-i*5.6,7.9,.48,1.4,0,black);
  box(0,14,-456,5.4,4.1,11,1.4,copper);
  put(new T.SphereGeometry(3.2,16,12),'steel',0xffefbb,0,18.1,-456);
  loft('walnut',[[-305,0,-10,-10],[-302,11,-19,-9],[-299,16,-28,-8],[-290,20,-34,-7],
    [-271,21,-37,-6],[-194,22,-39,-6],[-124,22,-40,-5],[-94,21,-39,-5]],0xf7dbc3,.68);
  loft('blued',[[-96,21,-39,-5],[-94,22,-39,-5,copper],[-91,22,-39,-5,worn],[-89,22,-39,-5],
    [-75,22,-38,-5],[-61,20,-35,-5],[-52,0,-16,-16]],blue,.57);
  box(0,-36,-248,14,4,56,2,blue);box(0,-38,-248,8,3,32,1.4,worn);
}
function brackets({box,ring}){
  for(const z of [-391,-328]){
    box(0,-13,z,16,14,10,2,blue);
    for(const s of [-1,1])ring(s*11.9,0,z,12,.95,black);
    for(let i=-2;i<=2;i++)ring(0,-23,z+1.9*i,9.5,1.1,i===2?copper:black);
  }
}
export const fisher={stock,latch,hammer,front,brackets,muzzle,centre:23,bore,chamber};
