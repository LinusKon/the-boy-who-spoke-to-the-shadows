import * as T from 'three';
import {heron} from './heron.js';
import {fish} from './fish.js';

export function paint(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  let seed=47023;
  draw(c.getContext('2d'),()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// Rings unwrap with the join underneath. The two faces of a stock or lock
// get the same die, reflected about the top edge.
function sides(ctx,draw){
  for(const side of [1,-1]){
    ctx.save();ctx.translate(0,256+128*side);ctx.scale(1,side);draw();ctx.restore();
  }
}
function scars(c,rand,n,w,h,bright='#fff4d754',dark='#1d110ed9'){
  for(let i=0;i<n;i++){
    const x=rand()*w,y=rand()*h,d=2+rand()**6*76;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+d,y+(rand()-.5)*d*(i%7?.12:2));
    c.lineWidth=.32+rand()**4*1.9;c.strokeStyle=i%3?bright:dark;c.stroke();
  }
}
// The same plank as the furniture, cut much closer to the eye: a quarter
// metre per repeat, then the smoky figure and open pores of oiled walnut.
function walnut(c,rand,plank){
  c.scale(1.5,1.5);
  c.fillStyle='#8f8a7e';c.fillRect(0,0,1024,512);
  c.globalCompositeOperation='multiply';
  for(let pass=0;pass<2;pass++)for(const side of [1,-1]){
    c.save();c.translate(512,0);c.scale(side,1);c.drawImage(plank,-6-pass*131,-211-pass*83,730,887);c.restore();
  }
  c.globalCompositeOperation='source-over';
  for(let i=0;i<340;i++){
    const smoke=i<44,v=rand()*600-44,x=smoke?-20:rand()*1100-200,end=smoke?1060:x+90+rand()*420;
    const lean=(rand()-.5)*30,phase=rand()*7;
    c.beginPath();
    for(let u=x;u<end;u+=14)c.lineTo(u,v+lean*u/1024+13*Math.sin(u*.0061+v*.012)+5*Math.sin(u*.019+phase*.3)+Math.sin(u*.07+phase)*.7);
    c.lineWidth=smoke?5+rand()**2*26:.4+rand()**3*1.9;
    c.strokeStyle=smoke?(i%4?'#24110a1f':'#d59a6a14'):i%5?'#1f0f0852':'#c98d5f38';c.stroke();
  }
  c.fillStyle='#1b0c0670';
  for(let i=0;i<5200;i++)c.fillRect(rand()*1024,rand()*512,1.4+rand()**3*11,.42+rand()*.3);
  const panel=new Path2D('M66 0 L155 -63 L221 -34 L713 -57 L902 0 L713 57 L221 34 L155 63 Z');
  sides(c,()=>{
    c.strokeStyle='#1d0d07c4';c.lineWidth=7;c.stroke(panel);
    c.strokeStyle='#a3754fb0';c.lineWidth=1.3;c.stroke(panel);
    c.save();c.clip(panel);c.fillStyle='#2a150c6b';c.fillRect(0,-72,1024,144);
    // Twenty lines to the inch. Each cut has a black floor and one lit wall.
    for(const [color,w,shift] of [['#150904d0',1.7,0],['#946b4b8c',.9,1.5]])for(const k of [-1,1]){
      c.beginPath();
      for(let i=-60;i<1080;i+=4.6){c.moveTo(i+shift-k*41,-72);c.lineTo(i+shift+k*41,72);}
      c.strokeStyle=color;c.lineWidth=w;c.stroke();
    }
    c.restore();
  });
  scars(c,rand,260,1024,512,'#f0c79a3d','#170a0599');
}
// Neutral, hand-polished steel: long strokes of the file, a thin uneven
// film of oil. The vertex colours decide between bluing, brass and bright.
function steel(c,rand){
  c.fillStyle='#bdbcb8';c.fillRect(0,0,1024,512);
  for(let i=0;i<120;i++){
    const x=rand()*1024,y=rand()*512,r=26+rand()*130;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,i%3?'#33302c2b':'#fff6e424');g.addColorStop(1,i%3?'#33302c00':'#fff6e400');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<9000;i++){
    c.fillStyle=i%2?'#1f1d1b17':'#fffdf520';
    c.fillRect(rand()*1024-60,rand()*512,8+rand()**3*190,.5+rand()*.7);
  }
  scars(c,rand,420,1024,512,'#fffaf05c','#24201d66');
}
// Clouds bent through one another, on a small wrapped lattice. Quench stains
// and old copper meet along a chemical edge; radial blots never do.
function clouds(c,rand,sx,sy,ramp){
  const w=512,h=256,cells=Float32Array.from({length:4096},rand);
  const at=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
    const l=i&63,r=(i+1)&63,p=(j&63)<<6,q=((j+1)&63)<<6;
    return (cells[p+l]*(1-a)+cells[p+r]*a)*(1-b)+(cells[q+l]*(1-a)+cells[q+r]*a)*b;
  };
  const small=document.createElement('canvas');small.width=w;small.height=h;
  const g=small.getContext('2d'),image=g.createImageData(w,h),stops=ramp.map(([t,hex])=>[t,hex>>16,hex>>8&255,hex&255]);
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
    const u=x*sx/w,v=y*sy/h,bend=at(u*.7+9,v*.7+31)*3.1;
    const f=.57*at(u+bend,v-bend*.6)+.28*at(u*2.3-bend,v*2.3+17)+.15*at(u*5.9,v*5.9+bend);
    const t=T.MathUtils.clamp((f-.5)*2.1+.5,0,.9999);
    let i=1;while(stops[i][0]<t)i++;
    const lo=stops[i-1],hi=stops[i],m=(t-lo[0])/(hi[0]-lo[0]);
    for(let ch=0;ch<3;ch++)image.data[k+ch]=lo[ch+1]+(hi[ch+1]-lo[ch+1])*m;
    image.data[k+3]=255;
  }
  g.putImageData(image,0,0);c.drawImage(small,0,0);
  for(let i=0;i<1300;i++){
    c.fillStyle=i%2?'#14100d20':'#fff8e622';
    c.fillRect(rand()*512-30,rand()*256,5+rand()**3*80,.4+rand()*.5);
  }
}
// Bone charcoal leaves straw, plum and slate where the steel cooled last.
const quench=[[0,0x88857c],[.32,0x847c6e],[.46,0x766a5e],[.56,0x6c6460],[.68,0x676a6d],[.86,0x5e6367],[1,0x787773]];
const cuprite=[[0,0x5d4a3c],[.3,0x74523c],[.55,0x8a5c40],[.78,0x9c6b4a],[1,0x8f7156]];
function lock(c,rand){
  sides(c,()=>{
    // Keep the grass, border and bright cuts shallow, away from the bevels.
    c.scale(1,.72);
    const border=new Path2D();border.roundRect(48,-98,907,198,47);
    c.strokeStyle='#1712105c';c.lineWidth=25;c.stroke(border);
    c.strokeStyle='#17110f';c.lineWidth=8;c.stroke(border);
    c.lineWidth=2.7;c.strokeStyle='#c39e62';c.stroke(border);
    c.save();c.scale(1,.61);
    c.shadowColor='#120d0b';c.shadowBlur=9;c.fillStyle='#c79d5d';heron(c,476,-2,249);
    c.restore();
    for(const s of [-1,1]){
      c.save();c.translate(486,0);c.scale(s,1);
      for(let i=0;i<3;i++){
        c.save();c.translate(117+i*95,0);c.rotate((i%2)*Math.PI);
        c.beginPath();c.moveTo(-58,80);c.bezierCurveTo(45,75,-4,-73,78,-65);
        c.bezierCurveTo(137,-62,120,42,78,23);c.bezierCurveTo(49,12,73,-30,79,-8);
        c.strokeStyle='#17110f4d';c.lineWidth=15;c.stroke();
        c.strokeStyle='#14100f';c.lineWidth=5.5;c.stroke();c.strokeStyle='#a9a292';c.lineWidth=1.6;c.stroke();
        c.restore();
      }
      c.restore();
    }
  });
  scars(c,rand,420,1024,512,'#fff6df4d','#120d0ba8');
}
function copper(c,rand){
  // Verdigris only where a thumb never reaches: in the pits and the cuts.
  for(let i=0;i<340;i++){
    const x=rand()*1024,y=rand()*512,r=1.4+rand()**4*15;
    const stain=c.createRadialGradient(x,y,0,x,y,r);
    stain.addColorStop(0,'#64796a8c');stain.addColorStop(.6,'#46564a4d');stain.addColorStop(1,'#46564a00');
    c.fillStyle=stain;c.fillRect(x-r,y-r,r*2,r*2);
  }
  sides(c,()=>{
    const frame=new Path2D('M53 0 Q155 -105 390 -65 Q512 -48 614 -65 Q867 -105 970 0 Q867 105 614 65 Q512 48 390 65 Q155 105 53 0 Z');
    c.lineWidth=27;c.strokeStyle='#1e14105e';c.stroke(frame);
    c.lineWidth=13;c.strokeStyle='#5d705f4a';c.stroke(frame);
    c.lineWidth=7;c.strokeStyle='#1b110c';c.stroke(frame);
    c.lineWidth=2.4;c.strokeStyle='#d7a869';c.stroke(frame);
    c.scale(1,.49);c.shadowColor='#170e0a';c.shadowBlur=11;c.fillStyle='#231611';fish(c,515,3,218);
    c.shadowBlur=0;c.fillStyle='#cfb380';fish(c,512,0,207);
    for(const sign of [1,-1]){
      c.save();c.translate(512,0);c.scale(sign,1);
      for(let i=0;i<3;i++){
        c.beginPath();c.moveTo(134,i*21-18);c.bezierCurveTo(198,9+i*21,277,i*11-92,394,0);
        c.strokeStyle='#1e130d';c.lineWidth=6;c.stroke();
        c.strokeStyle='#c4925f';c.lineWidth=1.8;c.stroke();
      }
      c.restore();
    }
  });
  scars(c,rand,430,1024,512,'#ffd9a659','#1a0f0aa8');
}
function shell(c,rand){
  c.fillStyle='#862232';c.fillRect(0,0,512,512);
  for(let i=0;i<9000;i++){
    c.fillStyle=i%2?'#1e070e30':'#f2a78938';c.fillRect(rand()*512,rand()*512,rand()*12,1.7);
  }
  c.fillStyle='#e3ba70';
  for(const x of [15,26,461,474])c.fillRect(x,0,5,512);
  sides(c,()=>{c.translate(232,0);c.rotate(Math.PI/2);heron(c,0,0,212);});
  scars(c,rand,230,512,512);
}
// The static room probes cannot sample the very near field. Give these
// materials one soft reflected sky strip and a little diffuse return. Its
// level and hue follow the light that reaches this spot; only the lamp's own
// spill is constant. Keep it in linear light and fade it out at cabinet
// distance, not a HUD pass.
export function nearby(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    float closeRange=1.-smoothstep(1.,1.8,length(vViewPosition));
    float softKey=clamp(dot(geometryNormal,vec3(-.53,.74,.41))*.73+.34,0.,1.);
    vec3 bounce=closeRange*(vec3(.172,.176,.18)
      +.27*irradiance/(.35+dot(irradiance,vec3(.2126,.7152,.0722))));
    #ifdef TORCH_BARREL
      bounce*=.72;
    #endif
    // A rough hide never turns into a mirror at its silhouette.
    float grazing=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),5.);
    vec3 facing=material.specularColorBlended;
    vec3 response=facing+(max(vec3(1.-material.roughness),facing)-facing)*grazing;
    float spread=.013+.5*pow4(material.roughness);
    float strip=1.-dot(reflect(-geometryViewDir,geometryNormal),vec3(-.43,.38,-.818));
    reflectedLight.indirectDiffuse+=bounce*material.diffuseContribution*(.27+1.05*softKey);
    reflectedLight.indirectSpecular+=bounce*response*(.24+.62*softKey+exp(-strip/spread)*.17/(spread+.034));
  `);
}
const pressed=`
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 sx=cross(dy,normal),sy=cross(normal,dx);
    float area=dot(dx,sx);
    vec3 gradient=(dFdx(relief)*sx+dFdy(relief)*sy)*.001;
    normal=normalize(normal-sign(area)*gradient/max(1.e-10,abs(area)));
`;
// Tube, pin and plate share one scale: polish and corrosion are laid on in
// the piece's own millimetres, lengthwise, not once round every primitive.
function forged(shader,close=true){
  if(close)nearby(shader);
  const share='varying vec3 vBench,vFace;\n#ifdef CHASED\nuniform sampler2D engraving;\n#endif\n';
  shader.vertexShader=share+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vBench=position*BENCH;vFace=normal;`);
  shader.fragmentShader=share+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 face=abs(vFace);
    float end=smoothstep(.6,.8,face.z);
    float cheek=smoothstep(.38,.62,face.x/(face.x+face.y+.0001))*(1.-end);
    vec2 crown=mix(vBench.zx,vBench.xy,end)+vec2(6.,31.),flank=vBench.zy+vec2(6.,39.);
    vec3 polish=mix(texture2D(map,crown*REPEAT).rgb,texture2D(map,flank*REPEAT).rgb,cheek);
    diffuseColor.rgb*=polish;
    #ifdef CHASED
      vec4 cut=texture2D(engraving,vRoughnessMapUv);
      diffuseColor.rgb=mix(diffuseColor.rgb,cut.rgb,cut.a);
    #endif
  `).replace('#include <roughnessmap_fragment>','').replace('#include <metalnessmap_fragment>',`
    vec4 age=mix(texture2D(roughnessMap,crown.yx*.0127),texture2D(roughnessMap,flank.yx*.0127+.43),cheek);
    float pit=1.-smoothstep(.06,.5,age.b);
    #ifdef CHASED
      float tone=.12*cut.a,relief=-.11*cut.a*(1.-smoothstep(.02,.22,cut.g));
      pit*=1.-cut.a;
    #else
      // Freckles gather where the film of oil has gone, not everywhere.
      float tone=.8*(.48-polish.g),relief=0.;
      pit*=1.-smoothstep(.39,.5,polish.g);
    #endif
    float roughnessFactor=clamp(roughness*(.86+.42*age.g+tone)+.2*pit,.16,.93);
    #ifdef TORCH_BARREL
      // Black enamel over aluminium. It has worn through on the turned rims
      // and chipped where the lamp was knocked against things.
      float bare=smoothstep(.12,.3,vColor.g);
      float metalnessFactor=metalness*max(bare,pit*CORROSION);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.28,.26)*polish,pit*CORROSION*(1.-bare));
    #else
      float metalnessFactor=metalness*(1.-.45*pit);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55+vec3(.034,.017,.009),pit*CORROSION);
    #endif
    relief-=.022*pit;
  `).replace('#include <normal_fragment_maps>',pressed);
}
// Oiled wood: the scan breaks up the gloss around the material's own value.
function satin(shader){
  nearby(shader);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
    'float roughnessFactor=roughness*(.8+.5*texture2D(roughnessMap,vRoughnessMapUv).g);');
}
// The needle follows a curve in the pattern, not a tube on top of the
// surface. Filter both the thread and the impression at grazing angles.
function sewn(shader){
  nearby(shader);
  const varying=`varying vec3 stitch;
    #ifndef INDIGO
      varying vec4 leather;
    #endif
  `;
  shader.vertexShader=`attribute vec3 cut;
    #ifndef INDIGO
      attribute vec4 detail;
    #endif
    ${varying}${shader.vertexShader}`.replace('#include <uv_vertex>',`#include <uv_vertex>
    stitch=cut;
    #ifndef INDIGO
      leather=detail;
    #endif
  `);
  shader.fragmentShader=`${varying}
  float threadAt(float along,float distance,float width){
    float stepNo=along*.247;
    float slot=length(vec2(max(0.,abs(fract(stepNo)-.5)-.28)*4.05,distance));
    return (1.-smoothstep(.205-width,.30+width,slot))*(1.-smoothstep(.26,.87,fwidth(stepNo)));
  }
  ${shader.fragmentShader}`.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float edge=stitch.y;
    float aa=.5*fwidth(edge)+.04;
    float strength=max(0.,stitch.z)*(1.-smoothstep(.6,2.,aa));
    float groove=(1.-smoothstep(.11-aa,.50+aa,abs(edge)))*strength;
    float lip=(1.-smoothstep(.23-aa,1.47+aa,abs(edge)))*strength;
    float thread=threadAt(stitch.x,edge-1.62,aa)*strength;
    #ifdef INDIGO
      vec3 yarn=vec3(.395,.34,.246);
      vec2 tab=vec2((fract(vMapUv.y+.5)-.5)*240.,vMapUv.x*262.-49.);
      float overlap=tab.x-14.+.018*tab.y*tab.y;
      float flap=1.-smoothstep(16.,19.,abs(tab.y));
      float tuck=flap*exp(-1.3*abs(overlap));
      thread=max(thread,flap*threadAt(tab.y,overlap+2.,.5*fwidth(overlap)+.04));
      diffuseColor.rgb*=1.-.78*tuck-.55*(1.-smoothstep(6.,9.,length(tab)));
      roughnessFactor=max(.69,roughnessFactor);
      if(stitch.z<0.){
        vec2 hole=abs(stitch.xy)-1.56;
        float d=length(hole),crossing=abs(abs(stitch.x)-abs(stitch.y));
        float knot=(1.-smoothstep(.12,.61,crossing))*(1.-smoothstep(1.96,2.68,length(stitch.xy)));
        diffuseColor.rgb=mix(vColor.rgb*(.41+.59*smoothstep(.42,.98,d)),yarn,knot);
        roughnessFactor=.42;
      }
    #else
      vec3 yarn=vec3(.46,.298,.167);
      float palm=max(0.,leather.w);
      // Sweat, oil and dry dust, in patches larger than a finger.
      float oil=1.-smoothstep(.3,.62,texture2D(roughnessMap,vRoughnessMapUv*.23+.31).g);
      diffuseColor.rgb*=1.09-.34*oil*vec3(.86,1.,1.12);
      roughnessFactor-=.42*oil;
      // Curved yoke above the gathered wrist; three pressed darts end
      // before the finger webs. The flex lines roll around bent knuckles.
      float across=leather.y,along=leather.x;
      float yoke=along-49.-11.*across*across;
      float fw=.5*fwidth(yoke)+.04;
      float band=palm*smoothstep(.42,.69,leather.z);
      float line=band*(1.-smoothstep(.11-fw,.66+fw,abs(yoke)));
      thread=max(thread,band*threadAt(across*43.,yoke-1.94,fw));
      float ribs=across*(2.65-.006*yoke)+.035*sin(.15*yoke);
      float dart=band*smoothstep(4.,18.,yoke)*(1.-smoothstep(32.,52.,yoke))
                *(1.-smoothstep(.48,.66,abs(across)))*(1.-smoothstep(.12,.4,fwidth(ribs)));
      float flute=exp(-27.*abs(fract(ribs+.5)-.5))*dart;
      float flex=abs(fract(along+.72)-.5);
      float stress=max(0.,-leather.w)*(1.-smoothstep(.047,.17,fwidth(along)));
      float pleat=stress*(exp(-29.*flex)+.68*exp(-37.*abs(flex-.15-.055*across)));
      float buff=stress*exp(-17.*abs(flex-.073))+.32*lip;
      // A folded strip of darker calf follows the side seam. Only the
      // rolled lip, not the whole gusset, catches the light on a turn.
      float welt=exp(-1.42*abs(edge+.96))*strength;
      float gusset=strength*(1.-smoothstep(-1.,1.,edge))*(1.-palm);
      diffuseColor.rgb*=1.13-.52*line-.44*flute-.66*pleat-.21*band*(1.-smoothstep(-1.,1.,yoke))-.16*gusset;
      diffuseColor.rgb+=vec3(.072,.042,.018)*(buff+welt);
      // Dry at the gathered wrist, polished by handles further down.
      float dry=palm*(1.-smoothstep(36.,84.,along));
      roughnessFactor=clamp(.47+.38*roughnessFactor+.16*dry-.09*buff+.15*pleat,.42,.9);
    #endif
    diffuseColor.rgb*=1.+.22*lip-.87*groove;
    diffuseColor.rgb=mix(diffuseColor.rgb,yarn,thread*.73);
    // Differentiate the unfiltered height, never a previous derivative.
    float relief=-.32*max(0.,stitch.z)*exp(-2.6*abs(edge));
    #ifdef INDIGO
      relief-=.54*tuck;
    #else
      relief+=.29*stitch.z*exp(-1.42*abs(edge+.96))-.3*band*exp(-2.*abs(yoke))-.32*max(0.,-leather.w)*exp(-26.*flex);
    #endif
  `).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+pressed);
}
export function finishes(mats){
  const standard=options=>new T.MeshStandardMaterial({vertexColors:true,...options});
  const mottled=paint(1024,512,steel),wood=paint(1536,768,(c,rand)=>walnut(c,rand,mats.varnish.map.image)),paper=paint(512,512,shell);
  mottled.wrapS=mottled.wrapT=T.MirroredRepeatWrapping;
  const roughnessMap=mats.iron.roughnessMap;
  const iron=(roughness,metalness,corrosion,bench=1)=>{
    const m=standard({map:mottled,roughnessMap,roughness,metalness});
    Object.assign(m.defines,{BENCH:bench.toFixed(1),CORROSION:corrosion.toFixed(2),REPEAT:'vec2(.0026,.0052)'});
    m.onBeforeCompile=forged;
    return m;
  };
  // The bare plate is stained across its real surface; only the gravers'
  // work is drawn flat on the two cheeks.
  const plate=(draw,ramp,roughness,metalness)=>{
    const m=iron(roughness,metalness,.4),engraving=paint(1024,512,draw);
    m.map=paint(512,256,(c,rand)=>clouds(c,rand,7,4,ramp));m.map.wrapS=m.map.wrapT=T.MirroredRepeatWrapping;
    m.defines.CHASED=1;m.defines.REPEAT='vec2(.0091,.0151)';
    m.onBeforeCompile=shader=>{shader.uniforms.engraving={value:engraving};forged(shader);};
    return m;
  };
  // Trap iron and the hand lamp are modelled in metres. Only the lamp is
  // held at the eye; everything else is lit by the room alone.
  const scrap=iron(.5,.66,.8,1000),housing=iron(.4,.9,.62,1000);
  scrap.onBeforeCompile=shader=>forged(shader,false);housing.defines.TORCH_BARREL=1;
  const leather=mats.leather.clone(),linen=mats.linen.clone();
  leather.side=linen.side=T.FrontSide;leather.normalScale.setScalar(.54);
  linen.defines.INDIGO=1;
  leather.onBeforeCompile=linen.onBeforeCompile=sewn;
  const palette={
    steel:iron(.44,.9,.5),
    blued:iron(.36,.93,.36),
    copper:plate(copper,cuprite,.47,.88),
    lock:plate(lock,quench,.43,.88),
    walnut:standard({map:wood,color:0xf0e6dc,bumpMap:wood,bumpScale:.00085,roughness:.6,roughnessMap:mats.varnish.roughnessMap}),
    paper:standard({map:paper,roughness:.72,normalMap:mats.paper.normalMap,normalScale:new T.Vector2(.27,.27)}),
    leather,linen,scrap,housing,oak:mats.oak,
  };
  palette.walnut.onBeforeCompile=satin;palette.paper.onBeforeCompile=nearby;
  return palette;
}
