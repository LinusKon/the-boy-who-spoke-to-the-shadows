import {MeshStandardMaterial} from 'three';
import {random,tau} from './mesh.js';

// End grain is measured on a disk. Cut, tilt or stack the billet and the
// growth rings still follow the pith, not the UV scale of sawn boards.
function heartwood(grain) {
  const m=new MeshStandardMaterial({vertexColors:true,roughness:.88});
  m.onBeforeCompile=s=>{
    s.uniforms.paper={value:grain};
    s.vertexShader='varying vec3 section;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float a=6.283185*uv.x;
      section=vec3(vec2(cos(a),sin(a))*(1.-uv.y),1.-uv.y);
    `);
    s.fragmentShader='varying vec3 section;uniform sampler2D paper;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 disk=section.xy;
        float saw=1.6*(texture2D(paper,.81*disk).g-.484);
        float phase=23.*vColor.g;
        vec2 pith=disk+.09*vec2(cos(phase),sin(3.*phase));
        float r=length(pith),a=atan(pith.y,pith.x+.00008);
        float ring=(r+.017*sin(5.*a+r*6.+phase)+.029*saw)*(20.+phase*.53)+.36*sin(18.*r);
        float pores=min(1.,.24/fwidth(ring))*pow4(.5+.5*sin(6.283185*ring));
        // Drying checks open from the bark inwards: one deep, several fine.
        float split=.02*sin(27.*r+a)+.06*sin(7.*r+phase);
        float deep=abs(sin(.5*(a+phase+split)))*r,hair=abs(sin(3.5*a+phase*1.7+split*4.))*r;
        float reach=.52+.3*sin(3.*a+phase*2.);
        float edge=fwidth(r)+.002;
        float gap=(1.-smoothstep(.001,.001+edge,deep-.007*r*r))*smoothstep(.1,.36,r);
        gap=max(gap,.55*(1.-smoothstep(.012,.012+3.5*edge,hair))*smoothstep(reach,reach+.2,r));
        float sap=smoothstep(.58,.8,r+.05*saw);
        float kerf=sin(118.*disk.x+31.*disk.y+3.*sin(4.*disk.y+phase))*(1.-smoothstep(.02,.07,edge*8.));
        diffuseColor.rgb*=(.93+.34*saw-.23*pores+.035*kerf)*mix(vec3(.86,.75,.65),vec3(1.06,1.05,1.01),sap);
        // A year in the rack: grey bloom in patches, damp around the pith.
        float bloom=smoothstep(-.12,.16,saw+.09*sin(5.*disk.x+phase)+.08*sin(6.*disk.y-phase));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.36,.5,.14)))*vec3(1.04,1.,.94),.12+.33*bloom);
        diffuseColor.rgb*=.88-.65*gap;
        float bark=smoothstep(.925,.945,section.z+.05*saw+.008*sin(23.*a));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.088,.069,.051)*(1.+1.6*saw),bark);
      `);
  };
  return m;
}

export function billets(k) {
  k.mats.rings=heartwood(k.mats.oak.roughnessMap);
  const r=random(9681),tones=[0xc8a57c,0xb89670,0x9c8468,0xa0957e,0xceb088,0xac8a6c];
  function log(x,y,width,size) {
    const turns=18,length=r(.89,1.354),shift=r(-.129,.123),tilt=r(-.022,.02);
    const phase=r(0,tau),trim=r(.47,1.58),joints=[];
    // A few logs have a side hewn flat. Opposite ends agree even when
    // the saw entered obliquely, or the rack is approached from behind.
    for(let j=0;j<turns;j++) {
      const a=tau*j/turns+phase,girth=r(.955,1.068);
      const s=girth*Math.sin(a),c=girth*Math.cos(a);
      joints.push([c*width,Math.min(trim,s)*size,.018*s+.012*c]);
    }
    function joint(u,v,f) {
      const [X,Y,Z]=joints[Math.round(u*turns)%turns];
      return [x+X*f+.007*Math.sin(v*5+phase),y+Y*f+tilt*(v-.5),shift+Z*f+(v-.5)*length];
    }
    k.drape(0xf4e5c9,turns,3,(u,v)=>joint(1-u,v,1),'bark',.63,length);
    for(const end of [0,1]){
      k.drape(tones[Math.floor(r(0,tones.length))],turns,2,(u,v)=>{
        const p=joint(end?u:1-u,end,v);
        p[2]+=(2*end-1)*.002*(1-v);
        return p;
      },'rings');
    }
  }
  function row(left,right,y,size) {
    let x=left;
    while(right-x>.078) {
      const w=Math.min(r(.061,.135),(right-x)*.5),h=Math.min(w*r(.84,1.2),size*r(.87,1.15));
      log(x+w,y+r(-.015,.018),w,h);
      x+=1.93*w;
    }
  }
  for(const sign of [-1,1]){
    const start=sign<0?-1.362:.394;
    for(let j=0;j<3;j++)row(start,start+.968,.125+.166*j,.089);
  }
  for(let j=0;j<4;j++)row(-1.363,1.36,.753+.177*j,.107);
  row(-.639,.774,1.431,.084);
  // Bark curls, chips and torn bark strips caught under the cross-cut saw.
  for(const side of [-1,1])for(let i=0;i<22;i++) {
    const x=side*r(.438,1.275),z=r(.686,.842),dx=r(-.031,.049),l=r(.013,.074);
    k.drape(tones[i%6],2,4,(u,v)=>[x+dx*v+.018*u*(1-.78*v),.014+l*(.113+.45*u)*v*v,z+l*v],
      'oak',.023,l);
  }
}
