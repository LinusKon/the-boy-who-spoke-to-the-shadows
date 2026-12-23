import * as T from 'three';

// Crockery, metal, food and clear liquids: four finishes painted from the
// object's own coordinates, so a mug at 30 cm has as much to show as a wall
// at three metres. No scans, no extra samplers. uv.x is 4*kind plus the way
// round (0 to 1), uv.y runs along the profile: metres from the lip, or 0 to 1.
const field=`
varying vec3 vSpot;varying vec2 vWare;
uint stir(ivec3 c){
  uvec3 v=uvec3(c)*1664525u+1013904223u;
  v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;
  return v.x;
}
float knot(ivec3 c){return float(stir(c)>>8u)/16777216.;}
vec3 lots(ivec3 c){
  uint h=stir(c);
  return vec3(h&1023u,(h>>10u)&1023u,(h>>20u)&1023u)/1023.;
}
// Smooth value in [-1,1] with its exact slope in yzw.
vec4 swell(vec3 x){
  vec3 c=floor(x),w=x-c,u=w*w*(3.-2.*w),du=6.*w*(1.-w);
  ivec3 i=ivec3(c);
  float a=knot(i),b=knot(i+ivec3(1,0,0)),d=knot(i+ivec3(0,1,0)),e=knot(i+ivec3(1,1,0));
  float f=knot(i+ivec3(0,0,1)),g=knot(i+ivec3(1,0,1)),h=knot(i+ivec3(0,1,1)),k=knot(i+ivec3(1,1,1));
  float k1=b-a,k2=d-a,k3=f-a,k4=a-b-d+e,k5=a-d-f+h,k6=a-b-f+g,k7=b+d-a-e+f-g-h+k;
  return vec4(2.*(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z)-1.,
    2.*du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));
}
// One jittered dot per cell: outward direction and coverage.
vec4 fleck(vec3 p,float density,float size,float foot){
  vec3 c=floor(p),lot=lots(ivec3(c)),d=p-c-.5-(lot-.5)*.5;
  float r=size*(.4+.6*lot.y),l=length(d);
  return vec4(d/max(l,.001),step(fract(lot.z*7.31),density)*(1.-smoothstep(r-foot,r+foot,l))*(1.-smoothstep(.35,1.,foot)));
}
float band(float v,float a,float b,float soft){return smoothstep(a-soft,a+soft,v)*(1.-smoothstep(b-soft,b+soft,v));}
`;

const glaze=`
// Struck enamel: black iron, a bruise of rust around it, a broken lip.
void chip(float depth,vec3 fall,inout vec3 tint,inout float rough,inout vec3 slope){
  float halo=smoothstep(-.13,0.,depth),core=smoothstep(0.,.045,depth);
  tint=mix(tint,tint*vec3(.6,.38,.2),.7*halo*halo*(1.-core));
  tint=mix(tint,mix(vec3(.152,.049,.016),vec3(.027,.024,.023),smoothstep(.05,.24,depth)),core);
  rough=mix(rough,.76,core);
  slope-=fall*.19*core*(1.-smoothstep(.04,.2,depth));
}
// Cutlery leaves grey metal on a glaze, in short arcs across each other.
float scuffs(vec2 q,float foot){
  float s=0.;
  for(int i=0;i<3;i++){
    q=mat2(.36,.933,-.933,.36)*q;
    float bend=q.y+1.7*q.x*q.x;
    s=max(s,smoothstep(.66,.95,swell(vec3(q.x*29.,bend*1150.,float(i)*7.)).x)
      *smoothstep(.0,.6,swell(vec3(q*33.,3.+float(i))).x));
  }
  return s*(1.-smoothstep(.0003,.0013,foot));
}
void finish(inout vec3 tint,inout float rough,inout float metal,inout vec3 slope){
  int kind=int(vWare.x*.25+.001);
  float u=vWare.x-4.*float(kind),v=vWare.y;
  vec3 p=vSpot;
  float foot=length(fwidth(p)),near=1.-smoothstep(.0005,.0024,foot);
  vec4 broad=swell(p*21.),mid=swell(p*131.);
  float film=smoothstep(-.15,.8,swell(p*vec3(11.,7.,13.)+4.).x);
  slope=broad.yzw*.0042+mid.yzw*.0037*near;
  rough=.12+.15*film+.045*mid.x;
  tint*=1.+.027*broad.x-.04*film;
  if(kind==1||kind==2){
    // Slipped by hand: a loaded brush, thinner where it lifts off the wheel.
    float wander=.0009*swell(vec3(cos(u*6.2832)*5.,sin(u*6.2832)*5.,1.)).x;
    float load=.8+.27*swell(vec3(cos(u*6.2832)*19.,sin(u*6.2832)*19.,v*610.)).x;
    float soft=.00035+foot*.5,y=v+wander;
    vec3 teal=vec3(.022,.125,.106),cobalt=vec3(.018,.052,.155);
    vec3 paint=kind==1?teal:cobalt;
    float line=band(y,-.0052,.0047,soft)+.86*band(y,.0098,.0116,soft)+(kind==2?.8*band(y,.0655,.0676,soft):0.);
    if(kind==2){
      vec2 q=vec2((fract(u*14.)-.5)*.079,v-.0385+.0028*sin(u*87.96));
      float r=length(q),a=atan(q.y,q.x+1e-5);
      float bloom=1.-smoothstep(-soft,soft,r-.0058*(1.+.34*cos(5.*a)));
      vec2 leaf=vec2(abs(q.x)-.0172,q.y-.0018);
      leaf=mat2(.86,.51,-.51,.86)*leaf;
      float blade=1.-smoothstep(-soft,soft,(length(leaf*vec2(1.,2.9))-.0091));
      float stalk=band(q.y+.0034*cos(q.x*79.5),-.0005,.0006,soft);
      tint=mix(tint,teal,clamp(max(blade,.7*stalk)*load,0.,1.));
      tint=mix(tint,paint,clamp(bloom*load,0.,1.));
      tint=mix(tint,vec3(.62,.35,.07),1.-smoothstep(-soft,soft,r-.0016));
    }
    tint=mix(tint,paint,clamp(line*load,0.,1.));
    // Crazing holds the tea of years; the glaze is thin and bitten at the lip.
    vec4 net=swell(p*173.+broad.yzw*.4),web=swell(p*121.+31.);
    float wide=.02+foot*170.;
    float craze=max(1.-smoothstep(0.,wide,abs(net.x)/max(.5,length(net.yzw))),1.-smoothstep(0.,wide,abs(web.x)/max(.5,length(web.yzw))));
    tint*=1.-vec3(.09,.145,.22)*craze*near*smoothstep(-.1,.7,broad.x);
    if(v<-.018){
      float s=scuffs(p.xz,foot);
      tint=mix(tint,vec3(.27,.26,.25),.52*s);rough+=.16*s;
    }
    vec4 bite=swell(p*88.+17.);
    float lost=smoothstep(.5,.56,bite.x-abs(v)*66.+.13*mid.x);
    tint=mix(tint,vec3(.57,.41,.27)*(.9+.2*mid.x),lost);rough=mix(rough,.87,lost);
    slope-=bite.yzw*.2*lost*(1.-smoothstep(.56,.7,bite.x));
  }else if(kind==3){
    // Spun steel, dipped twice. The rolled lip and the foot take the knocks.
    tint=mix(tint,vec3(.011,.018,.032),1.-smoothstep(.0052,.0062+foot,abs(v+.0005*broad.x)));
    float s=v<-.02?scuffs(p.xz,foot):0.;
    tint=mix(tint,vec3(.2),.4*s);rough+=.12*s;
    vec4 bite=swell(p*61.+5.);
    float loss=bite.x+.2*mid.x-.66-min(.55,abs(v)*24.);
    vec4 stray=swell(p*37.+53.);
    loss=max(loss,stray.x+.24*mid.x-1.03);
    chip(loss,bite.yzw,tint,rough,slope);
  }else if(kind==6){
    // Cast sanitary ware. Iron from the well draws a tea-brown tail below the
    // tap, scouring takes the shine off the floor, a tide line stays.
    float side=min(u,1.-u);
    float well=smoothstep(.012,.05,-v);
    float drip=(1.-smoothstep(0.,.052,side+.011*swell(vec3(v*41.,3.,p.y*9.)).x))*well;
    drip*=.62+.38*swell(vec3(u*230.,v*7.,1.)).x;
    tint*=1.-drip*vec3(.21,.4,.6);
    float tide=band(v,-.117,-.106,.004)*(.55+.45*swell(vec3(u*47.,v*160.,2.)).x);
    tint*=1.-tide*vec3(.19,.24,.33);
    rough+=well*(.13+.1*film)+.17*tide;
    vec4 bite=swell(p*39.+71.);
    chip(bite.x+.2*mid.x-1.-(v<-.05?.3:0.),bite.yzw,tint,rough,slope);
  }else if(kind==8){
    // An opaque drink, 0 in the middle, 1 where it climbs the wall.
    tint*=1.+1.7*smoothstep(.86,1.,v);
    float bubble=fleck(p*420.,.13+.5*smoothstep(.9,1.,v),.2,foot*420.).w*smoothstep(.55,.95,v);
    tint=mix(tint,vec3(.35,.2,.11),.6*bubble);
    slope=broad.yzw*.004;rough=.055+.2*bubble;
  }else if(kind==9){
    // Bakelite, rubber, celluloid: moulded, handled dull, fine hairlines.
    float hair=smoothstep(.77,.97,swell(vec3(p.x*190.+p.z*41.,p.y*1900.,p.z*170.)).x)*near;
    rough=.37+.14*film-.07*mid.x+.2*hair;
    tint*=1.+.55*hair+.05*mid.x;
  }else if(kind==11){
    // A loose chip, 0 at the strike, 1 at the ragged white edge.
    vec4 rag=swell(p*310.);
    chip(.42-.55*v+.13*rag.x,rag.yzw,tint,rough,slope);
  }
}`;

const metal=`
void finish(inout vec3 tint,inout float rough,inout float metal,inout vec3 slope){
  int kind=int(vWare.x*.25+.001);
  float u=vWare.x-4.*float(kind),v=vWare.y;
  vec3 p=vSpot;
  float foot=length(fwidth(p)),near=1.-smoothstep(.0004,.002,foot);
  vec4 broad=swell(p*19.),mid=swell(p*117.),fine=swell(p*570.);
  float film=smoothstep(-.2,.75,swell(p*vec3(23.,15.,19.)+2.).x);
  metal=1.;
  if(kind==0){
    // Nickel over brass. Thumbs go through the plate; hard water dries on it.
    // The fifth that is not mirror stands in for the room it can't see.
    float bare=smoothstep(.34,.52,mid.x*.42+broad.x*.72+.12*fine.x);
    tint=mix(tint,vec3(.49,.29,.105)*(.86+.2*fine.x),bare);
    rough=.21+.15*film+.13*bare;
    float lime=smoothstep(.36,.75,swell(p*vec3(61.,29.,61.)+9.).x+.3*fine.x)*(1.-bare);
    tint=mix(tint,vec3(.42,.43,.4),.36*lime);rough+=.3*lime;
    float pit=fleck(p*330.,.1,.19,foot*330.).w;
    tint=mix(tint,vec3(.05,.031,.018),.85*pit);rough=mix(rough,.8,pit);metal=.74-.4*pit-.2*lime;
    slope=broad.yzw*.006+fine.yzw*.006*near;
  }else if(kind==1){
    // Table steel: twenty years of drawer and dishwater, hairlines every way.
    float hair=0.;vec2 q=p.xz;
    for(int i=0;i<3;i++){
      q=mat2(.53,.848,-.848,.53)*q;
      hair+=smoothstep(.55,.95,swell(vec3(q.x*90.,q.y*2600.,p.y*120.+float(i)*5.)).x);
    }
    hair*=near;
    rough=.25+.13*film+.12*hair;metal=.76;
    tint*=.93+.1*hair-.11*film;
    slope=mid.yzw*.008+broad.yzw*.007;
  }else if(kind==3){
    // Cast iron: sand from the mould under a skin of old fat.
    float oil=smoothstep(-.35,.45,broad.x+.3*mid.x);
    metal=.37;
    rough=.73-.27*oil+.07*fine.x;
    slope=fine.yzw*.085*near+mid.yzw*.03;
    tint*=.88+.21*fine.x+.24*mid.x;
    float rust=smoothstep(.43,.69,swell(p*53.+13.).x+.33*fine.x);
    tint=mix(tint,vec3(.155,.054,.018)*(1.+.5*fine.x),.66*rust);
    rough=mix(rough,.93,rust);metal*=1.-.8*rust;
  }else if(kind==4){
    // A pressed zinc drainer: spangle, white bloom, rings under wet crockery.
    vec4 spangle=swell(p*vec3(67.,40.,67.)+broad.yzw*.7);
    rough=.45+.12*film+.06*spangle.x;
    tint*=.93+.07*spangle.x-.07*film;
    float bloom=smoothstep(.2,.8,broad.x+.5*mid.x);
    tint=mix(tint,vec3(.4,.42,.42),.25*bloom);rough+=.13*bloom;metal=.58-.2*bloom;
    slope=broad.yzw*.012+fine.yzw*.014*near;
    float spot=fleck(p*92.,.16,.2,foot*92.).w*smoothstep(-.2,.4,mid.x);
    tint=mix(tint,vec3(.15,.063,.024),.72*spot);rough=mix(rough,.85,spot);metal*=1.-.7*spot;
  }else if(kind==6){
    // A carbon blade: blue-black where fruit acid sat, bright at the stone.
    float etch=smoothstep(-.3,.5,broad.x*.7+mid.x*.6);
    float edge=smoothstep(.86,.95,v);
    tint*=mix(1.,.4+.12*fine.x,etch*(1.-edge));
    tint=mix(tint,tint*vec3(.75,.88,1.12),.5*etch);
    rough=mix(.27+.23*etch,.16,edge);
    slope=mid.yzw*.007+vec3(.05,0.,.02)*swell(vec3(p.x*1500.+p.z*2100.,1.,1.)).x*near;
  }
}`;

const larder=`
void finish(inout vec3 tint,inout float rough,inout float metal,inout vec3 slope){
  int kind=int(vWare.x*.25+.001);
  float whole=vWare.x-4.*float(kind),u=fract(whole),seed=floor(whole),v=vWare.y;
  vec3 p=vSpot;
  float foot=length(fwidth(p)),near=1.-smoothstep(.0004,.0019,foot);
  float a=u*6.28318;vec2 ring=vec2(cos(a),sin(a));
  vec4 broad=swell(p*31.),mid=swell(p*151.),fine=swell(p*610.);
  rough=.66;slope=mid.yzw*.03+fine.yzw*.03*near;
  if(kind==0){
    tint*=1.+.06*mid.x+.04*fine.x;
  }else if(kind==3){
    // Citrus: oil glands pit the rind, green lingers under the button.
    vec4 gland=fleck(p*560.,.96,.24,foot*560.),coarse=fleck(p*350.+7.,.7,.2,foot*350.);
    tint=mix(tint,vec3(.2,.27,.04),.6*smoothstep(.75,1.05,v+.12*broad.x));
    tint*=1.+.1*broad.x-.22*gland.w-.13*coarse.w;
    slope=broad.yzw*.028-(gland.xyz*gland.w+coarse.xyz*coarse.w)*.31*near;
    rough=.34+.09*mid.x+.12*gland.w;
  }else if(kind==4){
    // A slice: 0 to 1 across the crumb, to 2 down the crust, to 3 beneath.
    float r=v<1.?v:v>2.?3.-v:1.;
    float crust=smoothstep(.93,.985,r+.02*broad.x);
    vec4 hole=fleck(p*vec3(118.,60.,118.),.75,.22,foot*118.),pore=fleck(p*vec3(330.),.9,.22,foot*330.);
    vec3 crumb=tint*(1.+.09*mid.x+.07*fine.x);
    crumb*=1.-vec3(.35,.43,.53)*hole.w-vec3(.2,.26,.34)*pore.w;
    crumb=mix(crumb,vec3(.44,.24,.08),.8*smoothstep(.8,.95,r+.05*mid.x));
    vec3 bake=mix(vec3(.37,.17,.052),vec3(.17,.062,.019),smoothstep(-.4,.7,broad.x+.3*mid.x));
    tint=mix(crumb,bake*(1.+.25*fine.x),crust);
    rough=mix(.88,.69+.1*mid.x,crust);
    slope=(mid.yzw*.1+fine.yzw*.08*near-(hole.xyz*hole.w*.55+pore.xyz*pore.w*.3)*near)*(1.-crust)+(mid.yzw*.06+fine.yzw*.045*near)*crust;
  }else if(kind==5){
    // Butter: dragged by the knife, sweating at its thin edges.
    float drag=swell(vec3(p.x*160.+p.z*390.,p.z*31.,2.)).x;
    tint*=1.+.09*drag+.05*broad.x;
    float speck=fleck(p*260.,.12,.14,foot*260.).w;
    tint=mix(tint,vec3(.24,.1,.027),.8*speck);
    rough=.27+.13*mid.x;
    slope=mid.yzw*.035+vec3(.4,0.,.9)*drag*.06*near;
  }else if(kind==6){
    // Largemouth bass. u from the back over the flank to the belly, v from
    // the snout to the root of the tail.
    float flank=smoothstep(.0,.13,u)*(1.-smoothstep(.87,1.,u));
    float h=min(u,1.-u)*2.;
    float blotch=swell(vec3(v*21.,h*9.,3.)).x*.65+swell(vec3(v*47.,h*23.,8.)).x*.45;
    vec3 back=vec3(.052,.066,.024),side=tint,belly=vec3(.56,.52,.4);
    tint=mix(back,side,smoothstep(.1,.47,h+.05*blotch));
    tint=mix(tint,belly,smoothstep(.6,.84,h+.05*blotch));
    tint*=1.+.3*blotch;
    float stripe=(1.-smoothstep(.03,.115,abs(h-.43-.02*sin(v*17.))-.03*blotch))*smoothstep(.12,.3,v);
    tint=mix(tint,vec3(.02,.025,.013),.82*stripe*smoothstep(-.5,.25,blotch+.25));
    // Edge of the gill cover, the seam of the jaw, dark bars on the cheek.
    float gill=v-.268-.026*pow(max(0.,sin(h*3.1416)),.8);
    tint*=1.-.8*band(gill,.004,.013,.004)*smoothstep(.05,.2,h);
    float jaw=h-.5-.075*smoothstep(0.,.14,v);
    tint*=1.-.86*band(jaw,-.011,.009,.006)*(1.-smoothstep(.132,.142,v));
    tint*=1.-.38*smoothstep(.2,.8,sin(h*31.-v*74.))*smoothstep(.1,.17,v)*(1.-smoothstep(.22,.27,v))*band(h,.32,.68,.05);
    // Scales sit in staggered rows and lose their edge on the head.
    float body=smoothstep(.27,.32,v+.05*sin(h*3.1));
    vec2 q=vec2(v*57.,u*50.);
    vec2 A=fract(q)-.5,B=fract(q+.5)-.5;
    vec2 c=dot(A,A)<dot(B,B)?A:B;
    float grain=max(fwidth(q.x),fwidth(q.y)),plate=(1.-smoothstep(.2,.8,grain))*body;
    float d=length(c),lip=smoothstep(.36,.52,d);
    float sheen=lots(ivec3(floor(q+(dot(A,A)<dot(B,B)?0.:.5)),dot(A,A)<dot(B,B)?1:2)).x;
    tint*=1.+plate*(.34*sheen-.17-.42*lip+.2*(1.-smoothstep(0.,.3,d)));
    slope=broad.yzw*.02+mid.yzw*.02*(1.-body)+vec3(c.x,.4*(sheen-.5),c.y)*.36*plate;
    rough=.2+.13*smoothstep(-.2,.6,broad.x)+.12*lip*plate;
    metal=.23*(1.-smoothstep(.6,.9,h))*(1.-.7*stripe);
  }else if(kind==7){
    // Fins: bony rays branch to a torn, translucent margin.
    float n=v*3.,ray=abs(fract(u*(17.+floor(n)*6.))-.5)*2.;
    float bone=smoothstep(.55,.95,ray);
    tint*=mix(.6,1.35,bone)*(1.-.25*v);
    tint=mix(tint,vec3(.075,.04,.018),.55*smoothstep(.78,1.,v));
    rough=.27;slope=mid.yzw*.03+vec3(.17,0.,.17)*(ray-.5)*near;
  }else if(kind==8){
    // Across a citrus: 0 at the core, 1 at the zest, 2 round the rind.
    if(v>1.02){
      vec4 gland=fleck(p*560.,.96,.24,foot*560.);
      slope=-gland.xyz*gland.w*.2*near;rough=.36;
    }else{
      float cell=abs(fract(u*9.+.09*sin(a*2.+seed))-.5)*2.;
      float wall=smoothstep(.93-.04/max(v,.1),1.,cell);
      float pith=max(smoothstep(.865,.9,v),1.-smoothstep(.055,.1,v));
      float sac=swell(vec3(ring*v*41.,v*11.)).x+.6*swell(vec3(ring*v*97.,v*23.+4.)).x;
      vec3 pulp=tint*vec3(.93,.8,.34)*(1.+.24*sac);
      tint=mix(pulp,vec3(.7,.63,.43),max(.86*wall,pith));
      tint=mix(tint,vec3(.7,.47,.035),smoothstep(.95,.975,v));
      rough=mix(.13,.6,max(wall*.7,pith));
      slope=mid.yzw*.05+vec3(ring.x,0.,ring.y)*sac*.03*near;
    }
  }else if(kind==9){
    // Kidney beans, split here and there, all of them wet.
    float lot=lots(ivec3(floor(p*71.))).x;
    tint*=.68+.7*lot+.12*mid.x;
    tint=mix(tint,vec3(.42,.2,.11),.65*(1.-smoothstep(.02,.06,abs(u-.5)))*band(v,.32,.68,.07));
    rough=.31+.1*mid.x;slope=mid.yzw*.05;
  }else if(kind==10){
    // Gravy: a skin forming, fat in lenses on top.
    float fat=fleck(p*113.,.5,.21,foot*113.).w;
    tint*=1.+.24*broad.x+.16*mid.x;
    tint=mix(tint,vec3(.3,.095,.02),.5*fat);
    rough=.27+.17*smoothstep(0.,.7,broad.x)-.1*fat;slope=broad.yzw*.06+mid.yzw*.09;
  }else if(kind==11){
    // Smoked sausage: coarse fat in the cut, a tight dark casing.
    float cut=1.-smoothstep(.93,.985,v);
    vec4 fat=fleck(p*230.,.72,.23,foot*230.);
    vec3 meat=tint*(1.+.2*mid.x);
    meat=mix(meat,vec3(.58,.36,.22),.75*fat.w);
    meat*=1.-.45*smoothstep(.1,.8,broad.x+.5*mid.x);
    tint=mix(vec3(.105,.027,.01),meat,cut);
    rough=mix(.28,.36+.15*mid.x,cut);slope=mid.yzw*.07+fine.yzw*.05*near;
  }else if(kind==12){
    // Loaf or cornbread: a baked skin, cracked open to the crumb.
    vec4 split=swell(p*47.);
    float open=smoothstep(.36,.6,split.x+.2*mid.x);
    vec3 bake=tint*(1.+.3*broad.x+.13*fine.x);
    tint=mix(bake,vec3(.62,.4,.15)*(1.+.12*fine.x),.75*open);
    rough=.6+.2*open;slope=mid.yzw*.07+fine.yzw*.07*near-split.yzw*.1*open;
  }else if(kind==15){
    // A fried egg: set white, blistered, a brown lace where the fat was hot.
    float lace=smoothstep(.76,1.02,v+.13*mid.x+.07*broad.x);
    tint*=1.+.04*broad.x;
    tint=mix(tint,vec3(.29,.115,.026),.85*lace);
    float blister=fleck(p*170.,.4,.2,foot*170.).w;
    slope=broad.yzw*.06+mid.yzw*.05+vec3(.1)*blister*near;rough=.24+.24*lace;
  }
}`;

// Tumblers, tea and bath water. A reflection keeps its full strength over
// whatever is behind; only the body of the liquid fades towards the middle.
const clear=`
void finish(inout vec3 tint,inout float rough,inout float metal,inout vec3 slope){
  vec3 p=vSpot;
  vec4 broad=swell(p*17.),mid=swell(p*97.);
  int kind=int(vWare.x*.25+.001);
  float film=smoothstep(.05,.7,swell(p*vec3(37.,23.,37.)).x);
  rough=kind==0?.07+.17*film:.05;
  slope=broad.yzw*(kind==2?.021:.011)+mid.yzw*(kind==2?.006:.004);
}`;

function painted(name,code,options) {
  const m=new T.MeshStandardMaterial({vertexColors:true,...options});
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vSpot;varying vec2 vWare;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=position;vWare=uv;');
    shader.fragmentShader=field+code+'\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float gloss=.5,plating=metalness;vec3 relief=vec3(0.);
        finish(diffuseColor.rgb,gloss,plating,relief);
        diffuseColor.rgb=max(diffuseColor.rgb,vec3(.002));`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gloss,.05,.95);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(plating,0.,1.);')
      .replace('#include <normal_fragment_maps>',`
        vec3 tilt=mat3(viewMatrix)*relief;
        normal=normalize(normal-(tilt-dot(tilt,normal)*normal));`);
    if(options.transparent) shader.fragmentShader=shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        int content=int(vWare.x*.25+.001);
        float skim=1.-saturate(abs(dot(normal,normalize(vViewPosition)))),rise=skim*skim*skim;
        float body=content==0?min(.72,.07+.68*rise):content==1?.8+.17*skim:min(.86,.27+.6*skim*skim);
        vec3 glint=reflectedLight.directSpecular+reflectedLight.indirectSpecular*(.2+skim*skim);
        diffuseColor.a=min(1.,body+max(glint.r,max(glint.g,glint.b)));
        outgoingLight=(totalDiffuse*body+glint)/max(.02,diffuseColor.a);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'ware.'+name;
  return m;
}
export function wares({mats}) {
  if(mats.glaze) return;
  mats.glaze=painted('glaze',glaze,{side:T.DoubleSide});
  mats.metal=painted('metal',metal,{metalness:1});
  mats.larder=painted('larder',larder,{side:T.DoubleSide});
  mats.clear=painted('clear',clear,{transparent:true,depthWrite:false,side:T.DoubleSide});
  mats.clear.forceSinglePass=true;
}

const {PI,sin,cos,hypot,abs,min,max}=Math, still=new T.Quaternion(), facing=new T.Quaternion(), euler=new T.Euler();
const sheets=new Map();

// Area-weighted normals. Joined sides and gathered ends share one normal, so
// neither the seam of a mug nor the crown of an apple shows a crease.
function smoothNormals(g,nu,nv,loop) {
  const p=g.attributes.position.array,n=g.attributes.normal.array,row=nu+1;
  n.fill(0);
  const add=(a,b,c)=>{
    const ax=p[a*3],ay=p[a*3+1],az=p[a*3+2];
    const ux=p[b*3]-ax,uy=p[b*3+1]-ay,uz=p[b*3+2]-az,vx=p[c*3]-ax,vy=p[c*3+1]-ay,vz=p[c*3+2]-az;
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    for(const i of [a,b,c]) {n[i*3]+=x;n[i*3+1]+=y;n[i*3+2]+=z;}
  };
  for(let i=0;i<nv;i++) for(let j=0;j<nu;j++) {
    const a=i*row+j,b=a+row;
    add(a,b,a+1);add(b,b+1,a+1);
  }
  const share=list=>{
    for(let c=0;c<3;c++) {
      let sum=0;
      for(const i of list) sum+=n[i*3+c];
      for(const i of list) n[i*3+c]=sum;
    }
  };
  if(loop) for(let i=0;i<=nv;i++) share([i*row,i*row+nu]);
  for(const i of [0,nv]) {
    const ring=Array.from({length:row},(_,j)=>i*row+j),o=ring[0]*3;
    if(ring.every(q=>abs(p[q*3]-p[o])+abs(p[q*3+1]-p[o+1])+abs(p[q*3+2]-p[o+2])<1e-6)) share(ring);
  }
  for(let i=0;i<n.length;i+=3) {
    const l=hypot(n[i],n[i+1],n[i+2])||1;
    n[i]/=l;n[i+1]/=l;n[i+2]/=l;
  }
}

// A scanned thing set down on a table or a shelf, with the dark under it.
export function stand(k,name,x,y,z,yaw=0,how={}) {
  const [w,,d]=k.scans.box(name),s=1.45*(how.scale??1);
  k.at(x,y,z,yaw,()=>{
    k.shade(0,0,w*s,d*s,.0018);
    k.scan(name,0,0,0,0,how);
  });
}

// One sculpted sheet, point(u,v) => [x,y,z,light=1,past=0]; `past` is added to
// uv.y where a thing is cut open. Seen from outside, u runs
// right and v down. With a kind it wears one of the finishes above; without
// one uv() is in metres, for the scanned wood and cloth of the house.
export function skin(k,mat,kind,color,nu,nv,point,{loop=false,uv,seed=0}={}) {
  const key=nu*4096+nv;
  let g=sheets.get(key);
  if(!g) {
    sheets.set(key,g=new T.PlaneGeometry(1,1,nu,nv));
    g.userData.tone=new Float32Array((nu+1)*(nv+1));
  }
  const {position,uv:map}=g.attributes;
  for(let i=0;i<=nv;i++) for(let j=0;j<=nu;j++) {
    const index=i*(nu+1)+j,u=j/nu,v=i/nv,[x,y,z,light=1,past=0]=point(u,v,j,i);
    position.setXYZ(index,x,y,z);
    g.userData.tone[index]=light;
    const [s,t]=uv?uv(u,v,j,i):[u,v];
    map.setXY(index,kind==null?s:kind*4+seed+s*.9999,t+past);
  }
  smoothNormals(g,nu,nv,loop);
  k.stamp(g,mat,color,0,0,0,1,1,1,still);
}

// Rounded path through rows of numbers. A repeated row is a crisp edge.
function refine(rows,n) {
  const out=[],along=[],same=(a,b)=>a.every((q,i)=>q===b[i]);
  const gap=(a,b)=>hypot(...a.map((q,i)=>q-b[i]));
  for(let i=0;i<rows.length-1;i++) {
    const b=rows[i],c=rows[i+1];
    out.push(b);along.push(i);
    if(same(b,c)) continue;
    const a=i&&!same(rows[i-1],b)?rows[i-1]:null,d=i+2<rows.length&&!same(rows[i+2],c)?rows[i+2]:null;
    const l=gap(b,c),l0=a?gap(a,b):0,l1=d?gap(c,d):0;
    for(let s=1;s<n;s++) {
      const t=s/n,t2=t*t,t3=t2*t;
      out.push(b.map((q,j)=>{
        const m0=a?(c[j]-a[j])*l/(l+l0):c[j]-q,m1=d?(d[j]-q)*l/(l+l1):c[j]-q;
        return (2*t3-3*t2+1)*q+(t3-2*t2+t)*m0+(3*t2-2*t3)*c[j]+(t3-t2)*m1;
      }));
      along.push(i+t);
    }
  }
  out.push(rows.at(-1));along.push(rows.length-1);
  return {out,along};
}

const outlines=new Map();
function outline(power,sides) {
  const key=power*1000+sides;
  let ring=outlines.get(key);
  if(!ring) {
    const pull=q=>abs(q)<1e-9?0:Math.sign(q)*abs(q)**power;
    ring=Array.from({length:sides+1},(_,i)=>[pull(sin(2*PI*i/sides)),-pull(cos(2*PI*i/sides))]);
    ring[sides]=ring[0];
    outlines.set(key,ring);
  }
  return ring;
}

// Anything thrown, spun, pressed or grown round an axis. Rows run from the
// underside up the outside, over the lip and down into the well:
// [radius,height], or [height,half width,half depth,fore/aft] when `box` is set.
// `lip` is the row the finish measures from; `edge(a)` scales the
// reach at a, or gives the point [x,z] itself.
export function vessel(k,mat,kind,color,x,y,z,rows,{sides=28,fine=3,power=1,box=false,lip,edge,warp,light,seed,scale=1,along}={}) {
  const {out,along:at}=refine(rows.map(box?([h,a,b,shift=0])=>[h,a,b,shift]:([r,h])=>[h,r,r,0]),fine);
  const ring=edge?Array.from({length:sides+1},(_,i)=>{
    const a=2*PI*(i%sides)/sides,r=edge(a);
    return r.length?r:[r*sin(a),-r*cos(a)];
  }):outline(power,sides);
  const run=[0];
  let girth=0;
  for(let i=1;i<out.length;i++) {
    const [h,a,b,s]=out[i],[H,A,B,S]=out[i-1];
    run.push(run[i-1]+hypot(h-H,(a-A+b-B)/2,(s-S)/2)*scale);
    girth=max(girth,PI*(a+b)*scale);
  }
  const from=lip==null?0:run[at.indexOf(lip)],total=run.at(-1);
  skin(k,mat,kind,color,sides,out.length-1,(u,v,j,i)=>{
    const [h,a,b,s]=out[i],[c,d]=ring[j];
    let q=[x+c*a*scale,y+h*scale,z+(d*b+s)*scale];
    const tone=light?light(at[i],u):1;
    if(warp) {
      q=warp((c*a)*scale,h*scale,(d*b+s)*scale,u,at[i]);
      q[0]+=x;q[1]+=y;q[2]+=z;
    }
    q[3]=tone;
    return q;
  },{loop:true,seed,uv:(u,v,j,i)=>[kind==null?u*girth:u,along?along(at[i],out[i],u):kind==null?run[i]:lip==null?run[i]/total:from-run[i]]});
}

// A bent bar through control points: wire, spout, handle, stalk. `girth` is a
// radius, or [across,through], per point. `up` starts the flat of a strap.
export function pipe(k,mat,kind,color,points,girth,{sides=9,fine=4,up=[0,1,0],open=false,power=1,seed,uv}={}) {
  const size=i=>{const g=Array.isArray(girth)?girth[min(i,girth.length-1)]:girth;return Array.isArray(g)?g:[g,g];};
  const {out}=refine(points.map((p,i)=>[...p,...size(i)]),fine),n=out.length;
  const frames=[];
  let N=up;
  for(let i=0;i<n;i++) {
    const a=out[max(0,i-1)],b=out[min(n-1,i+1)];
    let t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
    const l=hypot(...t)||1;t=t.map(q=>q/l);
    let d=N[0]*t[0]+N[1]*t[1]+N[2]*t[2];
    let m=N.map((q,j)=>q-d*t[j]),s=hypot(...m);
    if(s<1e-4) {
      const alt=abs(t[0])<.9?[1,0,0]:[0,0,1];
      d=alt[0]*t[0]+alt[1]*t[1]+alt[2]*t[2];m=alt.map((q,j)=>q-d*t[j]);s=hypot(...m);
    }
    N=m.map(q=>q/s);
    frames.push([t,N,[t[1]*N[2]-t[2]*N[1],t[2]*N[0]-t[0]*N[2],t[0]*N[1]-t[1]*N[0]]]);
  }
  // Rounded ends: a quarter turn in three steps, unless something fits inside.
  const caps=open?[]:[[1,0],[.87,.5],[.5,.87]];
  const rings=[...caps.map(([o,r])=>[0,-o,r]),...out.map((_,i)=>[i,0,1]),...caps.toReversed().map(([o,r])=>[n-1,o,r])];
  const ring=outline(power,sides);
  let length=0;
  const run=rings.map(([i],j)=>j&&i?length+=hypot(...[0,1,2].map(q=>(out[i][q]-out[max(0,i-1)][q])*(i===rings[j-1][0]?0:1))):0);
  skin(k,mat,kind,color,sides,rings.length-1,(u,v,j,i)=>{
    const [at,o,r]=rings[i],q=out[at],[t,m,s]=frames[at],[c,d]=ring[j],e=o*min(q[3],q[4]);
    return [0,1,2].map(w=>q[w]+t[w]*e+r*(s[w]*c*q[3]+m[w]*d*q[4]));
  },{loop:true,seed,uv:uv?(u,v,j,i)=>uv(u,run[i]/(length||1)):(u,v,j,i)=>kind==null?[run[i],u*.04]:[u,run[i]/(length||1)]});
}

// Grains, crumbs, beans and pips: a handful of triangles, turned any way.
const lumps=new Map();
export function nub(k,mat,kind,color,x,y,z,w,h=w,d=w,yaw=0,pitch=0,roll=0,shape='grain') {
  const key=shape+kind;
  let g=lumps.get(key);
  if(!g) {
    g=shape==='crumb'?new T.IcosahedronGeometry(.5,0):shape==='grain'?new T.SphereGeometry(.5,6,4):new T.SphereGeometry(.5,12,8);
    const {position:p,uv}=g.attributes;
    for(let i=0;i<p.count;i++) {
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
      if(shape==='crumb') {
        const q=1+.31*sin(a*17+c*9)*cos(b*13+a*5);
        p.setXYZ(i,a*q,b*q,c*q);
      } else if(shape==='bean') p.setXYZ(i,a,b,c+.42*a*a-.06);
      else if(shape==='egg') p.setXYZ(i,a*(1-.24*b),b,c*(1-.24*b));
      uv.setXY(i,4*kind+min(.9999,max(0,uv.getX(i))),uv.getY(i));
    }
    if(shape!=='grain') g.computeVertexNormals();
    if(shape!=='grain'&&shape!=='crumb') {
      // SphereGeometry repeats its seam column. Give both copies one normal.
      const n=g.attributes.normal,row=13;
      for(let i=0;i<=8;i++) {
        const s=i*row,e=s+12,m=new T.Vector3().fromBufferAttribute(n,s).add(new T.Vector3().fromBufferAttribute(n,e)).normalize();
        n.setXYZ(s,m.x,m.y,m.z);n.setXYZ(e,m.x,m.y,m.z);
      }
    }
    lumps.set(key,g);
  }
  k.stamp(g,mat,color,x,y,z,w,h,d,facing.setFromEuler(euler.set(pitch,yaw,roll,'YXZ')));
}
