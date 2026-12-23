import {tracks,beats} from '../imprints.js';

// A transfer *on* the wood rather than a plane above it. No translucent
// overdraw, no printing over the gaps, hardware or the threshold. Restrict
// the second sample to the short strip of boards where somebody walked.
function stain(material,mask,clock,zone){
  const previous=material.onBeforeCompile,variant=material.customProgramCacheKey();
  const {axis,start,pitch,y,first,points}=tracks[zone];
  const wood=axis==='z'?'woodPos':'cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz';
  const literals=points.map(({x,z,deflect,pressure})=>`vec4(${x.toFixed(3)},${z.toFixed(3)},${deflect.toFixed(3)},${pressure.toFixed(3)})`);
  const fence=a=>{
    const values=points.map(p=>p[a]);
    return `w.${a}>${(Math.min(...values)-.18).toFixed(3)}&&w.${a}<${(Math.max(...values)+.18).toFixed(3)}`;
  };
  material.customProgramCacheKey=()=>variant+'/transfer'+zone;
  material.onBeforeCompile=(sh,ren)=>{
    previous.call(material,sh,ren);
    sh.uniforms.trackStamp={value:mask};sh.uniforms.trackClock=clock;
    sh.fragmentShader='uniform sampler2D trackStamp; uniform float trackClock;\n'+sh.fragmentShader.replace('#include <clearcoat_normal_fragment_begin>',`
      {
        vec3 w=${wood};
        if(abs(w.y-${y})<.03&&${fence('x')}&&${fence('z')}&&dot(nonPerturbedNormal,viewMatrix[1].xyz)>.59){
          const vec4 steps[${points.length}]=vec4[${points.length}](${literals.join(',')});
          int i=clamp(int((w.${axis}-${start})/(${pitch})+.5),0,${points.length-1});
          vec4 s=steps[i];vec2 f=normalize(${axis==='z'?'vec2(s.z,-1.)':'vec2(1.,s.z)'});
          float right=mod(float(i),2.);
          vec2 side=vec2(-f.y,f.x)*(2.*right-1.);
          vec2 d=w.xz-s.xy;
          vec2 t=.5+vec2(dot(d,side)/.156,dot(d,f)/.288);
          vec2 uv=clamp(t,.015,.985);uv.x=.5*(uv.x+right);
          vec2 sole=texture2D(trackStamp,uv).rg;
          int j=i-${first};
          float heel=j==0?0.:j==1?${beats[1]}:${beats[2]}+.38*max(0.,float(j-2));
          float age=j<0?16.:trackClock-heel;
          float edge=.46*t.y-.061+.033*(.9-sole.g);
          float down=smoothstep(edge-.056,edge+.056,age);
          float clots=sole.y;
          float coverage=saturate((sole.x-.06)*1.14)*pow(s.w,.51)*down;
          float film=clots*coverage*(1.-.56*smoothstep(4.,47.,age));
          // Thick pools are darker than a thin blood film lit through from
          // the pale grain below. Their edges catch individual sky glints.
          float fresh=1.-smoothstep(1.4,21.,age);
          vec3 dye=mix(.69*diffuseColor.rgb*vec3(1.,.105,.082)+vec3(.175+.118*fresh,.0011,.0018),
                       vec3(.077+.039*fresh,.0013,.0022),clots);
          diffuseColor.rgb=mix(diffuseColor.rgb,dye,coverage);
          // Dry coir absorbs the liquid. Don't smooth or varnish the pile.
          float bead=coverage*(1.-step(${y+.014},w.y));
          roughnessFactor=mix(roughnessFactor,.42-.303*film,bead);
          vec3 wet=mix(normal,nonPerturbedNormal,.93*clots);
          vec3 q1=dFdx(-vViewPosition),q2=dFdy(-vViewPosition);
          vec3 c1=cross(q2,wet),c2=cross(wet,q1);
          float det=dot(q1,c1);
          vec3 slope=(dFdx(film)*c1+dFdy(film)*c2)*(.000234*sign(det)/max(1.e-10,abs(det)));
          normal=normalize(mix(normal,wet-clamp(slope,-.43,.43),bead));
        }
      }
      #include <clearcoat_normal_fragment_begin>`);
  };
}

export function traces(landing,rooms,mask){
  const dock={value:-1},house={value:-1};
  stain(landing,mask,dock,0);
  for(const m of [rooms.deck,rooms.boards,rooms.cane])stain(m,mask,house,1);
  function age(g,id){
    const {at}=g.trace[id];
    return at>=0?g.time-at:g.phase==='sunset'?-1:52;
  }
  return g=>{dock.value=age(g,0);house.value=age(g,1);};
}
