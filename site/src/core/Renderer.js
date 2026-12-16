import { mat4Identity, mat4Multiply, mat4Perspective, mat4Translation, mat4RotationY, mat4RotationX, mat4Scale, mat4LookAt } from './math.js';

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
uniform vec3 uCamera; uniform float uTime; uniform vec3 uLight; uniform vec3 uLocalLight;
out vec4 outColor;
float hash(vec3 p){ p=fract(p*0.3183099+vec3(.1,.2,.3)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ float v=0.0,a=.55; for(int i=0;i<3;i++){v+=noise(p)*a;p*=2.03;a*=.48;} return v; }
float fbm4(vec3 p){ float v=0.0,a=.53; for(int i=0;i<4;i++){v+=noise(p)*a;p*=2.03;a*=.49;} return v; }
float fbm2(vec3 p){ float v=0.0,a=.56; for(int i=0;i<2;i++){v+=noise(p)*a;p*=2.03;a*=.48;} return v; }
float ridged(vec3 p){float value=0.0,weight=1.0,amplitude=.52;for(int i=0;i<4;i++){float n=1.0-abs(noise(p)*2.0-1.0);n*=n;value+=n*amplitude*weight;weight=clamp(n*1.8,0.0,1.0);p*=2.12;amplitude*=.48;}return value;}
float softBands(vec3 p){float a=fbm3(p*2.1),b=fbm3(p*5.4+vec3(3.1,1.7,2.4));return sin((a*.72+b*.28)*19.0+fbm2(p*11.0)*2.2);}
void main(){
 vec3 n=normalize(vNormal); vec3 localN=normalize(vLocal); vec3 viewDir=normalize(uCamera-vWorld); vec3 lightDir=normalize(uLight); vec3 localLight=normalize(uLocalLight);
 vec3 p=normalize(vWorld);
 // Soft fluid marble: low-frequency spherical fields create broad, blurred color veils.
 // Gentle domain warping gives the clouds a slow swirling flow without hard mineral veins.
 vec3 warp=vec3(
   fbm3(p*1.75+vec3(1.7,0.4,2.2)),
   fbm3(p*1.75+vec3(5.2,1.3,0.6)),
   fbm3(p*1.75+vec3(0.2,4.1,3.7))
 );
 vec3 flow=p*1.42+(warp-.5)*1.12;
 float broad=fbm4(flow*1.45);
 float middle=fbm3(flow*2.55+vec3(2.4,1.1,3.2));
 float softDetail=fbm2(flow*3.75+vec3(4.0,2.0,1.0));
 float veil=smoothstep(.24,.76,fbm3(flow*1.05+vec3(7.0,1.0,4.0)));
 vec3 royalBlue=vec3(.045,.105,.36);
 vec3 cobalt=vec3(.075,.20,.57);
 vec3 sapphire=vec3(.15,.30,.70);
 vec3 electricBlue=vec3(.23,.39,.82);
 vec3 blueMist=vec3(.34,.47,.82);
 vec3 iceBlue=vec3(.53,.64,.91);
 vec3 softWhite=vec3(.72,.76,.92);
 vec3 lavender=vec3(.55,.39,.82);
 vec3 violet=vec3(.40,.29,.76);
 vec3 periwinkle=vec3(.43,.43,.83);
 vec3 rose=vec3(.76,.43,.73);
 vec3 pink=vec3(.72,.34,.65);
 vec3 indigo=vec3(.12,.13,.40);
 vec3 base=mix(royalBlue,cobalt,smoothstep(.20,.78,broad)*.78);
 base=mix(base,sapphire,smoothstep(.30,.75,middle)*.48);
 base=mix(base,electricBlue,smoothstep(.38,.72,softDetail)*.26);
 base=mix(base,blueMist,smoothstep(.28,.78,softDetail)*.22);
 // Broad, overlapping color fields reuse the exact same soft spatial signals.
 // Their masks are deliberately wide so hue changes diffuse like aurora through pigment.
 float lightVeil=smoothstep(.39,.76,broad*.52+middle*.33+softDetail*.15);
 base=mix(base,iceBlue,lightVeil*.30);
 base=mix(base,softWhite,smoothstep(.58,.82,broad*.58+softDetail*.42)*.09);
 float lilacVeil=smoothstep(.40,.60,middle)*smoothstep(.38,.62,1.0-broad);
 base=mix(base,lavender,lilacVeil*.46);
 float violetVeil=smoothstep(.39,.61,softDetail)*smoothstep(.38,.62,1.0-middle)*smoothstep(.34,.66,broad);
 base=mix(base,violet,violetVeil*.34);
 float periwinkleVeil=smoothstep(.38,.62,broad)*smoothstep(.36,.64,1.0-softDetail);
 base=mix(base,periwinkle,periwinkleVeil*.24);
 float pinkVeil=smoothstep(.43,.61,softDetail)*smoothstep(.37,.63,1.0-middle)*smoothstep(.36,.64,veil);
 base=mix(base,rose,pinkVeil*.34);
 float roseCore=smoothstep(.48,.64,middle)*smoothstep(.38,.62,1.0-veil)*smoothstep(.36,.64,softDetail);
 base=mix(base,pink,roseCore*.20);
 float deepVeil=smoothstep(.38,.72,1.0-middle)*smoothstep(.28,.72,1.0-veil);
 base=mix(base,indigo,deepVeil*.15);
 // Keep the material smooth; the separate animated cloud shell supplies surface detail.
 float micro=fbm2(flow*9.0);
 base*=.994+micro*.012;
 float ndl=dot(n,lightDir);
 float diffuse=max(ndl,0.0);
 float terminator=smoothstep(-.12,.12,ndl);
 vec3 halfDir=normalize(lightDir+viewDir);
 float spec=pow(max(dot(n,halfDir),0.0),48.0)*.16*diffuse;
 // The ring plane is y=0 in planet-local space. Trace the sun ray to it
 // and attenuate direct sunlight where the ray crosses the visible ring bands.
 float ringDenominator=abs(localLight.y)<.0001?(localLight.y<0.0?-.0001:.0001):localLight.y;
 float ringT=-vLocal.y/ringDenominator;
 vec3 ringHit=vLocal+localLight*ringT;
 float ringRadius=length(ringHit.xz);
 float ringFootprint=smoothstep(1.175,1.205,ringRadius)*(1.0-smoothstep(1.91,1.96,ringRadius));
 float ringPattern=.52+.20*sin(ringRadius*92.0)+.12*sin(ringRadius*211.0+1.4);
 float ringShadow=step(.0,ringT)*ringFootprint*clamp(ringPattern,.12,.88);
 float directShadow=1.0-ringShadow*.68;
 float ambient=.105;
 vec3 lit=base*(ambient+diffuse*.98*directShadow)+vec3(.78,.87,1.0)*spec*directShadow;
 // Keep the night side readable through faint blue environmental fill only.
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
void main(){vec3 n=normalize(vNormal);vec3 viewDir=normalize(-vView);float facing=max(dot(n,viewDir),0.0);vec3 p=normalize(vLocal);vec3 drift=vec3(uTime*.003,0.0,uTime*.0017);float broad=cfbm(p*5.2+drift);float detail=cfbm(p*13.0-drift*1.8);float wisps=cfbm(p*25.0+drift*.7);float density=smoothstep(.49,.70,broad+detail*.20);density*=smoothstep(.36,.63,wisps*.36+broad*.64);float limb=pow(1.0-facing,.65);float alpha=density*(.10+.17*detail)*(.62+.38*limb);vec3 cloud=mix(vec3(.30,.49,.70),vec3(.68,.78,.91),smoothstep(.42,.72,detail));float light=.16+.84*max(dot(n,normalize(uLocalLight)),0.0);outColor=vec4(cloud*light,alpha);}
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
 float planetOcclusion=step(0.0,discriminant)*step(0.0,hitT);
 alpha*=1.0-planetOcclusion*.94;
 float ringLight=.12+.88*abs(sunRay.y);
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
void main(){vec4 p=uViewProjection*vec4(aPosition,1.0);gl_Position=p;gl_PointSize=aSize*(.98+.02*sin(uTime*.12+aPhase));vAlpha=.72+.045*(.5+.5*sin(uTime*.10+aPhase));}
`;
const STAR_FS = `#version 300 es
precision highp float; in float vAlpha; out vec4 outColor;
void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=(1.0-smoothstep(.12,.5,d))*vAlpha;outColor=vec4(vec3(.60,.79,1.0),a);}
`;
const BACKGROUND_VS = `#version 300 es
precision highp float; const vec2 P[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.)); out vec2 vUv; void main(){vec2 p=P[gl_VertexID];vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}
`;
const BACKGROUND_FS = `#version 300 es
precision highp float; in vec2 vUv; uniform vec2 uResolution; uniform float uTime; out vec4 outColor;
void main(){vec2 uv=vUv;vec2 p=(uv-.5)*vec2(uResolution.x/uResolution.y,1.);float neb=exp(-dot((p-vec2(.28,.05))*vec2(1.2,2.4),(p-vec2(.28,.05))*vec2(1.2,2.4))*5.0);float haze=exp(-dot((p+vec2(.38,.22))*vec2(1.0,2.0),(p+vec2(.38,.22))*vec2(1.0,2.0))*8.0);vec3 c=vec3(.006,.014,.032)+neb*vec3(.018,.045,.10)+haze*vec3(.035,.018,.065);float vignette=smoothstep(1.1,.12,length(p));c*=.55+.45*vignette;outColor=vec4(c,1.);}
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
  const innerRadius=1.18, outerRadius=1.96;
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
function starData(count=760){const data=new Float32Array(count*5);let seed=98431;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<count;i++){const depth=12+rand()*28;data[i*5]=(rand()-.5)*depth*1.6;data[i*5+1]=(rand()-.5)*depth*.9;data[i*5+2]=-depth;data[i*5+3]=.8+rand()*1.7;data[i*5+4]=rand()*Math.PI*2;}return data;}

export class Renderer {
  constructor(canvas){
    this.canvas=canvas;this.gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'});
    if(!this.gl)throw new Error('WebGL 2 is unavailable.');
    this.width=1;this.height=1;this.pixelRatio=1;this.resources=[];this.frame=0;
    this.view=mat4Identity();this.projection=mat4Identity();this.viewProjection=mat4Identity();this.model=mat4Identity();this.mvp=mat4Identity();
    this.rotationX=mat4Identity();this.rotationY=mat4Identity();this.translation=mat4Identity();
    this.atmosphereScale=mat4Identity();this.atmosphereModel=mat4Identity();this.atmosphereMvp=mat4Identity();this.atmosphereView=mat4Identity();
    this.camera=[0,0,8.2];this.cameraDistance=8.2;this.target=[0,0,0];this.up=[0,1,0];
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
    this.backgroundVao=this.track(gl.createVertexArray(),'vao');
    this.planet=this.createIndexedMesh(sphereData(),8);
    this.atmosphere=this.createIndexedMesh(sphereData(72,112),8);
    this.cloudShell=this.createIndexedMesh(sphereData(88,128),8);
    this.ring=this.createIndexedMesh(ringData(),4);
    this.stars=this.createStars(starData());
    this.locations={
      bg:{resolution:uniform(gl,this.backgroundProgram,'uResolution'),time:uniform(gl,this.backgroundProgram,'uTime')},
      planet:{mvp:uniform(gl,this.planetProgram,'uMvp'),model:uniform(gl,this.planetProgram,'uModel'),normal:uniform(gl,this.planetProgram,'uNormalMatrix'),camera:uniform(gl,this.planetProgram,'uCamera'),time:uniform(gl,this.planetProgram,'uTime'),light:uniform(gl,this.planetProgram,'uLight'),localLight:uniform(gl,this.planetProgram,'uLocalLight')},
      atmosphere:{mvp:uniform(gl,this.atmosphereProgram,'uMvp'),modelView:uniform(gl,this.atmosphereProgram,'uModelView'),viewLight:uniform(gl,this.atmosphereProgram,'uViewLight')},
      ring:{mvp:uniform(gl,this.ringProgram,'uMvp'),time:uniform(gl,this.ringProgram,'uTime'),localLight:uniform(gl,this.ringProgram,'uLocalLight')},
      cloud:{mvp:uniform(gl,this.cloudProgram,'uMvp'),modelView:uniform(gl,this.cloudProgram,'uModelView'),time:uniform(gl,this.cloudProgram,'uTime'),localLight:uniform(gl,this.cloudProgram,'uLocalLight')},
      star:{vp:uniform(gl,this.starProgram,'uViewProjection'),time:uniform(gl,this.starProgram,'uTime')}
    };
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  }
  createIndexedMesh(data,components){const gl=this.gl,vao=this.track(gl.createVertexArray(),'vao'),vbo=this.track(gl.createBuffer(),'buffer'),ibo=this.track(gl.createBuffer(),'buffer');const stride=components*4;gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);if(components===8){gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,stride,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,stride,24);}else{gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,stride,12);}gl.bindVertexArray(null);return {vao,count:data.indices.length,indexType:gl.UNSIGNED_SHORT};}
  createStars(data){const gl=this.gl,vao=this.track(gl.createVertexArray(),'vao'),vbo=this.track(gl.createBuffer(),'buffer');gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,20,16);gl.bindVertexArray(null);return {vao,count:data.length/5};}
  resize(width,height){this.width=Math.max(1,width);this.height=Math.max(1,height);this.pixelRatio=Math.min(window.devicePixelRatio||1,this.width<700?1.25:1.6);const w=Math.round(this.width*this.pixelRatio),h=Math.round(this.height*this.pixelRatio);if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}this.gl.viewport(0,0,w,h);mat4Perspective(this.projection,Math.PI/4.2,w/h,.1,100);this.updateCameraDistance();}
  updateCameraDistance(){
    const aspect=this.width/this.height;
    const halfFov=Math.PI/4.2*.5;
    const limitingAxis=Math.min(1,aspect);
    // Fit the complete outer ring radius with a calm margin on portrait and landscape screens.
    this.cameraDistance=(1.96*1.30)/(Math.tan(halfFov)*Math.max(.35,limitingAxis));
  }
  setCamera(pointerX=0,pointerY=0){this.camera[0]=pointerX*.12;this.camera[1]=-pointerY*.08;this.camera[2]=this.cameraDistance;mat4LookAt(this.view,this.camera,this.target,this.up);mat4Multiply(this.viewProjection,this.projection,this.view);}
  render(elapsed,sceneState){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(.003,.008,.02,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);gl.useProgram(this.backgroundProgram);gl.bindVertexArray(this.backgroundVao);gl.uniform2f(this.locations.bg.resolution,this.canvas.width,this.canvas.height);gl.uniform1f(this.locations.bg.time,elapsed);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
    this.setCamera(0,0);
    gl.useProgram(this.starProgram);gl.bindVertexArray(this.stars.vao);gl.uniformMatrix4fv(this.locations.star.vp,false,this.viewProjection);gl.uniform1f(this.locations.star.time,elapsed);gl.drawArrays(gl.POINTS,0,this.stars.count);
    const spin=sceneState.rotation;mat4RotationX(this.rotationX,1.02+(sceneState.dragRotationX||0));mat4RotationY(this.rotationY,spin);mat4Translation(this.translation,0,0,0);mat4Multiply(this.model,this.translation,this.rotationY);mat4Multiply(this.model,this.model,this.rotationX);mat4Multiply(this.mvp,this.viewProjection,this.model);
    gl.useProgram(this.planetProgram);gl.bindVertexArray(this.planet.vao);gl.uniformMatrix4fv(this.locations.planet.mvp,false,this.mvp);gl.uniformMatrix4fv(this.locations.planet.model,false,this.model);gl.uniformMatrix4fv(this.locations.planet.normal,false,this.model);gl.uniform3f(this.locations.planet.camera,this.camera[0],this.camera[1],this.camera[2]);const worldLight=[-.72,.42,.55];const localLight=[this.model[0]*worldLight[0]+this.model[1]*worldLight[1]+this.model[2]*worldLight[2],this.model[4]*worldLight[0]+this.model[5]*worldLight[1]+this.model[6]*worldLight[2],this.model[8]*worldLight[0]+this.model[9]*worldLight[1]+this.model[10]*worldLight[2]];gl.uniform3f(this.locations.planet.light,...worldLight);gl.uniform3f(this.locations.planet.localLight,...localLight);gl.uniform1f(this.locations.planet.time,elapsed);gl.drawElements(gl.TRIANGLES,this.planet.count,this.planet.indexType,0);
    mat4Scale(this.atmosphereScale,1.035,1.035,1.035);mat4Multiply(this.atmosphereModel,this.model,this.atmosphereScale);mat4Multiply(this.atmosphereMvp,this.viewProjection,this.atmosphereModel);
    gl.enable(gl.BLEND);gl.depthMask(false);gl.useProgram(this.atmosphereProgram);gl.bindVertexArray(this.atmosphere.vao);gl.uniformMatrix4fv(this.locations.atmosphere.mvp,false,this.atmosphereMvp);mat4Multiply(this.atmosphereView,this.view,this.atmosphereModel);gl.uniformMatrix4fv(this.locations.atmosphere.modelView,false,this.atmosphereView);const viewLight=[this.view[0]*worldLight[0]+this.view[4]*worldLight[1]+this.view[8]*worldLight[2],this.view[1]*worldLight[0]+this.view[5]*worldLight[1]+this.view[9]*worldLight[2],this.view[2]*worldLight[0]+this.view[6]*worldLight[1]+this.view[10]*worldLight[2]];gl.uniform3f(this.locations.atmosphere.viewLight,...viewLight);gl.drawElements(gl.TRIANGLES,this.atmosphere.count,this.atmosphere.indexType,0);
    // A separate animated cloud shell gives the atmosphere real parallax and soft edge breakup.
    mat4Scale(this.atmosphereScale,1.014,1.014,1.014);
    mat4Multiply(this.atmosphereModel,this.model,this.atmosphereScale);
    mat4Multiply(this.atmosphereMvp,this.viewProjection,this.atmosphereModel);
    mat4Multiply(this.atmosphereView,this.view,this.atmosphereModel);
    gl.depthMask(false);gl.useProgram(this.cloudProgram);gl.bindVertexArray(this.cloudShell.vao);
    gl.uniformMatrix4fv(this.locations.cloud.mvp,false,this.atmosphereMvp);
    gl.uniformMatrix4fv(this.locations.cloud.modelView,false,this.atmosphereView);
    gl.uniform1f(this.locations.cloud.time,elapsed);gl.uniform3f(this.locations.cloud.localLight,...localLight);
    gl.drawElements(gl.TRIANGLES,this.cloudShell.count,this.cloudShell.indexType,0);
    // Draw rings last: the planet depth buffer hides the far side while the near side stays visible.
    gl.depthMask(false);gl.useProgram(this.ringProgram);gl.bindVertexArray(this.ring.vao);
    gl.uniformMatrix4fv(this.locations.ring.mvp,false,this.mvp);gl.uniform1f(this.locations.ring.time,elapsed);gl.uniform3f(this.locations.ring.localLight,...localLight);
    gl.drawElements(gl.TRIANGLES,this.ring.count,this.ring.indexType,0);gl.depthMask(true);
    gl.bindVertexArray(null);this.frame++;
  }
  dispose(){const gl=this.gl;for(const [r,t] of this.resources){if(t==='program')gl.deleteProgram(r);else if(t==='buffer')gl.deleteBuffer(r);else if(t==='vao')gl.deleteVertexArray(r);}this.resources.length=0;}
}