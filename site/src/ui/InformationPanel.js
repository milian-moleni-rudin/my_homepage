export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;this.closeTimer=0;
    this.onClose=this.close.bind(this);this.onKeyDown=this.onKeyDown.bind(this);
    this.closeButton?.addEventListener('click',this.onClose);
    document.addEventListener('keydown',this.onKeyDown);
  }
  open(origin){
    if(this.isOpen||!this.element)return;
    this.isOpen=true;clearTimeout(this.closeTimer);
    const x=Math.max(0,Math.min(100,origin.x/this.container.clientWidth*100));
    const y=Math.max(0,Math.min(100,origin.y/this.container.clientHeight*100));
    this.element.style.setProperty('--origin-x',x+'%');
    this.element.style.setProperty('--origin-y',y+'%');
    this.element.hidden=false;this.element.inert=false;this.element.setAttribute('aria-hidden','false');
    this.container.classList.add('is-panel-open');
    requestAnimationFrame(()=>{this.element.classList.add('is-open');this.closeButton?.focus({preventScroll:true});});
  }
  close(){
    if(!this.isOpen||!this.element)return;
    this.isOpen=false;this.element.classList.remove('is-open');this.element.inert=true;this.element.setAttribute('aria-hidden','true');
    this.container.classList.remove('is-panel-open');
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.closeTimer=window.setTimeout(()=>{
      this.element.hidden=true;this.returnFocus?.focus({preventScroll:true});
    },reduced?30:980);
  }
  onKeyDown(event){if(event.key==='Escape'&&this.isOpen){event.preventDefault();this.close();}}
  dispose(){clearTimeout(this.closeTimer);this.closeButton?.removeEventListener('click',this.onClose);document.removeEventListener('keydown',this.onKeyDown);}
}
