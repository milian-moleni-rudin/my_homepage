export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;this.onClose=this.close.bind(this);this.onKeyDown=this.onKeyDown.bind(this);
    this.onTransitionEnd=this.onTransitionEnd.bind(this);this.onPointerMove=this.onPointerMove.bind(this);
    this.onPointerLeave=this.onPointerLeave.bind(this);this.onResize=this.onResize.bind(this);
    this.particles=[];this.lastPoint=null;this.frame=0;this.lastFrame=0;this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
      const dx=point.x-this.lastPoint.x,dy=point.y-this.lastPoint.y;const distance=Math.hypot(dx,dy);
      const spacing=this.reducedMotion?9:5.5;const count=Math.min(24,Math.floor(distance/spacing));
      for(let i=1;i<=count;i++)this.spawnParticle(this.lastPoint.x+dx*i/(count+1),this.lastPoint.y+dy*i/(count+1),dx,dy);
    }else this.spawnParticle(point.x,point.y,0,0);
    this.lastPoint=point;this.startAnimation();
  }
  spawnParticle(x,y,dx,dy){
    if(this.particles.length>=260)this.particles.splice(0,this.particles.length-220);
    const angle=Math.random()*Math.PI*2;const speed=this.reducedMotion?0:.025+Math.random()*.11;
    const life=this.reducedMotion?260:560+Math.random()*480;
    this.particles.push({x,y,vx:Math.cos(angle)*speed+(dx*.0015),vy:Math.sin(angle)*speed+(dy*.0015),size:.55+Math.random()*1.45,phase:Math.random()*Math.PI*2,life,age:0,twinkle:.65+Math.random()*.35,hue:Math.random()});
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
    for(let i=0;i<this.particles.length;i++){
      const p=this.particles[i];p.age+=dt;if(p.age>=p.life)continue;
      const progress=p.age/p.life;const fade=Math.min(1,progress*7,(1-progress)*2.8);
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.997;p.vy*=.997;
      const shimmer=.56+.44*Math.sin(timestamp*.012+p.phase);const alpha=fade*shimmer*p.twinkle;
      const color=p.hue<.68?'225,240,255':p.hue<.88?'190,205,255':'255,211,235';
      ctx.globalAlpha=alpha*.22;ctx.fillStyle='rgba('+color+',1)';
      ctx.beginPath();ctx.arc(p.x,p.y,p.size*4.2,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=alpha*.88;ctx.fillStyle='rgba('+color+',1)';
      ctx.beginPath();ctx.arc(p.x,p.y,p.size*.72,0,Math.PI*2);ctx.fill();
      if(shimmer>.91){ctx.globalAlpha=alpha*.46;ctx.fillRect(p.x-p.size*2.2,p.y-.32,p.size*4.4,.64);ctx.fillRect(p.x-.32,p.y-p.size*2.2,.64,p.size*4.4);}
      this.particles[alive++]=p;
    }
    this.particles.length=alive;ctx.globalAlpha=1;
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
    if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;this.particles.length=0;
    this.resizeObserver?.disconnect();
    this.element?.removeEventListener('transitionend',this.onTransitionEnd);
    this.element?.removeEventListener('pointermove',this.onPointerMove);
    this.element?.removeEventListener('pointerleave',this.onPointerLeave);
    this.element?.removeEventListener('pointercancel',this.onPointerLeave);
    this.closeButton?.removeEventListener('click',this.onClose);
    document.removeEventListener('keydown',this.onKeyDown);
  }
}
