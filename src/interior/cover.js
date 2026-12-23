// A sight stop inside a refuge must not enlarge its walk footprint. Use
// the same short slot for the AI, lamp and renderer, not a solid front wall.
export function stop(k,x,y,z,w,h,d) {
  k.block(x,y,z,w,h,d).solid=false;
}

export function slot(k,hide,x,y,z,width,height,left,right,bottom,top,d=.018) {
  hide.slit=k.point(x,y,z);
  const a=x-width/2,b=x+width/2,c=y-height/2,e=y+height/2;
  stop(k,(left+a)/2,y,z,a-left,height,d);
  stop(k,(b+right)/2,y,z,right-b,height,d);
  stop(k,(left+right)/2,(bottom+c)/2,z,right-left,c-bottom,d);
  stop(k,(left+right)/2,(top+e)/2,z,right-left,top-e,d);
  return hide;
}
