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

// A turned edge follows the same folds as the main cloth. Loops of pulled
// thread break its silhouette without opening holes along the seam.
export function hem(k,tint,width,height,cloth) {
  const n=Math.ceil(width*48);
  k.drape(tint,n,8,cloth,'linen',width,height);
  const border=(u,v)=>{
    const p=cloth(u,1-.014*(1-v)/height);
    p[2]-=.001+.002*Math.sin(v*Math.PI);
    return p;
  };
  k.drape(0xc8b28b,n,3,border,'linen',width,.014);
  for(let j=1;j<n;j++) {
    const u=j/n,p=border(u,.61),q=border(u+.011/width,.61);
    p[2]-=.001;q[2]-=.001;
    k.beam('linen',0x614735,...p,...q,.0011);
    if(j%7===3) {
      const [x,y,z]=cloth(u,1);
      k.line('linen',0xc4ac87,[[x,y,z],[x+.002,y-.011,z-.009],[x+.008,y-.018,z-.005],[x+.012,y-.01,z]],.00086);
    }
  }
}
