export class ExploreCallout {
  constructor(container,renderer){
    this.container=container;
    this.renderer=renderer;
    this.svg=container.querySelector('.explore-leader');
    this.path=this.svg?.querySelector('path');
    this.label=container.querySelector('.explore-label');
    this.update=this.update.bind(this);
    this.resizeObserver=new ResizeObserver(this.update);
    this.resizeObserver.observe(container);
    if(this.label)this.resizeObserver.observe(this.label);
    this.update();
  }

  update(){
    if(!this.svg||!this.path||!this.label)return;
    const bounds=this.container.getBoundingClientRect();
    if(bounds.width<1||bounds.height<1)return;
    const anchor=this.renderer.getPlanetTopAnchor();
    const labelBounds=this.label.getBoundingClientRect();
    const diagonal=Math.min(42,Math.max(28,bounds.height*.095));
    const elbowX=anchor.x-diagonal;
    const elbowY=anchor.y-diagonal;
    const lineStartX=Math.max(12,elbowX-labelBounds.width-14);
    const labelTop=Math.max(8,elbowY-labelBounds.height-9);
    this.svg.setAttribute('viewBox','0 0 '+bounds.width+' '+bounds.height);
    this.path.setAttribute('d','M '+anchor.x.toFixed(2)+' '+anchor.y.toFixed(2)
      +' L '+elbowX.toFixed(2)+' '+elbowY.toFixed(2)
      +' L '+lineStartX.toFixed(2)+' '+elbowY.toFixed(2));
    this.label.style.left=lineStartX.toFixed(2)+'px';
    this.label.style.top=labelTop.toFixed(2)+'px';
    this.label.classList.add('is-positioned');
  }

  dispose(){this.resizeObserver.disconnect();}
}
