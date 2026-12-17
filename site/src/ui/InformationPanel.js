export class InformationPanel {
  constructor(container,returnFocus){
    this.container=container;this.returnFocus=returnFocus;
    this.element=container.querySelector('#information-panel');
    this.closeButton=this.element?.querySelector('.info-panel__close');
    this.isOpen=false;this.onClose=this.close.bind(this);this.onKeyDown=this.onKeyDown.bind(this);
    this.onTransitionEnd=this.onTransitionEnd.bind(this);this.onPointerMove=this.onPointerMove.bind(this);
    this.onPointerDown=this.onPointerDown.bind(this);this.onPointerLeave=this.onPointerLeave.bind(this);this.onResize=this.onResize.bind(this);
    this.pointer=null;this.target=null;this.frame=0;this.lastFrame=0;this.opacity=0;
    this.impactTime=0;this.impactStrength=0;this.impactOrigin=null;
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
    const rect=this.element.getBoundingClientRect();
    const x=Math.max(0,Math.min(rect.width,origin.x-rect.left));
    const y=Math.max(0,Math.min(rect.height,origin.y-rect.top));
    this.impactOrigin={x,y};this.impactTime=0;this.impactStrength=this.reducedMotion?0:1;
    this.pointer={x,y};this.target={x,y};this.opacity=this.reducedMotion?0:.28;
    const px=Math.max(0,Math.min(100,x/Math.max(1,rect.width)*100));
    const py=Math.max(0,Math.min(100,y/Math.max(1,rect.height)*100));
    this.element.style.setProperty('--origin-x',px+'%');
    this.element.style.setProperty('--origin-y',py+'%');
    this.element.hidden=false;this.element.inert=false;this.element.setAttribute('aria-hidden','false');
    this.container.classList.add('is-panel-open');
    requestAnimationFrame(()=>{if(!this.isOpen)return;this.element.classList.add('is-open');this.closeButton?.focus({preventScroll:true});});
    if(!this.reducedMotion)this.wakeBrush();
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
    this.opacity=Math.max(this.opacity,.58);
    this.wakeBrush();
  }
  onPointerDown(event){
    if(!this.isOpen||this.reducedMotion||!this.context)return;
    const rect=this.element.getBoundingClientRect();
    this.target={x:event.clientX-rect.left,y:event.clientY-rect.top};
    if(!this.pointer)this.pointer={...this.target};
    this.impactOrigin={...this.target};this.impactTime=0;this.impactStrength=1;
    this.opacity=Math.max(this.opacity,.62);
    this.wakeBrush();
  }
  wakeBrush(){
    if(!this.frame){this.lastFrame=0;this.frame=requestAnimationFrame(this.renderBrush.bind(this));}
  }
  drawImpact(ctx,dt){
    if(this.impactStrength<=.002||!this.impactOrigin)return;
    this.impactTime+=dt;
    const progress=Math.min(1,this.impactTime/920);
    const eased=1-Math.pow(1-progress,3);
    const fade=Math.pow(1-progress,1.35);
    const maxRadius=Math.min(Math.hypot(this.width,this.height)*.48,430);
    const radius=12+eased*maxRadius;
    const {x,y}=this.impactOrigin;
    ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='screen';
    // A refractive shockwave: two soft, offset spectral edges rather than a hard neon ring.
    for(let i=0;i<3;i++){
      const r=radius*(.78+i*.105);
      ctx.beginPath();ctx.ellipse(0,0,r,r*.72,-.16, -.72+i*.32, 1.05+i*.32);
      ctx.strokeStyle=i===0?'rgba(130,190,255,'+(fade*.16)+')':i===1?'rgba(226,238,255,'+(fade*.19)+')':'rgba(205,154,232,'+(fade*.075)+')';
      ctx.lineWidth=i===1?2.2:1.15;ctx.stroke();
    }
    const halo=ctx.createRadialGradient(0,0,radius*.58,0,0,radius*1.12);
    halo.addColorStop(0,'rgba(188,220,255,0)');
    halo.addColorStop(.72,'rgba(167,203,245,'+(fade*.018)+')');
    halo.addColorStop(.9,'rgba(222,239,255,'+(fade*.09)+')');
    halo.addColorStop(1,'rgba(171,151,226,0)');
    ctx.fillStyle=halo;ctx.fillRect(-radius*1.2,-radius,-radius*-2.4,radius*2);
    // Fine radial caustics stretch out from the click and dissolve quickly.
    ctx.lineWidth=.8;
    for(let i=0;i<18;i++){
      const a=i*Math.PI*2/18+.13;
      const inner=radius*(.64+(i%3)*.035),outer=inner+18+((i*13)%31);
      const sx=Math.cos(a),sy=Math.sin(a);
      const g=ctx.createLinearGradient(sx*inner,sy*inner,sx*outer,sy*outer);
      g.addColorStop(0,'rgba(174,207,255,0)');
      g.addColorStop(.48,'rgba(220,237,255,'+(fade*.12)+')');
      g.addColorStop(1,'rgba(162,185,235,0)');
      ctx.strokeStyle=g;ctx.beginPath();ctx.moveTo(sx*inner,sy*inner);ctx.lineTo(sx*outer,sy*outer);ctx.stroke();
    }
    ctx.restore();
    this.impactStrength=fade;
    if(progress>=1){this.impactStrength=0;this.impactOrigin=null;}
  }
  drawBrush(ctx){
    if(!this.pointer||this.opacity<=.002)return;
    const {x,y}=this.pointer;const strength=this.opacity;
    ctx.save();ctx.globalCompositeOperation='screen';ctx.translate(x,y);ctx.rotate(-.28);ctx.scale(1.55,.72);
    const glow=ctx.createRadialGradient(0,0,2,0,0,118);
    glow.addColorStop(0,'rgba(228,240,255,'+(strength*.10)+')');
    glow.addColorStop(.2,'rgba(171,207,248,'+(strength*.095)+')');
    glow.addColorStop(.52,'rgba(172,174,226,'+(strength*.045)+')');
    glow.addColorStop(1,'rgba(183,211,255,0)');
    ctx.fillStyle=glow;ctx.fillRect(-120,-120,240,240);
    // Broken, low-contrast arcs give the reflection a frosted, cut-glass edge.
    ctx.lineWidth=1;
    for(let i=0;i<4;i++){
      ctx.beginPath();ctx.ellipse(0,0,46+i*15,19+i*7,.04+i*.12,-.55+i*.28,1.15+i*.3);
      ctx.strokeStyle='rgba(222,237,255,'+(strength*(.055-i*.009))+')';ctx.stroke();
    }
    ctx.restore();
  }
  renderBrush(timestamp){
    this.frame=0;
    if(!this.context||!this.canvas||!this.isOpen)return;
    const dt=this.lastFrame?Math.min(32,timestamp-this.lastFrame):16.7;this.lastFrame=timestamp;
    if(this.target&&this.pointer){
      const ease=1-Math.exp(-dt/54);
      this.pointer.x+=(this.target.x-this.pointer.x)*ease;
      this.pointer.y+=(this.target.y-this.pointer.y)*ease;
      if(Math.hypot(this.target.x-this.pointer.x,this.target.y-this.pointer.y)>.35)this.opacity=Math.max(this.opacity,.58);
      else this.opacity*=Math.exp(-dt/520);
    }else this.opacity*=Math.exp(-dt/390);
    const ctx=this.context;ctx.clearRect(0,0,this.width,this.height);
    this.drawImpact(ctx,dt);this.drawBrush(ctx);
    const moving=this.target&&this.pointer&&Math.hypot(this.target.x-this.pointer.x,this.target.y-this.pointer.y)>.35;
    if(moving||this.opacity>.008||this.impactStrength>.008)this.frame=requestAnimationFrame(this.renderBrush.bind(this));
    else{ctx.clearRect(0,0,this.width,this.height);this.pointer=null;this.target=null;this.lastFrame=0;}
  }
  onPointerLeave(){
    this.target=null;
    if(!this.frame&&(this.opacity>.008||this.impactStrength>.008)&&!this.reducedMotion)this.wakeBrush();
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
