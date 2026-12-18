export class ExploreCallout {
  constructor(container,renderer){
    this.container=container;
    this.renderer=renderer;
    this.label=container.querySelector('.explore-label');
    this.update=this.update.bind(this);
    this.resizeObserver=new ResizeObserver(this.update);
    this.resizeObserver.observe(container);
    if(this.label)this.resizeObserver.observe(this.label);
    this.update();
  }

  update(){
    if(!this.label)return;
    const bounds=this.container.getBoundingClientRect();
    if(bounds.width<1||bounds.height<1)return;
    const anchor=this.renderer.getPlanetTopAnchor();
    const labelBounds=this.label.getBoundingClientRect();
    const left=Math.min(bounds.width-labelBounds.width-18,Math.max(18,anchor.x+34));
    const top=Math.max(18,anchor.y-labelBounds.height-22);
    this.label.style.left:left.toFixed(2)+'px';
    this.label.style.top:top.toFixed(2)+'px';
    this.label.classList?.add('is-positioned');
  }

  dispose(){
    this.resizeObserver.disconnect();
  }
}
