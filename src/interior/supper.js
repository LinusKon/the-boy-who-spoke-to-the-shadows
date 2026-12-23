import {drift} from './form.js';
import {smooth} from '../rules.js';
import {nub,pipe,skin,vessel} from './ware.js';

// Things that are eaten, and what they are eaten from. Life size: a mug is
// ten centimetres tall. Every piece stands on y=0 in its own frame.
const {PI,sin,cos,abs,min,max,exp,hypot}=Math, tau=2*PI;
export const cream=0xeee2c8;
// A lemon from the blossom end up to the stalk.
const pointed=[[0,-1.3],[.07,-1.29],[.13,-1.2],[.24,-1.09],[.5,-.93],[.8,-.6],[.97,-.22],[1,.1],[.93,.45],[.74,.76],
  [.48,.98],[.27,1.1],[.16,1.19],[.08,1.21],[0,1.19]];

// ---- Crockery
const deep=[[0,.008],[.036,.008],[.04,0],[.046,0],[.048,.006],[.062,.019],[.078,.038],[.0865,.056],[.0895,.0665],[.0892,.0688],
  [.0872,.0692],[.0845,.0665],[.0815,.056],[.073,.039],[.057,.0215],[.042,.0125],[0,.0105]];
const soup=[[0,.005],[.062,.005],[.0655,0],[.071,0],[.073,.005],[.078,.0095],[.096,.022],[.108,.031],[.124,.0365],[.1265,.0385],
  [.125,.0402],[.121,.0396],[.107,.0345],[.094,.027],[.078,.0135],[.066,.0098],[0,.009]];
const dinner=[[0,.004],[.08,.004],[.084,0],[.089,0],[.092,.005],[.105,.0125],[.13,.0185],[.1345,.0202],[.1335,.0222],[.129,.0215],
  [.105,.0155],[.091,.008],[.084,.0062],[0,.006]];
const lips={deep:9,soup:9,dinner:8};
export function plate(k,x,y,z,shape='soup',finish=1,color=cream,scale=1) {
  const rows={deep,soup,dinner}[shape],lip=lips[shape],reach=rows[lip][0]*scale;
  k.shade(x,z,reach*2.5,reach*2.42,y+.001);
  vessel(k,'glaze',finish,color,x,y,z,rows,{sides:44,lip,scale,light:at=>at>lip?1-.24*smooth(lip+1,lip+4,at):1,
    warp:(a,b,c,u)=>[a*(1+.004*cos(2*u*tau+x*9)),b+.0009*cos(2*u*tau+z*7)*b/.03,c]});
}
export function cup(k,x,y,z,yaw=0,fill=0,tint) {
  k.at(x,y,z,yaw,()=>{
    k.shade(-.012,0,.17,.16,.0018);
    k.scan('mug',0,0,0,0,{tint});
    if(fill) vessel(k,'glaze',8,0x2a1409,-.0125,0,0,[[.0445,fill+.0014],[.0436,fill+.0003],[.041,fill],[0,fill]],{sides:30,fine:2,along:(at,[,r])=>r/.0445});
  });
}

// ---- Glass
const tumbler=[[0,.0032],[.024,.002],[.0285,0],[.0305,.004],[.0325,.03],[.036,.126],[.0362,.1282],[.0352,.1292],[.0344,.128],[.0335,.12],[.0305,.022],[.027,.0145],[0,.0135]];
export function glass(k,x,y,z,level,color=0xa9591c) {
  k.shade(x,z,.13,.125,y+.001);
  const flute=(a,b,c,u)=>{const q=1-.034*abs(sin(5*u*tau))*smooth(.069,.05,b);return [a*q,b,c*q];};
  if(level) vessel(k,'clear',1,color,x,y,z,[[0,.0146],[.0262,.0154],[.0296,.023],[.0305+.032*(level-.03),level-.0012],[.0312+.032*(level-.03),level+.0013],
    [.0296+.032*(level-.03),level],[0,level]],{sides:30,fine:2,warp:flute});
  vessel(k,'clear',0,0xdfe8df,x,y,z,tumbler,{sides:40,lip:6,warp:flute});
}
// ---- Flatware. The handle points along +Z, towards whoever is eating.
const stem=[[0,.0032,.092],[0,.0036,.078],[0,.0072,.034],[0,.0125,-.008],[0,.0105,-.026]];
export function spoon(k) {
  pipe(k,'metal',1,0xb9b5a9,stem,[[.0088,.0012],[.0082,.0014],[.0043,.0016],[.0027,.0018],[.0046,.0012]],{sides:12,fine:5});
  const egg=a=>1/hypot(sin(a)/.62,cos(a))*(1+.05*cos(a));
  vessel(k,'metal',1,0xb9b5a9,0,.0006,-.05,[[0,0],[.0135,.0018],[.0225,.0056],[.0262,.0095],[.0263,.0102],[.0254,.01],[.021,.0063],[.012,.0026],[0,.0014]],{sides:32,edge:egg});
}
// Carbon steel, two scales of wood and three pins, worn round at the heel.
export function knife(k,length=.118,width=.0095,scales=0x6a3c22) {
  const across=(u,t)=>[u,.5+.5*sin(u*tau)];
  const at=[0,.3,.62,.84,.95,1],w=[.86,1,.98,.74,.42,.06];
  pipe(k,'metal',6,0xb4b2ab,at.map((t,i)=>[-width*(1-w[i]),.0052-.0018*t,.004-length*t]),w.map(q=>[width*q,.0009]),{sides:12,fine:5,uv:across});
  pipe(k,'metal',1,0x9a968b,[[0,.0055,.012],[0,.0055,-.002]],[[.0078,.0044],[.0072,.0036]],{sides:12});
  pipe(k,'varnish',null,scales,[[0,.0056,.009],[0,.0058,.03],[.0006,.0056,.062],[.001,.0058,.088],[0,.0057,.1]],
    [[.0077,.0052],[.0084,.0056],[.0076,.0052],[.0092,.0056],[.0079,.0048]],{sides:14,power:.72});
  for(const z of [.022,.053,.082]) nub(k,'metal',0,0xb0905a,.0005,.0109,z,.0042,.0009,.0042);
}

// ---- Bread and what is spread on it
const slab=[[0,0],[.045,0],[.0502,.0014],[.0515,.0045],[.0515,.0095],[.0502,.0124],[.0475,.0136],[.026,.0134],[0,.013]];
export function slice(k,color=0xe6cb95,bites=[],butter=true,scale=1.06) {
  const shape=a=>{
    const s=abs(sin(a)),c=cos(a),n=c>0?2.7:6;
    return (1/((s/(c>0?1.03:.94))**n+(abs(c)/(c>0?1.04:.86))**n)**(1/n))*(1-.05*exp(-((((a>PI?tau-a:a)-1.35)/.16)**2)));
  };
  const cut=a=>{
    let r=.0515,eaten=0;
    for(const [x,z,q] of bites) {
      const m=sin(a)*x-cos(a)*z,d=q*q-(x*x+z*z-m*m);
      if(d>0&&m>0&&m-Math.sqrt(d)<r*shape(a)) {r=(m-Math.sqrt(d))/shape(a);eaten=1;}
    }
    return [r/.0515*shape(a),eaten];
  };
  k.shade(0,0,.155,.15,.0006);
  vessel(k,'larder',4,color,0,0,0,slab,{sides:84,fine:2,scale,edge:a=>cut(a)[0],
    warp:(x,y,z,u,at)=>[x,y+(at>2?.0009*drift(x*90,z*90)-.0011*smooth(.02,0,hypot(x,z)):0)+.0016*sin(x*37+1)*sin(z*31),z],
    along:(at,[,r],u)=>{const q=r/.0515,bitten=cut(u*tau)[1];return at<2?3-q*(bitten?.8:1):at>5?q*(bitten?.8:1):bitten?.7:1.5;}});
  if(!butter) return;
  const spread=a=>.78+.13*cos(2*a+1)+.09*cos(5*a)+.05*cos(9*a+2);
  const inside=a=>min(spread(a),cut(a)[0]*.93);
  vessel(k,'larder',5,0xe5b957,-.002,.0134*scale,.002,[[.0455,-.0009],[.0452,.0006],[.043,.0019],[.032,.0023],[.014,.0027],[0,.0025]],{sides:46,fine:3,edge:inside,
    warp:(x,y,z)=>[x,y+(y>.0004?.00085*sin(x*420+z*150+2*sin(z*90))*drift(x*60,z*70):0),z]});
}
export function crumbs(k,x,y,z,w,d,n) {
  for(let i=0;i<n;i++) {
    const r=.0011+k.rand()**4*.0062,a=k.rand()*tau,q=(k.rand()+k.rand()*k.rand())*.5;
    nub(k,'larder',i%3?0:12,[0xc89a58,0xe0c48d,0x7d4a23,0xb9803f][i%4],x+w*q*cos(a),y+r*.3,z+d*q*sin(a),r*1.5,r*.8,r,a*3,.4*k.rand(),.5*k.rand(),'crumb');
  }
}
// A cut of skillet cornbread: baked top and bottom, open crumb down the sides.
function cornbread(k) {
  k.shade(0,0,.13,.12,.0008);
  const wedge=a=>{
    const s=sin(a),c=-cos(a);
    // Point at -z, the pan's round edge at +z.
    let r=9;
    for(const [n,m,d] of [[.83,-.56,.44],[-.83,-.56,.44]]) {const q=n*s+m*c;if(q>.001)r=min(r,d/q);}
    if(c>.001) r=min(r,.86/(c+.2*s*s));
    return r;
  };
  vessel(k,'larder',4,0xf3c56c,0,0,0,[[0,0],[.049,0],[.0505,.0015],[.0505,.0015],[.0502,.017],[.0495,.0305],[.0495,.0305],[.047,.033],[.03,.0355],[0,.0362]],{sides:64,fine:2,edge:wedge,
    along:at=>at<3||at>5?1.5:.42,warp:(x,y,z)=>[x+.0012*drift(z*160,y*170),y+(y>.028?.0017*drift(x*70,z*70):0),z+.0012*drift(x*160,y*170+4)]});
}

// Monday: red beans on rice, a third of it gone, the spoon still in it.
export function beansAndRice(k) {
  plate(k,0,0,0,'dinner',1,cream,1.02);
  k.at(0,.0066,0,.4,()=>{
    plate(k,0,0,0,'deep',1,cream);
    const level=.0465,hill=(x,z)=>.023*exp(-((x+.019)**2+(z+.016)**2)/.00165),spoonful=(x,z)=>.008*exp(-((x-.034)**2+(z-.026)**2)/.0007);
    const top=(x,z)=>level+hill(x,z)-spoonful(x,z);
    vessel(k,'larder',10,0x4a1e0f,0,0,0,[[.0792,level+.0022],[.0776,level+.0005],[.073,level],[.05,level],[.03,level],[.012,level],[0,level]],{sides:40,fine:3,
      warp:(x,y,z)=>[x,y+top(x,z)-level+.0013*drift(x*170,z*170),z]});
    // Rice packed under loose grains, stained where the gravy has climbed.
    vessel(k,'larder',0,0xd2bf9b,-.019,.0004,-.016,[[.031,-.003],[.0295,.0007],[.022,.0012],[.011,.0014],[0,.0014]],{sides:34,fine:3,edge:a=>1+.09*sin(3*a)+.06*sin(5*a+1),
      warp:(x,y,z)=>[x,y+top(x-.019,z-.016)+.0011*drift(x*420,z*420),z]});
    for(let i=0;i<430;i++) {
      const a=k.rand()*tau,q=.04*Math.sqrt(k.rand()),x=-.019+q*cos(a),z=-.016+q*sin(a);
      if(q>.027+.013*k.rand()||hypot(x,z)>.074) continue;
      nub(k,'larder',0,i%9===0?0xb98357:i%3?0xe9dfc8:0xdccfb2,x,top(x,z)+.0019+.0015*k.rand(),z,.0076,.0022,.0024,k.rand()*tau,0,.7*(k.rand()-.5));
    }
    for(let i=0;i<78;i++) {
      const a=i*2.4,q=.0745*Math.sqrt((i+.5)/78),x=q*cos(a),z=q*sin(a);
      if(hill(x,z)>.0115&&i%7||spoonful(x,z)>.0052&&i%3) continue;
      nub(k,'larder',9,[0x74301d,0x8a3e25,0x5c2216][i%3],x,top(x,z)+.0008+.0013*k.rand(),z,.0142,.0071,.0078,k.rand()*tau,.5*(k.rand()-.5),.4*(k.rand()-.5),'bean');
    }
    for(const [x,z,yaw,tilt] of [[.037,-.034,.4,.24],[-.052,.022,1.3,-.2],[.012,.049,2.3,.3],[.056,-.004,.9,-.34],[-.018,.056,3,.16]])
      k.at(x,top(x,z)+.0012,z,yaw,()=>vessel(k,'larder',11,0x8c4a2f,0,0,0,[[0,-.003],[.0125,-.003],[.0137,-.002],[.0139,.002],[.0127,.0036],[.0127,.0036],[.006,.0041],[0,.0039]],
        {sides:22,fine:2,along:(at,[,r])=>at<4?1:r/.0135}),tilt);
    // Green onion on top, cut thin.
    for(let i=0;i<9;i++) {
      const a=i*2.4,q=.011*Math.sqrt(i),x=-.016+q*cos(a),z=-.012+q*sin(a);
      k.at(x,top(x,z)+.0042,z,a,()=>vessel(k,'larder',0,i%2?0x6d8f3e:0x9fb068,0,0,0,[[.0024,-.0008],[.0032,-.0006],[.0032,.0008],[.0024,.0009],[.0022,0],[.0024,-.0008]],{sides:9,fine:1}),.35*sin(i));
    }
    k.at(.047,.0605,.036,.93,()=>spoon(k),.44);
  });
  k.at(.006,.0212,.104,2.7,()=>cornbread(k),-.13);
}

// Sunny side up, the yolk run on one side and gone dull.
export function friedEgg(k) {
  const rim=a=>1+.13*cos(2*a+.5)+.09*cos(3*a+2)+.05*cos(7*a);
  vessel(k,'larder',15,0xefe9da,0,0,0,[[.046,0],[.0465,.0012],[.043,.0026],[.033,.0033],[.021,.0052],[0,.006]],{sides:44,fine:3,edge:rim,along:(at,[,r])=>r/.0465,
    warp:(x,y,z)=>[x,y+(y>.001?.0011*drift(x*120,z*120):0),z]});
  vessel(k,'larder',5,0xdf8313,.006,.0043,-.004,[[.0195,0],[.0192,.0035],[.0155,.0083],[.0085,.0108],[0,.0113]],{sides:26,fine:3});
  vessel(k,'larder',5,0xd98a17,.021,.0035,.006,[[.024,-.0025],[.0235,.0006],[.018,.0012],[0,.0014]],{sides:28,fine:2,edge:a=>.62+.3*cos(a-2.1)+.09*cos(3*a)});
}

// ---- The levee catch, dressed on its side on an oval of enamel
const body=[[.0,.0035,.005,.004],[.03,.013,.0155,.0105],[.08,.0255,.027,.0175],[.16,.0405,.042,.0245],[.26,.053,.0535,.029],[.38,.0605,.0585,.0305],
  [.5,.0585,.0545,.0285],[.62,.0485,.0435,.0235],[.74,.0345,.0315,.017],[.86,.0235,.0225,.011],[.95,.0215,.0215,.0072],[1,.0245,.0245,.0032]];
function girthAt(t) {
  let i=1;
  while(i<body.length-1&&body[i][0]<t) i++;
  const a=body[i-1],b=body[i],p=body[max(0,i-2)],n=body[min(body.length-1,i+1)],l=b[0]-a[0],s=min(1,max(0,(t-a[0])/l)),s2=s*s,s3=s2*s;
  return [1,2,3].map(j=>(2*s3-3*s2+1)*a[j]+(3*s2-2*s3)*b[j]
    +l*((s3-2*s2+s)*(b[j]-p[j])/max(.01,b[0]-p[0])+(s3-s2)*(n[j]-a[j])/max(.01,n[0]-a[0])));
}
function bass(k,L=.4) {
  // h is 0 at the back and 1 at the belly, on the side that faces up.
  const spine=t=>.0175*sin(PI*min(1,t*.93))+.004+.006*smooth(.8,1,t);
  const flank=(t,h,side=1)=>{
    const [up,down,thick]=girthAt(t),a=h*PI;
    const gill=.262+.026*sin(h*PI)**.8;
    let out=.0045*smooth(gill-.07,gill,t)*smooth(gill+.013,gill,t)*smooth(.06,.24,h);
    out+=.0012*smooth(.17,.2,t)*smooth(.215,.2,t)*smooth(.25,.4,h)*smooth(.95,.7,h);
    const lip=.5+.075*smooth(0,.14,t);
    out-=.0055*exp(-(((h-lip)/.026)**2))*smooth(.142,.128,t);
    out+=.0014*exp(-(((h-lip+.055)/.03)**2))*smooth(.15,.13,t);
    out-=.0022*exp(-(((h-.345)/.085)**2+((t-.108)/.02)**2));
    const y=spine(t)+side*(thick*sin(a)**1.12+out*sin(a));
    const jaw=h>lip?-.008*smooth(.08,0,t):0;
    return [(t-.5)*L+jaw,max(.0006,y),-cos(a)*(cos(a)>0?up:down)*(1+.02*sin(a))];
  };
  skin(k,'larder',6,0x7e8063,56,76,(u,v)=>{
    const t=v<.55?.33*v/.55:.33+.67*(v-.55)/.45;
    return u<.5?flank(t,2*u,-1):flank(t,2-2*u,1);
  },{loop:true,uv:(u,v)=>[u,v<.55?.33*v/.55:.33+.67*(v-.55)/.45]});
  k.at(...flank(.107,.345),0,()=>{
    vessel(k,'glaze',8,0xa8883a,0,-.0022,0,[[0,0],[.0096,.0005],[.0099,.002],[.0078,.0044],[.0046,.0055],[0,.0057]],{sides:24,fine:2,along:()=>.4});
    vessel(k,'glaze',8,0x151b1e,0,-.0019,0,[[.0056,.0042],[.0053,.0052],[.003,.006],[0,.0062]],{sides:20,fine:2,along:()=>.4});
  },-.25);
  const fin=(nu,nv,root,tip,ripple=.0016)=>skin(k,'larder',7,0x857c4c,nu,nv,(u,v)=>{
    const a=root(u),b=tip(u);
    return a.map((q,i)=>q+(b[i]-q)*v+(i===1?ripple*sin(u*31+v*4)*v+.007*sin(PI*v)*v:0));
  });
  // Tail, two dorsal fins, anal, pelvic and pectoral.
  const tail=flank(1,.5,0)[1];
  fin(30,8,u=>[L*.49,tail,(u-.5)*.046],u=>{const q=2*u-1;return [L*.5+.046+.026*abs(q)**1.5+.002*sin(u*70),.0015+.004*u,q*.062];});
  fin(27,5,u=>{const p=flank(.33+.25*u,.015);return [p[0],spine(.33+.25*u),p[2]+.003];},
    u=>{const t=.33+.25*u,p=flank(t,.0),spike=1-.34*abs((u*9)%1-.5)*2;return [p[0]+.017,.004,p[2]-(.011+.024*sin(PI*(.16+.78*u)))*spike];});
  fin(18,6,u=>{const p=flank(.585+.17*u,.015);return [p[0],spine(.6),p[2]+.003];},u=>{const p=flank(.585+.17*u,0);return [p[0]+.025,.002,p[2]-.043*sin(.5+2.2*u)];});
  fin(14,6,u=>{const p=flank(.64+.12*u,.985);return [p[0],spine(.66),p[2]-.003];},u=>{const p=flank(.64+.12*u,1);return [p[0]+.028,.002,p[2]+.037*sin(.7+2*u)];});
  fin(12,6,u=>{const p=flank(.31+.045*u,.95);return [p[0],p[1]-.002,p[2]];},u=>{const p=flank(.31+.045*u,1);return [p[0]+.034+.01*u,.0015,p[2]+.028-.017*u];});
  fin(16,7,u=>{const p=flank(.302+.008*u,.55+.1*u);p[1]+=.0008;return p;},u=>{const t=.43-.012*abs(u*2-1)**2,p=flank(t,.46+.34*u);p[1]+=.0042;return p;},.001);
}
const oval=a=>[sin(a),-.6*cos(a)];
export function fishSupper(k) {
  k.shade(.01,0,.66,.42,.0008);
  const tray=[[0,.004],[.176,.004],[.186,0],[.196,0],[.201,.005],[.222,.0135],[.242,.0205],[.2455,.022],[.245,.024],[.238,.0232],[.217,.016],[.194,.0082],[.182,.0062],[0,.006]];
  vessel(k,'glaze',3,0xe9e4d3,0,0,0,tray,{sides:64,edge:oval,along:(at,[,r])=>(at<8?1:-1)*(.2458-r)});
  k.at(-.012,.0068,-.006,.08,()=>{
    k.shade(0,0,.44,.17,.0006);
    bass(k);
  });
  for(const [i,[x,z,y,tilt,yaw]] of [[.112,.083,.0062,-.05,0],[.146,.067,.0085,-.31,.8],[.171,.041,.0098,-.35,1.7]].entries())
    k.at(x,y+.002,z,yaw,()=>lemonSlice(k,.028-.001*i,i),tilt,.08*i);
}
function lemonSlice(k,r=.027,seed=0) {
  vessel(k,'larder',8,0xe5d26a,0,0,0,[[0,0],[r,0],[r,0],[r*1.012,.0026],[r,.0052],[r,.0052],[0,.0052]],{sides:36,fine:2,seed:seed%3,
    along:(at,[,q])=>at>=2&&at<=4?2:q/r*.995});
}
export function halfLemon(k,r=.029) {
  k.shade(0,0,.09,.085,.0008);
  k.at(0,r*.92,0,0,()=>{
    vessel(k,'larder',3,0xd9aa22,0,0,0,[...pointed.slice(0,8),[.985,.16]],{sides:28,fine:2,scale:r,seed:1});
    vessel(k,'larder',8,0xe5d26a,0,r*.16,0,[[r*.985,0],[r*.95,.0006],[r*.5,-.0004],[r*.06,-.0024],[0,-.0026]],{sides:32,fine:2,along:(at,[,q])=>q/r});
  },-.42);
}

// ---- Cloth on the table
export function placemat(k,w,d,color,seed=0) {
  const lift=(x,z)=>.0016+.0011*drift(x*13+seed,z*11)+.007*smooth(.86,1.02,(x/w+z/d)*(seed%2?1:-1));
  skin(k,'linen',null,color,20,16,(u,v)=>{const x=(u-.5)*w,z=(v-.5)*d;return [x+.002*sin(z*23+seed),lift(x,z),z+.002*sin(x*19)];},{uv:(u,v)=>[u*w,(1-v)*d]});
  // Two woven bands, and warp ends left unhemmed at either side.
  for(const s of [-1,1]) {
    skin(k,'linen',null,0x7b4a36,2,16,(u,v)=>{const x=s*w*.44+(u-.5)*.011,z=(v-.5)*d;return [x+.002*sin(z*23+seed),lift(x,z)+.0006,z+.002*sin(x*19)];},{uv:(u,v)=>[u*.011,(1-v)*d]});
    for(let i=0;i<44;i++) {
      const z=((i+.5)/44-.5)*d,x=s*w/2,y=lift(x,z),l=.011+.007*k.rand(),b=.006*(k.rand()-.5);
      skin(k,'linen',null,i%5?color:0xd8c7a6,1,3,(u,v)=>[x+s*l*v+.002*sin(z*23+seed),y*(1-v)+.0009,z+(u-.5)*.0042*(1-.5*v)+b*v*v],{uv:(u,v)=>[u*.004,v*l]});
    }
  }
}
