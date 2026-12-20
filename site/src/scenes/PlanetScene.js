export class PlanetScene {
  constructor(){this.rotation=0;this.pointerX=0;this.pointerY=0;this.dragRotationX=0;this.dragRotationY=0;this.elapsed=0;this.atmospherePulseX=0;this.atmospherePulseY=0;this.atmospherePulseAge=10;this.rotationSpeed=.068;this.reducedMotion=false;}
  enter(){this.rotation=0;}
  resetPose(){this.rotation=0;this.dragRotationX=0;this.dragRotationY=0;}
  setAtmospherePulse(x,y,age){this.atmospherePulseX=x;this.atmospherePulseY=y;this.atmospherePulseAge=age;}
  update(delta,elapsed,input,introProgress=1,introDirection=0){
    this.elapsed=elapsed;this.reducedMotion=input.reducedMotion;
    // Freeze at the start of reverse scrolling, before the planet begins to shrink.
    // Keep that exact orientation through the entire zoom-out; never reset on re-entry.
    if(introProgress>=.45&&introDirection>=0&&!input.reducedMotion&&!input.dragging)this.rotation+=delta*this.rotationSpeed;
    this.pointerX=input.pointerX;this.pointerY=input.pointerY;
    this.dragRotationX=input.dragRotationX;this.dragRotationY=input.dragRotationY;
  }
  render(renderer,elapsed,introProgress=1,atmosphereProgress=0,shipProgress=0){const t=this.reducedMotion?(introProgress>=.78?1:0):Math.max(0,Math.min(1,(introProgress-.45)/.33));const planetVisibility=t*t*(3-2*t);renderer.render(elapsed,{rotation:this.rotation+this.dragRotationY,pointerX:this.pointerX,pointerY:this.pointerY,dragRotationX:this.dragRotationX,planetVisibility,atmosphereProgress,shipProgress,reducedMotion:this.reducedMotion,atmospherePulseX:this.atmospherePulseX,atmospherePulseY:this.atmospherePulseY,atmospherePulseAge:this.atmospherePulseAge});}
  resize(){}
  exit(){}
}