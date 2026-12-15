import { Engine } from './src/core/Engine.js';
import { PlanetScene } from './src/scenes/PlanetScene.js';

const canvas=document.querySelector('#universe-canvas');
const status=document.querySelector('#render-status');
const errorPanel=document.querySelector('#webgl-error');
const hint=document.querySelector('#interaction-hint');

try {
  const engine=new Engine(canvas,status,errorPanel,hint);
  engine.setScene(new PlanetScene());
  engine.start();
  window.addEventListener('pagehide',()=>engine.dispose(),{once:true});
} catch(error) {
  console.error('[Portfolio Engine]',error);
  errorPanel.hidden=false;
  if(status)status.textContent='RENDERER UNAVAILABLE';
  if(hint)hint.hidden=true;
}