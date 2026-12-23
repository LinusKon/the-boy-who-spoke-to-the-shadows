import {CatmullRomCurve3,MathUtils,Vector3} from 'three'

// A damp lock weighs on its root. Pull the outer mantle down, then comb
// some of the long, individually bound ribbons over the temples. Reuse
// those strips (including their different alpha maps), not another shell,
// skin pass or layer of particles. Positions are in the neutral sculpt.
const smooth=MathUtils.smoothstep
function settle(geo,hair){
  const {position:p,uv}=geo.attributes
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(z>.45||y<.724)continue
    const outside=smooth(Math.abs(x),.226,.562)*smooth(y,.82,1.28)
    const bulk=smooth(-z,-.45,.026)
    const end=hair?1-uv.getY(i):0
    const inside=hair?0:.034*smooth(y,1.19,1.44)
    p.setX(i,x*(1-.196*bulk*outside-inside))
    p.setY(i,y-inside-bulk*(.265*Math.max(0,y-1.49)+(.054+.097*end)*outside))
  }
}

export function groom({hair,fleece},head,trail){
  settle(fleece,false);settle(hair,true)
  const paths=[]
  function part(s,w,path,count,free){
    const curve=new CatmullRomCurve3(path.map(([x,y,z])=>new Vector3(s*x,y,z)))
    for(let i=0;i<count;i++)paths.push({curve,w,free})
  }
  for(const s of [-1,1]){
    const bias=s*.011
    part(s,.039,[[.044,1.515,-.906],[.134+bias,1.427,-1.008],[.162+bias,1.323,-1.096],
      [.199,1.269,-1.087],[.183,1.142,-1.093],[.228,.959,-1.115],[.208,.824,-1.13]],16,true)
    part(s,.036,[[.076,1.492,-.885],[.187,1.381,-.993],[.225,1.296,-1.022],
      [.224,1.202,-1.044],[.198,.972,-1.102],[.206,.881,-1.108],[.192,.725+bias,-1.061]],14,true)
    part(s,.044,[[.18,1.366,-.925],[.255,1.182,-1.016],[.248,1.022,-1.087],
      [.288,.894,-1.092],[.259,.672,-.993]],12,true)
    // One loose curl drapes over the ear. Leave a break at the temple
    // instead of growing a perfectly straight fringe down the cheek.
    part(s,.048,[[.188,1.476,-.758],[.307,1.366,-.829],[.311,1.26,-.843],
      [.322,1.165+bias,-.836],[.31,1.031,-.873],[.311,.861,-.914],[.299,.733,-.855]],11,true)
  }
  // Leave both irises clear even when the cheek rises under the hair. A
  // single, much finer parting crosses one side of the bridge of the nose.
  part(-1,.026,[[.011,1.482,-.953],[.058,1.448,-1.017],[.088,1.388,-1.05],
    [.126,1.343,-1.088],[.175,1.283,-1.13],[.161,1.195,-1.107],[.18,1.125,-1.103]],9)
  part(1,.023,[[.058,1.492,-.904],[.11,1.429,-1.005],[.134,1.355,-1.062],
    [.119,1.321,-1.14],[.146,1.277,-1.136],[.173,1.205,-1.105]],7)
  part(-1,.008,[[.051,1.484,-.966],[.059,1.407,-1.034],[.078,1.339,-1.108],
    [.061,1.284,-1.17],[.046,1.212,-1.22],[.056,1.142,-1.266]],4)
  const {position,normal,skinIndex,skinWeight,uv,color}=hair.attributes
  // The tips below the cheek swing free of the scalp as well; roots don't.
  for(let i=0;i<position.count;i++){
    if(skinWeight.getW(i))continue
    const give=.85*smooth(1.27-position.getY(i),0,.4)*smooth(1-uv.getY(i),.08,.8)
    if(!give)continue
    for(let k=0;k<3;k++)if(skinIndex.getComponent(i,k)===head){
      const w=skinWeight.getComponent(i,k)
      skinIndex.setW(i,trail);skinWeight.setW(i,w*give);skinWeight.setComponent(i,k,w-skinWeight.getW(i))
    }
  }
  const p=new Vector3(),side=new Vector3(),n=new Vector3(),tangent=new Vector3()
  // Join three short strips end-to-end, so the bend by the iris has
  // 24–30 edges. Texture and skin weights agree at the shared rows.
  let j=0,eligible=0,anchor
  for(let i=0;i<position.count&&j<paths.length*3;i+=2){
    if(skinIndex.getX(i)!==head||uv.getY(i)<.998||uv.getY(i+2)<.874||++eligible%2)continue
    const piece=j%3,path=Math.floor(j++/3)
    if(!piece)anchor=i
    const {curve,w,free}=paths[path],phase=(path+1)*2.39996
    const end=.835+.16*Math.sin(phase*.72)
    // Ribbon rows in the Blender pack run from v=1 (root) to 0 (tip),
    // with two vertices per row. Flyaways vary within each knot.
    for(let k=i;k<position.count;k+=2){
      const row=1-uv.getY(k),u=(row+piece)/3,t=end*u
      curve.getPoint(t,p);curve.getTangent(t,tangent)
      n.set(p.x*2,.09,-1).normalize()
      side.crossVectors(tangent,n).normalize()
      n.crossVectors(side,tangent).normalize()
      p.addScaledVector(side,w*(.33*Math.sin(phase+7*t)+.287*Math.cos(1.13*phase+13*t)))
      p.addScaledVector(n,w*(.278*Math.sin(phase)+.136*Math.sin(12*u+phase)))
      const width=w*(.135+.075*Math.sin(phase))*(1-.73*u*u)
      const loose=free?Math.round(236*smooth(1.2-p.y,0,.42)):0
      for(let q=k;q<=k+1;q++){
        const offset=q===k?-width:width
        position.setXYZ(q,p.x+offset*side.x,p.y+offset*side.y,p.z+offset*side.z)
        normal.setXYZ(q,n.x,n.y,n.z)
        uv.setXY(q,uv.getX(anchor+q-k),1-u)
        color.copyAt(q,color,anchor+q-k)
        skinIndex.setXYZW(q,head,trail,0,0)
        skinWeight.setXYZW(q,(255-loose)/255,loose/255,0,0)
      }
      if(row>.998)break
    }
  }
}
