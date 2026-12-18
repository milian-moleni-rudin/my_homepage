export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;
    this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;
    this.onClose=this.close.bind(this);
    this.onKeyDown=this.onKeyDown.bind(this);
    this.onTransitionEnd=this.onTransitionEnd.bind(this);
    this.onPointerMove=this.onPointerMove.bind(this);
    this.onPointerDown=this.onPointerDown.bind(this);
    this.onPointerLeave=this.onPointerLeave.bind(this);
    this.onResize=this.onResize.bind(this);
    this.renderReflection=this.renderReflection.bind(this);
    this.pointer=null;
    this.target=null;
    this.frame=0;
    this.lastFrame=0;
    this.opacity=0;
    this.pressTime=0;
    this.pressStrength=0;
    this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.canvas=document.createElement('canvas');
    this.canvas.className='info-panel__light-trail';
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
    const left=parseFloat(surface.left)||0;
    const top=parseFloat(surface.top)||0;
    const right=parseFloat(surface.right)||0;
    const bottom=parseFloat(surface.bottom)||0;
    const width=Math.max(1,this.container.clientWidth-left-right);
    const height=Math.max(1,this.container.clientHeight-top-bottom);
    const x=Math.max(0,Math.min(100,(origin.x-left)/width*100));
    const y=Math.max(0,Math.min(100,(origin.y-top)/height*100));
    this.element.style.setProperty('--origin-x',x+'%');
    this.element.style.setProperty('--origin-y',y+'%');
    this.element.hidden=false;
    this.element.inert=false;
    this.element.setAttribute('aria-hidden','false');
    this.container.classList.add('is-panel-open');
    requestAnimationFrame(()=>{
      if(!this.isOpen)return;
      this.element.classList.add('is-open');
      this.closeButton?.focus({preventScroll:true});
    });
  }

  close(){
    if(!this.isOpen||!this.element)return;
    this.isOpen=false;
    this.element.classList.remove('is-open');
    this.element.inert=true;
    this.element.setAttribute('aria-hidden','true');
    this.container.classList.remove('is-panel-open');
    this.target=null;
    this.pointer=null;
    this.opacity=0;
    this.pressStrength=0;
    this.pressTime=0;
    this.lastFrame=0;
    if(this.frame)cancelAnimationFrame(this.frame);
    this.frame=0;
    this.context?.clearRect(0,0,this.width||0,this.height||0);
    if(this.reducedMotion)this.finishClose();
  }

  onResize(){
    if(!this.canvas||!this.element)return;
    const rect=this.element.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,1.25);
    this.width=rect.width;
    this.height=rect.height;
    const pixelWidth=Math.max(1,Math.round(rect.width*dpr));
    const pixelHeight=Math.max(1,Math.round(rect.height*dpr));
    if(this.canvas.width!==pixelWidth||this.canvas.height!==pixelHeight){
      this.canvas.width=pixelWidth;
      this.canvas.height=pixelHeight;
      this.context?.setTransform(dpr,0,0,dpr,0,0);
    }
  }

  setPointer(event){
    const rect=this.element.getBoundingClientRect();
    this.target={x:event.clientX-rect.left,y:event.clientY-rect.top};
    if(!this.pointer)this.pointer={...this.target};
  }

  onPointerMove(event){
    if(!this.isOpen||event.pointerType==='touch'||this.reducedMotion||!this.context)return;
    this.setPointer(event);
    this.opacity=Math.max(this.opacity,.48);
    this.wakeReflection();
  }

  onPointerDown(event){
    if(!this.isOpen||this.reducedMotion||!this.context)return;
    this.setPointer(event);
    this.opacity=Math.max(this.opacity,.58);
    this.pressTime=0;
    this.pressStrength=1;
    this.wakeReflection();
  }

  wakeReflection(){
    if(!this.frame){
      this.lastFrame=0;
      this.frame=requestAnimationFrame(this.renderReflection);
    }
  }

  drawReflectance(ctx,x,y,rx,ry,angle,alpha,colors){
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(rx,ry);
    const gradient=ctx.createRadialGradient(0,0,.02,0,0,1);
    gradient.addColorStop(0,colors[0].replace('ALPHA',String(alpha)));
    gradient.addColorStop(.38,colors[1].replace('ALPHA',String(alpha*.72)));
    gradient.addColorStop(.72,colors[2].replace('ALPHA',String(alpha*.22)));
    gradient.addColorStop(1,'rgba(90,125,190,0)');
    ctx.fillStyle=gradient;
    ctx.beginPath();
    ctx.arc(0,0,1,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  renderReflection(timestamp){
    this.frame=0;
    if(!this.context||!this.canvas||!this.isOpen)return;
    const dt=this.lastFrame?Math.min(32,timestamp-this.lastFrame):16.7;
    this.lastFrame=timestamp;
    let moving=false;
    if(this.target&&this.pointer){
      const dx=this.target.x-this.pointer.x;
      const dy=this.target.y-this.pointer.y;
      moving=Math.hypot(dx,dy)>.35;
      const ease=1-Math.exp(-dt/72);
      this.pointer.x+=dx*ease;
      this.pointer.y+=dy*ease;
      this.opacity=Math.max(this.opacity,.48);
    }else{
      this.opacity*=Math.exp(-dt/190);
    }
    if(this.pressStrength>0){
      this.pressTime+=dt;
      this.pressStrength=Math.max(0,1-this.pressTime/390);
    }

    const ctx=this.context;
    ctx.clearRect(0,0,this.width,this.height);
    if(this.opacity>.006&&this.pointer){
      const press=this.pressStrength;
      const intensity=this.opacity*(.3+press*.18);
      const dx=this.target&&this.pointer?this.target.x-this.pointer.x:0;
      const dy=this.target&&this.pointer?this.target.y-this.pointer.y:0;
      const direction=Math.atan2(dy,dx);
      const rx=224+Math.min(24,Math.hypot(dx,dy)*.1);
      const ry=76;
      ctx.save();
      ctx.globalCompositeOperation='screen';
      ctx.filter='blur(22px)';
      // Overlapping, edge-less reflectance fields alter the glass locally.
      // There is deliberately no stroke, cursor shape, or persistent paint.
      this.drawReflectance(ctx,this.pointer.x,this.pointer.y,rx*1.24,ry*.68,direction,intensity*.42,[
        'rgba(95,143,224,ALPHA)','rgba(79,115,192,ALPHA)','rgba(65,91,157,ALPHA)'
      ]);
      this.drawReflectance(ctx,this.pointer.x-rx*.32,this.pointer.y-ry*.25,rx*.9,ry*.82,direction-.48,intensity*.9,[
        'rgba(119,132,215,ALPHA)','rgba(104,119,197,ALPHA)','rgba(78,93,164,ALPHA)'
      ]);
      this.drawReflectance(ctx,this.pointer.x+rx*.28,this.pointer.y+ry*.2,rx*.84,ry*.92,direction+.38,intensity*.76,[
        'rgba(75,153,190,ALPHA)','rgba(76,127,178,ALPHA)','rgba(68,99,151,ALPHA)'
      ]);
      ctx.restore();
    }

    const stillMoving=this.target&&this.pointer&&Math.hypot(this.target.x-this.pointer.x,this.target.y-this.pointer.y)>.35;
    if(stillMoving||(!this.target&&this.opacity>.006)||this.pressStrength>.006){
      this.frame=requestAnimationFrame(this.renderReflection);
    }else if(!this.target){
      ctx.clearRect(0,0,this.width,this.height);
      this.pointer=null;
      this.lastFrame=0;
    }
  }

  onPointerLeave(){
    this.target=null;
    if(!this.frame&&this.opacity>.006&&!this.reducedMotion)this.wakeReflection();
  }

  onTransitionEnd(event){
    if(event.target===this.element&&event.pseudoElement==='::before'&&(event.propertyName==='clip-path'||event.propertyName==='-webkit-clip-path')&&!this.isOpen)this.finishClose();
  }

  finishClose(){
    if(this.isOpen||!this.element||this.element.hidden)return;
    this.element.hidden=true;
    this.returnFocus?.focus({preventScroll:true});
  }

  onKeyDown(event){
    if(event.key==='Escape'&&this.isOpen){
      event.preventDefault();
      this.close();
    }
  }

  dispose(){
    if(this.frame)cancelAnimationFrame(this.frame);
    this.frame=0;
    this.pointer=null;
    this.target=null;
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
