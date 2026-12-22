import * as T from 'three';

const pi=Math.PI, ivory=0xe8d2a2, gilt=0xc89950, spruce=0x295b50;
const identity=new T.Quaternion();

// These are ordinary indexed surfaces in the porch batch. Keep the printed UVs
// independent of the shape, including where the paper curls away from the glass.
function surface(k,m,c,nu,nv,point,print) {
  const g=new T.PlaneGeometry(1,1,nu,nv);
  const {position,uv}=g.attributes;
  for(let i=0;i<position.count;i++) {
    const [x,y,z,s,t]=point(uv.getX(i),1-uv.getY(i));
    position.setXYZ(i,x,y,z);
    if(s!=null) uv.setXY(i,s,t);
  }
  g.computeVertexNormals();
  k.stamp(g,m,c,0,0,0,1,1,1,identity,print);
}

// A rolled foot and a wide throwing rim. Six extra samples on each saddle
// keep the 8 mm cigarette seated in the groove, not perched on a polygon.
const bowl=[[.05,0],[.056,0],[.058,.004],[.059,.008],[.065,.01],[.075,.019],[.08,.031],[.08,.036]];
const rim=[[.08,.036],[.079,.04],[.076,.042],[.072,.0425],[.066,.0425],[.061,.041],[.059,.039]];
const basin=[[.059,.039],[.057,.035],[.055,.025],[.052,.018],[.047,.014],[.04,.012],[.001,.012]];
function glaze(k,color,profile) {
  const da=pi*2/3;
  const stops=[0,.044,.078,.105,...Array.from({length:21},(_,i)=>.16+(da-.32)*i/20),da-.105,da-.078,da-.044];
  surface(k,'enamel',color,3*stops.length,profile.length-1,(u,v)=>{
    const i=Math.round(3*stops.length*u),a=Math.floor(i/stops.length)*da+stops[i%stops.length];
    const [r,h]=profile[Math.round((1-v)*(profile.length-1))];
    const scallop=.0033*Math.cos(9*a)*Math.min(1,(h/.031)**2);
    const groove=.011*Math.max(0,1-(Math.sin(a*1.5)/.161)**2)**1.2;
    const y=h-groove*T.MathUtils.smoothstep(h,.018,.038);
    return [(r+scallop)*Math.sin(a),y,(r+scallop)*Math.cos(a),u*.46,h];
  });
}

// Along +Y from the cold ash to the cork-paper filter.
function cigarette(k,x,y,z,angle,length,pitch) {
  k.at(x,y,z,angle,()=>{
    const join=length-.019;
    k.cyl('linen',0xe4a665,0,length-.0095,0,.00425,.019);
    k.cyl('linen',ivory,0,length+.0002,0,.00363,.00045);
    k.cyl('linen',0xf8eddb,0,join/2,0,.00419,join);
    k.cyl('iron',gilt,0,join+.002,0,.00436,.0013,1,8,true);
    k.cyl('linen',0x8c4c23,0,join+.004,0,.00435,.00072,1,8,true);
    k.cyl('earth',0x372b24,0,-.001,0,.0046,.004,.94);
    for(let i=0;i<8;i++) {
      const a=i*2.4;
      k.ball('linen',i%3===0?0x514943:0xb5aea3,.0021*Math.cos(a),-.002-.006*k.rand(),.0021*Math.sin(a),.004,.005,.0036);
    }
    for(let i=0;i<9;i++) {
      const a=i*2.4;
      k.ball('linen',ivory,.0041*Math.cos(a),join+.006+.012*k.rand(),.0041*Math.sin(a),.00085,.0016,.00085);
    }
  },pi/2-pitch);
}

// One wisp from the long cigarette. A bent, thinning tube, rather than
// billboards clipped against the paper when seen from the other eye.
function smoke(k) {
  const wind={value:0},dusk={value:0};
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{wind,dusk},
    vertexShader:`
      uniform float wind;
      varying float t,edge,flow;
      void main(){
        t=uv.y;
        float a=17.*t-wind*2.26;
        vec2 eddy=vec2(sin(1.26*a),cos(a)+.31*sin(3.37*a));
        float curl=t*t*(1.15-.3*t);
        float spread=.0011+.027*curl*(.86+.22*sin(a*1.4));
        vec2 xz=position.xz*spread+curl*(vec2(.027,-.085)+.046*eddy);
        vec4 p=modelViewMatrix*vec4(xz.x,t*.38+curl*.039*sin(a),xz.y,1.);
        edge=abs(dot(normalMatrix*normal,normalize(-p.xyz)));
        flow=.82+.18*sin(2.1*a+.21*position.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float dusk;
      varying float t,edge,flow;
      void main(){
        float haze=edge*edge*flow*.196*(1.-smoothstep(.17,1.,t));
        gl_FragColor=vec4(mix(vec3(.84,.71,.62),vec3(.035,.044,.052),dusk),haze);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const mesh=new T.Mesh(new T.CylinderGeometry(1,1,1,10,44,true),material);
  mesh.position.copy(k.point(0,.033,.03));mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  k.scene.add(mesh);
  k.motion.push((_dt,v)=>{
    mesh.visible=mesh.position.distanceToSquared(v.eye)<49;
    wind.value=v.time;dusk.value=v.night;
  });
  k.ball('wick',0x7e1e02,-.001,.0347,.033,.003,.0018,.0018);
}

function ashtray(k) {
  k.shade(0,0,.211,.201,.001);
  glaze(k,0x36766b,bowl);
  glaze(k,0xf2dba9,rim);
  glaze(k,0x9cb7a0,basin);
  glaze(k,0xb57e3a,[[.0803,.033],[.0803,.0346]]);
  glaze(k,spruce,[[.069,.04286],[.067,.04286]]);
  k.cyl('linen',0x675a4e,0,.0116,0,.039,.0012,1,22);
  for(let i=0;i<83;i++) {
    const a=i*2.4,r=.046*Math.sqrt(k.rand()),d=.001+.008*k.rand()**2;
    k.ball('linen',[0x35302b,0x796a55,0xb9b2a5,0x989086][i%4],r*Math.sin(a),.013+r**2,r*Math.cos(a),d,.002+.45*d,d*.8);
  }
  cigarette(k,-.012,.02,.008,2.56,.029,-.054);
  cigarette(k,.017,.019,-.001,-2.85,.024,-.052);
  cigarette(k,.008,.019,.012,.09,.026,.062);
  k.shade(0,.059,.012,.034,.0325);
  cigarette(k,0,.0325,.037,0,.073,.091);
  smoke(k);
}

function gazette(k) {
  k.shade(0,0,.406,.408,.00026);
  // A few uneven page edges under the front page; the lower right triangle
  // turns back over the last column along its diagonal, showing the reverse.
  for(let i=0;i<3;i++) k.panel('linen',i===0?0xab9173:0xd9bf93,.002*i,.00065+i*.00054,0,.286,.286,.018*(1-i),-pi/2);
  surface(k,'print',0xf4e6cc,18,18,(u,v)=>{
    const s=Math.max(0,u+v-11/6),crease=.0016*Math.exp(-Math.abs(u-.5)*41);
    const lift=.00055*Math.sin(17*u+3*v)+.017*(s*6)**.72;
    return [.286*(u-.5-.968*s),.0027+crease+lift,.286*(v-.5-.968*s)];
  },4);
}

const syrup=[[.001,.006],[.033,.002],[.044,0],[.049,.004],[.05,.012],[.05,.023],[.048,.027],[.048,.148],
  [.05,.153],[.05,.165],[.046,.175],[.025,.194],[.021,.205],[.016,.249],[.016,.26],[.019,.263],[.019,.267],[.017,.269],
  [.019,.272],[.019,.279],[.017,.281],[.013,.281],[.012,.278],[.012,.25]];
const tonic=[[.001,.005],[.033,0],[.04,.002],[.042,.009],[.042,.016],[.04,.019],[.04,.13],[.042,.133],[.042,.142],
  [.039,.15],[.033,.155],[.017,.16],[.014,.165],[.014,.186],[.016,.188],[.016,.193],[.012,.194]];

function bottle(k,green) {
  // The contents are nearly black in the round; the wall of the bottle holds
  // the colour, deepest at its silhouette, and all of the reflection.
  const c=green?0x0c1b14:0x26100a,r=green?.048:.04;
  k.shade(0,0,r*3.7,r*3.7,.00085);
  k.turned('enamel',c,0,0,0,green?syrup:tonic,1,1,32);
  k.turned('glass',green?0x3f7a55:0xb8671f,0,0,0,green?syrup:tonic,1.019,1.005);
  // Moulded heel and a raised bead below the shoulder.
  for(const y of green?[.016,.022,.143,.151]:[.014,.024,.127]) k.cyl('enamel',c,0,y,0,r+(y<.023?.0026:.001),.0028,1,32,true);
  surface(k,'print',green?0xf5deb6:0xffe9c2,22,7,(u,v)=>{
    const a=(u-.5)*2.62,tear=Math.sin(u*46)*.0012*Math.cos(15*v);
    const lift=.008*(u*v)**5+.0015*Math.sin(13*u+4*v)**2;
    const y=(green?.137:.12)-v*(green?.101:.087)-.004*u+tear;
    return [(r+.0013+lift)*Math.sin(a),y,(r+.0013+lift)*Math.cos(a)];
  },green?8:10);
  if(green) {
    k.cyl('earth',0x18221b,0,.25,0,.012,.002);
    for(const y of [.226,.229,.232]) k.cyl('linen',0xd3ac69,0,y,0,.021,.0035,.995,14,true);
    k.line('linen',ivory,[[0,.23,.021],[.009,.222,.023],[-.004,.217,.025],[-.015,.196,.033]],.0017);
    k.at(-.015,.182,.045,-.19,()=>{
      k.panel('print',0xf5e1b6,0,0,0,.032,.042,0,0,6);
      k.ball('iron',gilt,0,.016,0,.005,.005,.002);
    },-.57,-.28);
  } else {
    k.cyl('iron',0x944432,0,.194,0,.018,.023,1,22);
    for(let i=0;i<20;i++) k.beam('iron',0xbf7046,.018*Math.sin(i*pi/10),.185,.018*Math.cos(i*pi/10),.018*Math.sin(i*pi/10),.202,.018*Math.cos(i*pi/10),.00093);
    k.cyl('iron',gilt,0,.183,0,.0186,.0035,1,22,true);
    k.cyl('iron',gilt,0,.205,0,.016,.002,1,22);
    k.cyl('enamel',0x8e3524,0,.206,0,.012,.001);
  }
}

const edge=[[.249,-.061],[.29,-.053],[.305,-.044],[.306,-.038],[.303,-.034],[.299,-.032],
  [.299,-.025],[.306,-.02],[.309,-.015],[.309,-.007],[.307,-.003],[.301,0],[.292,0]];
const leg=[[.017,0],[.023,.009],[.024,.026],[.017,.035],[.014,.063],[.021,.116],[.022,.147],
  [.016,.171],[.016,.312],[.027,.431],[.029,.46],[.023,.48],[.022,.503],[.035,.516],[.035,.576]];

export function teaTable(k) {
  k.block(0,.351,0,.481,.688,.52,false);
  k.shade(0,0,.876,.879);
  k.turned('varnish',0xae7443,0,.6855,0,edge,1,1,48);
  k.cyl('iron',gilt,0,.6585,0,.2996,.0026,1,48,true);
  k.cyl('varnish',0x75452e,0,.595,0,.234,.081,1.095,36);
  k.cyl('varnish',0xa46a44,0,.556,0,.241,.011,1,36,true);
  for(const s of [-1,1]) for(const t of [-1,1]) {
    k.at(s*.185,0,t*.158,0,()=>{
      k.turned('trim',0xd3bd94,0,0,0,leg,1,1,10);
      k.cyl('iron',gilt,0,.146,0,.0225,.009,1,10,true);
    },-.057*t,.078*s);
    k.beam('varnish',0x915831,s*.174,.134,t*.15,0,.154,0,.027,true);
    k.shade(s*.185,t*.158,.174,.155);
  }
  k.detail(()=>k.at(0,.6855,0,0,()=>{
    // Cut separate planks to the circumference rather than pinching the end
    // grain into the centre of a cylinder cap.
    for(const z of [-.219,-.073,.073,.219]) {
      surface(k,'oak',z<0?0xbf9468:0xb88b5f,1,21,(u,v)=>{
        const d=z+(v-.5)*.1455,x=(u*2-1)*Math.sqrt(.293**2-d*d);
        return [x,0,d,x+.44+z,v*.146+z*2];
      });
    }
    k.cyl('oak',0x543727,0,-.005,0,.294,.009,1,48);
    for(const [a,l] of [[0,3.63],[3.91,1.54],[5.59,.48]]) {
      surface(k,'leather',0x906948,21,1,(u,v)=>{
        const r=.044-.0017*v+.0007*Math.cos(u*21),t=a+l*u;
        return [-.067+r*Math.sin(t),.00045,-.178+r*Math.cos(t),u*.12,v*.002];
      });
    }
    k.at(.034,0,.021,-1.279,()=>gazette(k));
    k.at(.048,0,-.173,-1.071,()=>bottle(k,true));
    k.at(.182,0,.153,-1.89,()=>bottle(k,false));
    k.at(-.172,.0003,-.032,-2.264,()=>ashtray(k));
    k.at(-.152,.012,-.167,.87,()=>{
      k.cyl('oak',0xc38a50,0,0,0,.012,.039,.97,12);
      k.cyl('oak',0x6f4123,0,-.017,0,.0123,.006,1,12);
    },pi/2);
    k.shade(-.152,-.167,.082,.071,.0007);
  }));
}
