export class HelpOverlay {
  constructor() {
    this.root=document.querySelector('#help-overlay');
    this.trigger=document.querySelector('#help-trigger');
    this.closeButton=this.root?.querySelector('.help-card__close');
    this.previousFocus=null;
    this.onTrigger=()=>this.open();
    this.onRootClick=event=>{if(event.target.closest('[data-help-close]'))this.close();};
    this.onKeyDown=event=>{
      if(!this.isOpen)return;
      if(event.key==='Escape'){event.preventDefault();this.close();return;}
      if(event.key==='Tab'){event.preventDefault();this.closeButton?.focus({preventScroll:true});}
    };
    this.trigger?.addEventListener('click',this.onTrigger);
    this.root?.addEventListener('click',this.onRootClick);
    document.addEventListener('keydown',this.onKeyDown);
  }
  get isOpen(){return !!this.root&&!this.root.hidden&&this.root.classList.contains('is-open');}
  setTriggerVisible(visible){
    if(!this.trigger)return;
    this.trigger.inert=!visible;
    this.trigger.setAttribute('aria-hidden',String(!visible));
    if(!visible)this.close();
  }
  open(){
    if(!this.root||this.isOpen||this.trigger?.inert)return;
    this.previousFocus=document.activeElement;
    this.root.hidden=false;this.root.inert=false;this.root.setAttribute('aria-hidden','false');
    document.documentElement.classList.add('is-help-open');
    this.trigger?.setAttribute('aria-expanded','true');
    requestAnimationFrame(()=>{if(!this.root?.hidden)this.root.classList.add('is-open');});
    this.closeButton?.focus({preventScroll:true});
  }
  close(){
    if(!this.root||this.root.hidden)return;
    this.root.classList.remove('is-open');this.root.inert=true;this.root.setAttribute('aria-hidden','true');
    document.documentElement.classList.remove('is-help-open');
    this.trigger?.setAttribute('aria-expanded','false');
    const finish=()=>{if(!this.root.classList.contains('is-open'))this.root.hidden=true;};
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
    else this.root.addEventListener('transitionend',event=>{if(event.target===this.root&&event.propertyName==='opacity')finish();},{once:true});
    this.previousFocus?.focus?.({preventScroll:true});this.previousFocus=null;
  }
  dispose(){
    this.trigger?.removeEventListener('click',this.onTrigger);
    this.root?.removeEventListener('click',this.onRootClick);
    document.removeEventListener('keydown',this.onKeyDown);
  }
}
