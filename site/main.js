import { Engine } from './src/core/Engine.js';
import { PlanetScene } from './src/scenes/PlanetScene.js';
import { InformationPanel } from './src/ui/InformationPanel.js';
import { ScrollController } from './src/core/ScrollController.js';
import { LanguageSwitcher } from './src/ui/LanguageSwitcher.js';
import { HelpOverlay } from './src/ui/HelpOverlay.js';

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

const loadingScreen=document.querySelector('#loading-screen');
const canvas=document.querySelector('#universe-canvas');
const universe=document.querySelector('.universe');
const status=document.querySelector('#render-status');
const errorPanel=document.querySelector('#webgl-error');
const hint=document.querySelector('#interaction-hint');
const introTitle=document.querySelector('#intro-title');
const introScrollPrompt=document.querySelector('#intro-scroll-prompt');
let lastPlanetReady=null,lastIntroHidden=null;
const introLayer=document.querySelector('#intro-layer');
const warpField=document.querySelector('#warp-field');
const progressValue=document.querySelector('#progress-value');
const progressFill=document.querySelector('#progress-fill');
const progressTrack=document.querySelector('#progress-track');
const dateReadout=document.querySelector('#experience-date');
const helpTrigger=document.querySelector('#help-trigger');
const backgroundStar=document.querySelector('#background-star');
const mobileViewport=window.matchMedia('(max-width:620px) and (pointer:coarse)');
let mobileTwoFingerScroll=false,lastTwoFingerCenterY=0;
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const smoothstep=(a,b,value)=>{const t=clamp((value-a)/(b-a));return t*t*(3-2*t);};
const shipCalloutPositions={education:[NaN,NaN],experience:[NaN,NaN]};
const shipCalloutWidths={education:0,experience:0};
let shipCalloutWidthViewport=-1;
function updateShipCalloutPositions(){
  const nav=document.getElementById('ship-callouts');
  if(!nav||!engine||!universe.classList.contains('is-ship-callouts-visible'))return;
  const anchors=engine.getShipCalloutAnchors();
  if(!anchors)return;
  const navRect=nav.getBoundingClientRect(),canvasRect=canvas.getBoundingClientRect();
  if(shipCalloutWidthViewport!==window.innerWidth){
    for(const name of ['education','experience']){const button=nav.querySelector(`[data-ship-section="${name}"]`);shipCalloutWidths[name]=button?.offsetWidth||0;}
    shipCalloutWidthViewport=window.innerWidth;
  }
  for(const name of ['education','experience']){
    const button=nav.querySelector(`[data-ship-section="${name}"]`),point=anchors[name];
    if(!button)continue;
    if(!point){button.style.visibility='hidden';continue;}
    const width=shipCalloutWidths[name];
    const x=canvasRect.left-navRect.left+point.x-(name==='education'?width:0);
    const y=canvasRect.top-navRect.top+point.y-30;
    const px=Math.round(x*10)/10,py=Math.round(y*10)/10;
    button.style.visibility='visible';
    if(Math.abs(px-shipCalloutPositions[name][0])>.2||Math.abs(py-shipCalloutPositions[name][1])>.2){
      button.style.left=`${px}px`;
      button.style.top=`${py}px`;
      shipCalloutPositions[name][0]=px;
      shipCalloutPositions[name][1]=py;
    }
  }
}
function hideLoadingScreen(){if(!loadingScreen||loadingScreen.classList.contains('is-hidden'))return;loadingScreen.classList.add('is-hidden');loadingScreen.setAttribute('aria-hidden','true');if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){loadingScreen.hidden=true;return;}loadingScreen.addEventListener('transitionend',event=>{if(event.target===loadingScreen&&event.propertyName==='opacity')loadingScreen.hidden=true;},{once:true});}
async function revealAfterFirstFrame(){await engine.whenReady();if(document.fonts?.ready)await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));hideLoadingScreen();}
let engine,informationPanel,languageSwitcher,helpOverlay,scrollFrame=0,lastLanguageVisible=null,lastHudPercent=-1;
const ATMOSPHERE_PULSE_COOLDOWN_MS=1250;
let lastAtmospherePulseAt=-Infinity;

function updateHud(){
  const maxScroll=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
  const percent=Math.round(clamp(window.scrollY/maxScroll)*100);
  if(percent===lastHudPercent)return;
  lastHudPercent=percent;
  if(progressValue)progressValue.textContent=`${percent}%`;
  if(progressFill)progressFill.style.transform=`scaleX(${percent/100})`;
  if(progressTrack)progressTrack.setAttribute('aria-valuenow',String(percent));
}
function setHudDate(){
  if(!dateReadout)return;
  const now=new Date(),day=String(now.getDate()).padStart(2,'0'),month=String(now.getMonth()+1).padStart(2,'0'),year=now.getFullYear();
  dateReadout.dateTime=`${year}-${month}-${day}`;
  dateReadout.textContent=`${day}·${month}·${year}`;
}
function updateScrollExperience(){
  scrollFrame=0;
  updateHud();
  if(!engine)return;
  const viewportScroll=window.scrollY/Math.max(1,window.innerHeight);
  const progress=clamp(viewportScroll/3.8);
  const shipProgress=clamp((viewportScroll-3.8)/2.8);
  engine.setIntroProgress(progress);
  engine.setShipProgress(shipProgress);
  const titleTravel=engine.input.reducedMotion?(progress>0?1:0):smoothstep(.055,.48,progress);
  const titleOffset=-titleTravel*window.innerHeight*1.22;
  const titleOpacity=engine.input.reducedMotion?(progress>0?0:1):1-smoothstep(.10,.46,progress);
  if(introTitle){
    introTitle.style.setProperty('--title-y',`${titleOffset}px`);
    introTitle.style.setProperty('--title-opacity',String(titleOpacity));
  }
  if(languageSwitcher?.root){
    languageSwitcher.root.style.setProperty('--title-y',`${titleOffset}px`);
    languageSwitcher.root.style.setProperty('--title-opacity',String(titleOpacity));
  }
  if(helpTrigger){
    helpTrigger.style.setProperty('--help-y',`${titleOffset*.45}px`);
    helpTrigger.style.setProperty('--title-opacity',String(titleOpacity));
  }
  const languageVisible=progress<.46;
  if(languageVisible!==lastLanguageVisible){languageSwitcher?.setIntroVisible(languageVisible);helpOverlay?.setTriggerVisible(languageVisible);lastLanguageVisible=languageVisible;}
  if(introScrollPrompt)introScrollPrompt.style.setProperty('--scroll-prompt-opacity',String(1-smoothstep(.025,.22,progress)));
  // A restrained optical softness follows the two camera movements; it is
  // separate from the removed hyperspace overlay and never affects reduced motion.
  const pullAwayBlur=shipProgress>0&&shipProgress<.22?Math.sin(Math.PI*shipProgress/.22)*.55:0;
  const approachPhase=clamp((shipProgress-.38)/.62);
  const approachBlur=shipProgress>=.38?Math.sin(Math.PI*approachPhase)*.62:0;
  const cameraBlur=engine.input.reducedMotion?0:Math.max(pullAwayBlur,approachBlur);
  canvas.style.setProperty('--camera-motion-blur',`${cameraBlur.toFixed(2)}px`);
  if(warpField){
    const warpIn=smoothstep(.10,.36,progress);
    const warpOut=1-smoothstep(.50,.937,progress);
    const warpStrength=engine.input.reducedMotion||informationPanel?.isOpen?0:warpIn*warpOut;
    warpField.style.opacity=String(warpStrength);
    warpField.style.transform=`scale(${1+progress*1.85})`;
  }
  const planetReady=progress>=.78&&shipProgress<.025;
  if(planetReady!==lastPlanetReady){
    universe.classList.toggle('is-planet-ready',planetReady);
    canvas.tabIndex=planetReady?0:-1;
    if(!planetReady){canvas.classList.remove('is-planet-hover');universe.classList.remove('is-planet-hover');}
    lastPlanetReady=planetReady;
  }
  const shipReady=shipProgress>.025;
  universe.classList.toggle('is-ship-ready',shipReady);
  const shipCalloutsReady=shipProgress>=.86;
  universe.classList.toggle('is-ship-callouts-visible',shipCalloutsReady&&!informationPanel?.isOpen);
  const shipCallouts=document.getElementById('ship-callouts');
  if(shipCallouts){shipCallouts.setAttribute('aria-hidden',String(!shipCalloutsReady||Boolean(informationPanel?.isOpen)));shipCallouts.querySelectorAll('button').forEach(button=>{button.tabIndex=shipCalloutsReady&&!informationPanel?.isOpen?0:-1;});}
  const introHidden=progress>=.50;
  if(introHidden!==lastIntroHidden){if(introLayer)introLayer.setAttribute('aria-hidden',String(introHidden));lastIntroHidden=introHidden;}
}
function requestScrollUpdate(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScrollExperience);}

try{
  languageSwitcher=new LanguageSwitcher();
  helpOverlay=new HelpOverlay();
  setHudDate();
  const touchCenterY=touches=>{let total=0;for(let i=0;i<touches.length;i++)total+=touches[i].clientY;return total/touches.length;};
  const onMultiTouchStart=event=>{
    if(!mobileViewport.matches||(!universe.classList.contains('is-planet-ready')&&!universe.classList.contains('is-ship-ready'))||informationPanel?.isOpen||event.touches.length<2)return;
    mobileTwoFingerScroll=true;
    lastTwoFingerCenterY=touchCenterY(event.touches);
    if(engine?.input){
      engine.input.multiTouchScrolling=true;
      engine.input.suppressNextTouchTap=true;
      engine.input.dragging=false;
      engine.input.velocityX=0;engine.input.velocityY=0;
    }
    canvas.classList.remove('is-dragging');
  };
  const onMultiTouchMove=event=>{
    if(!mobileViewport.matches||!mobileTwoFingerScroll||event.touches.length<2)return;
    if(event.cancelable)event.preventDefault();
    const centerY=touchCenterY(event.touches);
    const delta=lastTwoFingerCenterY-centerY;
    lastTwoFingerCenterY=centerY;
    if(Math.abs(delta)>.1)window.scrollBy(0,delta);
  };
  const onMultiTouchEnd=event=>{
    if(event.touches.length<2){mobileTwoFingerScroll=false;lastTwoFingerCenterY=0;}
    if(event.touches.length===0&&engine?.input){
      engine.input.multiTouchScrolling=false;
      engine.input.suppressNextTouchTap=false;
    }
  };
  universe.addEventListener('touchstart',onMultiTouchStart,{passive:true,capture:true});
  universe.addEventListener('touchmove',onMultiTouchMove,{passive:false,capture:true});
  universe.addEventListener('touchend',onMultiTouchEnd,{passive:true,capture:true});
  universe.addEventListener('touchcancel',onMultiTouchEnd,{passive:true,capture:true});
  if(backgroundStar){
    const onStarAnimationEnd=event=>{if(event.animationName==='star-discovery'){backgroundStar.hidden=true;backgroundStar.setAttribute('aria-hidden','true');}};
    backgroundStar.addEventListener('click',()=>{if(backgroundStar.classList.contains('is-found'))return;backgroundStar.classList.add('is-found');if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){backgroundStar.hidden=true;backgroundStar.setAttribute('aria-hidden','true');}});
    backgroundStar.addEventListener('animationend',onStarAnimationEnd);
  }
  const scrollController=new ScrollController();
  engine=new Engine(canvas,status,errorPanel,hint);
  engine.onFrame=updateShipCalloutPositions;
  informationPanel=new InformationPanel(canvas.parentElement,canvas);
  const aboutHeading=document.querySelector('.info-panel__content h1');
  const aboutCopy=document.querySelector('.info-panel__content p');
  const originalAbout={heading:aboutHeading?.textContent||'Om mig',copy:aboutCopy?.textContent||''};
  const shipSectionCopy={
    education:'En översikt av min utbildningsbakgrund och det jag har lärt mig längs vägen.',
    experience:'En samling erfarenheter och sammanhang som har bidragit till min utveckling.'
  };
  document.querySelectorAll('[data-ship-section]').forEach(button=>button.addEventListener('click',()=>{
    if(!informationPanel||informationPanel.isOpen)return;
    const section=button.dataset.shipSection;
    if(aboutHeading)aboutHeading.textContent=section==='education'?'Utbildning':'Erfarenhet';
    if(aboutCopy)aboutCopy.textContent=shipSectionCopy[section]||'';
    informationPanel.open();
  }));
  informationPanel.onOpen=()=>{engine.setAtmosphereOpen(true);universe.classList.add('is-panel-open');};
  informationPanel.onClose=()=>{engine.setAtmosphereOpen(false);universe.classList.remove('is-panel-open');if(aboutHeading)aboutHeading.textContent=originalAbout.heading;if(aboutCopy)aboutCopy.textContent=originalAbout.copy;requestScrollUpdate();};
  engine.input.onTap=(event)=>{
    if(!universe.classList.contains('is-planet-ready')||informationPanel.isOpen||!engine.renderer.isPlanetHit(event.clientX,event.clientY))return;
    // At this point the planet is already visually almost complete. Quietly finish
    // the final few percent of the scroll while the atmosphere transition begins.
    const revealEnd=window.innerHeight*3.8*.78;
    if(window.scrollY<revealEnd-1)window.scrollTo({top:revealEnd,behavior:engine.input.reducedMotion?'auto':'smooth'});
    engine.triggerAtmospherePulse(event.clientX,event.clientY);
    lastAtmospherePulseAt=performance.now();
    informationPanel.open();
  };
  const onAtmospherePointerMove=(event)=>{
    if(!informationPanel.isOpen)return;
    const rect=universe.getBoundingClientRect();
    engine.input.targetX=((event.clientX-rect.left)/rect.width-.5)*2;
    engine.input.targetY=((event.clientY-rect.top)/rect.height-.5)*2;
  };
  universe.addEventListener('pointermove',onAtmospherePointerMove,{passive:true});
  const onAtmospherePointerDown=(event)=>{
    if(!informationPanel.isOpen)return;
    const now=performance.now();
    if(now-lastAtmospherePulseAt<ATMOSPHERE_PULSE_COOLDOWN_MS)return;
    lastAtmospherePulseAt=now;
    engine.triggerAtmospherePulse(event.clientX,event.clientY);
  };
  universe.addEventListener('pointerdown',onAtmospherePointerDown,{passive:true});
  const updatePlanetHover=(event)=>{
    if(!universe.classList.contains('is-planet-ready'))return;
    const hovering=event.pointerType!=='touch'&&engine.renderer.isPlanetHit(event.clientX,event.clientY);
    canvas.classList.toggle('is-planet-hover',hovering);canvas.parentElement.classList.toggle('is-planet-hover',hovering);
  };
  const clearPlanetHover=()=>{canvas.classList.remove('is-planet-hover');canvas.parentElement.classList.remove('is-planet-hover');};
  const onCanvasKeyDown=(event)=>{if((event.key==='Enter'||event.key===' ')&&universe.classList.contains('is-planet-ready')&&!informationPanel.isOpen){event.preventDefault();informationPanel.open();}};
  canvas.addEventListener('pointermove',updatePlanetHover,{passive:true});
  canvas.addEventListener('pointerleave',clearPlanetHover,{passive:true});
  canvas.addEventListener('keydown',onCanvasKeyDown);
  window.addEventListener('scroll',requestScrollUpdate,{passive:true});
  window.addEventListener('resize',requestScrollUpdate,{passive:true});
  engine.setScene(new PlanetScene());updateScrollExperience();engine.start();void revealAfterFirstFrame();
  window.addEventListener('pagehide',()=>{
    languageSwitcher?.dispose();helpOverlay?.dispose();
    if(scrollFrame)cancelAnimationFrame(scrollFrame);
    scrollController.dispose();
    window.removeEventListener('scroll',requestScrollUpdate);window.removeEventListener('resize',requestScrollUpdate);
    canvas.removeEventListener('pointermove',updatePlanetHover);canvas.removeEventListener('pointerleave',clearPlanetHover);
    universe.removeEventListener('touchstart',onMultiTouchStart,true);universe.removeEventListener('touchmove',onMultiTouchMove,true);universe.removeEventListener('touchend',onMultiTouchEnd,true);universe.removeEventListener('touchcancel',onMultiTouchEnd,true);
    canvas.removeEventListener('keydown',onCanvasKeyDown);universe.removeEventListener('pointermove',onAtmospherePointerMove);universe.removeEventListener('pointerdown',onAtmospherePointerDown);informationPanel.dispose();engine.dispose();
  },{once:true});
}catch(error){
  console.error('[Portfolio Engine]',error);errorPanel.hidden=false;
  const titleText=errorPanel.querySelector('.error-panel__title'),detail=errorPanel.querySelector('p:last-child');
  const isWebGLUnavailable=/WebGL 2 is unavailable/i.test(error?.message||'');
  if(titleText)titleText.textContent=languageSwitcher?.t(isWebGLUnavailable?'webglTitle':'rendererTitle')||(isWebGLUnavailable?'WebGL 2 stöds inte':'3D-renderingen kunde inte starta');
  if(detail)detail.textContent=languageSwitcher?.t(isWebGLUnavailable?'webglCopy':'rendererCopy')||(isWebGLUnavailable?'Webbläsaren eller grafikdrivrutinen blockerar WebGL 2. Prova att aktivera hårdvaruacceleration eller en annan webbläsare.':'Ett fel uppstod när 3D-motorn startade. Ladda om sidan; om felet kvarstår behöver motorn felsökas.');
  if(status)status.textContent='RENDERER UNAVAILABLE';if(hint)hint.hidden=true;hideLoadingScreen();
}
