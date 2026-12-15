export class PlanetScene {
  constructor(){this.rotation=0;this.pointerX=0;this.pointerY=0;this.elapsed=0;this.rotationSpeed=.045;}
  enter() { this.rotation=0; }
  update(delta,elapsed,input){this.elapsed=elapsed;this.rotation+=delta*(input.reducedMotion ? 0 : this.rotationSpeed);this.pointerX=input.pointerX;this.pointerY=input.pointerY;}
  render(renderer,elapsed){renderer.render(elapsed,{rotation:this.rotation,pointerX:this.pointerX,pointerY:this.pointerY});}
  resize() {}
  exit() {}
}