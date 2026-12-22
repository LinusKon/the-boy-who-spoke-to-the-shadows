// A 20-inch coaster-brake bike. Local +Z is the drive side; the bars
// and fork pivot together at the bottom headset bearing.
const pi=Math.PI, steel=0xc6c5b9, dull=0x877562, black=0x201f1b, red=0xc43220, oxide=0x793c24, cream=0xefe1b2;
const tread=[[.253,-.026],[.268,-.024],[.279,-.015],[.281,.011],[.274,.022],[.255,.026]];
const gum=[[.232,-.018],[.243,-.025],[.256,-.026],[.256,.026],[.242,.026],[.232,.018]];
const rim=[[.216,.012],[.217,-.012],[.234,-.019],[.235,.018],[.216,.012]];
const sprocket=[[.069,.003],[.069,-.003],[.084,-.003],[.084,.003],[.069,.003]];

function wheel(k,x,rear) {
  k.at(x,.28,0,0,()=>{
    k.at(0,0,0,0,()=>{
      k.turned('linen',black,0,0,0,tread,1,1,40);
      k.turned('varnish',0xaa8250,0,0,0,gum,1,1,40);
      k.turned('iron',steel,0,0,0,rim,1,1,40);
      k.cyl('iron',steel,0,0,0,.015,.154,1,8);
      k.cyl('iron',dull,0,0,0,rear?.026:.019,.089);
      for(const s of [-1,1]) {
        k.cyl('iron',steel,0,s*.038,0,.032,.007,1,12);
        k.cyl('iron',dull,0,s*.076,0,.014,.015,1,6);
      }
    },pi/2);
    for(let j=0;j<32;j++) {
      const a=pi*j/16, b=a+(j%4<2?1:-1)*.943;
      k.beam('iron',j%5?steel:dull,.028*Math.cos(b),.028*Math.sin(b),j%2?.042:-.042,.22*Math.cos(a),.22*Math.sin(a),0,.00145);
    }
    k.at(0,0,0,0,()=>{
      k.cyl('iron',black,0,.201,0,.004,.034,1,6);
      k.eased('enamel',0xee992c,0,-.169,.018,.073,.021,.011,.004);
    },0,rear?.78:-1.16);
  });
}

function drive(k) {
  k.at(-.076,.312,0,0,()=>{
    k.at(0,0,0,0,()=>{
      k.cyl('iron',dull,0,0,0,.018,.184,1,10);
      k.cyl('enamel',red,0,0,0,.031,.122,1,12);
      k.cyl('iron',steel,0,.069,0,.026,.017,1,12);
      k.turned('iron',steel,0,.069,0,sprocket,1,1,28);
      k.cyl('iron',dull,-.38,.069,.032,.036,.012,1,18);
    },pi/2);
    for(let i=0;i<5;i++) k.at(0,0,0,0,()=>{
      k.box('iron',steel,.046,0,.069,.057,.014,.006,0,0,.19);
      k.ball('iron',black,.074,0,.073,.009);
    },0,i*pi*.4);
    // Two tangent runs, with a little slack on the return. Alternate the
    // side plates along the straight runs, not discs floating over a gear.
    for(const side of [-1,1]) {
      const run=t=>[-.38+.38*t,-.032*(1-t)+side*(.036+.049*t)-(side<0?.01:0)*Math.sin(t*pi),.069];
      for(let j=0;j<6;j++) k.beam('iron',black,...run(j/6),...run((j+1)/6),.005);
      for(let j=0;j<30;j+=2) {
        const [x,y]=run((j+.5)/30);
        k.panel('iron',dull,x,y,.074,.014,.008);
      }
      // Pedal blocks stay level, even though the crank is turned.
      const u=side*.111,v=-side*.098;
      k.beam('iron',steel,0,0,side*.086,u,v,side*.086,.012);
      k.beam('iron',dull,u,v,side*.082,u,v,side*.201,.009);
      k.box('iron',black,u,v,side*.153,.073,.022,.095);
      for(const a of [-1,1]) k.box('enamel',0xce741b,u+a*.038,v,side*.153,.006,.012,.066);
    }
    for(const [x,y,r,sign] of [[0,0,.085,1],[-.38,-.032,.036,-1]]) {
      const links=[];
      for(let i=0;i<=11;i++) links.push([x+sign*r*Math.sin(i*pi/11),y+r*Math.cos(i*pi/11),.069]);
      k.line('iron',black,links,.005);
    }
  });
}

function saddle(k) {
  k.beam('iron',steel,-.149,.65,0,-.173,.772,0,.014);
  k.cyl('iron',dull,-.151,.658,0,.024,.025,1,9);
  for(const s of [-1,1]) k.line('iron',dull,[[-.272,.775,s*.049],[-.203,.742,s*.019],[-.129,.744,s*.019],[-.082,.768,s*.016]],.005);
  // Gently dished vinyl with a narrow nose and a curled-under skirt.
  k.drape(0x37281e,16,12,(u,v)=>{
    const a=v*2*pi, width=.024+.058*Math.exp(-((u-.228)**2)*10);
    const end=Math.min(1,Math.sqrt(21*u*(1-u)));
    return [-.309+.271*u,.781+.023*end*Math.cos(a)+.013*Math.cos(2*pi*u+.26),width*end*Math.sin(a)];
  },'linen',.265,.29);
  k.box('iron',black,-.292,.735,0,.019,.051,.064,0,0,.2);
  k.eased('enamel',0xa72712,-.303,.735,0,.01,.035,.058,.004,0,0,.2);
}

function bars(k) {
  for(const s of [-1,1]) {
    const z=s*.063;
    k.line('enamel',red,[[0,0,z*.52],[.036,-.101,z],[.097,-.257,z],[.149,-.325,z]],.014);
    k.box('iron',dull,.143,-.316,z,.035,.049,.006,0,0,.47);
    k.line('iron',steel,[[.009,.191,0],[.009,.191,.051*s],[.018,.205,.078*s],[.043,.311,.132*s],[.037,.328,.151*s],[-.022,.333,.266*s]],.011);
    k.at(.013,.331,.215*s,-s*.478,()=>{
      k.cyl('linen',black,0,0,0,.018,.115,1,10);
      k.cyl('iron',dull,0,-s*.055,0,.023,.008,1,10);
      k.cyl('enamel',0x9a3222,0,s*.059,0,.019,.006,1,10);
    },pi/2);
  }
  k.beam('iron',steel,-.042,.105,0,-.057,.191,0,.017);
  k.eased('iron',dull,-.019,.19,0,.102,.039,.051,.007);
  k.beam('iron',steel,.037,.278,-.12,.037,.278,.12,.008);
  k.at(.037,.278,0,0,()=>{
    k.cyl('enamel',red,0,0,0,.021,.187,1,10);
    for(const s of [-1,1]) k.cyl('enamel',cream,0,.073*s,0,.0215,.009,1,10,true);
  },pi/2);
  k.line('iron',steel,[[.04,.322,.147],[.085,.302,.162],[.072,.302,.241]],.005);
  k.line('linen',black,[[.083,.304,.16],[.144,.278,.107],[.178,.201,.039],[.156,.133,-.036],[.062,.088,-.062],[-.082,.069,-.036]],.003);
  k.at(0,-.605,0,0,()=>wheel(k,.149,false));
}

function frameTube(k,x,y,u,v,r) {
  const length=Math.hypot(x-u,y-v);
  k.at(x,y,0,0,()=>{
    k.cyl('enamel',red,0,length/2,0,r,length,1,10,true);
    for(const t of [.042,.93]) k.cyl('iron',oxide,0,length*t,0,r+.001,.007,1,10,true);
    for(const t of [.21,.245]) k.cyl('enamel',cream,0,length*t,0,r+.001,.009,1,10,true);
    // Rubbed-through paint on the side that grazes the rider's shoe.
    k.drape(0x966449,3,7,(a,b)=>{
      const theta=(a-.5)*(.41+.29*Math.cos(31*b))+.15*Math.sin(22*b);
      return [(r+.001)*Math.sin(theta),length*(.69-.18*b),(r+.001)*Math.cos(theta)];
    },'iron',.017,.071);
  },0,Math.atan2(x-u,v-y));
}

export function bicycle(k) {
  k.shade(0,0,1.523,.467,.008);
  for(const x of [-.456,.464]) k.shade(x,0,.317,.141,.011);
  wheel(k,-.456,true);
  frameTube(k,-.076,.312,.315,.605,.023);
  frameTube(k,-.151,.645,.282,.709,.018);
  frameTube(k,-.076,.312,-.154,.667,.019);
  frameTube(k,.315,.605,.273,.731,.024);
  for(const side of [-1,1]) {
    k.beam('enamel',red,-.456,.28,.061*side,-.076,.312,.039*side,.012);
    k.beam('enamel',red,-.456,.28,.061*side,-.145,.63,.017*side,.011);
    k.box('iron',dull,-.447,.284,.061*side,.068,.032,.008,0,0,.15);
  }
  // Rear caliper, twin shoes and the cable clipped under the crossbar.
  k.line('linen',black,[[.239,.674,-.047],[.101,.645,-.014],[-.072,.626,-.016],[-.192,.581,-.032],[-.267,.496,-.049]],.003);
  k.beam('iron',steel,-.26,.51,-.057,-.26,.51,.057,.009);
  for(const s of [-1,1]) {
    k.beam('iron',steel,-.26,.51,s*.048,-.303,.449,s*.034,.008);
    k.box('iron',black,-.303,.449,.028*s,.042,.017,.012,0,0,-.726);
  }
  drive(k);
  saddle(k);
  k.at(.315,.605,0,-.147,()=>bars(k));
}
