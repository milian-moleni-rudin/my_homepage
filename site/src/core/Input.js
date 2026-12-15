export class Input {
  constructor(element) {
    this.element=element;this.pointerX=0;this.pointerY=0;this.targetX=0;this.targetY=0;
    this.dragRotationX=0;this.dragRotationY=0;this.dragging=false;this.lastPointerX=0;this.lastPointerY=0;this.velocityX=0;this.velocityY=0;this.lastMoveTime=0;
    this.keys=new Set();this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onPointerMove=this.onPointerMove.bind(this);this.onPointerLeave=this.onPointerLeave.bind(this);
    this.onPointerDown=this.onPointerDown.bind(this);this.onPointerUp=this.onPointerUp.bind(this);
    this.onKeyDown=this.onKeyDown.bind(this);this.onKeyUp=this.onKeyUp.bind(this);
    element.addEventListener('pointermove',this.onPointerMove,{passive:true});
    element.addEventListener('pointerleave',this.onPointerLeave,{passive:true});
    element.addEventListener('pointerdown',this.onPointerDown);
    element.addEventListener('pointerup',this.onPointerUp);
    element.addEventListener('pointercancel',this.onPointerUp);
    element.addEventListener('keydown',this.onKeyDown);element.addEventListener('keyup',this.onKeyUp);
    element.addEventListener('blur',this.onPointerLeave);
  }
  isOnPlanet(clientX,clientY){
    const rect=this.element.getBoundingClientRect();
    const x=clientX-(rect.left+rect.width*.5),y=clientY-(rect.top+rect.height*.5);
    const fov=Math.PI/4.2;
    const projectedRadius=(rect.height*.5)/(7.25*Math.tan(fov*.5));
    const radius=projectedRadius*1.045;
    return x*x+y*y<=radius*radius;
  }
  onPointerDown(event){
    if(event.button!==0||!this.isOnPlanet(event.clientX,event.clientY))return;
    this.dragging=true;this.velocityX=0;this.velocityY=0;this.lastMoveTime=performance.now();this.lastPointerX=event.clientX;this.lastPointerY=event.clientY;
    this.element.classList.add('is-dragging');
    this.element.setPointerCapture?.(event.pointerId);
  }
  onPointerMove(event){
    if(this.reducedMotion)return;
    if(this.dragging){
      const dx=event.clientX-this.lastPointerX,dy=event.clientY-this.lastPointerY;
      this.lastPointerX=event.clientX;this.lastPointerY=event.clientY;
      const now=performance.now(),dt=Math.max(.008,Math.min((now-this.lastMoveTime)*.001,.05));
      this.lastMoveTime=now;
      const vx=dx*.006/dt,vy=dy*.0045/dt;
      this.velocityY=this.velocityY*.35+vx*.65;
      this.velocityX=this.velocityX*.35+vy*.65;
      this.dragRotationY+=dx*.006;
      this.dragRotationX=Math.max(-.72,Math.min(.72,this.dragRotationX+dy*.0045));
      return;
    }
    const rect=this.element.getBoundingClientRect();
    this.targetX=((event.clientX-rect.left)/rect.width-.5)*2;
    this.targetY=((event.clientY-rect.top)/rect.height-.5)*2;
  }
  onPointerUp(event){
    this.dragging=false;this.element.classList.remove('is-dragging');
    if(event.pointerId!==undefined&&this.element.hasPointerCapture?.(event.pointerId))this.element.releasePointerCapture(event.pointerId);
  }
  onPointerLeave(){if(this.dragging)return;this.targetX=0;this.targetY=0;this.keys.clear();}
  onKeyDown(event){
    if(this.reducedMotion)return;
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key))return;
    event.preventDefault();
    if(event.key==='Home'){this.targetX=0;this.targetY=0;this.dragRotationX=0;this.dragRotationY=0;this.velocityX=0;this.velocityY=0;this.keys.clear();return;}
    this.keys.add(event.key);
    this.targetX=(this.keys.has('ArrowRight')?0.55:0)-(this.keys.has('ArrowLeft')?0.55:0);
    this.targetY=(this.keys.has('ArrowDown')?0.45:0)-(this.keys.has('ArrowUp')?0.45:0);
  }
  onKeyUp(event){
    this.keys.delete(event.key);
    this.targetX=(this.keys.has('ArrowRight')?0.55:0)-(this.keys.has('ArrowLeft')?0.55:0);
    this.targetY=(this.keys.has('ArrowDown')?0.45:0)-(this.keys.has('ArrowUp')?0.45:0);
  }
  update(delta){
    const easing=1-Math.exp(-delta*2.8);
    this.pointerX+=(this.targetX-this.pointerX)*easing;
    this.pointerY+=(this.targetY-this.pointerY)*easing;
    if(!this.dragging&&!this.reducedMotion){
      this.dragRotationY+=this.velocityY*delta;
      this.dragRotationX=Math.max(-.72,Math.min(.72,this.dragRotationX+this.velocityX*delta));
      const damping=Math.exp(-delta*2.35);
      this.velocityX*=damping;this.velocityY*=damping;
      if(Math.abs(this.velocityX)<.002)this.velocityX=0;
      if(Math.abs(this.velocityY)<.002)this.velocityY=0;
    }
  }
  dispose(){
    this.element.removeEventListener('pointermove',this.onPointerMove);
    this.element.removeEventListener('pointerleave',this.onPointerLeave);
    this.element.removeEventListener('pointerdown',this.onPointerDown);
    this.element.removeEventListener('pointerup',this.onPointerUp);
    this.element.removeEventListener('pointercancel',this.onPointerUp);
    this.element.removeEventListener('keydown',this.onKeyDown);
    this.element.removeEventListener('keyup',this.onKeyUp);
    this.element.removeEventListener('blur',this.onPointerLeave);
  }
}