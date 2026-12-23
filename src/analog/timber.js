import * as T from 'three';

const TAU=Math.PI*2;
// Split from a fence batten and trimmed with a pocket knife: long flat cuts,
// a head burred by the hammer. Uses the shop's own `put` and oak sheet.
export function whittled(put,x,y,z,r,length,color,seed=0){
  const g=new T.CylinderGeometry(r*.86,r,length,9,6),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const h=p.getY(i)/length+.5,a=Math.atan2(p.getX(i),p.getZ(i)),cut=Math.round(a*9/TAU)%9;
    const k=1+.075*Math.sin(cut*2.6+seed+Math.floor(h*2.6+.3*Math.sin(cut))*1.9)+.05*Math.sin(h*7+cut)+(h>.96?.06:0);
    p.setXYZ(i,p.getX(i)*k+.0016*Math.sin(h*4+seed),p.getY(i)+(h>.99?.0022*Math.sin(cut*2+seed):0),p.getZ(i)*k);
  }
  const flat=g.toNonIndexed();flat.computeVertexNormals();
  put(flat,x,y,z,color,2);
}
