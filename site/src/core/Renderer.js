import { mat4Identity, mat4Multiply, mat4Perspective, mat4Translation, mat4RotationY, mat4RotationX, mat4RotationZ, mat4Scale, mat4LookAt } from './math.js';

const PLANET_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUv;
uniform mat4 uMvp; uniform mat4 uModel; uniform mat4 uNormalMatrix;
out vec3 vWorld; out vec3 vNormal; out vec3 vLocal; out vec2 vUv;
void main(){ vec4 world=uModel*vec4(aPosition,1.0); vWorld=world.xyz; vNormal=normalize(mat3(uNormalMatrix)*aNormal); vLocal=aPosition; vUv=aUv; gl_Position=uMvp*vec4(aPosition,1.0); }
`;
const PLANET_FS = `#version 300 es
precision highp float;
in vec3 vWorld; in vec3 vNormal; in vec3 vLocal; in vec2 vUv;
uniform vec3 uCamera; uniform float uTime; uniform vec3 uLight; uniform vec3 uLocalLight; uniform float uMarbleAmount;
out vec4 outColor;
float hash(vec3 p){ p=fract(p*0.3183099+vec3(.1,.2,.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ float v=0.0,a=.55; for(int i=0;i<3;i++){v+=noise(p)*a;p*=2.03;a*=.48;} return v; }
float fbm4(vec3 p){ float v=0.0,a=.53; for(int i=0;i<4;i++){v+=noise(p)*a;p*=2.03;a*=.49;} return v; }
float fbm2(vec3 p){ float v=0.0,a=.56; for(int i=0;i<2;i++){v+=noise(p)*a;p*=2.03;a*=.48;} return v; }
void main(){
 vec3 n=normalize(vNormal); vec3 viewDir=normalize(uCamera-vWorld); vec3 lightDir=normalize(uLight); vec3 localLight=normalize(uLocalLight);
 // Spherical, latitude-driven gas-giant bands and the original subtle marble texture
 // remain on the planet throughout exploration, fading only as the About atmosphere begins.
 vec3 base=vec3(.025,.075,.29);
 if(uMarbleAmount>.001){
  vec3 p=normalize(vLocal);
  vec3 warp=vec3(
   fbm3(p*2.1+vec3(1.7,.4,2.2)),
   fbm3(p*2.1+vec3(5.2,1.3,.6)),
   fbm3(p*2.1+vec3(.2,4.1,3.7))
  );
  float broadStorm=fbm4(p*2.35+(warp-.5)*1.25);
  float midStorm=fbm3(p*5.2+vec3(2.4,1.1,3.2)+(warp-.5)*.55);
  float fineStorm=fbm2(p*10.5+vec3(4.0,2.0,1.0));
  float latitude=p.y;
  float bandWarp=(broadStorm-.5)*.22+(midStorm-.5)*.075;
  float stormLatitude=latitude+bandWarp;
  float bandWave=sin(stormLatitude*47.0+(midStorm-.5)*5.2+(fineStorm-.5)*1.8);
  float bandDetail=sin(stormLatitude*91.0+(broadStorm-.5)*7.0);
  float bandSignal=bandWave*.72+bandDetail*.12+(broadStorm-.5)*.52;
  float bandLight=smoothstep(-.05,.82,bandSignal);
  float bandDark=smoothstep(-.82,.12,-bandSignal);
  float brightCloud=smoothstep(.53,.82,midStorm*.62+fineStorm*.38);
  float deepCurrent=smoothstep(.54,.84,1.0-broadStorm*.68-midStorm*.32);
  vec3 midnightBlue=vec3(.012,.035,.15);
  vec3 royalBlue=vec3(.025,.075,.29);
  vec3 sapphire=vec3(.045,.15,.46);
  vec3 cobalt=vec3(.055,.25,.68);
  vec3 electricBlue=vec3(.12,.38,.82);
  vec3 iceBlue=vec3(.34,.58,.91);
  vec3 blueWhite=vec3(.68,.79,.96);
  base=mix(midnightBlue,royalBlue,smoothstep(.18,.76,broadStorm));
  base=mix(base,sapphire,smoothstep(.22,.78,midStorm)*.68);
  base=mix(base,cobalt,bandLight*.40);
  base=mix(base,electricBlue,brightCloud*.34);
  base=mix(base,iceBlue,smoothstep(.58,.88,bandSignal+brightCloud*.28)*.34);
  base=mix(base,blueWhite,smoothstep(.82,.98,bandSignal+fineStorm*.12)*.10);
  base=mix(base,midnightBlue,bandDark*.28);
  base=mix(base,vec3(.018,.055,.22),deepCurrent*.28);
  float eddy=smoothstep(.58,.82,fbm3(p*3.1+vec3(7.2,2.6,4.1)+(warp-.5)*1.8));
  float eddyRim=smoothstep(.56,.78,fbm3(p*4.4+vec3(1.3,6.1,2.8)+(warp-.5)*1.1));
  base=mix(base,vec3(.19,.39,.76),eddy*.22);
  base=mix(base,vec3(.46,.64,.91),eddy*eddyRim*.18);
  float micro=fbm2(p*18.0);
  base*=.985+micro*.03;
  base=mix(vec3(.025,.075,.29),base,.28*uMarbleAmount);
 }
 float ndl=dot(n,lightDir);
 float diffuse=max(ndl,0.0);
 float terminator=smoothstep(-.12,.12,ndl);
 vec3 halfDir=normalize(lightDir+viewDir);
 float spec=pow(max(dot(n,halfDir),0.0),48.0)*.16*diffuse;
 float ringDenominator=abs(localLight.y)<.0001?(localLight.y<0.0?-.0001:.0001):localLight.y;
 float ringT=-vLocal.y/ringDenominator;
 vec3 ringHit=vLocal+localLight*ringT;
 float ringRadius=length(ringHit.xz);
 float ringFootprint=smoothstep(1.155,1.185,ringRadius)*(1.0-smoothstep(1.95,2.00,ringRadius));
 float ringSmudge=fbm3(ringHit*vec3(3.2,1.15,3.2)+vec3(1.4,.2,2.1));
 float ringPattern=.58+.10*sin(ringRadius*34.0)+.16*(ringSmudge-.5);
 float ringShadow=smoothstep(.002,.035,ringT)*ringFootprint*clamp(ringPattern,.12,.88);
 float directShadow=1.0-ringShadow*.68;
 float ambient=.105;
 vec3 lit=base*(ambient+diffuse*.98*directShadow)+vec3(.78,.87,1.0)*spec*directShadow;
 float night=1.0-smoothstep(-.18,.10,ndl);
 lit=mix(lit,base*vec3(.105,.145,.25)+vec3(.003,.008,.025),night*.94);
 float fresnel=pow(1.0-max(dot(n,viewDir),0.0),3.0);
 lit+=vec3(.008,.025,.075)*fresnel*(.35+.65*terminator);
 outColor=vec4(lit,1.0);
}
`;
const ATMOSPHERE_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aPosition; uniform mat4 uMvp; uniform mat4 uModelView; out vec3 vNormal; out vec3 vView;
void main(){vec4 viewPosition=uModelView*vec4(aPosition,1.0);vNormal=normalize(mat3(uModelView)*aPosition);vView=viewPosition.xyz;gl_Position=uMvp*vec4(aPosition,1.0);}
`;
const ATMOSPHERE_FS = `#version 300 es
precision highp float; in vec3 vNormal; in vec3 vView; uniform vec3 uViewLight; out vec4 outColor;
void main(){vec3 n=normalize(vNormal);vec3 v=normalize(-vView);float facing=max(dot(n,v),0.0);float rim=pow(1.0-facing,3.2);float sun=max(dot(n,normalize(uViewLight)),0.0);float sunRim=smoothstep(.015,.78,sun);float alpha=(rim*.17+pow(rim,2.35)*.075)*(.10+.90*sunRim);vec3 c=mix(vec3(.075,.22,.49),vec3(.24,.48,.78),sunRim);outColor=vec4(c,alpha);}
`;
const CLOUD_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aPosition; uniform mat4 uMvp; uniform mat4 uModelView; out vec3 vNormal; out vec3 vView; out vec3 vLocal;
void main(){vec4 viewPosition=uModelView*vec4(aPosition,1.0);vNormal=normalize(mat3(uModelView)*aPosition);vView=viewPosition.xyz;vLocal=aPosition;gl_Position=uMvp*vec4(aPosition,1.0);}
`;
const CLOUD_FS = `#version 300 es
precision highp float; in vec3 vNormal; in vec3 vView; in vec3 vLocal; uniform float uTime; uniform vec3 uLocalLight; out vec4 outColor;
float chash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(chash(i),chash(i+vec3(1,0,0)),f.x),mix(chash(i+vec3(0,1,0)),chash(i+vec3(1,1,0)),f.x),f.y),mix(mix(chash(i+vec3(0,0,1)),chash(i+vec3(1,0,1)),f.x),mix(chash(i+vec3(0,1,1)),chash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cfbm(vec3 p){float v=0.0,a=.54;for(int i=0;i<5;i++){v+=cnoise(p)*a;p=p*2.03+vec3(1.7,2.1,.8);a*=.49;}return v;}
void main(){vec3 n=normalize(vNormal);vec3 viewDir=normalize(-vView);float facing=max(dot(n,viewDir),0.0);vec3 p=normalize(vLocal);vec3 drift=vec3(uTime*.003,0.0,uTime*.0017);float broad=cfbm(p*5.2+drift);float detail=cfbm(p*13.0-drift*1.8);float wisps=cfbm(p*25.0+drift*.7);float density=smoothstep(.415,.675,broad*.76+detail*.24);float layeredWisps=smoothstep(.29,.65,wisps*.20+broad*.80);density*=mix(.88,1.0,layeredWisps);float cloudRelief=smoothstep(.40,.73,detail*.68+broad*.32);float alpha=density*.265;vec3 cloud=mix(vec3(.29,.47,.69),vec3(.70,.80,.94),cloudRelief);float light=.32+.68*max(dot(n,normalize(uLocalLight)),0.0);outColor=vec4(cloud*light,alpha);}
`;
const RING_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aPosition; layout(location=1) in float aRadius;
uniform mat4 uMvp; out float vRadius; out vec3 vLocal;
void main(){vRadius=aRadius;vLocal=aPosition;gl_Position=uMvp*vec4(aPosition,1.0);}
`;
const RING_FS = `#version 300 es
precision highp float;
in float vRadius;
in vec3 vLocal;
uniform float uTime; uniform vec3 uLocalLight;
out vec4 outColor;
float hash(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.0,a=.55;for(int i=0;i<4;i++){v+=noise(p)*a;p=p*2.02+vec3(1.7,2.3,.8);a*=.48;}return v;}
void main(){
 float r=vRadius;
 float edge=smoothstep(.005,.075,r)*(1.0-smoothstep(.92,.995,r));
 // Preserve the original broad, overlapping cloudy bands, sampled on a seamless 3D ring.
 vec2 radialDirection=normalize(vLocal.xz);
 vec3 ringCoordinates=vec3(r*8.0,radialDirection.x*1.35,radialDirection.y*1.35);
 float cloud=fbm(ringCoordinates+vec3(uTime*.002,0.0,0.0));
 float drift=fbm(vec3(r*3.2,radialDirection.x*.55,radialDirection.y*.55)+vec3(2.0,-uTime*.001,0.0));
 float veil=smoothstep(.18,.82,cloud*.66+drift*.34);
 float inner=smoothstep(.015,.16,r)*(1.0-smoothstep(.45,.57,r));
 float outer=smoothstep(.40,.55,r)*(1.0-smoothstep(.92,.99,r));
 float broadBand=max(inner,outer);
 float wisps=smoothstep(.28,.78,fbm(vec3(r*18.0,radialDirection.x*2.1,radialDirection.y*2.1)));
 vec3 pearl=vec3(.65,.74,.89);
 vec3 blue=vec3(.34,.49,.75);
 vec3 lilac=vec3(.57,.53,.78);
 vec3 color=mix(blue,pearl,veil*.72+.18);
 color=mix(color,lilac,smoothstep(.42,.82,drift)*.28);
 color=mix(color,vec3(.76,.82,.92),wisps*.20);
 float alpha=edge*broadBand*(.18+.28*veil+.10*wisps);
 // Analytic hard-body occlusion: the planet blocks the directional sun from
 // ring fragments whose ray toward the light intersects the unit sphere.
 vec3 sunRay=normalize(uLocalLight);
 float along=dot(vLocal,sunRay);
 float discriminant=along*along-(dot(vLocal,vLocal)-1.0);
 float hitT=-along-sqrt(max(discriminant,0.0));
 float planetOcclusion=smoothstep(-.012,.018,discriminant)*step(0.0,hitT);
 alpha*=1.0-planetOcclusion*.86;
 float ringLight=.36+.64*abs(sunRay.y);
 color*=ringLight;
 float ringRadiusSquared=max(dot(vLocal.xz,vLocal.xz),.001);
 float angularPulse=(2.0*vLocal.x*vLocal.z*cos(.7)+(vLocal.x*vLocal.x-vLocal.z*vLocal.z)*sin(.7))/ringRadiusSquared;
 alpha*=.88+.12*angularPulse;
 outColor=vec4(color,alpha);
}
`;
const STAR_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aPosition; layout(location=1) in float aSize; layout(location=2) in float aPhase;
uniform mat4 uViewProjection; uniform float uTime; out float vAlpha;
void main(){vec4 p=uViewProjection*vec4(aPosition,1.0);gl_Position=p;gl_PointSize=aSize*(.98+.02*sin(uTime*.12+aPhase));vAlpha=.88+.06*(.5+.5*sin(uTime*.10+aPhase));}
`;
const STAR_FS = `#version 300 es
precision highp float; in float vAlpha; out vec4 outColor;
void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=(1.0-smoothstep(.12,.5,d))*vAlpha;outColor=vec4(vec3(.68,.82,1.0),a);}
`;

const SHIP_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUv;
uniform mat4 uMvp;
uniform mat4 uModel;
out vec3 vWorld;
out vec3 vNormal;
out vec2 vUv;
void main(){
 vec4 world=uModel*vec4(aPosition,1.0);
 vWorld=world.xyz;
 vNormal=normalize(mat3(uModel)*aNormal);
 vUv=aUv;
 gl_Position=uMvp*vec4(aPosition,1.0);
}
`;
const SHIP_FS = `#version 300 es
precision highp float;
in vec3 vWorld;
in vec3 vNormal;
in vec2 vUv;
uniform vec3 uCamera;
uniform vec3 uLight;
uniform sampler2D uBaseColorMap;
uniform sampler2D uNormalMap;
uniform sampler2D uMetalRoughMap;
uniform vec4 uBaseColorFactor;
uniform float uMetallicFactor;
uniform float uRoughnessFactor;
uniform float uHasBaseColor;
uniform float uHasNormal;
uniform float uHasMetalRough;
out vec4 outColor;
const float PI=3.14159265359;
float distributionGGX(vec3 n,vec3 h,float roughness){
 float a=roughness*roughness,a2=a*a;
 float nh=max(dot(n,h),0.0),nh2=nh*nh;
 float denominator=nh2*(a2-1.0)+1.0;
 return a2/max(PI*denominator*denominator,.0001);
}
float geometrySchlick(float nv,float roughness){
 float r=roughness+1.0,k=(r*r)/8.0;
 return nv/max(nv*(1.0-k)+k,.0001);
}
vec3 fresnelSchlick(float hv,vec3 f0){
 return f0+(1.0-f0)*pow(1.0-hv,5.0);
}
void main(){
 vec4 texel=mix(vec4(1.0),texture(uBaseColorMap,vUv),uHasBaseColor);
 vec4 base=texel*uBaseColorFactor;
 vec3 albedo=base.rgb;
 vec3 n=normalize(vNormal);
 if(uHasNormal>.5){
  vec3 dp1=dFdx(vWorld),dp2=dFdy(vWorld);
  vec2 duv1=dFdx(vUv),duv2=dFdy(vUv);
  vec3 tangent=normalize(dp1*duv2.y-dp2*duv1.y);
  vec3 bitangent=normalize(-dp1*duv2.x+dp2*duv1.x);
  mat3 tbn=mat3(tangent,bitangent,n);
  vec3 mapped=texture(uNormalMap,vUv).xyz*2.0-1.0;
  n=normalize(tbn*mapped);
 }
 vec4 mr=mix(vec4(1.0),texture(uMetalRoughMap,vUv),uHasMetalRough);
 float roughness=clamp(uRoughnessFactor*mr.g,.12,1.0);
 float metallic=clamp(uMetallicFactor*mr.b,0.0,1.0);
 vec3 viewDir=normalize(uCamera-vWorld);
 vec3 lightDir=normalize(uLight);
 vec3 halfDir=normalize(viewDir+lightDir);
 float ndl=max(dot(n,lightDir),0.0);
 float ndv=max(dot(n,viewDir),.001);
 float hdotv=max(dot(halfDir,viewDir),0.0);
 vec3 f0=mix(vec3(.04),albedo,metallic);
 vec3 fresnel=fresnelSchlick(hdotv,f0);
 float distribution=distributionGGX(n,halfDir,roughness);
 float geometry=geometrySchlick(ndv,roughness)*geometrySchlick(max(ndl,.001),roughness);
 vec3 specular=distribution*geometry*fresnel/max(4.0*ndv*max(ndl,.001),.001);
 vec3 diffuse=(1.0-fresnel)*(1.0-metallic)*albedo/PI;
 vec3 direct=(diffuse+specular)*vec3(1.0,.94,.86)*ndl*2.25;
 float rim=pow(1.0-max(dot(n,viewDir),0.0),3.0);
 vec3 ambient=albedo*(.17+.12*rim)+f0*.10;
 vec3 color=ambient+direct;
 outColor=vec4(color,base.a);
}
`;
const THRUSTER_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in float aIntensity;
uniform mat4 uMvp;
out float vIntensity;
out vec3 vLocal;
void main(){vIntensity=aIntensity;vLocal=aPosition;gl_Position=uMvp*vec4(aPosition,1.0);}
`;
const THRUSTER_FS = `#version 300 es
precision highp float;
in float vIntensity;
in vec3 vLocal;
uniform float uTime;
out vec4 outColor;
void main(){
 float pulse=.91+.09*sin(uTime*5.2+vLocal.z*2.1);
 float core=smoothstep(.10,.82,vIntensity);
 vec3 orange=mix(vec3(.95,.12,.012),vec3(1.0,.72,.34),core);
 float alpha=vIntensity*pulse*.76;
 outColor=vec4(orange*(1.1+core*.9)*pulse,alpha);
}
`;
function thrusterData(){
 const vertices=[],indices=[];
 const rings=[[-5.28,.19,1.0],[-5.62,.25,.92],[-6.35,.22,.66],[-7.25,.13,.30],[-8.05,.018,0.0]];
 const segments=20;
 for(const x of [-.98,.98]){
  const base=vertices.length/4;
  for(const [z,radius,intensity] of rings){
   for(let i=0;i<=segments;i++){
    const a=i/segments*Math.PI*2;
    vertices.push(x+Math.cos(a)*radius,1.62+Math.sin(a)*radius,z,intensity);
   }
  }
  for(let row=0;row<rings.length-1;row++){
   for(let i=0;i<segments;i++){
    const a=base+row*(segments+1)+i,b=a+segments+1;
    indices.push(a,b,a+1,a+1,b,b+1);
   }
  }
 }
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}

function shipData(){
 const v=[],idx=[];
 const tri=(a,b,c)=>{
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  const z=Math.hypot(...n)||1;n=n.map(x=>x/z);
  for(const p of [a,b,c]){v.push(...p,...n,0,0);idx.push(idx.length);}
 };
 const q=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
 const prism=(points,topY,bottomY)=>{
  const top=points.map(p=>[p[0],typeof topY==="function"?topY(p):topY,p[1]]);
  const bottom=points.map(p=>[p[0],typeof bottomY==="function"?bottomY(p):bottomY,p[1]]);
  let cx=0,cz=0;for(const p of points){cx+=p[0];cz+=p[1];}
  const centerX=cx/points.length,centerZ=cz/points.length;
  const center=[centerX,(typeof topY==="function"?topY([centerX,centerZ]):topY)+.008,centerZ];
  const bottomCenter=[centerX,(typeof bottomY==="function"?bottomY([centerX,centerZ]):bottomY)-.008,centerZ];
  for(let i=0;i<points.length;i++){
   const j=(i+1)%points.length;
   // Triangulate both caps explicitly; keep the side wall as a closed quad.
   tri(center,top[i],top[j]);
   tri(bottomCenter,bottom[j],bottom[i]);
   q(top[i],bottom[i],bottom[j],top[j]);
  }
 };
 // Deep, faceted central fuselage: a narrow spear nose, raised shoulders,
 // a broad armored mid-body and a substantial tapered engine section.
 const sections=[
  {z:1.92,w:.035,top:.16,bottom:-.13},
  {z:1.30,w:.34,top:.43,bottom:-.34},
  {z:.48,w:.62,top:.59,bottom:-.52},
  {z:-.48,w:.58,top:.53,bottom:-.56},
  {z:-1.18,w:.43,top:.39,bottom:-.48},
  {z:-1.62,w:.30,top:.25,bottom:-.34}
 ];
 for(let i=0;i<sections.length-1;i++){
  const a=sections[i],b=sections[i+1];
  const al=[-a.w,a.top,a.z],ac=[0,a.top+.12,a.z],ar=[a.w,a.top,a.z];
  const bl=[-b.w,b.top,b.z],bc=[0,b.top+.12,b.z],br=[b.w,b.top,b.z];
  const abl=[-a.w,a.bottom,a.z],abr=[a.w,a.bottom,a.z],bbl=[-b.w,b.bottom,b.z],bbr=[b.w,b.bottom,b.z];
  q(al,ac,bc,bl);q(ac,ar,br,bc);
  q(al,abl,bbl,bl);q(ar,br,bbr,abr);
  q(abl,abr,bbr,bbl);
 }
 // Raised dorsal spine and layered armored deck, giving the top silhouette
 // a clear central ridge rather than a single flat polygon.
 prism([[-.30,1.30],[.30,1.30],[.48,.46],[.39,-.92],[-.39,-.92],[-.48,.46]],p=>.61+Math.max(0,1.0-Math.abs(p[1])*.35)*.045,-.02);
 prism([[-.20,1.52],[.20,1.52],[.30,.62],[-.30,.62]],p=>.66,-.005);
 // Dark, raised cockpit glazing on the upper forward deck.
 prism([[-.20,1.18],[.20,1.18],[.16,.78],[-.16,.78]],.715,.665);
 // Thick swept delta wings with visibly beveled edges and a real underside.
 for(const side of [-1,1]){
  const wing=[
   [side*.43,.56],[side*1.18,.34],[side*2.34,-.58],
   [side*2.12,-1.30],[side*1.38,-1.58],[side*.48,-1.05]
  ];
  prism(wing,p=>.24+Math.max(0,1-Math.abs(p[0])*.20)*.055,-.035);
  // Raised shoulder fairing merges the wing into the fuselage.
  prism([[side*.43,.46],[side*.92,.28],[side*1.34,-.66],[side*.88,-1.12],[side*.48,-.78]],.38,-.16);
  // Two stepped top armour plates on each wing.
  prism([[side*.96,.05],[side*1.22,-.04],[side*1.86,-.72],[side*1.62,-.91]],.315,.235);
  prism([[side*1.20,-.94],[side*1.42,-1.02],[side*1.78,-1.30],[side*1.52,-1.36]],.205,.11);
  // Vertical rear stabilizer fins, silhouetted above the wing plane.
  const finA=[side*.48,.30,-.72],finB=[side*.82,.30,-.82],finC=[side*1.02,.92,-1.47],finD=[side*.78,.84,-1.18];
  q(finA,finB,finC,finD);
  q([finA[0],-.08,finA[2]],[finD[0],-.08,finD[2]],[finC[0],-.08,finC[2]],[finB[0],-.08,finB[2]]);
  q(finA,[finA[0],-.08,finA[2]],[finB[0],-.08,finB[2]],finB);
  q(finB,[finB[0],-.08,finB[2]],[finC[0],-.08,finC[2]],finC);
  q(finC,[finC[0],-.08,finC[2]],[finD[0],-.08,finD[2]],finD);
  q(finD,[finD[0],-.08,finD[2]],[finA[0],-.08,finA[2]],finA);
 }
 // Cylindrical engine nacelles, mounted beneath the wing shoulders.
 const cylinder=(x,y,z,rad,len)=>{
  for(let k=0;k<20;k++){
   const a=k/20*Math.PI*2,b=(k+1)/20*Math.PI*2;
   const p1=[x+Math.cos(a)*rad,y+Math.sin(a)*rad,z+len/2],p2=[x+Math.cos(b)*rad,y+Math.sin(b)*rad,z+len/2];
   const p3=[x+Math.cos(b)*rad,y+Math.sin(b)*rad,z-len/2],p4=[x+Math.cos(a)*rad,y+Math.sin(a)*rad,z-len/2];
   q(p1,p2,p3,p4);tri([x,y,z-len/2],p3,p4);tri([x,y,z+len/2],p1,p2);
  }
 };
 for(const side of [-1,1]){
  cylinder(side*.91,-.12,-1.03,.31,1.02);
  cylinder(side*.91,-.12,-1.58,.335,.16);
  cylinder(side*.91,-.12,-.49,.29,.15);
  // Outer side pods add width and mechanical depth to the silhouette.
  prism([[side*1.48,.12],[side*1.76,-.10],[side*1.82,-.90],[side*1.56,-1.12]],.16,-.30);
  // Small upper surface vents and orange service markings.
  prism([[side*1.08,.12],[side*1.22,.02],[side*1.54,-.38],[side*1.39,-.47]],.335,.29);
  prism([[side*1.60,-.55],[side*1.72,-.62],[side*1.86,-.82],[side*1.73,-.89]],.245,.205);
 }
 // Rear spine housing, dorsal armour blocks and forward sensor ridges.
 prism([[-.42,-.96],[.42,-.96],[.36,-1.50],[-.36,-1.50]],.49,-.40);
 prism([[-.24,-1.36],[.24,-1.36],[.19,-1.67],[-.19,-1.67]],.54,-.34);
 prism([[-.34,1.30],[.34,1.30],[.23,1.63],[-.23,1.63]],.49,.22);
 // Recessed nozzle collars and twin tapered plasma exhausts.
 for(const side of [-1,1]){
  const cx=side*.91,cy=-.12;
  const rings=[[-1.60,.245],[-1.92,.285],[-2.62,.235],[-3.40,.13],[-4.18,.012]];
  for(let r=0;r<rings.length-1;r++){
   const [z0,rad0]=rings[r],[z1,rad1]=rings[r+1];
   for(let k=0;k<16;k++){
    const a=k/16*Math.PI*2,b=(k+1)/16*Math.PI*2;
    const p0=[cx+Math.cos(a)*rad0,cy+Math.sin(a)*rad0,z0],p1=[cx+Math.cos(b)*rad0,cy+Math.sin(b)*rad0,z0];
    const p2=[cx+Math.cos(b)*rad1,cy+Math.sin(b)*rad1,z1],p3=[cx+Math.cos(a)*rad1,cy+Math.sin(a)*rad1,z1];
    q(p0,p1,p2,p3);
   }
  }
 }
 return {vertices:new Float32Array(v),indices:new Uint16Array(idx)};
}

const BACKGROUND_VS = `#version 300 es
precision highp float; const vec2 P[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.)); out vec2 vUv; void main(){vec2 p=P[gl_VertexID];vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}
`;
const BACKGROUND_FS = `#version 300 es
precision highp float; in vec2 vUv; uniform vec2 uResolution; uniform float uTime; uniform float uAtmosphere; uniform vec2 uPointer; uniform vec2 uClick; uniform float uClickAge; out vec4 outColor;
float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float valueNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float value=0.0,amplitude=.54;for(int i=0;i<4;i++){value+=valueNoise(p)*amplitude;p=p*2.02+vec2(17.1,9.2);amplitude*=.47;}return value;}
void main(){
 vec2 uv=vUv;float aspect=uResolution.x/uResolution.y;
 vec2 p=(uv-.5)*vec2(aspect,1.0);
 vec2 center=p-vec2(.28,.05);
 float neb=exp(-dot(center*vec2(1.2,2.4),center*vec2(1.2,2.4))*5.0);
 vec2 hazePoint=p+vec2(.38,.22);
 float haze=exp(-dot(hazePoint*vec2(1.0,2.0),hazePoint*vec2(1.0,2.0))*8.0);
 vec3 spaceColor=vec3(.006,.014,.032)+neb*vec3(.018,.045,.10)+haze*vec3(.035,.018,.065);
 float vignette=smoothstep(1.1,.12,length(p));spaceColor*=.55+.45*vignette;
 if(uAtmosphere<.001){outColor=vec4(spaceColor,1.0);return;}
 float time=uTime;
 vec2 pointerPos=vec2(uPointer.x*aspect*.5,-uPointer.y*.5);
 vec2 pointerDelta=p-pointerPos;
 float pointerInfluence=exp(-dot(pointerDelta*vec2(.9,1.15),pointerDelta*vec2(.9,1.15))*8.0);
 vec2 pointerFlow=vec2(-pointerDelta.y,pointerDelta.x)*pointerInfluence*(.16+.06*sin(time*.55));
 vec2 clickPos=vec2(uClick.x*aspect*.5,-uClick.y*.5);
 vec2 clickDelta=p-clickPos;float clickDistance=length(clickDelta);
 float pulseAge=max(0.0,uClickAge);
 float pulse=exp(-pow((clickDistance-pulseAge*.78)*8.0,2.0))*exp(-pulseAge*1.65)*step(0.0,1.25-pulseAge);
 vec2 clickPush=normalize(clickDelta+vec2(.0001))*pulse*.34;
 vec2 drift=vec2(time*.010,-time*.038);
 // Slowly advected domain warping makes broad billows, while higher octaves
 // break their edges into vapor-like wisps instead of smooth jelly lobes.
 vec2 warpA=vec2(valueNoise(p*2.0+drift+vec2(2.4,7.1)),valueNoise(p*2.0-drift+vec2(8.2,1.6)));
 vec2 warpB=vec2(valueNoise(p*3.1-drift*1.35+vec2(5.1,3.8)),valueNoise(p*3.1+drift*1.2+vec2(1.3,9.4)));
 vec2 curl=vec2(warpA.y-warpB.x,warpB.y-warpA.x);
 vec2 flow=p*2.55+drift+curl*.92+pointerFlow-clickPush;
 float mass=fbm(flow);
 float billow=fbm(flow*1.92+vec2(-time*.012,time*.021));
 float fine=fbm(flow*4.15+vec2(time*.018,-time*.032));
 float cloudBody=mass*.62+billow*.38;
 float density=smoothstep(.35,.62,cloudBody)*1.12;
 float wisps=smoothstep(.43,.69,fine*.58+billow*.42);
 float vapor=wisps*(1.0-smoothstep(.66,.88,cloudBody))*.32;
 density=clamp(density+vapor,0.0,1.0);
 float centerRadius=length(p/vec2(max(.01,aspect*.5),.58));
 // A readable central corridor, with a soft fringe rather than a hard empty hole.
 float edgeCloud=smoothstep(.11,.60,centerRadius);
 density*=edgeCloud;wisps*=edgeCloud;
 float silverLining=smoothstep(.47,.72,cloudBody+fine*.10)*edgeCloud;
 vec3 deep=vec3(.009,.025,.067);
 vec3 ocean=vec3(.025,.095,.23);
 vec3 blue=vec3(.075,.23,.46);
 vec3 ice=vec3(.34,.53,.77);
 vec3 mist=vec3(.66,.78,.92);
 vec3 fog=mix(deep,ocean,density*.94);
 fog=mix(fog,blue,wisps*.38);
 fog=mix(fog,ice,silverLining*.52);
 fog=mix(fog,mist,smoothstep(.68,.88,cloudBody+fine*.13)*.28);
 float verticalGlow=exp(-pow((uv.y-.57)*2.1,2.0));
 fog+=vec3(.025,.055,.10)*verticalGlow*(.18+density*.22);
 float alpha=uAtmosphere*(.018*edgeCloud+density*.91);
 outColor=vec4(fog,alpha);
}
`;

function compile(gl, type, source) {
  const shader=gl.createShader(type); gl.shaderSource(shader,source); gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw new Error(`Shader compile failed: ${message}`);} return shader;
}
function program(gl, vs, fs) {
  let vertex=null,fragment=null,linked=null;
  try {
    vertex=compile(gl,gl.VERTEX_SHADER,vs);fragment=compile(gl,gl.FRAGMENT_SHADER,fs);linked=gl.createProgram();
    gl.attachShader(linked,vertex);gl.attachShader(linked,fragment);gl.linkProgram(linked);
    if(!gl.getProgramParameter(linked,gl.LINK_STATUS))throw new Error(`Program link failed: ${gl.getProgramInfoLog(linked)}`);
    return linked;
  } catch(error) {
    if(linked)gl.deleteProgram(linked);
    throw error;
  } finally {
    if(vertex)gl.deleteShader(vertex);if(fragment)gl.deleteShader(fragment);
  }
}
function uniform(gl,p,name){return gl.getUniformLocation(p,name);}
function sphereData(lat=88,lon=128){
  const vertices=[],indices=[];
  for(let y=0;y<=lat;y++){const v=y/lat,phi=v*Math.PI;for(let x=0;x<=lon;x++){const u=x/lon,theta=u*Math.PI*2;const nx=-Math.cos(theta)*Math.sin(phi),ny=Math.cos(phi),nz=Math.sin(theta)*Math.sin(phi);vertices.push(nx,ny,nz,nx,ny,nz,u,v);}}
  for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const a=y*(lon+1)+x,b=a+lon+1;indices.push(a,b,a+1,b,b+1,a+1);}
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
function ringData(angularSegments=384, radialSegments=160){
  const vertices=[], indices=[];
  const innerRadius=1.14, outerRadius=2.04;
  for(let radial=0;radial<=radialSegments;radial++){
    const t=radial/radialSegments;
    const radius=innerRadius+(outerRadius-innerRadius)*t;
    for(let angular=0;angular<=angularSegments;angular++){
      const a=angular/angularSegments*Math.PI*2;
      vertices.push(Math.cos(a)*radius,0,Math.sin(a)*radius,t);
    }
  }
  const row=angularSegments+1;
  for(let radial=0;radial<radialSegments;radial++){
    for(let angular=0;angular<angularSegments;angular++){
      const a=radial*row+angular,b=a+row,c=a+1,d=b+1;
      indices.push(a,b,c,c,b,d);
    }
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
function starData(count=3200){const data=new Float32Array(count*5);let seed=98431;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<count;i++){const z=rand()*2-1;const angle=rand()*Math.PI*2;const planar=Math.sqrt(1-z*z);const radius=76+rand()*34;data[i*5]=Math.cos(angle)*planar*radius;data[i*5+1]=z*radius;data[i*5+2]=Math.sin(angle)*planar*radius;data[i*5+3]=.8+rand()*1.7;data[i*5+4]=rand()*Math.PI*2;}return data;}

export class Renderer {
  constructor(canvas){
    this.canvas=canvas;this.gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'});
    if(!this.gl)throw new Error('WebGL 2 is unavailable.');
    this.width=1;this.height=1;this.pixelRatio=1;this.resources=[];this.frame=0;
    this.view=mat4Identity();this.projection=mat4Identity();this.viewProjection=mat4Identity();this.model=mat4Identity();this.mvp=mat4Identity();
    this.rotationX=mat4Identity();this.rotationY=mat4Identity();this.rotationZ=mat4Identity();this.translation=mat4Identity();this.sceneScale=mat4Identity();
    this.atmosphereScale=mat4Identity();this.atmosphereModel=mat4Identity();this.atmosphereMvp=mat4Identity();this.atmosphereView=mat4Identity();
    this.camera=[0,0,8.2];this.cameraDistance=8.2;this.target=[0,0,0];this.up=[0,1,0];this.worldLight=[-.72,.42,.55];this.localLight=new Float32Array(3);this.viewLight=new Float32Array(3);
    try { this.init(); } catch(error) { this.dispose(); throw error; }
  }
  track(resource,type){this.resources.push([resource,type]);return resource;}
  init(){
    const gl=this.gl;
    this.backgroundProgram=this.track(program(gl,BACKGROUND_VS,BACKGROUND_FS),'program');
    this.planetProgram=this.track(program(gl,PLANET_VS,PLANET_FS),'program');
    this.atmosphereProgram=this.track(program(gl,ATMOSPHERE_VS,ATMOSPHERE_FS),'program');
    this.ringProgram=this.track(program(gl,RING_VS,RING_FS),'program');
    this.cloudProgram=this.track(program(gl,CLOUD_VS,CLOUD_FS),'program');
    this.starProgram=this.track(program(gl,STAR_VS,STAR_FS),'program');
    this.shipProgram=this.track(program(gl,SHIP_VS,SHIP_FS),'program');
    this.thrusterProgram=this.track(program(gl,THRUSTER_VS,THRUSTER_FS),'program');
    this.backgroundVao=this.track(gl.createVertexArray(),'vao');
    this.planet=this.createIndexedMesh(sphereData(),8);
    this.atmosphere=this.createIndexedMesh(sphereData(72,112),8);
    this.cloudShell=this.createIndexedMesh(sphereData(88,128),8);
    this.ring=this.createIndexedMesh(ringData(),4);
    this.stars=this.createStars(starData());
    this.ship=this.createIndexedMesh(shipData(),8);
    this.shipThrusters=this.createIndexedMesh(thrusterData(),4);
    this.shipMaterial=null;
    this.shipCenter=mat4Identity();mat4Translation(this.shipCenter,0,-1.6877,0);
    this.locations={
      bg:{resolution:uniform(gl,this.backgroundProgram,'uResolution'),time:uniform(gl,this.backgroundProgram,'uTime'),atmosphere:uniform(gl,this.backgroundProgram,'uAtmosphere'),pointer:uniform(gl,this.backgroundProgram,'uPointer'),click:uniform(gl,this.backgroundProgram,'uClick'),clickAge:uniform(gl,this.backgroundProgram,'uClickAge')},
      planet:{mvp:uniform(gl,this.planetProgram,'uMvp'),model:uniform(gl,this.planetProgram,'uModel'),normal:uniform(gl,this.planetProgram,'uNormalMatrix'),camera:uniform(gl,this.planetProgram,'uCamera'),time:uniform(gl,this.planetProgram,'uTime'),light:uniform(gl,this.planetProgram,'uLight'),localLight:uniform(gl,this.planetProgram,'uLocalLight'),marbleAmount:uniform(gl,this.planetProgram,'uMarbleAmount')},
      atmosphere:{mvp:uniform(gl,this.atmosphereProgram,'uMvp'),modelView:uniform(gl,this.atmosphereProgram,'uModelView'),viewLight:uniform(gl,this.atmosphereProgram,'uViewLight')},
      ring:{mvp:uniform(gl,this.ringProgram,'uMvp'),time:uniform(gl,this.ringProgram,'uTime'),localLight:uniform(gl,this.ringProgram,'uLocalLight')},
      cloud:{mvp:uniform(gl,this.cloudProgram,'uMvp'),modelView:uniform(gl,this.cloudProgram,'uModelView'),time:uniform(gl,this.cloudProgram,'uTime'),localLight:uniform(gl,this.cloudProgram,'uLocalLight')},
      star:{vp:uniform(gl,this.starProgram,'uViewProjection'),time:uniform(gl,this.starProgram,'uTime')},
      ship:{mvp:uniform(gl,this.shipProgram,'uMvp'),model:uniform(gl,this.shipProgram,'uModel'),camera:uniform(gl,this.shipProgram,'uCamera'),light:uniform(gl,this.shipProgram,'uLight'),baseColorMap:uniform(gl,this.shipProgram,'uBaseColorMap'),normalMap:uniform(gl,this.shipProgram,'uNormalMap'),metalRoughMap:uniform(gl,this.shipProgram,'uMetalRoughMap'),baseColorFactor:uniform(gl,this.shipProgram,'uBaseColorFactor'),metallicFactor:uniform(gl,this.shipProgram,'uMetallicFactor'),roughnessFactor:uniform(gl,this.shipProgram,'uRoughnessFactor'),hasBaseColor:uniform(gl,this.shipProgram,'uHasBaseColor'),hasNormal:uniform(gl,this.shipProgram,'uHasNormal'),hasMetalRough:uniform(gl,this.shipProgram,'uHasMetalRough')},thruster:{mvp:uniform(gl,this.thrusterProgram,'uMvp'),time:uniform(gl,this.thrusterProgram,'uTime')}
    };
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    if(this.canvas.ownerDocument&&typeof fetch==='function'&&typeof createImageBitmap==='function'){this.shipLoadPromise=this.loadShipModel();this.shipLoadPromise.catch(error=>console.warn('[Portfolio Engine] GLB ship load failed; keeping procedural fallback.',error));}
  }
  async loadShipModel(){
    const response=await fetch(new URL('../../assets/spaceship.glb',import.meta.url));
    if(!response.ok)throw new Error(`Ship model request failed: ${response.status}`);
    const buffer=await response.arrayBuffer();
    if(this.disposed)return;
    const header=new DataView(buffer);
    if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2)throw new Error('Unsupported GLB file.');
    const jsonLength=header.getUint32(12,true),jsonType=header.getUint32(16,true);
    if(jsonType!==0x4e4f534a)throw new Error('GLB JSON chunk is missing.');
    const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLength)));
    const binaryHeader=20+jsonLength;
    const binaryLength=header.getUint32(binaryHeader,true),binaryType=header.getUint32(binaryHeader+4,true);
    if(binaryType!==0x004e4942)throw new Error('GLB binary chunk is missing.');
    const binary=buffer.slice(binaryHeader+8,binaryHeader+8+binaryLength);
    const mesh=this.createGlbMesh(gltf,binary);
    const material=gltf.materials?.[gltf.meshes?.[0]?.primitives?.[0]?.material]||{};
    const pbr=material.pbrMetallicRoughness||{};
    const [baseColorTexture,normalTexture,metalRoughTexture]=await Promise.all([
      this.createGlbTexture(gltf,binary,pbr.baseColorTexture?.index,true),
      this.createGlbTexture(gltf,binary,material.normalTexture?.index,false),
      this.createGlbTexture(gltf,binary,pbr.metallicRoughnessTexture?.index,false)
    ]);
    if(!this.disposed){
      this.ship=mesh;
      this.shipMaterial={
        baseColorTexture,normalTexture,metalRoughTexture,
        baseColorFactor:pbr.baseColorFactor||[1,1,1,1],
        metallicFactor:pbr.metallicFactor??1,
        roughnessFactor:pbr.roughnessFactor??1
      };
      this.shipLoaded=true;
    }
  }
  createGlbMesh(gltf,binary){
    const gl=this.gl,primitive=gltf.meshes?.[0]?.primitives?.[0];
    if(!primitive)throw new Error('GLB does not contain a mesh primitive.');
    const vao=this.track(gl.createVertexArray(),'vao');
    gl.bindVertexArray(vao);
    const buffers=new Map();
    const attributes=[['POSITION',0,3],['NORMAL',1,3],['TEXCOORD_0',2,2]];
    for(const [name,location,size] of attributes){
      const accessor=gltf.accessors[primitive.attributes[name]];
      if(!accessor)throw new Error(`GLB attribute ${name} is missing.`);
      const view=gltf.bufferViews[accessor.bufferView];
      let bufferObject=buffers.get(accessor.bufferView);
      if(!bufferObject){
        bufferObject=this.track(gl.createBuffer(),'buffer');
        buffers.set(accessor.bufferView,bufferObject);
        gl.bindBuffer(gl.ARRAY_BUFFER,bufferObject);
        gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(binary,view.byteOffset||0,view.byteLength),gl.STATIC_DRAW);
      }else gl.bindBuffer(gl.ARRAY_BUFFER,bufferObject);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,size,gl.FLOAT,false,view.byteStride||size*12,accessor.byteOffset||0);
    }
    const indexAccessor=gltf.accessors[primitive.indices],indexView=gltf.bufferViews[indexAccessor.bufferView];
    const indexBuffer=this.track(gl.createBuffer(),'buffer');
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(binary,indexView.byteOffset||0,indexView.byteLength),gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const indexType=indexAccessor.componentType===5125?gl.UNSIGNED_INT:indexAccessor.componentType===5123?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE;
    return {vao,count:indexAccessor.count,indexType};
  }
  async createGlbTexture(gltf,binary,textureIndex,srgb){
    if(textureIndex===undefined||textureIndex===null)return null;
    const gl=this.gl,textureInfo=gltf.textures?.[textureIndex],image=gltf.images?.[textureInfo?.source];
    if(image?.bufferView===undefined||typeof createImageBitmap!=='function')return null;
    const view=gltf.bufferViews[image.bufferView];
    const bytes=binary.slice(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);
    let bitmap=await createImageBitmap(new Blob([bytes],{type:image.mimeType||'image/jpeg'}));
    if(this.disposed){bitmap.close();return null;}
    const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE)||4096;
    if(bitmap.width>maxSize||bitmap.height>maxSize){
      const resized=await createImageBitmap(bitmap,{resizeWidth:Math.min(bitmap.width,maxSize),resizeHeight:Math.min(bitmap.height,maxSize),resizeQuality:'high'});
      bitmap.close();bitmap=resized;
    }
    if(this.disposed){bitmap.close();return null;}
    const texture=this.track(gl.createTexture(),'texture');
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.generateMipmap(gl.TEXTURE_2D);
    const sampler=gltf.samplers?.[textureInfo.sampler]||{};
    const wrap=value=>value===33071?gl.CLAMP_TO_EDGE:value===33648?gl.MIRRORED_REPEAT:gl.REPEAT;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap(sampler.wrapS));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap(sampler.wrapT));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.bindTexture(gl.TEXTURE_2D,null);
    bitmap.close();
    return texture;
  }
  createIndexedMesh(data,components){const gl=this.gl,vao=this.track(gl.createVertexArray(),'vao'),vbo=this.track(gl.createBuffer(),'buffer'),ibo=this.track(gl.createBuffer(),'buffer');const stride=components*4;gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);if(components===8){gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,stride,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,stride,24);}else{gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,stride,12);}gl.bindVertexArray(null);return {vao,count:data.indices.length,indexType:gl.UNSIGNED_SHORT};}
  createStars(data){const gl=this.gl,vao=this.track(gl.createVertexArray(),'vao'),vbo=this.track(gl.createBuffer(),'buffer');gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,20,16);gl.bindVertexArray(null);return {vao,count:data.length/5};}
  resize(width,height){this.width=Math.max(1,width);this.height=Math.max(1,height);this.pixelRatio=Math.min(window.devicePixelRatio||1,this.width<700?1.25:1.6);const w=Math.round(this.width*this.pixelRatio),h=Math.round(this.height*this.pixelRatio);if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}this.gl.viewport(0,0,w,h);mat4Perspective(this.projection,Math.PI/4.2,w/h,.1,240);this.updateCameraDistance();}
  updateCameraDistance(){
    const aspect=this.width/this.height;
    const halfFov=Math.PI/4.2*.5;
    const limitingAxis=Math.min(1,aspect);
    // Fit the complete outer ring radius with a calm margin on portrait and landscape screens.
    this.cameraDistance=(2.04*1.30)/(Math.tan(halfFov)*Math.max(.35,limitingAxis));
  }
  setCamera(pointerX=0,pointerY=0,distance=this.cameraDistance,targetX=0,cameraY=0){this.target[0]=targetX;this.camera[0]=targetX+pointerX*.12;this.camera[1]=cameraY-pointerY*.08;this.camera[2]=distance;mat4LookAt(this.view,this.camera,this.target,this.up);mat4Multiply(this.viewProjection,this.projection,this.view);}
  isPlanetHit(clientX,clientY){
    const rect=this.canvas.getBoundingClientRect();
    const centerX=rect.left+rect.width*.5;
    const focal=this.height/(2*Math.tan(Math.PI/4.2*.5));
    const radius=focal/this.cameraDistance*1.04;
    const centerY=rect.top+rect.height*.5-focal*.12/this.cameraDistance;
    const dx=clientX-centerX,dy=clientY-centerY;
    return dx*dx+dy*dy<=radius*radius;
  }
  getPlanetCenter(){
    const focal=this.height/(2*Math.tan(Math.PI/4.2*.5));
    return {x:this.width*.5,y:this.height*.5-focal*.12/this.cameraDistance};
  }
  getPlanetTopAnchor(){
    // The top silhouette of a sphere is fixed in screen space even while its
    // surface rotates. Project that geometric point instead of following a
    // texture feature, so the callout never drifts when the user drags/spins.
    this.setCamera(0,0);
    const m=this.viewProjection;
    const clipX=m[12]+m[4];
    const clipY=m[13]+m[5]+m[13]*.12;
    const clipW=m[15]+m[7]+m[15]*.12;
    if(!Number.isFinite(clipW)||Math.abs(clipW)<1e-6)return {x:this.width*.5,y:this.height*.25};
    const ndcX=clipX/clipW;
    const ndcY=clipY/clipW;
    return {
      x:(ndcX*.5+.5)*this.width,
      y:(.5-ndcY*.5)*this.height-Math.min(18,this.height*.025)
    };
  }
  render(elapsed,sceneState){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(.003,.008,.02,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);gl.useProgram(this.backgroundProgram);gl.bindVertexArray(this.backgroundVao);gl.uniform2f(this.locations.bg.resolution,this.canvas.width,this.canvas.height);gl.uniform1f(this.locations.bg.time,elapsed);gl.uniform1f(this.locations.bg.atmosphere,0);gl.uniform1f(this.locations.bg.clickAge,10);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
    const shipProgress=Math.max(0,Math.min(1,sceneState.shipProgress??0));
    // Do not render the spacecraft until the planet has completely faded out.
    const planetExitComplete=.36;
    const shipDistance=(1.92*1.22)/(Math.tan(Math.PI/4.2*.5)*Math.max(.35,Math.min(1,this.width/this.height)));
    // Three distinct beats: pull away from the planet, hold in open space,
    // then make a long, deliberate approach to the spacecraft.
    const pullAwayT=Math.max(0,Math.min(1,shipProgress/.22));
    const pullAwayEase=pullAwayT*pullAwayT*(3-2*pullAwayT);
    const approachT=Math.max(0,Math.min(1,(shipProgress-.38)/.62));
    const approachEase=approachT*approachT*(3-2*approachT);
    const farCameraDistance=this.cameraDistance*3.15;
    const pullAwayDistance=this.cameraDistance+(farCameraDistance-this.cameraDistance)*pullAwayEase;
    const shipCameraDistance=pullAwayDistance+(shipDistance-pullAwayDistance)*approachEase;
    const shipTargetX=-2.65*approachEase;
    const atmosphereProgress=Math.max(0,Math.min(1,sceneState.atmosphereProgress??0));
    const zoomT=Math.max(0,Math.min(1,atmosphereProgress/.82));const zoom=zoomT*zoomT*(3-2*zoomT);
    const baseCameraDistance=this.cameraDistance+(1.075-this.cameraDistance)*zoom*(1-shipProgress);
    // Planet keeps its own level camera; ship framing is applied only inside the ship pass.
     this.setCamera(0,0,baseCameraDistance,0);
    if(shipProgress>=planetExitComplete&&atmosphereProgress<.001){const reveal=Math.max(0,Math.min(1,(shipProgress-.40)/.56));const scale=.018+.982*reveal*reveal*(3-2*reveal);mat4RotationX(this.rotationX,-.24);mat4RotationY(this.rotationY,-.68);mat4RotationZ(this.rotationZ,-.14);mat4Translation(this.translation,-2.65,0,0);mat4Multiply(this.model,this.translation,this.rotationZ);mat4Multiply(this.model,this.model,this.rotationY);mat4Multiply(this.model,this.model,this.rotationX);mat4Scale(this.sceneScale,scale*.40,scale*.40,scale*.40);mat4Multiply(this.model,this.model,this.sceneScale);mat4Multiply(this.model,this.model,this.shipCenter);// Raise the ship camera above the hull so the broad top surfaces, cockpit and wing geometry read clearly.
    const shipCameraY=shipCameraDistance*.88;
    this.setCamera(0,0,shipCameraDistance,shipTargetX,shipCameraY);mat4Multiply(this.mvp,this.viewProjection,this.model);gl.useProgram(this.shipProgram);gl.bindVertexArray(this.ship.vao);gl.uniformMatrix4fv(this.locations.ship.mvp,false,this.mvp);gl.uniformMatrix4fv(this.locations.ship.model,false,this.model);gl.uniform3f(this.locations.ship.camera,this.camera[0],this.camera[1],this.camera[2]);gl.uniform3f(this.locations.ship.light,-.62,.76,.48);
    const shipMaterial=this.shipMaterial;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shipMaterial?.baseColorTexture||null);gl.uniform1i(this.locations.ship.baseColorMap,0);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shipMaterial?.normalTexture||null);gl.uniform1i(this.locations.ship.normalMap,1);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,shipMaterial?.metalRoughTexture||null);gl.uniform1i(this.locations.ship.metalRoughMap,2);
    gl.uniform4fv(this.locations.ship.baseColorFactor,shipMaterial?.baseColorFactor||[.62,.66,.72,1]);
    gl.uniform1f(this.locations.ship.metallicFactor,shipMaterial?.metallicFactor??.72);gl.uniform1f(this.locations.ship.roughnessFactor,shipMaterial?.roughnessFactor??.46);
    gl.uniform1f(this.locations.ship.hasBaseColor,shipMaterial?.baseColorTexture?1:0);gl.uniform1f(this.locations.ship.hasNormal,shipMaterial?.normalTexture?1:0);gl.uniform1f(this.locations.ship.hasMetalRough,shipMaterial?.metalRoughTexture?1:0);
    gl.drawElements(gl.TRIANGLES,this.ship.count,this.ship.indexType,0);
    gl.depthMask(false);gl.useProgram(this.thrusterProgram);gl.bindVertexArray(this.shipThrusters.vao);gl.uniformMatrix4fv(this.locations.thruster.mvp,false,this.mvp);gl.uniform1f(this.locations.thruster.time,elapsed);gl.drawElements(gl.TRIANGLES,this.shipThrusters.count,this.shipThrusters.indexType,0);gl.depthMask(true);}
    // Restore the planet's original camera after drawing the elevated ship.
     // Never let the ship's top-down viewpoint leak into the planet/ring render.
     this.setCamera(0,0,baseCameraDistance,0);
     if(atmosphereProgress<.58){gl.useProgram(this.starProgram);gl.bindVertexArray(this.stars.vao);gl.uniformMatrix4fv(this.locations.star.vp,false,this.viewProjection);gl.uniform1f(this.locations.star.time,elapsed);gl.drawArrays(gl.POINTS,0,this.stars.count);}
    const planetFadeT=Math.max(0,Math.min(1,(shipProgress-.12)/(planetExitComplete-.12)));const planetFade=planetFadeT*planetFadeT*(3-2*planetFadeT);const planetVisibility=Math.max(0,Math.min(1,sceneState.planetVisibility??1))*(1-planetFade);
    if(planetVisibility<=0||atmosphereProgress>=.985){this.drawAtmosphereFog(elapsed,atmosphereProgress,sceneState.pointerX,sceneState.pointerY,sceneState.atmospherePulseX,sceneState.atmospherePulseY,sceneState.atmospherePulseAge);gl.bindVertexArray(null);this.frame++;return;}
    const reveal=planetVisibility*planetVisibility*(3-2*planetVisibility);
    const planetScale=.02+.98*reveal;
    const spin=sceneState.rotation;mat4RotationX(this.rotationX,.32+(sceneState.dragRotationX||0));mat4RotationY(this.rotationY,spin);mat4RotationZ(this.rotationZ,-.22);mat4Translation(this.translation,0,.12,0);mat4Multiply(this.model,this.translation,this.rotationZ);mat4Multiply(this.model,this.model,this.rotationY);mat4Multiply(this.model,this.model,this.rotationX);mat4Scale(this.sceneScale,planetScale,planetScale,planetScale);mat4Multiply(this.model,this.model,this.sceneScale);mat4Multiply(this.mvp,this.viewProjection,this.model);
    gl.useProgram(this.planetProgram);gl.bindVertexArray(this.planet.vao);gl.uniformMatrix4fv(this.locations.planet.mvp,false,this.mvp);gl.uniformMatrix4fv(this.locations.planet.model,false,this.model);gl.uniformMatrix4fv(this.locations.planet.normal,false,this.model);gl.uniform3f(this.locations.planet.camera,this.camera[0],this.camera[1],this.camera[2]);const worldLight=this.worldLight,localLight=this.localLight;localLight[0]=this.model[0]*worldLight[0]+this.model[1]*worldLight[1]+this.model[2]*worldLight[2];localLight[1]=this.model[4]*worldLight[0]+this.model[5]*worldLight[1]+this.model[6]*worldLight[2];localLight[2]=this.model[8]*worldLight[0]+this.model[9]*worldLight[1]+this.model[10]*worldLight[2];gl.uniform3f(this.locations.planet.light,worldLight[0],worldLight[1],worldLight[2]);gl.uniform3f(this.locations.planet.localLight,localLight[0],localLight[1],localLight[2]);gl.uniform1f(this.locations.planet.time,elapsed);const marbleFade=Math.max(0,Math.min(1,(atmosphereProgress-.02)/.12));const marbleFadeEase=marbleFade*marbleFade*(3-2*marbleFade);gl.uniform1f(this.locations.planet.marbleAmount,1.0-marbleFadeEase);gl.drawElements(gl.TRIANGLES,this.planet.count,this.planet.indexType,0);
    // The full-screen fog takes over progressively. Retire the expensive
    // outer shells as the camera enters them instead of drawing them behind fog.
    if(atmosphereProgress<.52){
      mat4Scale(this.atmosphereScale,1.035,1.035,1.035);mat4Multiply(this.atmosphereModel,this.model,this.atmosphereScale);mat4Multiply(this.atmosphereMvp,this.viewProjection,this.atmosphereModel);
      gl.enable(gl.BLEND);gl.depthMask(false);gl.useProgram(this.atmosphereProgram);gl.bindVertexArray(this.atmosphere.vao);
      gl.uniformMatrix4fv(this.locations.atmosphere.mvp,false,this.atmosphereMvp);mat4Multiply(this.atmosphereView,this.view,this.atmosphereModel);gl.uniformMatrix4fv(this.locations.atmosphere.modelView,false,this.atmosphereView);
      const viewLight=this.viewLight;viewLight[0]=this.view[0]*worldLight[0]+this.view[4]*worldLight[1]+this.view[8]*worldLight[2];viewLight[1]=this.view[1]*worldLight[0]+this.view[5]*worldLight[1]+this.view[9]*worldLight[2];viewLight[2]=this.view[2]*worldLight[0]+this.view[6]*worldLight[1]+this.view[10]*worldLight[2];
      gl.uniform3f(this.locations.atmosphere.viewLight,viewLight[0],viewLight[1],viewLight[2]);gl.drawElements(gl.TRIANGLES,this.atmosphere.count,this.atmosphere.indexType,0);
    }
    if(atmosphereProgress<.32){
      mat4Scale(this.atmosphereScale,1.014,1.014,1.014);mat4Multiply(this.atmosphereModel,this.model,this.atmosphereScale);mat4Multiply(this.atmosphereMvp,this.viewProjection,this.atmosphereModel);mat4Multiply(this.atmosphereView,this.view,this.atmosphereModel);
      gl.depthMask(false);gl.useProgram(this.cloudProgram);gl.bindVertexArray(this.cloudShell.vao);
      gl.uniformMatrix4fv(this.locations.cloud.mvp,false,this.atmosphereMvp);gl.uniformMatrix4fv(this.locations.cloud.modelView,false,this.atmosphereView);
      gl.uniform1f(this.locations.cloud.time,elapsed);gl.uniform3f(this.locations.cloud.localLight,localLight[0],localLight[1],localLight[2]);
      gl.drawElements(gl.TRIANGLES,this.cloudShell.count,this.cloudShell.indexType,0);
    }
    // Draw both ring faces while they remain visible at the start of the zoom.
    if(atmosphereProgress<.72){
      gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.useProgram(this.ringProgram);gl.bindVertexArray(this.ring.vao);
      gl.uniformMatrix4fv(this.locations.ring.mvp,false,this.mvp);gl.uniform1f(this.locations.ring.time,elapsed);gl.uniform3f(this.locations.ring.localLight,localLight[0],localLight[1],localLight[2]);
      gl.drawElements(gl.TRIANGLES,this.ring.count,this.ring.indexType,0);
    }
    gl.depthMask(true);
    this.drawAtmosphereFog(elapsed,atmosphereProgress,sceneState.pointerX,sceneState.pointerY,sceneState.atmospherePulseX,sceneState.atmospherePulseY,sceneState.atmospherePulseAge);gl.bindVertexArray(null);this.frame++;
  }
  drawAtmosphereFog(elapsed,progress,pointerX=0,pointerY=0,clickX=0,clickY=0,clickAge=10){if(progress<=.001)return;const gl=this.gl;gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.useProgram(this.backgroundProgram);gl.bindVertexArray(this.backgroundVao);gl.uniform2f(this.locations.bg.resolution,this.canvas.width,this.canvas.height);gl.uniform1f(this.locations.bg.time,elapsed);gl.uniform1f(this.locations.bg.atmosphere,progress);gl.uniform2f(this.locations.bg.pointer,pointerX,pointerY);gl.uniform2f(this.locations.bg.click,clickX,clickY);gl.uniform1f(this.locations.bg.clickAge,clickAge);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);}
  dispose(){this.disposed=true;const gl=this.gl;for(const [r,t] of this.resources){if(t==='program')gl.deleteProgram(r);else if(t==='buffer')gl.deleteBuffer(r);else if(t==='vao')gl.deleteVertexArray(r);else if(t==='texture')gl.deleteTexture(r);}this.resources.length=0;}
}