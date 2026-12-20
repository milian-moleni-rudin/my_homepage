export class SceneManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.activeScene = null;
  }

  set(scene) {
    if (this.activeScene) this.activeScene.exit?.(this.renderer);
    this.activeScene = scene;
    this.activeScene?.enter?.(this.renderer);
    this.activeScene?.resize?.(this.renderer.width, this.renderer.height);
  }

  update(delta, elapsed, input, introProgress=1, introDirection=0) { this.activeScene?.update?.(delta, elapsed, input, introProgress, introDirection); }
  render(renderer, elapsed, introProgress=1, atmosphereProgress=0, shipProgress=0) { this.activeScene?.render?.(renderer, elapsed, introProgress, atmosphereProgress, shipProgress); }
  resize(width, height) { this.activeScene?.resize?.(width, height); }
  dispose() { this.activeScene?.exit?.(this.renderer); this.activeScene = null; }
}