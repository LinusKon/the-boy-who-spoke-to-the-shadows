import * as T from 'three';

// Tall blades use one rooted ribbon per instance. Short runners share a tuft.
// Centrelines and bent normals are evaluated in
// world space, including for the shadow cameras; neither edge faces the viewer.
const pose=`
  attribute vec4 root, blade, pigment;
  uniform vec3 eye, hunter;
  uniform vec2 wake, hunterWake;
  uniform float time, grassRange;
  varying vec3 grassColor, fibre;

  // A recovering footprint follows each actor. Project onto the last stride so a
  // sprint parts the grass continuously rather than punching a row of holes.
  vec3 contact(vec2 delta, vec2 trail) {
    float age=clamp(dot(delta,trail)/(.06+dot(trail,trail)),0.,1.);
    vec2 away=delta-age*trail;
    float d=length(away);
    float pressure=(1.-smoothstep(.08,.68,d))*(1.-.83*age*age);
    return vec3(away/max(.12,d),1.)*pressure;
  }

  vec3 bendGrass(out vec3 n) {
    vec2 p=root.xz, delta=p-eye.xz;
    float distanceXZ=length(delta);
    float lod=distanceXZ/(pigment.w*grassRange);
    if(lod>=1.) {
      n=vec3(0.,1.,0.);
      return root.xyz;
    }
    float keep=1.-smoothstep(.61,1.,lod);
    vec2 dir=blade.xy, edge=vec2(-dir.y,dir.x);
    bool dock=blade.z<0., ear=blade.w<0.;
    float t=ear?position.z:position.y, u=position.x, h=root.w;
    float lean=abs(blade.w);
    float wave=sin(time*1.6+p.x*.6-p.y*.27)+.48*sin(time*3.3+p.x*1.17+p.y*.81);
    float flutter=sin(time*4.3+dot(p,vec2(2.7,2.1))+dir.x*2.);
    vec2 bend=wave*vec2(.102,.046)+edge*flutter*.027;
    vec3 push=vec3(0.);
    if(distanceXZ<4.)push=contact(delta,wake)*(1.-smoothstep(1.86,2.35,eye.y-root.y));
    vec2 other=p-hunter.xz;
    if(dot(other,other)<16.) {
      vec3 paw=contact(other,hunterWake)*(1.-smoothstep(.55,1.1,abs(hunter.y-root.y)));
      if(paw.z>push.z)push=paw;
    }
    // A negative height packs a whole group of short, three-dimensional
    // shoots into the same instance format. They subside into the thatch
    // before the group is culled, and share the tall blades' footprints.
    if(h<0.) {
      vec2 off=dir*position.x+edge*position.z;
      n=normalize(vec3(off.x,.31+.44*t+push.z,off.y));
      fibre=vec3(position.x,t,0.);
      grassColor=pigment.rgb*(.29+.91*t)*mix(vec3(.58,.96,.56),vec3(.995,1.09,.76),t);
      off=off*blade.z + t*t*(.38*bend+push.xy*.61);
      float rise=t*(1.-.74*push.z)*keep;
      return root.xyz-h*vec3(off.x*keep,rise,off.y*keep);
    }
    // Past the fine-blade tier a lone reed reveals too much bare earth.
    // A pair of shorter lateral shoots carries each tussock to mid range.
    if(position.z<0.) {
      float side=position.z < -1.5 ? 1. : -1.;
      vec2 flank=dir*.43+side*edge*.903;
      edge=vec2(-flank.y,flank.x);
      float size=.68+.19*side*dir.x;
      h*=size;
      lean*=.77+.21*side*dir.y;
      dir=flank;
      u*=.81;
    }
    bend+=dir*lean;
    bend=mix(bend,vec2(0.),push.z*.83)+push.xy*.88;
    // Blades stand erect at the collar and curl over at the tip. The
    // off-axis bow and rolled edges keep neighbouring stems from forming Xs.
    float arch=min(.72,.89*lean*lean)*(1.-push.z);
    float rise=t*(1.-arch*t*t-.70*push.z*t);
    float bow=(dir.x*.067+dir.y*.049+flutter*.017)*(1.-push.z);
    vec2 centre=bend*t*(.13+.87*t)+edge*bow*(4.*t*(1.-t));
    float roll=dir.x*.61+t*(dir.y*.93+.57+flutter*.13)-.25;
    vec2 across=edge*(1.-.32*roll*roll)+dir*(.71*roll);
    float taper=.82+t*(.78-1.48*t);
    // A slim spike, widest just above its foot.
    if(ear)taper=t<.69?.24:.86-3.*max(0.,t-.76);
    if(dock)taper=.09+3.95*t*(1.-t);
    float width=abs(blade.z)*taper*keep*(1.+smoothstep(2.,16.,distanceXZ)*1.78);
    #ifdef GRASS_SHADOW
      // Only the denser midrib is opaque to the low flashlight. Otherwise
      // the silhouette of one broad blade cuts a black bar across the soil.
      width*=mix(.86,.32,night);
    #endif
    // Turn both margins up around the central fold. Keep the rib on the
    // centreline of the stalk even when a breeze reverses its roll.
    float cup=(dock?.39:.21)*(1.-t);
    vec2 offset=(across*u-dir*(cup*abs(u)))*width;
    float lip=width*(cup*abs(u)+u*(roll*.54+flutter*.12));
    float lengthScale=h*(.48+.52*keep);
    vec2 slope=dir*(.93-1.61*t*lean)-bend*.38+across*(u*.71+roll*.32);
    n=normalize(vec3(slope.x,.35+.83*t+push.z,slope.y));
    grassColor=pigment.rgb*(.31+.98*t)*(1.+u*.21);
    grassColor*=mix(vec3(.61,.96,.68),vec3(1.27,1.105,.81),t*t);
    float kind=dock?2.:ear?-1.:1.-smoothstep(-.56,-.15,root.y);
    fibre=vec3(u,t,kind);
    return root.xyz+vec3(centre.x,rise,centre.y)*lengthScale+vec3(offset.x,lip,offset.y);
  }
`;

// Use Three's already shadowed incident light for both transmission and the
// sun-catching waxy edge. A dark side stays dark when the torch sweeps away.
const lighting=`
  #include <lights_lambert_pars_fragment>
  #undef RE_Direct
  #define RE_Direct grassLight
  void grassLight(const in IncidentLight light,const in vec3 p,const in vec3 n,
                  const in vec3 v,const in vec3 coat,const in LambertMaterial surface,
                  inout ReflectedLight reflected) {
    float nl=dot(n,light.direction);
    float through=pow(saturate(-dot(v,light.direction)),4.);
    float wrap=.16+.67*max(0.,nl)+.34*max(0.,-nl);
    float sheen=saturate(dot(reflect(-light.direction,n),v));
    float dew=pow(sheen,31.)*(.009+.017*saturate(fibre.z))*fibre.y;
    vec3 scatter=vec3(1.,.9,.53)*through*(.075+.57*fibre.y);
    // A head-on torch sees the waxy face, not the transmitted golden rim.
    float glare=saturate(dot(v,light.direction));
    float peak=max(light.color.r,max(light.color.g,light.color.b));
    reflected.directDiffuse+=light.color*(BRDF_Lambert(surface.diffuseColor)*(wrap+scatter)
      +vec3(.98,1.,.79)*dew)*((1.-.25*glare*glare)/(1.+peak*.036));
  }
`;

export function grassMaterials(weather) {
  const wake=new T.Vector2(),hunter=weather.hunter.value,hunterWake=weather.hunterWake.value;
  const uniforms={eye:weather.eye,time:weather.time,night:weather.night,hunter:weather.hunter,
    wake:{value:wake},hunterWake:weather.hunterWake,grassRange:{value:1}};
  const material=new T.MeshLambertMaterial({side:T.DoubleSide});
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=pose+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      vec3 objectNormal;
      vec3 grassPosition=bendGrass(objectNormal);
    `).replace('#include <begin_vertex>','vec3 transformed=grassPosition;');
    shader.fragmentShader='varying vec3 grassColor, fibre; uniform float night;\n'+shader.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>',lighting)
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        // Match the sky bounce in the ground's environment-lit loam.
        reflectedLight.indirectDiffuse*=mix(1.83,1.29,night);
      `)
      .replace('#include <color_fragment>',`
        float u=abs(fibre.x),t=fibre.y;
        // Filter individual veins out before they become sub-pixel threads.
        float detail=1.-smoothstep(.09,.5,fwidth(u));
        float rib=1.-smoothstep(.017,.105,u);
        float seam=smoothstep(.83,1.,u);
        float broad=step(1.5,fibre.z);
        vec3 green=grassColor*(1.+detail*(1.-.75*broad)*(.34*rib+.19*seam+.07*sin(32.*u+t)));
        float cured=smoothstep(.72,1.08,t+.19*seam+.12*grassColor.r);
        green*=1.+vec3(.27,.022,-.086)*cured;
        if(broad>0.) {
          // Blistered between the veins: the leaf is quilted, not ruled.
          float vein=cos(41.*t-u*(5.+u*6.)+.3*sign(fibre.x));
          float quilt=vein*(1.-u)*u*4.;
          green*=1.+detail*(.055*pow4(max(0.,vein))-.1*quilt+.2*rib-.12*u+.05*sin(9.*t+7.*fibre.x));
        } else if(fibre.z<0.) {
          float head=smoothstep(.64,.75,t);
          float scales=cos(212.*t-6.*u+3.*fibre.x);
          green*=mix(vec3(.52,.63,.38),vec3(.9,.9,.8)*(1.+.42*scales*detail),head);
        }
        float grey=dot(green,vec3(.31,.56,.13));
        diffuseColor.rgb=mix(green,grey*vec3(.66,.74,.72),night*.33);
      `);
  };
  depth.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='#define GRASS_SHADOW\nuniform float night;\n'+pose+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 n;
      vec3 transformed=bendGrass(n);
    `);
  };
  const foot=new T.Vector3(),paw=new T.Vector3();
  let last=0;
  function track(prior,now,trail,dt) {
    if(dt<0||dt>.3||prior.distanceToSquared(now)>9)prior.copy(now);
    else prior.lerp(now,1-Math.exp(-dt*3.3));
    trail.set(prior.x-now.x,prior.z-now.z);
  }
  return {material,depth,get range(){return uniforms.grassRange.value;},update(view) {
    const dt=view.time-last;
    last=view.time;
    track(foot,view.eye,wake,dt);
    if(view.hunter)hunter.copy(view.hunter);else hunter.set(-100,-100,-100);
    track(paw,hunter,hunterWake,dt);
    // Auto quality can change on the run. Shrink the fade distances over
    // several strides rather than losing the whole outer band in one frame.
    const range=uniforms.grassRange,target=view.quality==='low'?.66:1;
    if(dt<=0||view.xr)range.value=target;
    else range.value=T.MathUtils.clamp(target,range.value-dt*.36,range.value+dt*.36);
    return range.value;
  }};
}

// Short runners grow sideways out of the litter, then put up independent
// blades. A single near-field instance spans about 20 cm. Ten cut tips and
// three arching blades, never a camera-facing or alpha-tested patch.
function runners() {
  const pos=[],idx=[];
  for(let i=0;i<13;i++) {
    const a=i*2.39996,tip=a+2.81*Math.sin(i*17.6),r=.49*Math.sqrt(i/13);
    const x=Math.cos(a)*r,z=Math.sin(a)*r,dx=Math.cos(tip),dz=Math.sin(tip);
    const h=.42+.58*(i*.371%1),w=.021+.013*(i*.457%1),lean=.21+.41*(i*.707%1);
    let b=pos.length/3;
    pos.push(x+w*dz,0,z-w*dx,x-w*dz,0,z+w*dx);
    if(i%5===1) {
      const u=x+.28*lean*dx,v=z+.28*lean*dz;
      pos.push(u+w*.73*dz,h*.74,v-w*.73*dx,u-w*.73*dz,h*.74,v+w*.73*dx);
      idx.push(b,b+2,b+1,b+1,b+2,b+3);
      b+=2;
    }
    pos.push(x+lean*dx,h,z+lean*dz);
    idx.push(b,b+2,b+1);
  }
  return {pos:new Float32Array(pos),idx:new Uint16Array(idx)};
}
const turf=runners();

function ribbon(g,detailed,cast) {
  // Only the broad bank sedges need a full row down the keel. In the
  // pasture the changing edge normals carry the fold past arm's reach.
  const pos=[],index=[],cols=detailed&&cast?3:2;
  const rows=cols===3?[0,.38,.68,.87]:detailed?[0,.39,.68,.86]:[0,.54];
  const stalk=[0,.68,.76,.94];
  for(let row=0;row<rows.length;row++)for(let j=0;j<cols;j++) {
    const t=rows[row],i=pos.length/3;
    pos.push(2*j/(cols-1)-1,t,stalk[row]);
    if(j&&t)index.push(i-cols-1,i-cols,i-1,i-cols,i,i-1);
  }
  const tip=pos.length/3;
  pos.push(0,1,1);
  for(let i=tip-cols;i<tip-1;i++)index.push(i,i+1,tip);
  if(!detailed)for(const side of [-1,-2]) {
    const i=pos.length/3;
    pos.push(-1,0,side,1,0,side,0,1,side);
    index.push(i,i+1,i+2);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(index);
}

// Ranges are in descending order. A cell only submits the prefix that can still
// be visible; per-root width falls to zero before an instance leaves that prefix.
const stride=12;
export class Grass {
  data=new Float32Array(stride*256);
  used=0;
  add(x,y,z,h,a,width,lean,color,light,range) {
    const i=this.used;
    if(i===this.data.length) {
      const next=new Float32Array(2*i);
      next.set(this.data);
      this.data=next;
    }
    const p=this.data;
    p[i]=x;p[i+1]=y-.016;p[i+2]=z;p[i+3]=h;
    p[i+4]=Math.cos(a);p[i+5]=Math.sin(a);p[i+6]=width;p[i+7]=lean;
    p[i+8]=color.r*light;p[i+9]=color.g*light;p[i+10]=color.b*light;p[i+11]=range;
    this.used+=stride;
  }
  // Seal just the live prefix, retaining the same scratch space for the next cell.
  mesh(group,grass,detailed,cast) {
    if(!this.used)return;
    const g=new T.InstancedBufferGeometry();
    const short=this.data[3]<0;
    if(short) {
      g.setAttribute('position',new T.BufferAttribute(turf.pos,3));
      g.setIndex(new T.BufferAttribute(turf.idx,1));
    } else ribbon(g,detailed,cast);
    const batch=new T.InstancedInterleavedBuffer(this.data.slice(0,this.used),stride);
    this.used=0;
    g.setAttribute('root',new T.InterleavedBufferAttribute(batch,4,0));
    g.setAttribute('blade',new T.InterleavedBufferAttribute(batch,4,4));
    g.setAttribute('pigment',new T.InterleavedBufferAttribute(batch,4,8));
    g.instanceCount=batch.count;
    const bounds=new T.Box3().setFromBufferAttribute(g.attributes.root);
    const bank=cast&&detailed;
    bounds.max.y+=bank?2.7:short?.39:1.6;
    g.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    g.boundingSphere.radius+=bank?2.6:short?.7:1.4;
    const mesh=new T.Mesh(g,grass.material);
    mesh.matrixAutoUpdate=false;
    mesh.receiveShadow=true;mesh.castShadow=cast;
    if(cast)mesh.customDepthMaterial=grass.depth;
    group.add(mesh);
    return mesh;
  }
}

export function trimGrass(mesh,nearest) {
  const g=mesh.geometry,range=g.attributes.pigment;
  let lo=0,hi=range.count;
  while(lo<hi) {
    const mid=(lo+hi)>>1;
    if(range.getW(mid)>nearest)lo=mid+1;else hi=mid;
  }
  g.instanceCount=lo;
  mesh.visible=lo>0;
}
