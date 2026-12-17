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
        this.trail.push({x1:this.lastPoint.x+dx*(i-1)/steps,y1:this.lastPoint.y+dy*(i-1)/steps,x2:x,y2:y,age:0,life:this.reducedMotion?260:760,tone:(i%7)/7});
      }
    }else this.trail.push({x1:point.x,y1:point.y,x2:point.x+.01,y2:point.y+.01,age:0,life:this.reducedMotion?260:760,tone:.35});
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
      const segment=this.trail[i];segment.age+=dt;
      if(segment.age>=segment.life)continue;
      this.trail[alive++]=segment;
      const fade=Math.pow(1-segment.age/segment.life,1.45);
      const alpha=fade*(this.reducedMotion ? .20 : .46);
      const width=this.reducedMotion?6:20;
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
      ctx.shadowColor='rgba(166,194,255,'+(alpha*.72)+')';
      ctx.shadowBlur=this.reducedMotion?4:18;
      ctx.strokeStyle='rgba(177,202,255,'+(alpha*.42)+')';
      ctx.lineWidth=width;
      ctx.beginPath();ctx.moveTo(segment.x1,segment.y1);ctx.lineTo(segment.x2,segment.y2);ctx.stroke();
      ctx.shadowBlur=this.reducedMotion?1:7;
      ctx.strokeStyle=segment.tone<.5
        ?'rgba(220,235,255,'+(alpha*.48)+')'
        :'rgba(207,196,255,'+(alpha*.34)+')';
      ctx.lineWidth=width*.48;
      ctx.beginPath();ctx.moveTo(segment.x1,segment.y1);ctx.lineTo(segment.x2,segment.y2);ctx.stroke();
      ctx.shadowBlur=0;ctx.strokeStyle='rgba(247,250,255,'+(alpha*.28)+')';
      ctx.lineWidth=this.reducedMotion?1:2.2;
      ctx.beginPath();ctx.moveTo(segment.x1,segment.y1);ctx.lineTo(segment.x2,segment.y2);ctx.stroke();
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
