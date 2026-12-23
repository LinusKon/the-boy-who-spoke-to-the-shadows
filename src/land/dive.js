import * as T from 'three';
import {waterY} from './terrain.js';
import {Batch,point,random,tau} from './mesh.js';

// Under the surface, as far as tannic water lets an eye see: a murk that is
// brightest towards the sun or the moon, the surface as a trembling mirror
// with a round window in it, pads against that window, and a bottom of leaf
// mould. Drawn only while he is down there; nothing else is in view then.
const reach=2.7;
const sea=`
  uniform float time,night,pulse;uniform vec3 beam;
  // Height of the swash a hand's breadth ahead of each eye. All three
  // layers use the same zero crossing, including on a head tilt in stereo.
  float swash(vec3 d){
    vec3 p=cameraPosition+.16*d;
    return p.y-(${waterY})+.007*sin(dot(p.xz,vec2(23.,-16.))+time*4.7)
      +.0036*sin(dot(p.xz,vec2(52.,31.))-time*5.4)
      +.0012*sin(dot(p.xz,vec2(127.,-62.))+time*7.3);
  }
  // Snell bends the low sun up to where it can be seen from below.
  vec3 sunBelow(){return normalize(vec3(beam.xz*.75,sqrt(max(.08,1.-.5625*dot(beam.xz,beam.xz)))).xzy);}
  float rnd(float n){n=fract(n*.1031);n*=n+33.33;return fract(n*(n+n));}
  float soft(float x){float i=floor(x),f=x-i;return mix(rnd(i),rnd(i+1.),f*f*(3.-2.*f));}
  vec3 murk(vec3 d){
    vec3 s=sunBelow();
    float toward=max(0.,dot(d,s)),up=smoothstep(-.75,.75,d.y);
    vec3 day=mix(vec3(.040,.032,.013),vec3(.33,.27,.11),up*up)+vec3(1.5,.95,.33)*(.55*pow(toward,4.)+.9*pow(toward,38.));
    vec3 dark=mix(vec3(.003,.006,.007),vec3(.046,.074,.101),up*up)+vec3(.33,.53,.73)*(.32*pow(toward,3.)+.98*pow(toward,42.));
    // Shafts fan out from the light; each wavelet above moves one of them.
    vec3 a=normalize(cross(s,vec3(.3,.1,1.))),b=cross(s,a);
    vec2 w=normalize(vec2(dot(d,a),dot(d,b))+1e-5);
    float shaft=soft(w.x*5.3+w.y*3.1+.17*time)*.5+soft(w.y*11.-w.x*7.7-.29*time+9.)*.5;
    float fan=smoothstep(.12,.9,toward)*(1.-smoothstep(.985,1.,toward));
    return mix(day,dark,night)*(1.+fan*2.1*(smoothstep(.34,.86,shaft)-.36));
  }`;

// The outermost shell is solid. Two thin ones inside it stand for the water in
// front of the bank and the sedge, which carry a tint of their own. They end
// softly under the surface.
function murk(uniforms,radius,veil=1) {
  const m=new T.Mesh(new T.SphereGeometry(radius,40,24),new T.ShaderMaterial({uniforms,side:T.BackSide,transparent:veil<1,depthWrite:veil===1,
    vertexShader:`varying vec3 at;void main(){at=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader:`varying vec3 at;${sea}
      void main(){
        vec3 d=normalize(at-cameraPosition);
        if(swash(d)>0.)discard;
        gl_FragColor=vec4(murk(d),${veil<1?`${veil}*smoothstep(0.,.2,${waterY}-at.y)`:'1.'});
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
  m.renderOrder=veil<1?reach-radius:-1;
  return m;
}

// A short, moving lens of water curls up the face on entry and drains the
// other way on exit. A world-space ray picks up the strip of sky on
// its rolled edge. No view-locked quad or separate scene capture.
function waterline(uniforms){
  const m=new T.Mesh(new T.SphereGeometry(.15,32,18),new T.ShaderMaterial({
    uniforms,side:T.BackSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec3 at;void main(){at=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader:`varying vec3 at;${sea}
      void main(){
        vec3 d=normalize(at-cameraPosition);
        float h=swash(d),width=.0007+fwidth(h)*.52;
        float curl=exp(-abs(h)*104.);
        float wave=sin(dot(d.xz,vec2(12.,-5.))+time*5.3)+.56*sin(dot(d.xz,vec2(20.,14.))-time*3.7);
        float spark=pow(max(.0,dot(beam,d)),6.);
        float glass=smoothstep(-.37,1.08,wave);
        float edge=exp(-abs(h-.0037)*1.4/width)+.29*glass*exp(-abs(h+.004+.0028*wave)/width);
        vec3 pool=mix(vec3(.047,.033,.012),vec3(.004,.013,.021),night);
        vec3 high=mix(vec3(1.16,.86,.46),vec3(.18,.31,.48),night);
        vec3 col=pool+high*(edge*(.095+.82*glass+spark)+.084*glass*curl);
        float band=.76*curl+edge*.65+.39*exp(-abs(h+.009)*75.);
        float wet=smoothstep(-.094,-.065,${waterY}-cameraPosition.y);
        gl_FragColor=vec4(col,clamp(band,0.,1.)*wet);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
  m.renderOrder=5;
  return m;
}

// Seen from below, the whole sky fits into a cone of 97 degrees. Outside it
// the surface is a mirror of the dark water; ripples tear the rim apart.
function skin(uniforms) {
  const m=new T.Mesh(new T.CircleGeometry(reach,48),new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec3 at;void main(){at=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader:`varying vec3 at;uniform vec2 wake;uniform vec3 shaft,breach;uniform bool dock;${sea}
      vec2 slope(vec2 p){
        vec2 g=vec2(0.);float a=.055,k=5.3;
        for(int i=0;i<6;i++){
          float t=float(i)*2.4+.7;vec2 w=vec2(cos(t),sin(t));
          g+=w*a*cos(dot(p,w)*k+time*(1.1+.23*k*.4)+t*7.+1.7*sin(dot(p,w.yx)*k*.37+t));
          a*=.86;k*=1.61;
        }
        vec2 r=p-wake;float d=length(r);
        g+=r/max(.01,d)*(.028+.22*pulse)*sin(74.*d-7.*time)*exp(-6.*d);
        return g;
      }
      void main(){
        vec3 d=normalize(at-cameraPosition);
        float far=length(at-cameraPosition),h=swash(d);
        if(h>.004)discard;
        vec2 g=slope(at.xz)*(1.-smoothstep(1.4,2.7,far)*.5);
        float crest=0.;
        if(breach.z>=0.){
          vec2 r=at.xz-breach.xy;
          float dist=length(r),wave=dist-.86*breach.z;
          crest=exp(-14.*abs(wave))*(1.-smoothstep(.16,.64,breach.z));
          g+=r/max(.01,dist)*(.28*crest*sin(wave*74.)+.064*sin(53.*dist-time*9.));
        }
        vec3 n=normalize(vec3(g.x,-1.,g.y));
        float c=clamp(-dot(n,d),0.,1.),inside=1.-1.333*1.333*(1.-c*c);
        vec3 ray=reflect(d,n);
        vec3 back=murk(ray)*.92;
        // At grazing angles the submerged reed continues in reflection.
        // Closest approach of the reflected ray and the real inclined shaft.
        vec3 p=vec3(wake.x,${waterY},wake.y)-at;
        float dotAxis=dot(ray,shaft);
        float path=(dot(p,ray)-dotAxis*dot(p,shaft))/max(.0001,1.-dotAxis*dotAxis);
        float along=path*dotAxis-dot(p,shaft);
        float gap=length(ray*path-p-shaft*along);
        float reflected=(1.-smoothstep(.009,.018,gap))*smoothstep(-.25,-.1,along)*(1.-smoothstep(.0,.012,along))*step(.0,path);
        back=mix(back,vec3(.087,.067,.022)*(1.+2.*g.y),reflected);
        vec3 col=back;
        if(inside>0.){
          vec3 o=refract(d,n,1.333);
          float lift=max(0.,o.y),az=atan(o.x,o.z+.00001);
          vec3 low=mix(vec3(1.5,.83,.40),vec3(.040,.062,.084),night),high=mix(vec3(.34,.42,.58),vec3(.012,.022,.038),night);
          float near=max(0.,dot(o,normalize(beam)));
          vec3 sky=mix(low,high,smoothstep(0.,.75,lift))+mix(vec3(2.4,1.2,.42),vec3(.40,.56,.64),night)*(.55*pow(near,9.)+2.6*pow(near,240.));
          // The stand around him, squeezed into the rim of the window.
          float stems=smoothstep(.42,.58,soft(az*23.))*(1.-smoothstep(.30,.72,lift+.22*soft(az*9.)))+1.-smoothstep(.12,.30,lift+.14*soft(az*5.+3.));
          sky*=1.-.86*min(1.,stems);
          if(dock){
            // Boards are nearly black from below. Narrow cracks of sky
            // move with the refracted ray, not with the screen.
            vec2 plank=at.xz+o.xz*.78/max(.01,lift);
            float slit=abs(fract(plank.y*5.7)-.5);
            float roof=(1.-smoothstep(.63,1.2,abs(plank.x-49.4)))*smoothstep(.09,.32,lift);
            sky*=1.-roof*(.69+.23*smoothstep(.01,.064,slit));
          }
          // Unpolarised dielectric Fresnel, water to air. The two terms
          // approach unity together as the transmitted ray grazes the bank.
          float ct=sqrt(inside);
          vec2 a=vec2(1.333*c,c),b=vec2(ct,1.333*ct),r=(a-b)/(a+b);
          col=mix(sky*.8,back,dot(r,r)*.5);
        }
        // Between him and the surface there is water, too.
        col=mix(murk(d),col,exp(-far*mix(.62,.8,night)));
        // Outside the window the stems go on, upside down. The real ones above
        // the line stand exactly where their image would be.
        float mirror=.46+.34*smoothstep(-.02,.10,g.x+g.y);
        // Further off only the water in between is left of either.
        float shine=pow(max(0.,dot(ray,sunBelow())),58.);
        col+=mix(vec3(.9,.67,.27),vec3(.25,.46,.64),night)*shine*.54;
        float opacity=mix(mirror,1.,max(smoothstep(-.09,.03,inside),1.-exp(-2.4*far)));
        if(breach.z>=0.){
          // The procedural sky normally fills the window. Transmit the
          // actual rig behind this patch of water; depth still owns the
          // fingers on this side of the interface, even in the second eye.
          opacity*=mix(.16,1.,smoothstep(.31,.83,far));
          col+=vec3(.18,.36,.43)*crest*crest;
          opacity+=.51*crest;
        }
        gl_FragColor=vec4(col,min(1.,opacity)*(1.-smoothstep(-.016,.004,h)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
  m.rotation.x=Math.PI/2;
  return m;
}

// Everything solid down there: lit from above, swallowed with distance.
function sunk(uniforms) {
  const m=new T.ShaderMaterial({uniforms,vertexColors:true,side:T.DoubleSide,
    vertexShader:`varying vec3 at,n,tone;varying vec2 st;
      void main(){at=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;tone=color;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader:`varying vec3 at,n,tone;varying vec2 st;${sea}
      float fleck(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
        return mix(mix(rnd(i.x+i.y*57.),rnd(i.x+1.+i.y*57.),f.x),mix(rnd(i.x+i.y*57.+57.),rnd(i.x+i.y*57.+58.),f.x),f.y);}
      void main(){
        vec3 d=at-cameraPosition;float far=length(d);d/=far;
        vec3 m=normalize(n)*(gl_FrontFacing?1.:-1.),s=sunBelow();
        float grain=.55+.55*fleck(st*vec2(40.,9.))+.35*fleck(st*vec2(140.,31.));
        // Caustics crawl over whatever faces the surface.
        vec2 q=at.xz*9.+vec2(.3*time,-.2*time);
        float net=pow(1.-abs(2.*fleck(q+1.3*vec2(fleck(q*.7+time*.2),fleck(q*.7+7.)))-1.),7.);
        vec3 sun=mix(vec3(1.25,.82,.36),vec3(.15,.22,.235),night);
        float down=exp(-(${waterY}-at.y)*1.1);
        vec3 light=1.9*sun*(.20+.42*max(0.,m.y)+.85*max(0.,dot(m,s))*(1.+2.2*net))*down;
        float rim=pow(1.-abs(dot(m,d)),3.)*max(0.,.35+dot(d,s));
        vec3 col=tone*grain*light+sun*rim*.5*down;
        gl_FragColor=vec4(mix(murk(d),col,exp(-far*1.05)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  return m;
}
function bottom(h) {
  const b=new Batch(),r=random(Math.round(h.x*31)),deep=-.8+.095;
  const at=(x,y,z)=>point(x,y,z);
  const mound=(x,z)=>{const d=Math.hypot(x,z);return deep+.05+.05*Math.sin(x*4.1+1)*Math.sin(z*3.7)+.03*Math.sin(x*11+z*7)+.24*Math.max(0,d-.75)**1.4;};
  // Leaf mould, heaped where the bank begins.
  const n=34,start=b.pos.length/3;
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++) {
    const x=(i/n*2-1)*reach,z=(j/n*2-1)*reach,e=.05;
    const nx=(mound(x-e,z)-mound(x+e,z))/(2*e),nz=(mound(x,z-e)-mound(x,z+e))/(2*e);
    b.vertex(at(x,mound(x,z),z),point(nx,1,nz).normalize(),x*.7,z*2.1,0x6b5232,.6+.5*r());
    if(i&&j) {const c=start+j*(n+1)+i;b.quad(c-n-2,c-n-1,c,c-1);}
  }
  // The loose section is lodged upright in the split old crown. Its empty
  // socket stays behind when the hand twists the reed free.
  const x=h.reed.x-h.x,z=h.reed.z-h.z;
  b.twig([at(x+.044,mound(x,z)-.04,z+.02),at(x+.008,-.455,z),at(x,-.352,z)],[.021,.018,.014],9,0x705322);
  for(let j=0;j<6;j++){
    const a=tau*j/6,c=Math.cos(a),s=Math.sin(a);
    b.twig([at(x+.013*c,-.397,z+.013*s),at(x+.016*c,-.349,z+.016*s),
      at(x+.026*c,-.33+.023*Math.cos(a*4),z+.022*s)],[.005,.003,.0001],4,0xad8346);
  }
  // Drowned branches, black with tannin, furred with weed.
  for(let i=0;i<17;i++) {
    const a=r(0,tau),d=r(.42,1.6),l=r(.35,1.0),q=a+r(1.1,2.2),x=d*Math.sin(a),z=d*Math.cos(a),y=mound(x,z),w=r(.009,.03),up=r(-.05,.62);
    const path=[],rad=[];
    for(let j=0;j<=7;j++) {const t=j/7,X=x+l*(t-.4)*Math.sin(q),Z=z+l*(t-.4)*Math.cos(q);path.push(point(X+.03*Math.sin(t*5+i),Math.min(-.03,y+.02+l*up*t+.02*Math.sin(t*9+i)),Z));rad.push(w*(1-.75*t));}
    b.twig(path,rad,7,[0x4a3a26,0x3a2f22,0x5d4a2e][i%3],.12,.4);
    for(let j=1;j<7;j+=2) {
      const p=path[j];
      b.twig([p,point(p.x+r(-.06,.06),p.y+r(.02,.1),p.z+r(-.06,.06)),point(p.x+r(-.12,.12),p.y+r(.04,.15),p.z+r(-.12,.12))],[rad[j]*.4,rad[j]*.25,.0008],5,0x54452c);
      for(let k=0;k<7;k++) {const u=p.x+r(-.03,.03),v=p.z+r(-.03,.03),s=r(.015,.055);b.twig([point(u,p.y,v),point(u+r(-.01,.01),p.y+s*.6,v+r(-.01,.01)),point(u+r(-.02,.02),p.y+s,v+r(-.02,.02))],[.0016,.0011,.0002],3,k%2?0x7a7a34:0x5f6a30);}
    }
  }
  // Old leaves and lengths of reed on the mud.
  for(let i=0;i<120;i++) {
    const a=r(0,tau),d=r(.12,1.5),x=d*Math.sin(a),z=d*Math.cos(a),q=r(0,tau),l=r(.03,.13),y=mound(x,z)+.012;
    b.twig([point(x-l*Math.cos(q),y,z-l*Math.sin(q)),point(x,y+r(0,.025),z),point(x+l*Math.cos(q),y+r(0,.03),z+l*Math.sin(q))],[.0015,r(.004,.012),.001],4,[0x8a6d3e,0x6f5530,0xa48a52,0x5a4a2c][i%4]);
  }
  // Runners and hair roots that hang from the floating mat.
  for(let i=0;i<46;i++) {
    const a=r(0,tau),d=r(.5,1.5),x=d*Math.sin(a),z=d*Math.cos(a),l=r(.05,.26);
    b.twig([point(x,-.002,z),point(x+r(-.02,.02),-l*.5,z+r(-.02,.02)),point(x+r(-.05,.05),-l,z+r(-.05,.05))],[.0021,.0014,.0003],3,i%3?0x7d7440:0x9a8850);
  }
  return b.geometry();
}

// Pads from beneath: red-purple flesh, forked ribs, light through the web.
function pads(uniforms,h) {
  const b=new Batch(),stalks=new Batch(),r=random(Math.round(h.x*17));
  const right=point(Math.cos(h.yaw),0,-Math.sin(h.yaw)),ahead=point(-Math.sin(h.yaw),0,-Math.cos(h.yaw)),set=[];
  for(let i=0,tries=0;i<13&&tries<400;tries++) {
    const a=r(-2.7,2.7),d=r(.5,1.75),s=r(.055,.15);
    // Keep the broken reed and the way straight up clear.
    if(Math.abs(a-h.side*.702)<.32&&d<.95||set.some(q=>Math.hypot(q[0]-d*Math.sin(a),q[1]-d*Math.cos(a))<q[2]+s*.85)) continue;
    set.push([d*Math.sin(a),d*Math.cos(a),s]);i++;
    const c=point(0,-.007-.002*(i%3),0).addScaledVector(right,d*Math.sin(a)).addScaledVector(ahead,d*Math.cos(a)),turn=r(0,tau),n=34;
    for(let j=0;j<=n;j++) for(const f of [0,.55,1]) {
      const t=turn+.16+(tau-.32)*j/n,q=s*f*(1+.03*Math.sin(t*5+i)+.018*Math.sin(t*13)),up=f===1?.004+.003*Math.sin(t*7):0;
      b.vertex(point(c.x+q*Math.cos(t),c.y+up,c.z+q*Math.sin(t)),point(0,-1,0),f,j/n*(tau-.32),0xffffff);
      if(j&&f) {const k=b.pos.length/3-1;b.quad(k-4,k-3,k,k-1);}
    }
    const foot=point(c.x*.72+r(-.2,.2),-.74,c.z*.72+r(-.2,.2));
    stalks.twig([c,point(c.x+r(-.02,.02),c.y-.09,c.z+r(-.02,.02)),point((c.x+foot.x)/2+r(-.1,.1),-.4,(c.z+foot.z)/2+r(-.1,.1)),foot],[.0038,.0034,.0036,.004],6,0x6d6a34);
  }
  const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`varying vec3 at;varying vec2 st;void main(){at=(modelMatrix*vec4(position,1.)).xyz;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader:`varying vec3 at;varying vec2 st;${sea}
      void main(){
        vec3 d=at-cameraPosition;float far=length(d);d/=far;
        float f=st.x,rib=abs(fract(st.y*2.55)-.5),fork=abs(fract(st.y*5.1+.25)-.5);
        float vein=(1.-smoothstep(.0,.075/max(.2,f*2.),rib))*(1.-.5*f)+.6*(1.-smoothstep(.0,.10,fork))*smoothstep(.45,.6,f)*(1.-f);
        float through=.32+.68*max(0.,dot(d,sunBelow()));
        vec3 web=mix(vec3(.24,.21,.035),vec3(.022,.034,.018),night)*through*(.62+.38*soft(st.y*31.+f*9.));
        vec3 col=mix(web,mix(vec3(.12,.040,.022),vec3(.010,.010,.008),night),.75*vein);
        col+=mix(vec3(.9,.55,.2),vec3(.09,.13,.14),night)*smoothstep(.93,1.,f)*through;
        gl_FragColor=vec4(mix(murk(d),col,exp(-far*1.05)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  return [new T.Mesh(b.geometry(),m),stalks.geometry()];
}

export function dive(scene,hides,weather) {
  const wake={value:new T.Vector2()},uniforms={time:weather.time,night:{value:0},beam:weather.sun,wake,
    pulse:{value:0},shaft:{value:point()},dock:{value:false},breach:{value:point(0,0,-1)}};
  const solid=sunk(uniforms),shared=new T.Group(),line=waterline(uniforms);
  shared.add(murk(uniforms,reach),skin(uniforms),murk(uniforms,1.4,.62),murk(uniforms,.7,.4));
  shared.visible=line.visible=false;
  scene.add(shared,line);
  const sets=hides.map(h=>{
    const group=new T.Group(),[leaves,stalks]=pads(uniforms,h);
    group.add(new T.Mesh(bottom(h),solid),leaves,new T.Mesh(stalks,solid));
    group.position.set(h.x,waterY,h.z);group.visible=false;
    scene.add(group);
    return {id:h.id,group};
  });
  return (view,h,centre,pulse,axis)=>{
    const depth=waterY-view.eye.y,under=!!h&&depth>0;
    shared.visible=under;
    line.visible=!!h&&view.dip>.001&&depth<.193;
    for(const {id,group} of sets) group.visible=under&&id===h.id;
    if(!h)return;
    line.position.copy(view.eye);
    shared.position.set(view.eye.x,waterY,view.eye.z);
    uniforms.night.value=T.MathUtils.smoothstep(view.night,.3,.85);
    wake.value.set(centre.x,centre.z);
    uniforms.pulse.value=pulse;
    uniforms.shaft.value.copy(axis);
    uniforms.dock.value=h.id==='jetty.reed';
    const breach=uniforms.breach.value;
    if(view.grip){
      if(breach.z<0||breach.z>view.gripAge)breach.set(view.grip.x,view.grip.z,0);
      breach.z=Math.max(0,view.gripAge);
    }else breach.z=-1;
  };
}
