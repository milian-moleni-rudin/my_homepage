export class Input {
  constructor(element) {
    this.element=element;this.pointerX=0;this.pointerY=0;this.targetX=0;this.targetY=0;
    this.dragRotationX=0;this.dragRotationY=0;this.dragging=false;this.lastPointerX=0;this.lastPointerY=0;this.pointerDownX=0;this.pointerDownY=0;this.onTap=null;this.velocityX=0;this.velocityY=0;this.lastMoveTime=0;
    this.keys=new Set();this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;this.multiTouchScrolling=false;this.suppressNextTouchTap=false;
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
  onPointerDown(event){
    // A two-finger gesture belongs to page scrolling, never to planet rotation.
    if(event.pointerType==='touch'&&this.multiTouchScrolling)return;
    // The entire scene is a grab surface: dragging can begin anywhere on the canvas.
    if(event.button!==0)return;
    this.dragging=true;this.velocityX=0;this.velocityY=0;this.lastMoveTime=performance.now();this.lastPointerX=event.clientX;this.lastPointerY=event.clientY;this.pointerDownX=event.clientX;this.pointerDownY=event.clientY;
    this.element.classList.add('is-dragging');
    this.element.setPointerCapture?.(event.pointerId);
  }
  onPointerMove(event){
    if(event.pointerType==='touch'&&this.multiTouchScrolling)return;
    if(this.dragging){
      const dx=event.clientX-this.lastPointerX,dy=event.clientY-this.lastPointerY;
      this.lastPointerX=event.clientX;this.lastPointerY=event.clientY;
      const sensitivity=.00265;
      this.dragRotationY+=dx*sensitivity;
      this.dragRotationX=Math.max(-.72,Math.min(.72,this.dragRotationX+dy*sensitivity*.78));
      return;
    }
    const rect=this.element.getBoundingClientRect();
    this.targetX=((event.clientX-rect.left)/rect.width-.5)*2;
    this.targetY=((event.clientY-rect.top)/rect.height-.5)*2;
  }
  onPointerUp(event){
    const suppressTouchTap=event.pointerType==='touch'&&this.suppressNextTouchTap;
    const moved=Math.hypot(event.clientX-this.pointerDownX,event.clientY-this.pointerDownY);this.dragging=false;this.velocityX=0;this.velocityY=0;this.element.classList.remove('is-dragging');if(!suppressTouchTap&&event.type!=='pointercancel'&&moved<6)this.onTap?.(event);
    if(event.pointerId!==undefined&&this.element.hasPointerCapture?.(event.pointerId))this.element.releasePointerCapture(event.pointerId);
  }
  onPointerLeave(){if(this.dragging)return;this.targetX=0;this.targetY=0;this.keys.clear();}
  resetOrientation(){
    this.dragRotationX=0;this.dragRotationY=0;this.velocityX=0;this.velocityY=0;
    this.pointerX=0;this.pointerY=0;this.targetX=0;this.targetY=0;this.keys.clear();
  }
  onKeyDown(event){
    if(this.reducedMotion)return;
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key))return;
    event.preventDefault();
    if(event.key==='Home'){this.resetOrientation();return;}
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
    // The scene owns idle rotation; input only changes orientation while the pointer is held.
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