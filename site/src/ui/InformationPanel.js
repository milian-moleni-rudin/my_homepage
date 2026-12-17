export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;this.onClose=this.close.bind(this);this.onKeyDown=this.onKeyDown.bind(this);
    this.onTransitionEnd=this.onTransitionEnd.bind(this);this.onPointerMove=this.onPointerMove.bind(this);
    this.onPointerDown=this.onPointerDown.bind(this);this.onPointerLeave=this.onPointerLeave.bind(this);this.onResize=this.onResize.bind(this);
    this.pointer=null;this.target=null;this.frame=0;this.lastFrame=0;this.opacity=0;this.pressTime=0;this.pressStrength=0;this.trailEnergy=0;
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
    if(!this.isOpen||this.reducedMotion||!this.context)return;
    const rect=this.element.getBoundingClientRect();
    this.target={x:event.clientX-rect.left,y:event.clientY-rect.top};
    if(!this.pointer)this.pointer={...this.target};
    this.opacity=1;
    this.wakeBrush();
  }
  onPointerDown(event){
    if(!this.isOpen||this.reducedMotion||!this.context)return;
    const rect=this.element.getBoundingClientRect();
    this.target={x:event.clientX-rect.left,y:event.clientY-rect.top};
    if(!this.pointer)this.pointer={...this.target};
    this.pressTime=0;this.pressStrength=1;this.opacity=Math.max(this.opacity,.9);
    this.wakeBrush();
  }
  wakeBrush(){
    if(!this.frame){this.lastFrame=0;this.frame=requestAnimationFrame(this.renderBrush.bind(this));}
  }
  drawBrush(ctx,from,to,alpha){
    const dx=to.x-from.x,dy=to.y-from.y;
    const distance=Math.hypot(dx,dy);
    if(distance<.25)return;
    const steps=Math.max(1,Math.ceil(distance/13));
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.globalCompositeOperation='screen';
    for(let i=1;i<=steps;i++){
      const t=i/steps,x=from.x+dx*t,y=from.y+dy*t;
      const r=ctx.createRadialGradient(x,y,0,x,y,58);
      r.addColorStop(0,'rgba(205,222,245,'+(alpha*.20)+')');
      r.addColorStop(.38,'rgba(155,190,229,'+(alpha*.13)+')');
      r.addColorStop(.78,'rgba(174,180,224,'+(alpha*.045)+')');
      r.addColorStop(1,'rgba(174,190,230,0)');
      ctx.fillStyle=r;ctx.beginPath();ctx.ellipse(x,y,58,33,Math.atan2(dy,dx),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  renderBrush(timestamp){
    this.frame=0;
    if(!this.context||!this.canvas)return;
    const dt=this.lastFrame?Math.min(32,timestamp-this.lastFrame):16.7;this.lastFrame=timestamp;
    const ctx=this.context;
    // Fade the existing paint evenly; only the short-lived canvas image is retained.
    ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,'+(1-Math.exp(-dt/430))+')';ctx.fillRect(0,0,this.width,this.height);ctx.restore();
    let moving=false;
    if(this.target&&this.pointer){
      const previous={x:this.pointer.x,y:this.pointer.y};
      const ease=1-Math.exp(-dt/42);
      this.pointer.x+=(this.target.x-this.pointer.x)*ease;
      this.pointer.y+=(this.target.y-this.pointer.y)*ease;
      moving=Math.hypot(this.target.x-this.pointer.x,this.target.y-this.pointer.y)>.45;
      if(moving){this.drawBrush(ctx,previous,this.pointer,.62);this.trailEnergy=1;}
    }
    if(this.pressStrength>0){
      this.pressTime+=dt;this.pressStrength=Math.max(0,1-this.pressTime/460);
      const radius=34+this.pressTime*.075;
      const glow=ctx.createRadialGradient(this.pointer.x,this.pointer.y,0,this.pointer.x,this.pointer.y,radius);
      glow.addColorStop(0,'rgba(210,225,245,'+(this.pressStrength*.11)+')');
      glow.addColorStop(.55,'rgba(160,190,228,'+(this.pressStrength*.055)+')');
      glow.addColorStop(1,'rgba(160,190,228,0)');
      ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=glow;
      ctx.fillRect(this.pointer.x-radius,this.pointer.y-radius,radius*2,radius*2);ctx.restore();
    }
    const fading=!moving&&(this.pointer||this.pressStrength>0);
    if(moving||fading||this.pressStrength>.008)this.frame=requestAnimationFrame(this.renderBrush.bind(this));
    else{
      ctx.clearRect(0,0,this.width,this.height);
      this.pointer=null;this.target=null;this.lastFrame=0;this.trailEnergy=0;
    }
  }
  onPointerLeave(){
    this.target=null;
    if(!this.frame&&this.pointer&&!this.reducedMotion)this.wakeBrush();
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
