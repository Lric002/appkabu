// 光：建物の明かりは平面の光マップに焼いておき、全素材がそれを読む（壁で光がさえぎられ、しかも軽い）
import * as THREE from 'three';
export const U={tL:{value:null},uLB:{value:new THREE.Vector4()},cR:{value:new THREE.Color()},cG:{value:new THREE.Color()},cB:{value:new THREE.Color()},uAmb:{value:new THREE.Color(.016,.021,.022)},tN:{value:null},uSafe:{value:new THREE.Vector4()}};
export const VERT_DECL='varying vec3 vWP;\n';
export const VERT_BODY=`
 {vec4 wp_=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  wp_=instanceMatrix*wp_;
 #endif
 vWP=(modelMatrix*wp_).xyz;}
`;
export const FRAG_DECL=`
varying vec3 vWP;uniform sampler2D tL;uniform vec4 uLB;uniform vec3 cR,cG,cB,uAmb;uniform vec4 uSafe;
vec4 lm_(vec2 p){return texture2D(tL,(p-uLB.xy)*uLB.zw);}
`;
export const FRAG_LIGHT=`
 {vec3 nW=inverseTransformDirection(normal,viewMatrix),gW=inverseTransformDirection(normalize(vNormal)*faceDirection,viewMatrix);
 vec2 q_=vWP.xz+gW.xz*.32;vec4 l_=lm_(q_),lx=lm_(q_+vec2(.35,0.)),lz=lm_(q_+vec2(0.,.35)),lx2=lm_(q_-vec2(.35,0.)),lz2=lm_(q_-vec2(0.,.35));
 vec3 w_=vec3(dot(cR,vec3(.33)),dot(cG,vec3(.33)),dot(cB,vec3(.33)));
 float g0=dot(l_.rgb,w_)+.002;vec2 gr_=vec2(dot(lx.rgb-lx2.rgb,w_),dot(lz.rgb-lz2.rgb,w_))/g0;
 vec3 d_=normalize(vec3(gr_.x*1.6,.75,gr_.y*1.6));
 vec3 I_=cR*l_.r+cG*l_.g+cB*l_.b;
 if(vWP.x>uSafe.x&&vWP.z>uSafe.y&&vWP.x<uSafe.z&&vWP.z<uSafe.w)I_*=vec3(1.5,1.02,.6);
 float up_=smoothstep(-.2,2.4,vWP.y);
 float sh_=.30+.85*max(dot(nW,d_),0.)+.18*max(-nW.y,0.);
 float ao_=mix(l_.a,1.,smoothstep(.0,1.1,vWP.y)*.8);
 float edge_=smoothstep(-.05,.35,vWP.y+max(gW.y,0.))*mix(1.,smoothstep(2.85,2.35,vWP.y),.45*(1.-abs(gW.y)));
 ao_*=mix(.45,1.,edge_);
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-metalnessFactor*.7)*(I_*sh_*mix(.75,1.15,up_)+uAmb)*ao_;
 vec3 rv_=reflect(-inverseTransformDirection(geometryViewDir,viewMatrix),nW);
 float rf_=1.-material.roughness;
 reflectedLight.indirectSpecular+=I_*ao_*pow(max(dot(rv_,d_),0.),mix(2.,40.,rf_*rf_))*rf_*rf_*(.35+metalnessFactor*diffuseColor.rgb*1.5);
 reflectedLight.directDiffuse*=mix(.6,1.,ao_);}
`;
// 素材に焼いた光を読ませる。extra で敵用の追加処理を足す
export function lit(m,key='env',extra){
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,extra&&extra.uniforms||{});
    s.vertexShader=VERT_DECL+(extra&&extra.vdecl||'')+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+VERT_BODY+(extra&&extra.vbody||''));
    let f=s.fragmentShader;
    f=FRAG_DECL+(extra&&extra.fdecl||'')+f.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+FRAG_LIGHT);
    if(extra&&extra.color)f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+extra.color);
    if(extra&&extra.rough)f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+extra.rough);
    if(extra&&extra.normal)f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+extra.normal);
    s.fragmentShader=f;};
  m.customProgramCacheKey=()=>key;return m;}
