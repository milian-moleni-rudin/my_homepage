export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;this.onClose=this.close.bind(this);this.onKeyDown=this.onKeyDown.bind(this);
    this.onTransitionEnd=this.onTransitionEnd.bind(this);this.onPointerMove=this.onPointerMove.bind(this);
    this.onPointerDown=this.onPointerDown.bind(this);this.onPointerLeave=this.onPointerLeave.bind(this);this.onResize=this.onResize.bind(this);
    this.pointer=null;this.target=null;this.frame=0;this.lastFrame=0;this.opacity=0;this.pressTime=0;this.pressStrength=0;
    this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.canvas=document.createElement('canvas');this.canvas.className='info-panel__light-trail';this.canvas.setAttribute('aria-hidden','true');
    this.context=this.canvas.getContext('2d',{alpha:true,desynchronized:true});
    this.element?.append(this.canvas);
    this.resizeObserver=typeof ResizeObserver!=='undefined'?new ResizeObserver(this.onResize):null;
    if(this.element)this.resizeObserver?.observe(this.element);
    this.onResize();
    this.element?.addEventListener('transitionend',this.onTransitionEnd);
    this.element?.addEventListener('pointermove',this.onPointerMove,{passive:true});
    this.element?.addEventListener('pointerdown',this.onPointerDown,{passive:true});
    this.element?.addEventListener('pointerleave',this.onPointerLeave);
    this.element?.addEventListener('pointercancel',this.onPointerLeave);
    this.closeButton?.addEventListener('click',this.onClose);
    document.addEventListener('keydown',this.onKeyDown);
  }
  open(origin){
    if(this.isOpen||!this.element)return;
    this.isOpen=true;
    const x=Math.max(0,Math.min(100,origin.x/this.container.clientWidth*100));
    const y=Math.max(0,Math.min(100,origin.y/this.container.clientHeight*100));
    this.element.style.setProperty('--origin-x',x+'%');
    this.element.style.setProperty('--origin-y',y+'%');
    this.element.hidden=false;this.element.inert=false;this.element.setAttribute('aria-hidden','false');
    this.container.classList.add('is-panel-open');
    requestAnimationFrame(()=>{if(!this.isOpen)return;this.element.classList.add('is-open');this.closeButton?.focus({preventScroll:true});});
  }
  close(){
    if(!this.isOpen||!this.element)return;
    this.isOpen=false;this.element.classList.remove('is-open');this.element.inert=true;this.onPointerLeave();
    this.element.setAttribute('aria-hidden','true');this.container.classList.remove('is-panel-open');
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)this.finishClose();
  }
  onResize(){
    if(!this.canvas||!this.element)return;
    const rect=this.element.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,1.25);
    this.width=rect.width;this.height=rect.height;
    const pixelWidth=Math.max(1,Math.round(rect.width*dpr)),pixelHeight=Math.max(1,Math.round(rect.height*dpr));
    if(this.canvas.width!==pixelWidth||this.canvas.height!==pixelHeight){
      this.canvas.width=pixelWidth;this.canvas.height=pixelHeight;
      this.context?.setTransform(dpr,0,0,dpr,0,0);
    }
  }
  onPointerMove(event){
    if(!this.isOpen||event.pointerType==='touch'||this.reducedMotion||!this.context)return;
    const rect=this.element.getBoundingClientRect();
    this.target={x:event.clientX-rect.left,y:event.clientY-rect.top};
    if(!this.pointer)this.pointer={...this.target};
    this.opacity=Math.max(this.opacity,.72);
    this.wakeBrush();
  }
  onPointerDown(event){
    if(!this.isOpen||this.reducedMotion||!this.context)return;
    const rect=this.element.getBoundingClientRect();
    this.target={x:event.clientX-rect.left,y:event.clientY-rect.top};
    if(!this.pointer)this.pointer={...this.target};
    this.opacity=Math.max(this.opacity,.82);
    this.pressTime=0;this.pressStrength=1;
    this.wakeBrush();
  }
  wakeBrush(){
    if(!this.frame){this.lastFrame=0;this.frame=requestAnimationFrame(this.renderBrush.bind(this));}
  }
  renderBrush(timestamp){
    this.frame=0;
    if(!this.context||!this.canvas||!this.isOpen)return;
    const dt=this.lastFrame?Math.min(32,timestamp-this.lastFrame):16.7;this.lastFrame=timestamp;
    if(this.target&&this.pointer){
      const ease=1-Math.exp(-dt/48);
      this.pointer.x+=(this.target.x-this.pointer.x)*ease;
      this.pointer.y+=(this.target.y-this.pointer.y)*ease;
      if(Math.hypot(this.target.x-this.pointer.x,this.target.y-this.pointer.y)>.35)this.opacity=Math.max(this.opacity,.72);
      else this.opacity*=Math.exp(-dt/390);
    }else this.opacity*=Math.exp(-dt/300);
    if(this.pressStrength>0){this.pressTime+=dt;this.pressStrength=Math.max(0,1-this.pressTime/520);}
    const ctx=this.context;ctx.clearRect(0,0,this.width,this.height);
    if(this.opacity>.008&&this.pointer){
      const pulse=this.pressStrength;
      const radius=128+pulse*52;
      ctx.save();ctx.globalCompositeOperation='screen';
      ctx.translate(this.pointer.x,this.pointer.y);ctx.scale(1.38,.78);
      const glow=ctx.createRadialGradient(0,0,0,0,0,radius);
      glow.addColorStop(0,'rgba(194,216,239,'+(this.opacity*.105+pulse*.025)+')');
      glow.addColorStop(.28,'rgba(151,190,232,'+(this.opacity*.075+pulse*.018)+')');
      glow.addColorStop(.62,'rgba(173,174,225,'+(this.opacity*.035+pulse*.008)+')');
      glow.addColorStop(1,'rgba(190,210,245,0)');
      ctx.fillStyle=glow;ctx.fillRect(-radius,-radius,radius*2,radius*2);
      ctx.restore();
    }
    const moving=this.target&&this.pointer&&Math.hypot(this.target.x-this.pointer.x,this.target.y-this.pointer.y)>.35;
    if(moving||this.opacity>.008||this.pressStrength>.008)this.frame=requestAnimationFrame(this.renderBrush.bind(this));
    else{ctx.clearRect(0,0,this.width,this.height);this.pointer=null;this.target=null;this.lastFrame=0;}
  }
  onPointerLeave(){
    this.target=null;
    if(!this.frame&&this.opacity>.008&&!this.reducedMotion)this.wakeBrush();
  }
  onTransitionEnd(event){
    if(event.target===this.element&&event.pseudoElement==='::before'&&event.propertyName==='opacity'&&!this.isOpen)this.finishClose();
  }
  finishClose(){
    if(this.isOpen||!this.element||this.element.hidden)return;
    this.element.hidden=true;this.returnFocus?.focus({preventScroll:true});
  }
  onKeyDown(event){if(event.key==='Escape'&&this.isOpen){event.preventDefault();this.close();}}
  dispose(){
    if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;this.pointer=null;this.target=null;
    this.resizeObserver?.disconnect();
    this.element?.removeEventListener('transitionend',this.onTransitionEnd);
    this.element?.removeEventListener('pointermove',this.onPointerMove);
    this.element?.removeEventListener('pointerdown',this.onPointerDown);
    this.element?.removeEventListener('pointerleave',this.onPointerLeave);
    this.element?.removeEventListener('pointercancel',this.onPointerLeave);
    this.closeButton?.removeEventListener('click',this.onClose);
    document.removeEventListener('keydown',this.onKeyDown);
    this.context?.clearRect(0,0,this.width||0,this.height||0);
  }
}
