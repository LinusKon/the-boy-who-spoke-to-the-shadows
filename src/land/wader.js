import * as T from 'three';
import {Batch,point,tau} from './mesh.js';
import {perch} from '../imprints.js';
import {mix,smooth} from '../rules.js';

// The white heron on the brass key, before nightfall. One skinned surface,
// including the bill and toes. At the first upstroke the plumage opens out
// of the folded wing; the long vanes follow the wrist, not the upper arm.
const ivory=0xf4efe3,ash=0xc2bbb1,horn=0x252125;
function wader(){
  const b=new Batch(),joints=[],ids=[],weights=[],wings=[];
  const bone=(x,y,z,parent=0)=>{
    const joint=new T.Bone();joint.position.set(x,y,z);joints[parent]?.add(joint);
    joints.push(joint);return joints.length-1;
  };
  function skin(id,next=id,blend=null){
    for(let i=ids.length/4*3;i<b.pos.length;i+=3){
      const t=blend?blend(b.pos[i],b.pos[i+1]):0;
      ids.push(id,next,0,0);weights.push(1-t,t,0,0);
    }
  }
  function twig(path,radii,color,n=10){
    b.twig(path.map(q=>point(...q)),radii,n,color);
  }
  function body(cx,sections,color,sides){
    const start=b.pos.length/3;
    for(let j=0;j<sections.length;j++){
      const [z,y,width,height]=sections[j];
      for(let k=0;k<sides;k++){
        const a=tau*k/sides,c=Math.cos(a),s=Math.sin(a);
        b.vertex(point(cx+width*c,y+height*s,z),point(),0,0,color,.89+.11*s);
        if(j){
          const l=start+j*sides+k,r=start+j*sides+(k+1)%sides;
          b.quad(l-sides,r-sides,r,l);
        }
      }
    }
  }
  const gut=bone(0,0,0),neck=bone(0,0,0),crown=bone(0,.455,.209);
  body(0,[[-.323,-.055,.002,.002],[-.207,-.03,.055,.044],[-.123,-.027,.074,.072],
    [-.015,-.021,.087,.105],[.081,.003,.076,.108],[.146,.029,.055,.083],[.201,.041,.015,.039]],ivory,18);
  for(let i=-3;i<=3;i++){
    const d=Math.abs(i)*.008;
    body(i*.014,[[-.316+d,-.058-d/2,.002,.002],[-.3+d,-.054-d/2,.015,.003],
      [-.132,-.04,.022,.014]],0xded9cd,6);
  }
  for(const s of [-1,1])for(let i=0;i<8;i++){
    // Filamented breeding plumes sweep past the end of the tail.
    twig([[.012*s,.072,.079],[.041*s,.041,-.108],[.009*s*i,-.004,-.261],
      [(.006+.009*i)*s,-.077-i*.002,-.36-.038*Math.sin(i*7.2)]],[.006,.005,.002,.00023],ivory,5);
  }
  skin(gut);
  const bends=[[.008,.105,.071],[.069,.164,.052],[.119,.161,.041],[.182,.095,.031],[.246,.051,.023],
    [.303,.067,.021],[.406,.142,.023],[.449,.183,.027],[.453,.217,.023]];
  const spinal=new T.CatmullRomCurve3(bends.map(([y,z])=>point(0,y,z)));
  const sizes=[];
  for(let i=0;i<8;i++)for(let j=0;j<4;j++)sizes.push(mix(bends[i][2],bends[i+1][2],j/4));
  b.twig(spinal.getPoints(32),[...sizes,.024],12,ivory);
  skin(neck,crown,(_,y)=>smooth(.389,.452,y));
  body(0,[[.161,.454,.003,.007],[.179,.453,.025,.031],[.207,.459,.034,.037],
    [.238,.455,.029,.028],[.267,.445,.017,.013]],0xfff8ea,16);
  body(0,[[.237,.450,.018,.012],[.282,.447,.015,.012],[.342,.436,.008,.007],[.404,.420,.001,.001]],0xe59c17,9);
  body(0,[[.242,.435,.018,.009],[.296,.435,.012,.007],[.404,.420,.0009,.0008]],0xfbbd42,8);
  for(const side of [-1,1]){
    const s=side;
    twig([[s*.029,.460,.216],[s*.027,.456,.241],[s*.015,.448,.272]],[.007,.008,.001],0xac9b52);
    twig([[s*.016,.441,.27],[s*.011,.437,.307],[s*.0015,.42,.399]],[.0013,.0007,.00028],0x743217,6);
    for(const [x0,x1,r,tint]of [[.032,.036,.006,horn],[.035,.0374,.0054,0xffbd39],[.037,.0386,.0037,0x060a10]]){
      twig([[s*x0,.461,.229],[s*x1,.461,.229],[s*(x1+.0003),.461,.229]],[r*.85,r,0],tint);
    }
  }
  skin(crown);
  const legs=[];
  for(const s of [-1,1]){
    const x=.035*s,leg=bone(x,-.061,-.033),ankle=bone(0,-.52,.049,leg);
    twig([[x,-.053,-.027],[x,-.131,-.031],[x,-.184,-.036]],[.025,.018,.008],ash);
    twig([[x,-.164,-.036],[x,-.282,-.063],[x,-.295,-.066],[x,-.317,-.06],[x,-.579,.016]],
      [.008,.006,.012,.007,.005],horn,8);
    skin(leg);
    for(const [dx,dz]of [[-.056,.071],[.003,.110],[.048,.082],[-.016,-.055]]){
      twig([[x,-.57,.016],[x+.19*dx,-.588,.016+.24*dz],[x+.96*dx,-.597,.016+.96*dz],
        [x+dx,-.604,.016+dz]],[.005,.004,.0027,.0003],horn,6);
    }
    skin(ankle);legs.push([joints[leg],joints[ankle]]);
  }

  const folded=b.pos.slice();
  for(const s of [-1,1]){
    const arm=bone(.051*s,.028,.097),hand=bone(.354*s,.023,.027,arm);
    wings.push([joints[arm],joints[hand]]);
    function feather(u,v,bias,tint,dye){
      const tip=smooth(.39,1,u),round=Math.sin(Math.PI*u);
      const x=.048+.506*u+(.044*u+.274*tip)*v;
      const front=.112+.043*round-.039*u;
      const back=-.181-.053*round+.177*tip*tip;
      b.vertex(point(s*x,.039+.033*round+.028*Math.sin(Math.PI*v)-.087*v+bias,
        mix(front,back,v)),point(),0,0,tint,dye);
      // In repose the wrist is against the ribs and the long pins lie
      // almost parallel to the spine, covering the rump.
      const z=.111-.227*u-(.141+.081*u)*v;
      folded.push(s*(.061+.044*Math.sin(Math.PI*(.25*u+.79*v))+.015*round+bias-.019*u),
        .087-.048*u-(.158-.042*u)*v+.013*round,z);
    }
    // Overlapping secondaries, slotted outer primaries and two banks of
    // coverts. A slight trough on either side picks out the central shaft.
    for(const [count,a,h,layer] of [[21,.32,.69,0],[17,.13,.51,.0075],[12,0,.37,.015]]){
      for(let i=0;i<count;i++){
        const start=b.pos.length/3,u=(i+.5)/count;
        const length=h*(1+.046*Math.cos(i*2.73))*(1-.172*smooth(.894,1,u));
        for(const [j,width] of [[0,1.24],[.33,1.19],[.72,1.14],[.916,.95],[.981,.68],[1,.28]]){
          for(let k=0;k<5;k++){
            const t=.5*k-1;
            const vane=u+.5*t*width*(1-.37*smooth(.62,.93,j)*smooth(.69,.84,u))/count;
            feather(vane,a+length*j,layer+.002*t+.003*(1-t*t),ivory,
              .806+.144*(1-t*t)+.057*t+.052*j+.042*Math.cos(i*5.71));
            const q=b.pos.length/3-1;
            if(k&&q>=start+5){
              if(s>0)b.quad(q-6,q-5,q,q-1);else b.quad(q-1,q,q-5,q-6);
            }
          }
        }
      }
    }
    skin(arm,hand,x=>smooth(.344,.52,Math.abs(x)));
  }
  const g=b.geometry(),extended=g.attributes.position;
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  g.setAttribute('position',new T.Float32BufferAttribute(folded,3));g.computeVertexNormals();
  g.morphAttributes.position=[g.attributes.position];g.morphAttributes.normal=[g.attributes.normal];
  g.deleteAttribute('normal');g.setAttribute('position',extended);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74});
  mat.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
      // Forward-scattered sunlight through the edge of an ivory vane.
      vec3 iris=normalize(vViewPosition);
      float light=pow(saturate(dot(-mat3(viewMatrix)*keyRay.xyz,iris)),3.);
      float gauze=.043+.27*pow(1.-saturate(dot(normal,iris)),2.6);
      outgoingLight+=light*gauze*keyRay.w*keyTint*max(.0,diffuseColor.b-.23);
      #include <opaque_fragment>`);
  };
  const bird=new T.SkinnedMesh(g,mat);
  bird.name='The first bird';bird.boundingSphere=new T.Sphere(point(),1.08);
  bird.receiveShadow=true;bird.add(joints[0]);bird.bind(new T.Skeleton(joints));
  return {bird,wings,legs,neck:joints[neck],crown:joints[crown]};
}

export function watchWater(scene){
  const {bird,wings,legs,neck,crown}=wader();scene.add(bird);
  return view=>{
    const t=view.flight;
    bird.visible=view.night<.8&&view.eye.x<89&&t<23;
    if(!bird.visible)return;
    const open=smooth(.065,.425,t),tuck=smooth(.51,1.62,t);
    const crouch=smooth(0,.24,t)*(1.-smooth(.24,.39,t));
    const glide=smooth(1.5,5.8,t)*smooth(.29,.87,Math.sin(2.14*t));
    const beat=(t-.403)*9.5+.84*smooth(.33,1.48,t);
    const stroke=open*(1-.89*glide),arm=stroke*(.97*Math.cos(beat)+.161);
    const wrist=stroke*(.88*Math.cos(beat-.52)-.97*Math.cos(beat)-.105);
    const rush=Math.max(0,t-.281);
    const d=7.72*(rush-.61*(1-Math.exp(-rush/.61)));
    // Launch across the sun, bank into the open channel and join the
    // high flock above the opposite tree line.
    const turn=1-Math.exp(-d*.51),loft=smooth(.258,.73,t);
    const altitude=.427-.111*crouch+.79*loft+.087*d+.055*stroke*Math.sin(beat-2.21)+10*smooth(11,31,d);
    bird.position.set(perch.x-d+.587*turn,perch.y+altitude,perch.z+2.07*turn-.168*d);
    bird.rotation.set(.066*crouch-.314*loft+.201*tuck,Math.atan2(-.701-.299*turn,.888-1.056*turn),
      -.28*Math.sin(turn*Math.PI),'YXZ');
    neck.scale.y=.966+.033*Math.sin(view.time*1.2)-.342*crouch-.731*tuck;
    crown.position.y=.455*neck.scale.y;
    crown.rotation.set(.182+.196*Math.sin(.915*view.time)*(1-open),.177*Math.sin(.586*view.time)*(1-open),0);
    bird.morphTargetInfluences[0]=1-open;
    for(let i=0;i<2;i++){
      const s=i*2-1,lift=smooth(.368+.08*i,.957+.133*i,t);
      wings[i][0].rotation.set(stroke*.091*Math.sin(beat),0,s*arm);
      wings[i][1].rotation.z=s*wrist;
      legs[i][0].rotation.x=lift*(1.35+.084*i)+.174*open;
      legs[i][1].rotation.x=1.467*lift;
    }
  };
}
