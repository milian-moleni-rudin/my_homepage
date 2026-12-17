export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;this.onClose=this.close.bind(this);this.onKeyDown=this.onKeyDown.bind(this);
    this.onTransitionEnd=this.onTransitionEnd.bind(this);this.onPointerMove=this.onPointerMove.bind(this);
    this.onPointerLeave=this.onPointerLeave.bind(this);this.onResize=this.onResize.bind(this);
    this.lastPoint=null;this.frame=0;this.lastFrame=0;this.fadeElapsed=0;
    this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.canvas=document.createElement('canvas');this.canvas.className='info-panel__light-trail';this.canvas.setAttribute('aria-hidden','true');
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
    const rect=this.element.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,1.35);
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
    const events=event.getCoalescedEvents?event.getCoalescedEvents():[event];
    const ctx=this.context;
    ctx.save();ctx.globalCompositeOperation='screen';ctx.lineCap='round';ctx.lineJoin='round';
    ctx.shadowColor='rgba(160,190,255,.12)';ctx.shadowBlur=this.reducedMotion?2:10;
    ctx.strokeStyle='rgba(176,204,255,.075)';ctx.lineWidth=this.reducedMotion?12:42;
    for(let i=0;i<events.length;i++){
      const point={x:events[i].clientX-rect.left,y:events[i].clientY-rect.top};
      if(this.lastPoint){
        const midX=(this.lastPoint.x+point.x)*.5,midY=(this.lastPoint.y+point.y)*.5;
        ctx.beginPath();ctx.moveTo(this.lastPoint.x,this.lastPoint.y);
        ctx.quadraticCurveTo(this.lastPoint.x,this.lastPoint.y,midX,midY);ctx.stroke();
        ctx.beginPath();ctx.moveTo(midX,midY);ctx.lineTo(point.x,point.y);ctx.stroke();
      }
      this.lastPoint=point;
    }
    ctx.shadowBlur=0;ctx.strokeStyle='rgba(210,225,255,.055)';ctx.lineWidth=this.reducedMotion?5:21;
    if(events.length&&this.lastPoint){
      ctx.beginPath();ctx.moveTo(this.lastPoint.x,this.lastPoint.y);ctx.lineTo(this.lastPoint.x+.01,this.lastPoint.y+.01);ctx.stroke();
    }
    ctx.restore();
    this.startFade();
  }
  startFade(){
    this.fadeElapsed=0;
    if(!this.frame&&!this.reducedMotion)this.frame=requestAnimationFrame(this.fadeTrail.bind(this));
  }
  fadeTrail(timestamp){
    this.frame=0;
    if(!this.context||!this.canvas)return;
    const dt=this.lastFrame?Math.min(40,timestamp-this.lastFrame):16.7;this.lastFrame=timestamp;this.fadeElapsed+=dt;
    const ctx=this.context;
    ctx.save();ctx.globalCompositeOperation='destination-out';
    ctx.fillStyle='rgba(0,0,0,'+(1-Math.pow(.965,dt/16.7))+')';
    ctx.fillRect(0,0,this.width,this.height);ctx.restore();
    if(this.isOpen&&this.fadeElapsed<1250)this.frame=requestAnimationFrame(this.fadeTrail.bind(this));else{ctx.clearRect(0,0,this.width,this.height);this.lastFrame=0;this.fadeElapsed=0;}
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
    if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;this.lastPoint=null;
    this.resizeObserver?.disconnect();
    this.element?.removeEventListener('transitionend',this.onTransitionEnd);
    this.element?.removeEventListener('pointermove',this.onPointerMove);
    this.element?.removeEventListener('pointerleave',this.onPointerLeave);
    this.element?.removeEventListener('pointercancel',this.onPointerLeave);
    this.closeButton?.removeEventListener('click',this.onClose);
    document.removeEventListener('keydown',this.onKeyDown);
  }
}
