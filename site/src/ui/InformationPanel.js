export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;
    this.onClose=this.close.bind(this);this.onKeyDown=this.onKeyDown.bind(this);
    this.onTransitionEnd=this.onTransitionEnd.bind(this);this.onPointerMove=this.onPointerMove.bind(this);
    this.onPointerDown=this.onPointerDown.bind(this);this.onPointerLeave=this.onPointerLeave.bind(this);this.onResize=this.onResize.bind(this);
    this.renderBrush=this.renderBrush.bind(this);
    this.pointer=null;this.target=null;this.frame=0;this.lastFrame=0;
    this.opacity=0;this.pressTime=0;this.pressStrength=0;this.angle=0;
    this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.canvas=document.createElement('canvas');this.canvas.className='info-panel__light-trail';
    this.canvas.setAttribute('aria-hidden','true');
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
    this.target=null;this.pointer=null;this.opacity=0;this.pressStrength=0;this.pressTime=0;this.lastFrame=0;
    if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;
    this.context?.clearRect(0,0,this.width||0,this.height||0);
    if(this.reducedMotion)this.finishClose();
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
    this.opacity=Math.max(this.opacity,.76);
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
    if(!this.frame){this.lastFrame=0;this.frame=requestAnimationFrame(this.renderBrush);}
  }
  renderBrush(timestamp){
    this.frame=0;
    if(!this.context||!this.canvas||!this.isOpen)return;
    const dt=this.lastFrame?Math.min(32,timestamp-this.lastFrame):16.7;this.lastFrame=timestamp;
    if(this.target&&this.pointer){
      const dx=this.target.x-this.pointer.x,dy=this.target.y-this.pointer.y;
      const ease=1-Math.exp(-dt/52);
      this.pointer.x+=dx*ease;this.pointer.y+=dy*ease;
      if(Math.hypot(dx,dy)>.45){
        const targetAngle=Math.atan2(dy,dx);
        const angleDelta=Math.atan2(Math.sin(targetAngle-this.angle),Math.cos(targetAngle-this.angle));
        this.angle+=angleDelta*(1-Math.exp(-dt/68));
        this.opacity=Math.max(this.opacity,.76);
      }else this.opacity*=Math.exp(-dt/330);
    }else this.opacity*=Math.exp(-dt/260);
    if(this.pressStrength>0){this.pressTime+=dt;this.pressStrength=Math.max(0,1-this.pressTime/460);}
    const ctx=this.context;ctx.clearRect(0,0,this.width,this.height);
    if(this.opacity>.007&&this.pointer){
      const pulse=this.pressStrength;
      const strength=this.opacity;
      const length=176+pulse*24;
      const width=42+pulse*10;
      const alpha=strength*(.22+pulse*.035);
      ctx.save();
      ctx.globalCompositeOperation='screen';
      ctx.translate(this.pointer.x,this.pointer.y);
      ctx.rotate(this.angle);
      // One asymmetric, tapered stroke: broad in the middle, feathered at both ends.
      ctx.filter='blur(8px)';
      ctx.beginPath();
      ctx.moveTo(-length,-width*.08);
      ctx.bezierCurveTo(-length*.72,-width*.9,-length*.18,-width*1.04,length*.28,-width*.62);
      ctx.bezierCurveTo(length*.62,-width*.42,length*.91,-width*.14,length,width*.02);
      ctx.bezierCurveTo(length*.68,width*.34,length*.16,width*.86,-length*.34,width*.57);
      ctx.bezierCurveTo(-length*.72,width*.43,-length*.92,width*.2,-length,-width*.08);
      const body=ctx.createLinearGradient(-length,0,length,0);
      body.addColorStop(0,'rgba(89,133,204,0)');
      body.addColorStop(.18,'rgba(93,143,214,'+(alpha*.62)+')');
      body.addColorStop(.42,'rgba(139,153,220,'+(alpha*1.12)+')');
      body.addColorStop(.66,'rgba(111,131,204,'+(alpha*.88)+')');
      body.addColorStop(.88,'rgba(111,155,201,'+(alpha*.38)+')');
      body.addColorStop(1,'rgba(111,155,201,0)');
      ctx.fillStyle=body;ctx.fill();
      ctx.filter='none';
      // Uneven internal filaments create the moving, glass-like glimmer.
      const sheen=ctx.createLinearGradient(-length*.82,-width*.3,length*.78,width*.18);
      sheen.addColorStop(0,'rgba(157,190,255,0)');
      sheen.addColorStop(.25,'rgba(158,190,255,'+(alpha*.42)+')');
      sheen.addColorStop(.52,'rgba(203,190,255,'+(alpha*.72)+')');
      sheen.addColorStop(.78,'rgba(139,190,231,'+(alpha*.3)+')');
      sheen.addColorStop(1,'rgba(139,190,231,0)');
      ctx.strokeStyle=sheen;
      ctx.lineCap='round';
      ctx.lineJoin='round';
      ctx.lineWidth=13+pulse*3;
      ctx.beginPath();
      ctx.moveTo(-length*.76,-width*.12);
      ctx.bezierCurveTo(-length*.28,-width*.58,length*.06,width*.28,length*.76,-width*.22);
      ctx.stroke();
      ctx.globalAlpha=.72;
      ctx.lineWidth=5;
      ctx.beginPath();
      ctx.moveTo(-length*.56,width*.24);
      ctx.bezierCurveTo(-length*.12,width*.02,length*.28,-width*.38,length*.84,-width*.08);
      ctx.stroke();
      ctx.globalAlpha=1;
      ctx.restore();
    }
    const moving=this.target&&this.pointer&&Math.hypot(this.target.x-this.pointer.x,this.target.y-this.pointer.y)>.45;
    if(moving||this.opacity>.007||this.pressStrength>.007)this.frame=requestAnimationFrame(this.renderBrush);
    else{ctx.clearRect(0,0,this.width,this.height);this.pointer=null;this.target=null;this.lastFrame=0;}
  }
  onPointerLeave(){
    this.target=null;
    if(!this.frame&&this.opacity>.007&&!this.reducedMotion)this.wakeBrush();
  }
  onTransitionEnd(event){
    if(event.target===this.element&&event.pseudoElement==='::before'&&event.propertyName==='transform'&&!this.isOpen)this.finishClose();
  }
  finishClose(){
    if(this.isOpen||!this.element||this.element.hidden)return;
    this.element.hidden=true;this.returnFocus?.focus({preventScroll:true});
  }
  onKeyDown(event){if(event.key==='Escape'&&this.isOpen){event.preventDefault();this.close();}}
  dispose(){
    if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;
    this.pointer=null;this.target=null;this.resizeObserver?.disconnect();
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
