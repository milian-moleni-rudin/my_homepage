export class Input {
  constructor(element) {
    this.element = element;
    this.pointerX = 0;
    this.pointerY = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.keys = new Set();
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerLeave = this.onPointerLeave.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    element.addEventListener('pointermove', this.onPointerMove, { passive: true });
    element.addEventListener('pointerleave', this.onPointerLeave, { passive: true });
    element.addEventListener('keydown', this.onKeyDown);
    element.addEventListener('keyup', this.onKeyUp);
    element.addEventListener('blur', this.onPointerLeave);
  }

  onPointerMove(event) {
    if (this.reducedMotion) return;
    const rect = this.element.getBoundingClientRect();
    this.targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    this.targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  }

  onPointerLeave() { this.targetX = 0; this.targetY = 0; this.keys.clear(); }

  onKeyDown(event) {
    if (this.reducedMotion) return;
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') { this.targetX = 0; this.targetY = 0; this.keys.clear(); return; }
    this.keys.add(event.key);
    this.targetX = (this.keys.has('ArrowRight') ? .55 : 0) - (this.keys.has('ArrowLeft') ? .55 : 0);
    this.targetY = (this.keys.has('ArrowDown') ? .45 : 0) - (this.keys.has('ArrowUp') ? .45 : 0);
  }

  onKeyUp(event) {
    this.keys.delete(event.key);
    this.targetX = (this.keys.has('ArrowRight') ? .55 : 0) - (this.keys.has('ArrowLeft') ? .55 : 0);
    this.targetY = (this.keys.has('ArrowDown') ? .45 : 0) - (this.keys.has('ArrowUp') ? .45 : 0);
  }

  update(delta) {
    const easing = 1 - Math.exp(-delta * 2.8);
    this.pointerX += (this.targetX - this.pointerX) * easing;
    this.pointerY += (this.targetY - this.pointerY) * easing;
  }

  dispose() {
    this.element.removeEventListener('pointermove', this.onPointerMove);
    this.element.removeEventListener('pointerleave', this.onPointerLeave);
    this.element.removeEventListener('keydown', this.onKeyDown);
    this.element.removeEventListener('keyup', this.onKeyUp);
    this.element.removeEventListener('blur', this.onPointerLeave);
  }
}