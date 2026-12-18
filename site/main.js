import { Engine } from './src/core/Engine.js';
import { PlanetScene } from './src/scenes/PlanetScene.js';
import { InformationPanel } from './src/ui/InformationPanel.js';

const canvas=document.querySelector('#universe-canvas');
const universe=document.querySelector('.universe');
const status=document.querySelector('#render-status');
const errorPanel=document.querySelector('#webgl-error');
const hint=document.querySelector('#interaction-hint');
const introLayer=document.querySelector('#intro-layer');
const scrollHint=document.querySelector('#scroll-hint');

const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const smoothstep=(a,b,value)=>{const t=clamp((value-a)/(b-a));return t*t*(3-2*t);};

let engine;
let informationPanel;
let scrollFrame=0;

function updateScrollExperience(){
  scrollFrame=0;
  if(!engine)return;
  const viewportHeight=Math.max(1,window.innerHeight);
  const progress=clamp(window.scrollY/(viewportHeight*.8));
  engine.setIntroProgress(progress);
  const titleOpacity=engine.input.reducedMotion
    ?(progress>0?0:1)
    :1-smoothstep(.02,.22,progress);
  if(introLayer)introLayer.style.opacity=String(titleOpacity);
  if(scrollHint)scrollHint.style.opacity=String(1-smoothstep(.01,.12,progress));
  const planetReady=progress>=.28;
  universe.classList.toggle('is-planet-ready',planetReady);
  canvas.tabIndex=planetReady?0:-1;
  if(introLayer)introLayer.setAttribute('aria-hidden',planetReady?'true':'false');
}
function requestScrollUpdate(){
  if(scrollFrame)return;
  scrollFrame=requestAnimationFrame(updateScrollExperience);
}

try {
  engine=new Engine(canvas,status,errorPanel,hint);
  informationPanel=new InformationPanel(canvas.parentElement,canvas);
  engine.input.onTap=(event)=>{if(universe.classList.contains('is-planet-ready')&&!informationPanel.isOpen&&engine.renderer.isPlanetHit(event.clientX,event.clientY))informationPanel.open(engine.renderer.getPlanetCenter());};
  const updatePlanetHover=(event)=>{
    if(!universe.classList.contains('is-planet-ready'))return;
    const hovering=event.pointerType!=='touch'&&engine.renderer.isPlanetHit(event.clientX,event.clientY);
    canvas.classList.toggle('is-planet-hover',hovering);
    canvas.parentElement.classList.toggle('is-planet-hover',hovering);
  };
  const clearPlanetHover=()=>{
    canvas.classList.remove('is-planet-hover');
    canvas.parentElement.classList.remove('is-planet-hover');
  };
  canvas.addEventListener('pointermove',updatePlanetHover,{passive:true});
  canvas.addEventListener('pointerleave',clearPlanetHover,{passive:true});
  canvas.addEventListener('keydown',(event)=>{if((event.key==='Enter'||event.key===' ')&&universe.classList.contains('is-planet-ready')&&!informationPanel.isOpen){event.preventDefault();informationPanel.open(engine.renderer.getPlanetCenter());}});
  window.addEventListener('scroll',requestScrollUpdate,{passive:true});
  window.addEventListener('resize',requestScrollUpdate,{passive:true});
  window.addEventListener('pagehide',()=>informationPanel.dispose(),{once:true});
  engine.setScene(new PlanetScene());
  updateScrollExperience();
  engine.start();
  window.addEventListener('pagehide',()=>{
    if(scrollFrame)cancelAnimationFrame(scrollFrame);
    window.removeEventListener('scroll',requestScrollUpdate);
    window.removeEventListener('resize',requestScrollUpdate);
    canvas.removeEventListener('pointermove',updatePlanetHover);
    canvas.removeEventListener('pointerleave',clearPlanetHover);
    engine.dispose();
  },{once:true});
} catch(error) {
  console.error('[Portfolio Engine]',error);
  errorPanel.hidden=false;
  const titleText=errorPanel.querySelector('.error-panel__title');
  const detail=errorPanel.querySelector('p:last-child');
  const isWebGLUnavailable=/WebGL 2 is unavailable/i.test(error?.message||'');
  if(titleText)titleText.textContent=isWebGLUnavailable?'WebGL 2 stöds inte':'3D-renderingen kunde inte starta';
  if(detail)detail.textContent=isWebGLUnavailable
    ?'Webbläsaren eller grafikdrivrutinen blockerar WebGL 2. Prova att aktivera hårdvaruacceleration eller en annan webbläsare.'
    :'Ett fel uppstod när 3D-motorn startade. Ladda om sidan; om felet kvarstår behöver motorn felsökas.';
  if(status)status.textContent='RENDERER UNAVAILABLE';
  if(hint)hint.hidden=true;
}
