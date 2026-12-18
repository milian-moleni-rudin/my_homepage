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

    // A compact 45-degree link from the planet's top silhouette, followed
    // by a horizontal line only slightly wider than the text.
    const diagonal=Math.min(42,Math.max(28,bounds.height*.095));
    const elbowX=anchor.x-diagonal;
    const elbowY=anchor.y-diagonal;
    const labelWidth=labelBounds.width;
    const labelHeight=labelBounds.height;
    const lineStartX=Math.max(12,elbowX-labelWidth-14);
    const labelTop=Math.max(8,elbowY-labelHeight-9);

    this.svg.setAttribute('viewBox','0 0 '+bounds.width+' '+bounds.height);
    const cornerRadius=7;
    const tangent=cornerRadius*Math.SQRT1_2;
    this.path.setAttribute('d','M '+anchor.x.toFixed(2)+' '+anchor.y.toFixed(2)
      +' L '+(elbowX+tangent).toFixed(2)+' '+(elbowY+tangent).toFixed(2)
      +' Q '+elbowX.toFixed(2)+' '+elbowY.toFixed(2)+' '+(elbowX-cornerRadius).toFixed(2)+' '+elbowY.toFixed(2)
      +' L '+lineStartX.toFixed(2)+' '+elbowY.toFixed(2));
    this.label.style.left=lineStartX.toFixed(2)+'px';
    this.label.style.top=labelTop.toFixed(2)+'px';
    this.label.classList?.add('is-positioned');
  }

  dispose(){
    this.resizeObserver.disconnect();
  }
}
