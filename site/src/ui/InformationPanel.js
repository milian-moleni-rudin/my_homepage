export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;this.onClose=this.close.bind(this);this.onKeyDown=this.onKeyDown.bind(this);
    this.onTransitionEnd=this.onTransitionEnd.bind(this);this.onPointerMove=this.onPointerMove.bind(this);
    this.onPointerLeave=this.onPointerLeave.bind(this);this.onResize=this.onResize.bind(this);
    this.trail=[];this.lastPoint=null;this.frame=0;this.lastFrame=0;
    this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.canvas=document.createElement('canvas');this.canvas.className='info-panel__sparkles';this.canvas.setAttribute('aria-hidden','true');
    this.context=this.canvas.getContext('2d',{alpha:true});
    this.element?.append(this.canvas);
    this.resizeObserver=typeof ResizeObserver!=='undefined'?new ResizeObserver(this.onResize):null;
    if(this.element)this.resizeObserver?.observe(this.element);
    this.onResize();
    this.element?.addEventListener('transitionend',this.onTransitionEnd);
    this.element?.addEventListener('pointermove',this.onPointerMove,{passive:true});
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
    const rect=this.element.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,1.5);
    this.width=rect.width;this.height=rect.height;this.canvas.width=Math.max(1,Math.round(rect.width*dpr));this.canvas.height=Math.max(1,Math.round(rect.height*dpr));
    this.canvas.style.width=rect.width+'px';this.canvas.style.height=rect.height+'px';
    this.context?.setTransform(dpr,0,0,dpr,0,0);
  }
  onPointerMove(event){
    if(!this.isOpen||event.pointerType==='touch'||!this.context)return;
    const rect=this.element.getBoundingClientRect();const point={x:event.clientX-rect.left,y:event.clientY-rect.top};
    if(this.lastPoint){
      const dx=point.x-this.lastPoint.x,dy=point.y-this.lastPoint.y;
      const distance=Math.hypot(dx,dy);const steps=Math.min(36,Math.ceil(distance/3));
      for(let i=1;i<=steps;i++){
        const t=i/steps;const x=this.lastPoint.x+dx*t,y=this.lastPoint.y+dy*t;
        this.trail.push({x,y,age:0,life:this.reducedMotion?260:720});
      }
    }else this.trail.push({x:point.x,y:point.y,age:0,life:this.reducedMotion?260:720});
    this.lastPoint=point;
    if(this.trail.length>520)this.trail.splice(0,this.trail.length-420);
    this.startAnimation();
  }
  startAnimation(){
    if(!this.frame)this.frame=requestAnimationFrame(this.animate.bind(this));
  }
  animate(timestamp){
    this.frame=0;
    if(!this.context||!this.canvas)return;
    const dt=this.lastFrame?Math.min(32,timestamp-this.lastFrame):16.7;this.lastFrame=timestamp;
    const ctx=this.context;ctx.clearRect(0,0,this.width,this.height);
    let alive=0;
    for(let i=0;i<this.trail.length;i++){
      const point=this.trail[i];point.age+=dt;
      if(point.age>=point.life)continue;
      this.trail[alive++]=point;
      const fade=Math.pow(1-point.age/point.life,1.65);
      const previous=this.trail[i-1];
      if(!previous||Math.hypot(point.x-previous.x,point.y-previous.y)>5)continue;
      const alpha=fade*(this.reducedMotion?.22:.62);
      const dx=point.x-previous.x,dy=point.y-previous.y;
      const gradient=ctx.createLinearGradient(previous.x,previous.y,point.x,point.y);
      gradient.addColorStop(0,'rgba(160,194,255,0)');
      gradient.addColorStop(.28,'rgba(192,211,255,'+(alpha*.68)+')');
      gradient.addColorStop(.72,'rgba(226,237,255,'+(alpha*.78)+')');
      gradient.addColorStop(1,'rgba(198,177,255,'+(alpha*.38)+')');
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
      ctx.shadowColor='rgba(173,197,255,'+(alpha*.72)+')';ctx.shadowBlur=this.reducedMotion?5:19;
      ctx.strokeStyle=gradient;ctx.lineWidth=this.reducedMotion?7:19;
      ctx.beginPath();ctx.moveTo(previous.x,previous.y);ctx.lineTo(point.x,point.y);ctx.stroke();
      ctx.shadowBlur=0;ctx.globalAlpha=alpha*.48;ctx.strokeStyle='rgba(239,245,255,1)';
      ctx.lineWidth=this.reducedMotion?1.2:2.1;ctx.beginPath();ctx.moveTo(previous.x,previous.y);ctx.lineTo(point.x,point.y);ctx.stroke();
      ctx.restore();
    }
    this.trail.length=alive;
    if(alive)this.frame=requestAnimationFrame(this.animate.bind(this));else this.lastFrame=0;
  }
  onPointerLeave(){this.lastPoint=null;}
  onTransitionEnd(event){
    if(event.target===this.element&&event.pseudoElement==='::before'&&event.propertyName==='opacity'&&!this.isOpen)this.finishClose();
  }
  finishClose(){
    if(this.isOpen||!this.element||this.element.hidden)return;
    this.element.hidden=true;this.returnFocus?.focus({preventScroll:true});
  }
  onKeyDown(event){if(event.key==='Escape'&&this.isOpen){event.preventDefault();this.close();}}
  dispose(){
    if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;this.trail.length=0;
    this.resizeObserver?.disconnect();
    this.element?.removeEventListener('transitionend',this.onTransitionEnd);
    this.element?.removeEventListener('pointermove',this.onPointerMove);
    this.element?.removeEventListener('pointerleave',this.onPointerLeave);
    this.element?.removeEventListener('pointercancel',this.onPointerLeave);
    this.closeButton?.removeEventListener('click',this.onClose);
    document.removeEventListener('keydown',this.onKeyDown);
  }
}
