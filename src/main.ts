import * as THREE from 'three';

type Id = 'core' | 'science' | 'projects' | 'experience' | 'contact';
type Place = { id:Id; index:string; title:string; copy:string; foot:string; point:THREE.Vector3; color:THREE.Color; group:THREE.Group; label:HTMLElement };
const el = <T extends HTMLElement>(id:string):T => {
  const node=document.getElementById(id);
  if(!node) throw new Error('Missing element #'+id);
  return node as T;
};
const canvas=el<HTMLCanvasElement>('world'), intro=el('intro'), experience=el('experience'), loading=el('loading'), error=el('errorMessage');
const panel=el('infoPanel'), kicker=el('panelKicker'), title=el('panelTitle'), description=el('panelDescription'), foot=el('panelFoot');
const nav=[...document.querySelectorAll<HTMLButtonElement>('[data-destination]')];
const motionButton=el<HTMLButtonElement>('motionToggle'), enterButton=el<HTMLButtonElement>('enterButton');
const closeButton=el<HTMLButtonElement>('panelClose');
const small=matchMedia('(max-width:760px)').matches, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const deviceMemory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory;
const lowPower=(navigator.hardwareConcurrency||4)<=4 || (deviceMemory!==undefined&&deviceMemory<=4);
const pixelRatioCap=small?(lowPower?.8:.95):(lowPower?.9:1.25);
const C={paper:new THREE.Color('#e8e7e2'),pink:new THREE.Color('#d7a3d8'),violet:new THREE.Color('#9a8af0'),blue:new THREE.Color('#7186ff'),ice:new THREE.Color('#9bd8ed')};
let scene:THREE.Scene, camera:THREE.PerspectiveCamera, renderer:THREE.WebGLRenderer, ray:THREE.Raycaster;
let yaw=.18,pitch=.12,distance=small?18:16,targetYaw=yaw,targetPitch=pitch,targetDistance=distance;
let focus=new THREE.Vector3(small?0:-2.4,0,0),targetFocus=focus.clone(),entered=false,dragging=false,dragTravel=0,animateMotion=!reduce,last=0,time=0,frame=0;
let pointer=new THREE.Vector2(),hovered:Place|null=null,active:Id='core',pointerDirty=true;
let navIndex=0;
let needsRender=true;
const places=new Map<Id,Place>(),hitMeshes:THREE.Mesh[]=[],moving:Array<{object:THREE.Object3D;speed:number;phase:number;radius?:number}>=[];
const world=new THREE.Group();
const projectedLabel=new THREE.Vector3();
const renderSamples:number[]=[],renderCosts:number[]=[];
let lastRenderAt=0;
(window as Window & {__portfolioRenderSamples?:number[];__portfolioRenderCosts?:number[]}).__portfolioRenderSamples=renderSamples;
(window as Window & {__portfolioRenderCosts?:number[]}).__portfolioRenderCosts=renderCosts;

function glowTexture():THREE.CanvasTexture{
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');if(!g)throw new Error('Canvas unavailable');
  const gradient=g.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'rgba(200,190,255,.45)');gradient.addColorStop(.2,'rgba(130,115,235,.2)');
  gradient.addColorStop(.55,'rgba(75,80,190,.06)');gradient.addColorStop(1,'rgba(40,45,120,0)');
  g.fillStyle=gradient;g.fillRect(0,0,128,128);
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
const glow=glowTexture();
function addGlow(parent:THREE.Object3D,color:THREE.Color,scale:number,opacity=.8):THREE.Sprite{
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
  sprite.scale.setScalar(scale);parent.add(sprite);return sprite;
}
function stars():THREE.Points{
  const count=small?300:450,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
  const palette=[C.paper,C.pink,C.violet,C.blue,C.ice];
  for(let i=0;i<count;i++){
    const r=16+Math.random()*48,a=Math.random()*Math.PI*2,v=Math.random()*2-1,h=Math.sqrt(1-v*v);
    positions.set([Math.cos(a)*h*r,v*r*.72,Math.sin(a)*h*r],i*3);
    const color=palette[Math.floor(Math.random()*palette.length)]??C.paper;
    colors.set([color.r,color.g,color.b],i*3);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
  return new THREE.Points(geo,new THREE.PointsMaterial({size:.065,vertexColors:true,transparent:true,opacity:.8,depthWrite:false}));
}
function nebula():void{
  const specs=[[-8,4,-15,16,11,'#5962c9',.34],[10,-5,-18,18,12,'#8c5eae',.25],[0,9,-23,23,12,'#3e5bba',.2]] as const;
  for(const [x,y,z,w,h,color,opacity] of specs){
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
    sprite.position.set(x,y,z);sprite.scale.set(w,h,1);scene.add(sprite);
  }
}
function addHiddenConstellation():void{
  // A tiny three-star motif, deliberately tucked away as a quiet portfolio easter egg.
  const points=[new THREE.Vector3(8.7,6.1,-4.8),new THREE.Vector3(9.25,6.55,-4.9),new THREE.Vector3(9.85,6.2,-5.05)];
  const geometry=new THREE.BufferGeometry().setFromPoints(points);
  const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:C.violet,transparent:true,opacity:.32}));
  scene.add(line);
  points.forEach((point,index)=>{
    const star=new THREE.Mesh(new THREE.SphereGeometry(index===1?.075:.05,10,10),new THREE.MeshBasicMaterial({color:index===1?C.pink:C.ice}));
    star.position.copy(point);scene.add(star);addGlow(star,index===1?C.pink:C.ice,.32,.38);
  });
}
function orbit(radius:number,color:THREE.Color,opacity:number):THREE.Mesh{
  const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,.012,5,96),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
  mesh.rotation.x=Math.PI/2;return mesh;
}
function makeCore():THREE.Group{
  const group=new THREE.Group();
  const nucleus=new THREE.Mesh(new THREE.SphereGeometry(.55,28,28),new THREE.MeshLambertMaterial({color:'#f1d8f1',emissive:'#b66ec5',emissiveIntensity:1.35}));
  nucleus.userData.id='core';hitMeshes.push(nucleus);group.add(nucleus);addGlow(group,C.violet,7.5,.9);
  const rings=[{r:2.2,tilt:[.72,.12,.2],c:C.pink,s:.32},{r:2.9,tilt:[-.88,.35,-.5],c:C.blue,s:-.22},{r:3.55,tilt:[.28,-.7,.95],c:C.ice,s:.16}] as const;
  rings.forEach((item,i)=>{
    const orbitGroup=new THREE.Group();orbitGroup.rotation.set(item.tilt[0],item.tilt[1],item.tilt[2]);orbitGroup.add(orbit(item.r,item.c,.48));
    const electron=new THREE.Mesh(new THREE.SphereGeometry(i===0?.105:.085,20,20),new THREE.MeshBasicMaterial({color:item.c}));
    addGlow(electron,item.c,.9,.8);orbitGroup.add(electron);group.add(orbitGroup);
    moving.push({object:electron,speed:item.s,phase:i*2.1,radius:item.r});
  });
  if(small){group.scale.setScalar(.78);nucleus.scale.setScalar(1.28);}
  return group;
}
function makePlace(id:Id,index:string,name:string,copy:string,caption:string,xyz:[number,number,number],color:THREE.Color,radius:number):Place{
  const group=new THREE.Group();
  const position:[number,number,number]=small?[xyz[0]*.46,xyz[1]*.46,xyz[2]*.46]:xyz;
  group.position.set(...position);
  const planet=new THREE.Mesh(new THREE.IcosahedronGeometry(radius,2),new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.14}));
  planet.userData.id=id;hitMeshes.push(planet);group.add(planet);addGlow(group,color,radius*5.2,.72);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(radius*1.65,.018,6,72),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.58,depthWrite:false}));
  ring.rotation.set(.9+radius*.12,.2,-.35);group.add(ring);world.add(group);
  const path=new THREE.Mesh(new THREE.TorusGeometry(Math.hypot(...position),.008,4,120),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.13,depthWrite:false}));
  path.rotation.set(.12,.3,.08);world.add(path);
  const label=document.querySelector<HTMLElement>(`[data-label="${id}"]`);if(!label)throw new Error('Missing label '+id);
  moving.push({object:group,speed:.06+radius*.012,phase:position[0]*.2});
  return {id,index,title:name,copy,foot:caption,point:new THREE.Vector3(...position),color,group,label};
}
function init():void{
  scene=new THREE.Scene();scene.background=new THREE.Color('#070a20');scene.fog=new THREE.FogExp2('#070a20',.012);
  camera=new THREE.PerspectiveCamera(small?49:42,innerWidth/innerHeight,.1,180);camera.position.set(0,1.3,distance);
  renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelRatioCap));renderer.setSize(innerWidth,innerHeight,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.info.autoReset=true;
  scene.add(world,stars(),new THREE.HemisphereLight('#b7c3ff','#080b22',.85));nebula();addHiddenConstellation();
  const key=new THREE.DirectionalLight('#e2d4ff',2.1);key.position.set(-4,7,9);scene.add(key);
  const core=makeCore(),coreLabel=document.querySelector<HTMLElement>('[data-label="core"]');if(!coreLabel)throw new Error('Missing core label');
  world.add(core);places.set('core',{id:'core',index:'00',title:'The Origin',copy:'En plats att börja från. Här samlas riktningen, nyfikenheten och idéerna som formar resten av världen.',foot:'THE BEGINNING',point:new THREE.Vector3(),color:C.pink,group:core,label:coreLabel});
  const specs:Array<[Id,string,string,string,string,[number,number,number],THREE.Color,number]>=[
    ['science','01','Science','Vetenskap, naturens lagar och de stora frågorna. Här samlas nyfikenhet, upptäckter och sådant som får världen att bli begriplig.','CURIOSITY / DISCOVERY',[-6.6,4.7,-3.2],C.ice,.72],
    ['projects','02','Projects','En samlingsplats för idéer som blir verklighet. Egna projekt, experiment, digitala byggen och kreativa försök får ta form här.','IDEAS / MAKING',[4.8,4.1,-4.2],C.violet,.88],
    ['experience','03','Experience','Erfarenheter, lärande och sådant som byggs längs vägen. En plats för utveckling, samarbete och nya perspektiv.','LEARNING / GROWTH',[5.5,-3.7,-6.2],C.blue,.78],
    ['contact','04','Contact','En öppen dörr för kontakt och framtida möjligheter. Innehållet fylls på när portfolions texter är klara.','CONNECT / NEXT',[-5.8,-4.4,-3.8],C.pink,.64]
  ];
  specs.forEach(spec=>{const [id,index,name,copy,caption,xyz,color,r]=spec;places.set(id,makePlace(id,index,name,copy,caption,xyz,color,r));});
  ray=new THREE.Raycaster();
}
function requestTick():void{if(!frame)frame=requestAnimationFrame(tick);}
function select(place:Place,show=true):void{
  active=place.id;navIndex=['core','science','projects','experience','contact'].indexOf(place.id);pointerDirty=true;needsRender=true;requestTick();targetFocus.copy(place.point);targetDistance=place.id==='core'?(small?18:11.5):(small?10.5:9.2);
  targetYaw=place.id==='core'?.18:Math.atan2(place.point.x,place.point.z)*.16;
  targetPitch=place.id==='core'?.12:THREE.MathUtils.clamp(place.point.y*.025,-.18,.25);
  nav.forEach(button=>button.classList.toggle('active',button.dataset.destination===place.id));
  if(show){kicker.textContent='DESTINATION / '+place.index;title.textContent=place.title;description.textContent=place.copy;foot.innerHTML=place.foot+' <span>—</span> 2026';panel.classList.add('is-open');panel.setAttribute('aria-hidden','false');}
}
function closePanel():void{panel.classList.remove('is-open');panel.setAttribute('aria-hidden','true');needsRender=true;requestTick();}
function enter():void{if(entered)return;entered=true;experience.classList.add('is-entered');intro.classList.add('is-hidden');const core=places.get('core');if(core)select(core,false);needsRender=true;requestTick();}
function cameraStep(dt:number):boolean{
  const ease=reduce?1:1-Math.exp(-dt*4.5);yaw+=(targetYaw-yaw)*ease;pitch+=(targetPitch-pitch)*ease;distance+=(targetDistance-distance)*ease;focus.lerp(targetFocus,ease);
  const horizontal=Math.cos(pitch)*distance;
  camera.position.set(focus.x+Math.sin(yaw)*horizontal,focus.y+Math.sin(pitch)*distance,focus.z+Math.cos(yaw)*horizontal);camera.lookAt(focus);
  return Math.abs(yaw-targetYaw)>.0005||Math.abs(pitch-targetPitch)>.0005||Math.abs(distance-targetDistance)>.001||focus.distanceToSquared(targetFocus)>.0001;
}
function labelStep():void{
  for(const place of places.values()){
    const p=projectedLabel.copy(place.point).project(camera),visible=p.z<1&&p.z>-1&&Math.abs(p.x)<1.15&&Math.abs(p.y)<1.15;
    place.label.classList.toggle('is-visible',entered&&visible);
    if(visible){const left=((p.x*.5+.5)*innerWidth+(small?14:26))+'px';const top=((-p.y*.5+.5)*innerHeight-(small?14:24))+'px';const opacity=String(Math.max(.35,1-Math.max(0,p.z)*.55));if(place.label.style.left!==left)place.label.style.left=left;if(place.label.style.top!==top)place.label.style.top=top;if(place.label.style.opacity!==opacity)place.label.style.opacity=opacity;}
  }
}
function hoverStep():void{
  pointerDirty=false;ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(hitMeshes,false)[0]?.object;
  const id=hit?.userData.id as Id|undefined;hovered=id?places.get(id)??null:null;canvas.style.cursor=hovered?'pointer':'grab';
  places.forEach((place,id)=>{const mesh=place.group.children[0];if(mesh instanceof THREE.Mesh&&mesh.material instanceof THREE.MeshLambertMaterial){mesh.material.emissiveIntensity=id===hovered?.id ? .7 : id===active ? .36 : .18;place.group.scale.setScalar(id===hovered?.id?1.08:id===active?1.025:1);}});
}
function tick(now:number):void{
  frame=0;if(document.hidden)return;
  const dt=Math.min(.04,last?(now-last)/1000:.016);last=now;
  if(animateMotion)time+=dt;
  if(animateMotion){for(const item of moving){if(item.radius!==undefined){const a=time*item.speed+item.phase;item.object.position.set(Math.cos(a)*item.radius,Math.sin(a*.72)*item.radius*.12,Math.sin(a)*item.radius);}else item.object.rotation.y+=dt*item.speed;}}
  const cameraMoving=cameraStep(dt),pointerChanged=pointerDirty;
  if(entered&&!dragging&&pointerDirty)hoverStep();else pointerDirty=false;
  if(animateMotion||cameraMoving||pointerChanged||needsRender){
    labelStep();
    const renderAt=performance.now();
    renderer.render(scene,camera);
    const renderCost=performance.now()-renderAt;
    renderCosts.push(renderCost);
    if(renderCosts.length>180)renderCosts.shift();
    if(lastRenderAt)renderSamples.push(renderAt-lastRenderAt);
    lastRenderAt=renderAt;
    if(renderSamples.length>180)renderSamples.shift();
    needsRender=false;
  }
  if(animateMotion||cameraMoving||dragging)requestTick();
}
function pointerMove(e:PointerEvent):void{
  requestTick();
  pointer.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);pointerDirty=true;
  if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;dragTravel+=Math.hypot(dx,dy);lastX=e.clientX;lastY=e.clientY;
  targetYaw-=dx*.0042;targetPitch=THREE.MathUtils.clamp(targetPitch+dy*.0032,-.85,.85);
}
let lastX=0,lastY=0;
function bind():void{
  enterButton.addEventListener('click',enter);closeButton.addEventListener('click',closePanel);
  nav.forEach(button=>button.addEventListener('click',()=>{enter();const place=places.get(button.dataset.destination as Id);if(place)select(place);}));
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;requestTick();pointer.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);pointerDirty=true;dragging=true;dragTravel=0;lastX=e.clientX;lastY=e.clientY;try{canvas.setPointerCapture(e.pointerId);}catch{/* Synthetic pointer events used by browser tests have no active pointer to capture. */}});
  canvas.addEventListener('pointermove',pointerMove);
  canvas.addEventListener('pointerup',e=>{if(!dragging)return;requestTick();pointer.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);pointerDirty=true;dragging=false;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(hitMeshes,false)[0]?.object;const id=hit?.userData.id as Id|undefined;const place=id?places.get(id):undefined;if(dragTravel<(small?16:7)&&place){enter();select(place);}});
  canvas.addEventListener('pointercancel',()=>{dragging=false;pointerDirty=true;requestTick();});
  canvas.addEventListener('pointerleave',()=>{if(!dragging){hovered=null;canvas.style.cursor='grab';pointerDirty=true;requestTick();}});
  canvas.addEventListener('wheel',e=>{e.preventDefault();targetDistance=THREE.MathUtils.clamp(targetDistance+e.deltaY*.008,6.5,27);requestTick();},{passive:false});
  motionButton.addEventListener('click',()=>{animateMotion=!animateMotion;needsRender=true;requestTick();motionButton.setAttribute('aria-pressed',String(animateMotion));const span=motionButton.querySelector('span');if(span)span.textContent=animateMotion?'ON':'OFF';});
  addEventListener('keydown',e=>{if(e.key==='Escape')closePanel();if(e.key==='Enter'&&!entered)enter();if(entered&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();const ids:Array<Id>=['core','science','projects','experience','contact'];navIndex=(navIndex+(e.key==='ArrowRight'?1:-1)+ids.length)%ids.length;const next=places.get(ids[navIndex]!);if(next)select(next);}if(e.key==='Home'){const core=places.get('core');if(core)select(core);}});
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<760?49:42;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<760?(lowPower?.8:.95):(lowPower?.9:1.25)));renderer.setSize(innerWidth,innerHeight,false);needsRender=true;requestTick();},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;needsRender=true;requestTick();}});
}
function start():void{
  try{animateMotion=false;init();bind();motionButton.setAttribute('aria-pressed',String(animateMotion));const span=motionButton.querySelector('span');if(span)span.textContent=animateMotion?'ON':'OFF';loading.classList.add('is-done');requestTick();addEventListener('pagehide',()=>{cancelAnimationFrame(frame);renderer.dispose();},{once:true});}
  catch(cause){console.error('3D portfolio initialization failed',cause);loading.classList.add('is-done');error.hidden=false;}
}
start();