export class ScrollController {
  constructor() {
    this.root=document.documentElement;
    this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.active=false;
    this.frame=0;
    this.targetY=window.scrollY;
    this.lastInputAt=0;
    this.lastFrameAt=0;
    this.lastDirection=0;
    this.onWheel=this.onWheel.bind(this);
    this.onTouchStart=this.onTouchStart.bind(this);
    this.tick=this.tick.bind(this);
    window.addEventListener('wheel',this.onWheel,{passive:false});
    window.addEventListener('touchstart',this.onTouchStart,{passive:true});
  }
  onWheel(event) {
    if(this.root.classList.contains('is-about-open')){event.preventDefault();return;}
    if(this.reducedMotion||event.ctrlKey||Math.abs(event.deltaY)<.05)return;
    event.preventDefault();
    const scale=event.deltaMode===1?16:event.deltaMode===2?window.innerHeight:1;
    const delta=event.deltaY*scale*.82;
    const current=window.scrollY;
    const now=performance.now();
    const isNewGesture=!this.active||now-this.lastInputAt>120;
    const direction=Math.sign(delta);
    const reversing=!isNewGesture&&Math.abs(delta)>1.5&&this.lastDirection!==0&&direction!==this.lastDirection;
    const maxY=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    if(isNewGesture||reversing)this.targetY=current;
    this.targetY=Math.max(0,Math.min(maxY,this.targetY+delta));
    // Give the first input and every deliberate direction change an immediate, small response.
    // Continuing wheel events only update the target; the single RAF loop performs the easing.
    if(isNewGesture||reversing) {
      const kick=current+delta*(reversing?.78:.52);
      window.scrollTo(0,Math.max(0,Math.min(maxY,kick)));
    }
    if(Math.abs(delta)>1.5)this.lastDirection=direction;
    this.lastInputAt=now;
    if(!this.active){this.active=true;this.root.classList.add('is-wheel-smoothing');}
    if(!this.frame)this.frame=requestAnimationFrame(this.tick);
  }
  tick(now) {
    const current=window.scrollY;
    const delta=this.targetY-current;
    const frameDelta=Math.min(.05,Math.max(0,(now-(this.lastFrameAt||now-16))*.001));
    this.lastFrameAt=now;
    const eased=current+delta*(1-Math.exp(-frameDelta*17));
    if(Math.abs(eased-current)>.25)window.scrollTo(0,Math.abs(delta)<.5?this.targetY:eased);
    if(Math.abs(delta)<.65&&now-this.lastInputAt>90) {
      this.frame=0;this.active=false;this.lastFrameAt=0;this.lastDirection=0;
      this.root.classList.remove('is-wheel-smoothing');
      return;
    }
    this.frame=requestAnimationFrame(this.tick);
  }
  onTouchStart() {
    if(this.frame)cancelAnimationFrame(this.frame);
    this.frame=0;this.active=false;this.lastFrameAt=0;this.lastDirection=0;
    this.targetY=window.scrollY;
    this.root.classList.remove('is-wheel-smoothing');
  }
  dispose() {
    if(this.frame)cancelAnimationFrame(this.frame);
    this.frame=0;this.active=false;this.lastFrameAt=0;this.lastDirection=0;
    this.root.classList.remove('is-wheel-smoothing');
    window.removeEventListener('wheel',this.onWheel);
    window.removeEventListener('touchstart',this.onTouchStart);
  }
}
