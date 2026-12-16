import { Engine } from './src/core/Engine.js';
import { PlanetScene } from './src/scenes/PlanetScene.js';
import { ExploreCallout } from './src/ui/ExploreCallout.js';

const canvas=document.querySelector('#universe-canvas');
const status=document.querySelector('#render-status');
const errorPanel=document.querySelector('#webgl-error');
const hint=document.querySelector('#interaction-hint');

try {
  const engine=new Engine(canvas,status,errorPanel,hint);
  const exploreCallout=new ExploreCallout(canvas.parentElement,engine.renderer);
  engine.setScene(new PlanetScene());
  engine.start();
  window.addEventListener('pagehide',()=>{exploreCallout.dispose();engine.dispose();},{once:true});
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