// Three-ply twine on any tube. Its map is a strip across the lower quarter of
// the shop sheet: U runs in radii (112 per repeat), V once round.
export function laid(material,micro){
  material.onBeforeCompile=shader=>{
    shader.uniforms.micro={value:micro};
    shader.fragmentShader='uniform sampler2D micro;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float cord=step(vMapUv.y,.2499),along=vMapUv.x*112.,turn=(vMapUv.y-.005)/.24;
        float lay=turn*3.+along/2.7,spread=fwidth(along)/2.7+3.*min(fwidth(turn),.12);
        float ply=fract(lay)-.5,near=cord*(1.-smoothstep(.3,.95,spread));
        // Fibres run with the ply; each one was drawn from a different bale.
        vec2 strand=vec2(along*.011+ply*.05,ply*.10+floor(lay)*.317);
        float fibre=texture2D(micro,strand).b,lump=texture2D(micro,vec2(along*.0061,turn*.09+.4)).a;
        float round=sqrt(max(0.,1.-3.7*ply*ply));
        diffuseColor.rgb*=mix(1.,(.24+.86*round)*(.62+.74*fibre),near);
        diffuseColor.rgb*=mix(1.,.8+.44*lump,cord);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.94,cord);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),sx=cross(dy,normal),sy=cross(normal,dx);
          vec3 over=sx*dFdx(lay)+sy*dFdy(lay);
          // fract() has no derivative at the seam of the tube; skip it there.
          float whole=step(abs(dFdx(turn))+abs(dFdy(turn)),.4);
          normal=normalize(normal+near*whole*sign(dot(dx,sx))*over/max(1.e-9,length(over))*(1.7*ply+.5*(fibre-.5)));
        }`);
  };
  material.customProgramCacheKey=()=>'analog.laid';
  return material;
}
