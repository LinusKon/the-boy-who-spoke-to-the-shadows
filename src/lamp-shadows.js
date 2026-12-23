import {DepthTexture, DoubleSide, LessEqualCompare, LinearFilter, Mesh, PerspectiveCamera,
  RedFormat, Scene, ShaderMaterial, UnsignedShortType, Vector2, Vector3, Vector4, WebGLRenderTarget} from 'three';

// The depth of the nearest fixed object, in every direction from each bulb.
// One capture at load time. Only the furniture, trim and shell of this house
// cast into it; use the existing batches/vertex buffers, not a second model.
const span=10, cols=15, border=1.056;
// Reserve a rectangle in the lower right for the boy. Share the room
// atlas rather than spend a seventeenth sampler on the scan materials.
const across=4,high=5,full=cols-across;
const axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
export function captureBulbs(renderer, scene, sources){
  const rows=Math.max(high,Math.ceil((sources.length*6+across*high)/cols));
  const face=Math.min(208,Math.floor(renderer.capabilities.maxTextureSize/Math.max(cols,rows)));
  const w=cols*face,h=rows*face;
  const depth=new DepthTexture(w,h,UnsignedShortType);
  depth.compareFunction=LessEqualCompare;depth.magFilter=depth.minFilter=LinearFilter;
  const atlas=new WebGLRenderTarget(w,h,{format:RedFormat,depthTexture:depth});
  const material=new ShaderMaterial({
    side:DoubleSide, colorWrite:false,
    vertexShader:`varying vec3 rel;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        rel=p.xyz;gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 rel;
      void main(){gl_FragDepth=length(rel)/${span}.;gl_FragColor=vec4(0.);}`
  });
  const camera=new PerspectiveCamera(Math.atan(border)*360/Math.PI,1,.118,span);
  const point=new Vector3(),casters=new Scene();
  const prior=renderer.getRenderTarget(),clear=renderer.autoClear;
  scene.updateMatrixWorld(true);
  renderer.setRenderTarget(atlas);renderer.clear(false,true,false);renderer.autoClear=false;
  let site;
  for(const [i,lamp] of sources.entries()){
    if(lamp.site!==site){
      site=lamp.site;casters.clear();
      for(const room of scene.children){
        const [house,part]=room.name.split('.');
        if(house!==site||!['0','1','porch','exterior'].includes(part))continue;
        for(const part of room.children){
          if(!part.castShadow||part.material.alphaTest>0)continue;
          const proxy=new Mesh(part.geometry,material);
          proxy.matrixAutoUpdate=false;proxy.matrix.copy(part.matrixWorld);
          casters.add(proxy);
        }
      }
    }
    camera.position.copy(lamp);
    for(let f=0;f<6;f++){
      camera.up.set(0,axes[f][1]?0:1,axes[f][1]?1:0);
      camera.lookAt(point.fromArray(axes[f]).add(camera.position));
      const id=i*6+f,tile=id+across*Math.min(high,Math.floor(id/full));
      atlas.viewport.set(tile%cols*face,Math.floor(tile/cols)*face,face,face);
      renderer.setRenderTarget(atlas);renderer.render(casters,camera);
    }
  }
  atlas.viewport.set(full*face,0,across*face,high*face);
  atlas.scissor.copy(atlas.viewport);atlas.scissorTest=true;
  renderer.autoClear=clear;renderer.setRenderTarget(prior);
  material.dispose();
  return atlas;
}

// Doors move independently of the captured shell. Test the three closest
// opaque leaves for each source as rectangles in their current orientation.
export function doorShadows(space,sources){
  const panels=[],extents=[];
  for(const door of space.doors){
    const {box,parts}=door;
    if(!box.opaque)continue;
    const halfWidth=Math.max(box.x1-box.x0,box.z1-box.z0)*.5/parts.length;
    for(const {moving:hinge,side} of parts){
      panels.push({door,hinge,radius:side*halfWidth,rectangle:new Vector4()});
      extents.push(new Vector2(box.y0,box.y1));
    }
  }
  const influence=sources.map(l=>{
    const near=[];
    for(let i=0;i<panels.length;i++){
      if(l.y<extents[i].x-.4||l.y>extents[i].y+1.)continue;
      const pos=panels[i].hinge.position,dist=Math.hypot(l.x-pos.x,l.z-pos.z);
      if(dist<l.range)near.push({dist,id:i+1});
    }
    near.sort((a,b)=>a.dist-b.dist);
    return new Vector4(1/(l.range*l.range),near[0]?.id||0,near[1]?.id||0,near[2]?.id||0);
  });
  return {
    uniforms:{influence:{value:influence},leaf:{value:panels.map(p=>p.rectangle)},elevation:{value:extents}},
    update(){
      for(const panel of panels){
        const {hinge,radius,rectangle,door}=panel,a=hinge.rotation.y;
        if(door.broken){rectangle.set(0,0,0,0);panel.angle=null;continue;}
        if(panel.angle===a)continue;
        const u=radius*Math.cos(a),v=-radius*Math.sin(a);
        rectangle.set(hinge.position.x+u,hinge.position.z+v,u,v);panel.angle=a;
      }
    },
    glsl:`uniform vec4 influence[${sources.length}],leaf[${panels.length}];
    uniform vec2 elevation[${panels.length}];
    float castByLeaf(int i,vec3 origin,vec3 ray){
      vec4 pane=leaf[i];
      vec2 n=vec2(-pane.w,pane.z);
      float d=dot(ray.xz,n);
      if(abs(d)<.0001)return 1.;
      float t=dot(pane.xy-origin.xz,n)/d;
      if(t<.001||t>.997)return 1.;
      vec3 p=origin+t*ray;
      float edge=length(p.xz-pane.xy)-length(pane.zw);
      edge=max(edge,max(elevation[i].x-p.y,p.y-elevation[i].y));
      float pen=.006+.033*(1.-t);
      return smoothstep(-pen,pen,edge);
    }\n`
  };
}

// Camera right is up × (-ray). Each face extends a few texels past
// the cube seam, so all four PCF taps are on the same projection.
export const lampVisibility=`
uniform highp sampler2DShadow bulbDepth;
uniform vec4 portraitFrame;
float portraitAt(vec4 sun){
  vec2 p=(sun.xy-portraitFrame.xy)*portraitFrame.zw;
  // Leave a guard band so bilinear taps never borrow a neighbouring bulb.
  if(portraitFrame.z==0.||max(abs(p.x),abs(p.y))>=.495)return 1.;
  vec2 size=vec2(textureSize(bulbDepth,0));
  vec2 q=(vec2(${full}.,0.)+(p+.5)*vec2(${across}.,${high}.))*size.x/${cols}.;
  vec2 st=q/size,o=vec2(.53)/size;
  float z=sun.z-.000029;
  return .25*(texture(bulbDepth,vec3(st-o,z))+texture(bulbDepth,vec3(st+o,z))
             +texture(bulbDepth,vec3(st+vec2(-o.x,o.y),z))+texture(bulbDepth,vec3(st+vec2(o.x,-o.y),z)));
}
float castByRoom(int id,vec3 rel,vec3 normal,float dist){
  vec2 pitch=1./vec2(textureSize(bulbDepth,0));
  float stepM=2.*dist*pitch.x*${cols}.;
  vec3 p=rel+normal*(.003+stepM*1.05);
  vec3 a=abs(p);
  int cell=id*6;
  vec2 xy;
  if(a.x>=a.y&&a.x>=a.z){
    cell+=p.x<0.?1:0;
    xy=vec2(p.z*sign(p.x),p.y)/a.x;
  }else if(a.y>=a.z){
    cell+=p.y<0.?3:2;
    xy=vec2(p.x*sign(p.y),p.z)/a.y;
  }else{
    cell+=p.z<0.?5:4;
    xy=vec2(-p.x*sign(p.z),p.y)/a.z;
  }
  cell+=${across}*min(${high},cell/${full});
  vec2 scale=vec2(1.,pitch.y/pitch.x)/${cols}.;
  vec2 st=(vec2(cell%${cols},cell/${cols})+.5+xy*${.5/border})*scale;
  float depth=(length(p)-.005-stepM*.24)/${span}.;
  vec2 o=pitch*.66;
  return .25*(texture(bulbDepth,vec3(st-o,depth))+texture(bulbDepth,vec3(st+o,depth))
             +texture(bulbDepth,vec3(st+vec2(o.x,-o.y),depth))+texture(bulbDepth,vec3(st+vec2(-o.x,o.y),depth)));
}`;
