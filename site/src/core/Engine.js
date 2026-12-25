import { Renderer } from './Renderer.js';
import { Input } from './Input.js';
import { SceneManager } from './SceneManager.js';

export class Engine {
  constructor(canvas, statusElement, errorPanel, hintElement) {
    this.canvas=canvas;this.statusElement=statusElement;this.errorPanel=errorPanel;this.hintElement=hintElement;this.renderer=new Renderer(canvas);this.input=new Input(canvas);this.scenes=new SceneManager(this.renderer);
    this.running=false;this.starting=false;this.lastTime=0;this.elapsed=0;this.frameHandle=0;this.warmupStartedAt=0;this.warmupStableFrames=0;this.introProgress=0;this.introDirection=0;this.shipProgress=0;this.atmosphereProgress=0;this.atmosphereTarget=0;this.atmospherePulseX=0;this.atmospherePulseY=0;this.atmospherePulseAge=10;this.ready=false;this.readyPromise=new Promise(resolve=>{this.resolveReady=resolve;});this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.onVisibilityChange=this.onVisibilityChange.bind(this);this.onContextLost=this.onContextLost.bind(this);this.tick=this.tick.bind(this);
    this.resizeObserver.observe(canvas.parentElement);document.addEventListener('visibilitychange',this.onVisibilityChange);canvas.addEventListener('webglcontextlost',this.onContextLost);
    this.resize();
  }
  setScene(scene){this.scenes.set(scene);}
  whenReady(){return this.readyPromise;}
  markReady(){if(this.ready)return;this.ready=true;this.resolveReady?.();this.resolveReady=null;}
  setIntroProgress(progress){
    const next=Math.max(0,Math.min(1,progress));
    if(next!==this.introProgress)this.introDirection=next<this.introProgress?-1:1;
    this.introProgress=next;
    if(this.running&&this.input.reducedMotion)this.renderStatic();
  }
  setShipProgress(progress){this.shipProgress=Math.max(0,Math.min(1,progress));if(this.running&&this.input.reducedMotion)this.renderStatic();}
  triggerAtmospherePulse(clientX,clientY){const rect=this.canvas.getBoundingClientRect();this.atmospherePulseX=Math.max(-1,Math.min(1,((clientX-rect.left)/rect.width-.5)*2));this.atmospherePulseY=Math.max(-1,Math.min(1,((clientY-rect.top)/rect.height-.5)*2));this.atmospherePulseAge=0;}
  setAtmosphereOpen(open){this.atmosphereTarget=open?1:0;if(this.input.reducedMotion){this.atmosphereProgress=this.atmosphereTarget;this.renderStatic();}}
  resize(){const rect=this.canvas.parentElement.getBoundingClientRect();this.renderer.resize(rect.width,rect.height);this.scenes.resize(rect.width,rect.height);if(this.running&&this.input.reducedMotion)this.renderStatic();}
  renderStatic(){this.input.update(0);this.scenes.update(0,this.elapsed,this.input,this.introProgress,this.introDirection);this.scenes.activeScene?.setAtmospherePulse?.(this.atmospherePulseX,this.atmospherePulseY,this.atmospherePulseAge);this.scenes.render(this.renderer,this.elapsed,this.introProgress,this.atmosphereProgress,this.shipProgress);this.markReady();}
  onVisibilityChange(){if(document.hidden){this.stop();}else{this.start();}}
  onContextLost(){this.markReady();this.stop();const german=document.documentElement.lang==='de';const english=document.documentElement.lang.startsWith('en');if(this.statusElement)this.statusElement.textContent=german?'GRAFIKKONTEXT VERLOREN':'GRAPHICS CONTEXT LOST';if(this.errorPanel){this.errorPanel.hidden=false;const title=this.errorPanel.querySelector('.error-panel__title');const detail=this.errorPanel.querySelector('p:last-child');if(title)title.textContent=german?'3D-Darstellung wurde unterbrochen':english?'3D rendering was interrupted':'3D-renderingen avbröts';if(detail)detail.textContent=german?'Der Browser hat die Grafikverbindung verloren. Lade die Seite neu, um das Erlebnis neu zu starten.':english?'The browser lost its graphics connection. Reload the page to restart the experience.':'Webbläsaren tappade grafikanslutningen. Ladda om sidan för att starta om upplevelsen.';}if(this.hintElement)this.hintElement.hidden=true;}
  fail(error){console.error('[Portfolio Engine]',error);this.markReady();this.stop();if(this.statusElement)this.statusElement.textContent='RENDERER UNAVAILABLE';if(this.errorPanel)this.errorPanel.hidden=false;if(this.hintElement)this.hintElement.hidden=true;}
  async start(){
    if(this.running||this.starting||document.hidden)return;
    this.starting=true;
    try{
      await this.renderer.readyPromise;
      await this.renderer.shipLoadPromise;
      if(document.hidden)return;
      this.warmupStartedAt=performance.now();this.warmupStableFrames=0;this.lastTime=0;
      if(this.statusElement)this.statusElement.textContent='SYSTEM ONLINE';
      if(this.input.reducedMotion){this.renderStatic();return;}
      this.running=true;
      this.frameHandle=requestAnimationFrame(this.tick);
    }catch(error){this.fail(error);}
    finally{this.starting=false;}
  }
  stop(){this.running=false;if(this.frameHandle)cancelAnimationFrame(this.frameHandle);this.frameHandle=0;}
  tick(now){if(!this.running)return;try{const time=now*.001;const rawDelta=this.lastTime?time-this.lastTime:0;const delta=Math.min(rawDelta,.05);this.lastTime=time;this.elapsed+=delta;this.atmospherePulseAge=Math.min(10,this.atmospherePulseAge+delta);this.input.update(delta);this.scenes.update(delta,this.elapsed,this.input,this.introProgress,this.introDirection);this.scenes.activeScene?.setAtmospherePulse?.(this.atmospherePulseX,this.atmospherePulseY,this.atmospherePulseAge);const atmosphereEase=1-Math.exp(-delta*3.6);this.atmosphereProgress+=(this.atmosphereTarget-this.atmosphereProgress)*atmosphereEase;if(Math.abs(this.atmosphereTarget-this.atmosphereProgress)<.001)this.atmosphereProgress=this.atmosphereTarget;this.scenes.render(this.renderer,this.elapsed,this.introProgress,this.atmosphereProgress,this.shipProgress);if(!this.ready){if(rawDelta<=.05)this.warmupStableFrames++;else this.warmupStableFrames=0;if(now-this.warmupStartedAt>=1400&&this.warmupStableFrames>=24)this.markReady();}this.frameHandle=requestAnimationFrame(this.tick);}catch(error){this.fail(error);}}
  dispose(){this.stop();this.resizeObserver.disconnect();document.removeEventListener('visibilitychange',this.onVisibilityChange);this.canvas.removeEventListener('webglcontextlost',this.onContextLost);this.scenes.dispose();this.input.dispose();this.renderer.dispose();}
}