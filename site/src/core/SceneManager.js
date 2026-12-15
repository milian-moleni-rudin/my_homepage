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

  update(delta, elapsed, input) { this.activeScene?.update?.(delta, elapsed, input); }
  render(renderer, elapsed) { this.activeScene?.render?.(renderer, elapsed); }
  resize(width, height) { this.activeScene?.resize?.(width, height); }
  dispose() { this.activeScene?.exit?.(this.renderer); this.activeScene = null; }
}