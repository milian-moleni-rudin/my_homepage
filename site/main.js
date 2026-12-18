import { Engine } from './src/core/Engine.js';
import { PlanetScene } from './src/scenes/PlanetScene.js';
import { ExploreCallout } from './src/ui/ExploreCallout.js';
import { InformationPanel } from './src/ui/InformationPanel.js';

const canvas=document.querySelector('#universe-canvas');
const status=document.querySelector('#render-status');
const errorPanel=document.querySelector('#webgl-error');
const hint=document.querySelector('#interaction-hint');

try {
  const engine=new Engine(canvas,status,errorPanel,hint);
  const exploreCallout=new ExploreCallout(canvas.parentElement,engine.renderer);
  const informationPanel=new InformationPanel(canvas.parentElement,canvas);
  engine.input.onTap=(event)=>{if(!informationPanel.isOpen&&engine.renderer.isPlanetHit(event.clientX,event.clientY))informationPanel.open(engine.renderer.getPlanetCenter());};
  const updatePlanetHover=(event)=>{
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
  canvas.addEventListener('keydown',(event)=>{if((event.key==='Enter'||event.key===' ')&&!informationPanel.isOpen){event.preventDefault();informationPanel.open(engine.renderer.getPlanetCenter());}});
  window.addEventListener('pagehide',()=>informationPanel.dispose(),{once:true});
  engine.setScene(new PlanetScene());
  engine.start();
  window.addEventListener('pagehide',()=>{canvas.removeEventListener('pointermove',updatePlanetHover);canvas.removeEventListener('pointerleave',clearPlanetHover);exploreCallout.dispose();engine.dispose();},{once:true});
} catch(error) {
  console.error('[Portfolio Engine]',error);
  errorPanel.hidden=false;
  const title=errorPanel.querySelector('.error-panel__title');
  const detail=errorPanel.querySelector('p:last-child');
  const isWebGLUnavailable=/WebGL 2 is unavailable/i.test(error?.message||'');
  if(title)title.textContent=isWebGLUnavailable?'WebGL 2 stöds inte':'3D-renderingen kunde inte starta';
  if(detail)detail.textContent=isWebGLUnavailable
    ?'Webbläsaren eller grafikdrivrutinen blockerar WebGL 2. Prova att aktivera hårdvaruacceleration eller en annan webbläsare.'
    :'Ett fel uppstod när 3D-motorn startade. Ladda om sidan; om felet kvarstår behöver motorn felsökas.';
  if(status)status.textContent='RENDERER UNAVAILABLE';
  if(hint)hint.hidden=true;
}