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
const mobileScrollControl=document.querySelector('#mobile-scroll-control');
const mobileViewport=window.matchMedia('(max-width:620px) and (pointer:coarse)');
let mobileScrollMode=false,mobileControlTapAt=0;
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const smoothstep=(a,b,value)=>{const t=clamp((value-a)/(b-a));return t*t*(3-2*t);};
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
  const progress=clamp(window.scrollY/Math.max(1,window.innerHeight*2.8));
  engine.setIntroProgress(progress);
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
  if(warpField){
    const warpIn=smoothstep(.10,.36,progress);
    const warpOut=1-smoothstep(.50,.937,progress);
    const warpStrength=engine.input.reducedMotion||informationPanel?.isOpen?0:warpIn*warpOut;
    warpField.style.opacity=String(warpStrength);
    warpField.style.transform=`scale(${1+progress*1.85})`;
  }
  const planetReady=progress>=.74;
  if(planetReady!==lastPlanetReady){
    universe.classList.toggle('is-planet-ready',planetReady);
    canvas.tabIndex=planetReady?0:-1;
    if(!planetReady){canvas.classList.remove('is-planet-hover');universe.classList.remove('is-planet-hover');}
    lastPlanetReady=planetReady;
  }
  const introHidden=progress>=.50;
  if(introHidden!==lastIntroHidden){if(introLayer)introLayer.setAttribute('aria-hidden',String(introHidden));lastIntroHidden=introHidden;}
}
function requestScrollUpdate(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScrollExperience);}

try{
  languageSwitcher=new LanguageSwitcher();
  helpOverlay=new HelpOverlay();
  setHudDate();
  if(mobileScrollControl){
    const onMobileScrollControlClick=()=>{
      if(!mobileViewport.matches)return;
      const now=performance.now();
      if(!mobileControlTapAt||now-mobileControlTapAt>420){mobileControlTapAt=now;return;}
      mobileControlTapAt=0;
      mobileScrollMode=!mobileScrollMode;
      universe.classList.toggle('is-mobile-scroll-mode',mobileScrollMode);
      const key=mobileScrollMode?'mobileInteractHint':'mobileScrollHint';
      mobileScrollControl.dataset.i18n=key;
      mobileScrollControl.dataset.i18nAria=key;
      mobileScrollControl.textContent=languageSwitcher.t(key);
      mobileScrollControl.setAttribute('aria-label',languageSwitcher.t(key));
    };
    mobileScrollControl.addEventListener('click',onMobileScrollControlClick);
    window.addEventListener('pagehide',()=>mobileScrollControl.removeEventListener('click',onMobileScrollControlClick),{once:true});
  }
  if(backgroundStar){
    const onStarAnimationEnd=event=>{if(event.animationName==='star-discovery'){backgroundStar.hidden=true;backgroundStar.setAttribute('aria-hidden','true');}};
    backgroundStar.addEventListener('click',()=>{if(backgroundStar.classList.contains('is-found'))return;backgroundStar.classList.add('is-found');if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){backgroundStar.hidden=true;backgroundStar.setAttribute('aria-hidden','true');}});
    backgroundStar.addEventListener('animationend',onStarAnimationEnd);
  }
  const scrollController=new ScrollController();
  engine=new Engine(canvas,status,errorPanel,hint);
  informationPanel=new InformationPanel(canvas.parentElement,canvas);
  informationPanel.onOpen=()=>{engine.setAtmosphereOpen(true);universe.classList.add('is-panel-open');if(warpField)warpField.style.opacity='0';};
  informationPanel.onClose=()=>{engine.setAtmosphereOpen(false);universe.classList.remove('is-panel-open');requestScrollUpdate();};
  engine.input.onTap=(event)=>{
    if(!universe.classList.contains('is-planet-ready')||informationPanel.isOpen||!engine.renderer.isPlanetHit(event.clientX,event.clientY))return;
    // At this point the planet is already visually almost complete. Quietly finish
    // the final few percent of the scroll while the atmosphere transition begins.
    const revealEnd=window.innerHeight*2.8*.74;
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
