import * as T from 'three';
import {heron} from './heron.js';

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
function scars(c,rand,n,w,h){
  for(let i=0;i<n;i++){
    const x=rand()*w,y=rand()*h,d=2+rand()**6*76;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+d,y+(rand()-.5)*d*(i%7?.12:2));
    c.lineWidth=.32+rand()**4*1.9;c.strokeStyle=i%3?'#fff4d754':'#1d110ed9';c.stroke();
  }
}
function walnut(c,rand){
  c.fillStyle='#885037';c.fillRect(0,0,1024,512);
  for(let i=0;i<2300;i++){
    const v=rand()*600-44,x=rand()*1280-256,step=i<60?1:rand();
    const knot=Math.cos(v*.042),swirl=Math.sin(v*.37);
    c.beginPath();
    for(let u=x;u<x+step*570;u+=10){
      const y=v+Math.sin(u*.011+v*.023)*9+(15*knot+swirl*2)*Math.sin(u*.004)+Math.sin(u*.071+v)*.45;
      c.lineTo(u,y);
    }
    c.lineWidth=i<60?rand()*25:.32+rand()**6*3;
    c.strokeStyle=i<60?'#30130321':i%3?'#38160273':'#ffad6294';c.stroke();
  }
  const panel=new Path2D('M66 0 L155 -63 L221 -34 L713 -57 L902 0 L713 57 L221 34 L155 63 Z');
  sides(c,()=>{
    c.strokeStyle='#381803';c.lineWidth=12;c.stroke(panel);
    c.strokeStyle='#c18a51';c.lineWidth=4;c.stroke(panel);
    c.fillStyle='#3e1d0c70';c.fill(panel);c.clip(panel);
    for(const k of [-1,1])for(let i=-100;i<1000;i+=9){
      c.beginPath();c.moveTo(i-k*48,-72);c.lineTo(i+k*48,72);
      c.strokeStyle='#2c1609';c.lineWidth=4;c.stroke();
      c.translate(1.9,0);c.strokeStyle='#c17c48';c.lineWidth=1.3;c.stroke();c.translate(-1.9,0);
    }
  });
  scars(c,rand,550,1024,512);
}
function steel(c,rand){
  c.fillStyle='#a9b1ba';c.fillRect(0,0,1024,512);
  for(let i=0;i<8500;i++){
    c.fillStyle=i%3?'#302b251a':'#ffffe943';
    c.fillRect(rand()*1024,rand()*512,rand()**4*107,rand()*1.8);
  }
  for(let i=0;i<140;i++){
    const x=rand()*1024,y=rand()*512,r=rand()*47;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,i%3?'#49342355':'#ffdfbf62');g.addColorStop(1,'#52392500');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  scars(c,rand,1300,1024,512);
}
function lock(c,rand){
  steel(c,rand);c.fillStyle='#1b20299c';c.fillRect(0,0,1024,512);
  sides(c,()=>{
    // Keep the grass, border and bright cuts shallow, away from the bevels.
    c.scale(1,.72);
    c.beginPath();c.roundRect(48,-98,907,198,47);c.strokeStyle='#231c19';c.lineWidth=12;c.stroke();
    c.lineWidth=3.4;c.strokeStyle='#d6b475';c.stroke();
    c.save();c.scale(1,.61);c.fillStyle='#d7ad69';heron(c,476,-2,249);c.restore();
    for(const s of [-1,1]){
      c.save();c.translate(486,0);c.scale(s,1);
      for(let i=0;i<3;i++){
        c.save();c.translate(117+i*95,0);c.rotate((i%2)*Math.PI);
        c.beginPath();c.moveTo(-58,80);c.bezierCurveTo(45,75,-4,-73,78,-65);
        c.bezierCurveTo(137,-62,120,42,78,23);c.bezierCurveTo(49,12,73,-30,79,-8);
        c.strokeStyle='#211817';c.lineWidth=8;c.stroke();c.strokeStyle='#b3aa96';c.lineWidth=3;c.stroke();
        c.restore();
      }
      c.restore();
    }
  });
  scars(c,rand,680,1024,512);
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
// materials one soft reflected sky strip and a little diffuse return. Keep
// it in linear light and fade it out at cabinet distance, not a HUD pass.
export function nearby(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    float closeRange=1.-smoothstep(1.,1.8,length(vViewPosition));
    float softKey=clamp(dot(geometryNormal,vec3(-.53,.74,.41))*.73+.34,0.,1.);
    vec3 bounce=vec3(.76,.82,1.)*closeRange;
    #ifdef TORCH_BARREL
      bounce*=.42;
    #endif
    float grazing=pow(1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.),4.);
    vec3 response=mix(material.specularColor,vec3(1.),grazing);
    vec3 reflected=reflect(-geometryViewDir,geometryNormal);
    float strip=pow(max(dot(reflected,vec3(-.43,.38,-.818)),0.),31.);
    reflectedLight.indirectDiffuse+=bounce*diffuseColor.rgb*(.086+.39*softKey);
    reflectedLight.indirectSpecular+=bounce*response*((.146*softKey+.009)*(1.-.76*material.roughness)
      +strip*(1.-material.roughness)*.72);
  `);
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
    float strength=stitch.z*(1.-smoothstep(.6,2.,aa));
    float groove=(1.-smoothstep(.11-aa,.50+aa,abs(edge)))*strength;
    float lip=(1.-smoothstep(.23-aa,1.47+aa,abs(edge)))*strength;
    float thread=threadAt(stitch.x,edge-1.62,aa)*strength;
    #ifdef INDIGO
      vec3 yarn=vec3(.33,.289,.21);
      roughnessFactor=max(.69,roughnessFactor);
    #else
      vec3 yarn=vec3(.46,.298,.167);
      float palm=max(0.,leather.w);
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
      diffuseColor.rgb*=1.04-.49*line-.34*flute-.63*pleat-.17*band*(1.-smoothstep(-1.,1.,yoke));
      diffuseColor.rgb+=vec3(.055,.029,.014)*buff;
      roughnessFactor=clamp(.32+.38*roughnessFactor-.09*buff+.15*pleat,.36,.74);
    #endif
    diffuseColor.rgb*=1.+.22*lip-.87*groove;
    diffuseColor.rgb=mix(diffuseColor.rgb,yarn,thread*.73);
    // Differentiate the unfiltered height, never a previous derivative.
    float relief=-.29*stitch.z*exp(-2.6*abs(edge));
    #ifndef INDIGO
      relief-=.3*band*exp(-2.*abs(yoke))+.32*max(0.,-leather.w)*exp(-26.*flex);
    #endif
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 sx=cross(dy,normal),sy=cross(normal,dx);
    float area=dot(dx,sx);
    vec3 gradient=(dFdx(relief)*sx+dFdy(relief)*sy)*.001;
    normal=normalize(normal-sign(area)*gradient/max(1.e-10,abs(area)));
  `);
}
export function finishes(mats){
  const standard=options=>new T.MeshStandardMaterial({vertexColors:true,...options});
  const mottled=paint(1024,512,steel),wood=paint(1024,512,walnut),paper=paint(512,512,shell);
  const iron={roughness:.57,metalness:.67,normalMap:mats.iron.normalMap,normalScale:new T.Vector2(.21,.21),roughnessMap:mats.iron.roughnessMap};
  const leather=mats.leather.clone(),linen=mats.linen.clone();
  leather.side=linen.side=T.FrontSide;leather.normalScale.setScalar(.54);
  linen.defines.INDIGO=1;
  const palette={
    steel:standard({...iron,map:mottled}),
    lock:standard({...iron,map:paint(1024,512,lock)}),
    walnut:standard({map:wood,color:0xd8c8b8,bumpMap:wood,bumpScale:.00032,roughness:.79,roughnessMap:mats.varnish.roughnessMap}),
    paper:standard({map:paper,roughness:.72,normalMap:mats.paper.normalMap,normalScale:new T.Vector2(.27,.27)}),
    leather,linen,
  };
  for(const mat of Object.values(palette))mat.onBeforeCompile=nearby;
  leather.onBeforeCompile=linen.onBeforeCompile=sewn;
  return palette;
}
