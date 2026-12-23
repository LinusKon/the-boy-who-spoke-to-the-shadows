import * as T from 'three';

// Width and height of each tile in metres.
export const tiles={live:[.66,.8125],water:[.715,.8125],wet:[.5625,.826]};

// The photograph carries the furrows, not the distribution of damp or
// epiphytes. Anchor these to position and exposure so they continue across
// the joints of the branches. The silt scan lends its flaking edges.
export function barkSkin(maps,granules,{moss=.6,tide=false}={}) {
  const [map,normalMap]=maps;
  const material=new T.MeshStandardMaterial({map,normalMap,vertexColors:true,roughness:.9});
  material.defines.EPIPHYTE=moss.toFixed(2);
  if(tide)material.defines.BAYOU=1;
  material.onBeforeCompile=shader=>{
    shader.uniforms.granules={value:granules};
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        vNormalMapUv+=fract(instanceMatrix[3].xz*vec2(.713,.419));
      #endif
    `);
    shader.fragmentShader='uniform sampler2D granules;\n'+shader.fragmentShader
      .replace('#include <map_fragment>','')
      .replace('#include <normal_fragment_maps>',`
        vec3 trunk=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 side=inverseTransformDirection(normal,viewMatrix);
        // A slow waver along the periodic chart keeps plates out of file.
        vec2 uv=vNormalMapUv+vec2(.045,.03)*sin(vNormalMapUv.yx*vec2(2.31,6.2831853));
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        // Read each wavering band of the stem from another part of the scan,
        // so that the same knot never returns a hand's width above itself.
        float course=.93*uv.y+.31*sin(6.2831853*uv.x)+.14*sin(12.566371*uv.x+5.*uv.y);
        // Beyond a stone's throw nobody can tell one plate from the next.
        float range=length(vViewPosition);
        float ring=floor(course),seam=range<24.?smoothstep(.74,.97,course-ring):0.;
        vec2 jump=fract(ring*vec2(.618034,.381966)+.17);
        uv+=jump;
        float close=1.-smoothstep(2.,5.,range);
        if(close>0.) {
          // A centimetre of depth between the plates. Stay on the original
          // footprint in both eyes; the mips replace relief in the distance.
          vec3 ray=normalize(vViewPosition)*tbn;
          vec2 slide=.017*close*ray.xy/max(.5,ray.z);
          uv+=(textureGrad(map,uv,dx,dy).a-.7)*slide;
        }
        vec4 ink=textureGrad(map,uv,dx,dy);
        float blend=0.;
        vec2 above=uv;
        if(seam>0.) {
          above=uv-jump+fract((ring+1.)*vec2(.618034,.381966)+.17);
          vec4 other=textureGrad(map,above,dx,dy);
          // The higher plates of either reading win: no soft cross-fade.
          blend=smoothstep(.42,.58,seam+.62*(other.a-ink.a)*(1.-abs(2.*seam-1.)));
          ink=mix(ink,other,blend);
        }
        vec3 grooves=textureGrad(normalMap,blend>.5?above:uv,dx,dy).rgb;
        vec2 place=trunk.xz*vec2(.71,.88)+trunk.y*vec2(.58,-.42);
        // Both fields are soft and isotropic; the mip follows from the range.
        float crust=textureLod(granules,place*.21,log2(1.+.3*range)).b;
        float speck=range<18.?(textureLod(granules,place*1.37,log2(1.+1.6*range)).b-.535)*(1.-smoothstep(11.,18.,range)):0.;
        vec2 fibre=grooves.rg*2.-1.;
        float ridge=ink.a;
        float broad=crust-.54;
        // Moss follows the damp: the tops of limbs, crotches, the shaded foot.
        float top=smoothstep(.12,.78,side.y+broad*1.6+speck*.35);
        float foot=(1.-smoothstep(.1,1.9,trunk.y+broad*4.))*smoothstep(-.2,.75,dot(side,vec3(.62,.1,-.5))+broad*2.);
        float green=EPIPHYTE*max(top,.62*foot)*smoothstep(.1,.42,.62+broad*2.4+speck-.28*ridge);
        float damp=smoothstep(-.056,.12,-broad+.37*speck+.12*(foot+top));
        float islands=broad*.72+.46*speck+.09*(ridge-.5);
        float lichen=smoothstep(.061,.104,islands)*(1.-green);
        float lip=lichen*(1.-smoothstep(.103,.127,islands));
        vec3 bark=ink.rgb*mix(vec3(.87,.875,.843),vec3(.48,.42,.37),damp*.7);
        bark=mix(bark,vec3(.031,.046,.012)*(.42+1.41*ridge+speck*2.1),.94*green);
        bark=mix(bark,vec3(.159,.19,.151)*(.46+.74*ridge+speck+.37*lip),.72*lichen);
        roughnessFactor=mix(.96-.21*ridge-.11*damp,.98,max(green,lichen));
        #ifdef BAYOU
          // Years of high water: a black, slick foot, a rusty band where it
          // dries, then the pale silver of bark that has never been under.
          float flood=trunk.y+.64+broad*.55+speck*.12;
          float soaked=1.-smoothstep(.03,.17,flood);
          float stained=1.-smoothstep(.42,.86,flood+.09*(1.-ridge));
          bark*=mix(vec3(1.06,1.07,1.08),vec3(.56,.47,.4),stained);
          bark*=mix(vec3(1.),vec3(.34,.35,.33),soaked);
          bark=mix(bark,vec3(.03,.036,.012)*(.5+ridge),.5*soaked*smoothstep(-.05,.1,speck+.04));
          roughnessFactor=mix(roughnessFactor,.34+.2*ridge,max(soaked,.35*stained));
        #endif
        diffuseColor.rgb*=bark*(1.+speck*.5);
        float cavity=mix(1.,grooves.b,.86);
        normal=normalize(tbn*vec3(fibre*normalScale*(1.-.5*green),sqrt(max(.2,1.-dot(fibre,fibre)))));
      `)
      .replace('#include <lights_physical_pars_fragment>',`
        #include <lights_physical_pars_fragment>
        #undef RE_Direct
        #define RE_Direct barkLight
        void barkLight(const in IncidentLight light,const in vec3 p,const in vec3 n,const in vec3 v,
                       const in vec3 coat,const in PhysicalMaterial m,inout ReflectedLight result){
          // Few trunks stand in more than one of the lamps at a time.
          if(light.color.r+light.color.g>.0006)RE_Direct_Physical(light,p,n,v,coat,m,result);
        }
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        // The bottom of a furrow sees a sliver of the sky.
        reflectedLight.indirectDiffuse*=.35+1.05*cavity;
        reflectedLight.indirectSpecular*=cavity*cavity;
      `);
  };
  return material;
}
