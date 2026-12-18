export class ScrollController {
  constructor() {
    this.root=document.documentElement;
    this.reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.active=false;
    this.frame=0;
    this.targetY=window.scrollY;
    this.lastInputAt=0;
    this.lastFrameAt=0;
    this.onWheel=this.onWheel.bind(this);
    this.onTouchStart=this.onTouchStart.bind(this);
    this.tick=this.tick.bind(this);
    window.addEventListener('wheel',this.onWheel,{passive:false});
    window.addEventListener('touchstart',this.onTouchStart,{passive:true});
  }
  onWheel(event) {
    if(this.reducedMotion||event.ctrlKey||Math.abs(event.deltaY)<.05)return;
    event.preventDefault();
    const scale=event.deltaMode===1?16:event.deltaMode===2?window.innerHeight:1;
    const delta=event.deltaY*scale*.82;
    const current=window.scrollY;
    if(!this.active)this.targetY=current;
    const maxY=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    this.targetY=Math.max(0,Math.min(maxY,this.targetY+delta));
    // Start with a clear immediate response, then ease the remaining distance over the same smooth curve.
    const immediateY=Math.max(0,Math.min(maxY,current+delta*.34));
    if(Math.abs(immediateY-current)>.1)window.scrollTo({top:immediateY,behavior:'instant'});
    this.lastInputAt=performance.now();
    if(!this.active){this.active=true;this.root.classList.add('is-wheel-smoothing');}
    if(!this.frame)this.frame=requestAnimationFrame(this.tick);
  }
  tick(now) {
    const current=window.scrollY;
    const delta=this.targetY-current;
    const frameDelta=Math.min(.05,Math.max(.001,(now-(this.lastFrameAt||now-16))*.001));
    this.lastFrameAt=now;
    const eased=current+delta*(1-Math.exp(-frameDelta*5));
    if(Math.abs(eased-current)>.1)window.scrollTo({top:Math.abs(delta)<.5?this.targetY:eased,behavior:'instant'});
    if(Math.abs(delta)<.65&&now-this.lastInputAt>140) {
      this.frame=0;this.active=false;this.lastFrameAt=0;
      this.root.classList.remove('is-wheel-smoothing');
      return;
    }
    this.frame=requestAnimationFrame(this.tick);
  }
  onTouchStart() {
    if(this.frame)cancelAnimationFrame(this.frame);
    this.frame=0;this.active=false;this.lastFrameAt=0;
    this.targetY=window.scrollY;
    this.root.classList.remove('is-wheel-smoothing');
  }
  dispose() {
    if(this.frame)cancelAnimationFrame(this.frame);
    this.frame=0;this.active=false;this.lastFrameAt=0;
    this.root.classList.remove('is-wheel-smoothing');
    window.removeEventListener('wheel',this.onWheel);
    window.removeEventListener('touchstart',this.onTouchStart);
  }
}
