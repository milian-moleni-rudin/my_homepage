export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;this.onOpen=null;this.onClosed=null;
    this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onClose=this.close.bind(this);this.onKeyDown=this.onKeyDown.bind(this);this.onPanelClick=this.onPanelClick.bind(this);
    this.onTransitionEnd=this.onTransitionEnd.bind(this);
    this.closeButton?.addEventListener('click',this.onClose);
    this.element?.addEventListener('click',this.onPanelClick);
    this.element?.addEventListener('transitionend',this.onTransitionEnd);
    document.addEventListener('keydown',this.onKeyDown);
  }
  open(origin){
    if(this.isOpen||!this.element)return;
    this.isOpen=true;this.onOpen?.();
    const surface=getComputedStyle(this.element,'::before');
    const left=parseFloat(surface.left)||0,top=parseFloat(surface.top)||0;
    const right=parseFloat(surface.right)||0,bottom=parseFloat(surface.bottom)||0;
    const width=Math.max(1,this.container.clientWidth-left-right);
    const height=Math.max(1,this.container.clientHeight-top-bottom);
    const x=Math.max(0,Math.min(100,(origin.x-left)/width*100));
    const y=Math.max(0,Math.min(100,(origin.y-top)/height*100));
    this.element.style.setProperty('--origin-x',x+'%');
    this.element.style.setProperty('--origin-y',y+'%');
    this.element.hidden=false;this.element.inert=false;this.element.setAttribute('aria-hidden','false');
    this.container.classList.add('is-panel-open');
    requestAnimationFrame(()=>{if(!this.isOpen)return;this.element.classList.add('is-open');this.closeButton?.focus({preventScroll:true});});
  }
  close(){
    if(!this.isOpen||!this.element)return;
    this.isOpen=false;this.element.classList.remove('is-open');this.element.inert=true;
    this.element.setAttribute('aria-hidden','true');this.container.classList.remove('is-panel-open');
    if(this.reducedMotion)this.finishClose();
  }
  onTransitionEnd(event){
    if(event.target===this.element&&event.pseudoElement==='::before'&&event.propertyName==='transform'&&!this.isOpen)this.finishClose();
  }
  finishClose(){
    if(this.isOpen||!this.element||this.element.hidden)return;
    this.element.hidden=true;this.returnFocus?.focus({preventScroll:true});this.onClosed?.();
  }
  onPanelClick(event){
    if(!this.isOpen||event.target!==this.element)return;
    const surface=this.element.querySelector('.info-panel__content');
    const bounds=getComputedStyle(this.element,'::before');
    const left=parseFloat(bounds.left)||0,top=parseFloat(bounds.top)||0;
    const right=parseFloat(bounds.right)||0,bottom=parseFloat(bounds.bottom)||0;
    const rect={left,right:this.container.clientWidth-right,top,bottom:this.container.clientHeight-bottom};
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)this.close();
  }
  onKeyDown(event){if(event.key==='Escape'&&this.isOpen){event.preventDefault();this.close();}}
  dispose(){
    this.element?.removeEventListener('transitionend',this.onTransitionEnd);
    this.closeButton?.removeEventListener('click',this.onClose);
    this.element?.removeEventListener('click',this.onPanelClick);
    document.removeEventListener('keydown',this.onKeyDown);
  }
}
