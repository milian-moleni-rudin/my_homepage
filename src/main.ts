// @ts-nocheck
import * as THREE from 'three';

const canvas = document.querySelector<HTMLCanvasElement>('#world');
if (!canvas) throw new Error('Missing #world canvas');

const small = matchMedia('(max-width:760px)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#070a20');
scene.fog = new THREE.FogExp2('#070a20', .009);

const camera = new THREE.PerspectiveCamera(small ? 48 : 42, innerWidth / innerHeight, .1, 180);
camera.position.set(0, 1.1, small ? 13.8 : 12.2);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
const pixelCap = small ? .95 : 1.25;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pixelCap));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const world = new THREE.Group();
scene.add(world);
scene.add(new THREE.HemisphereLight('#aebeff', '#080b22', 1.05));

const keyLight = new THREE.DirectionalLight('#e5d7ff', 2.7);
keyLight.position.set(-5, 6, 8);
scene.add(keyLight);
const rimLight = new THREE.PointLight('#8c83ff', 22, 30);
rimLight.position.set(5, -2, -5);
scene.add(rimLight);

function makeGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(207,190,255,.55)');
  g.addColorStop(.24, 'rgba(132,111,238,.22)');
  g.addColorStop(.62, 'rgba(74,76,180,.055)');
  g.addColorStop(1, 'rgba(40,45,120,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
const glowTexture = makeGlowTexture();

function glow(parent: THREE.Object3D, color: THREE.ColorRepresentation, size: number, opacity: number): THREE.Sprite {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color, transparent: true, opacity,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  sprite.scale.setScalar(size);
  parent.add(sprite);
  return sprite;
}

// Distant star field: retained as part of the existing space environment.
const starCount = small ? 520 : 900;
const starPositions = new Float32Array(starCount * 3);
const starColors = new Float32Array(starCount * 3);
const palette = ['#e8e7e2', '#d7a3d8', '#9a8af0', '#7186ff', '#9bd8ed'].map(c => new THREE.Color(c));
for (let i = 0; i < starCount; i++) {
  const radius = 19 + Math.random() * 48;
  const azimuth = Math.random() * Math.PI * 2;
  const vertical = Math.random() * 2 - 1;
  const horizontal = Math.sqrt(1 - vertical * vertical);
  starPositions.set([
    Math.cos(azimuth) * horizontal * radius,
    vertical * radius * .72,
    Math.sin(azimuth) * horizontal * radius
  ], i * 3);
  const color = palette[Math.floor(Math.random() * palette.length)]!;
  starColors.set([color.r, color.g, color.b], i * 3);
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({
  size: .065, vertexColors: true, transparent: true, opacity: .84, depthWrite: false
})));

// Soft nebula layers behind the subject.
for (const layer of [
  { x: -9, y: 5, z: -17, w: 21, h: 14, color: '#5962c9', opacity: .27 },
  { x: 10, y: -5, z: -20, w: 22, h: 15, color: '#8c5eae', opacity: .2 },
  { x: 0, y: 10, z: -26, w: 25, h: 14, color: '#3e5bba', opacity: .16 }
]) {
  const cloud = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color: layer.color, transparent: true,
    opacity: layer.opacity, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  cloud.position.set(layer.x, layer.y, layer.z);
  cloud.scale.set(layer.w, layer.h, 1);
  scene.add(cloud);
}

// Planet body: a custom layered sphere with an atmospheric rim and subtle surface bands.
const planet = new THREE.Group();
world.add(planet);
const radius = small ? 2.55 : 2.85;
const bodyGeometry = new THREE.SphereGeometry(radius, 96, 72);
const bodyMaterial = new THREE.MeshStandardMaterial({
  color: '#8879b7', roughness: .88, metalness: .04,
  emissive: '#352b69', emissiveIntensity: .28
});
const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
planet.add(body);

const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(radius * 1.075, 72, 56),
  new THREE.MeshBasicMaterial({ color: '#8d8cff', transparent: true, opacity: .105, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })
);
planet.add(atmosphere);
glow(planet, '#8278ef', radius * 4.9, .56);

// Subtle surface arcs, not a navigation system: thin orbital traces around the planet.
const ringGroup = new THREE.Group();
ringGroup.rotation.set(1.12, -.18, -.24);
planet.add(ringGroup);
for (const ring of [
  { r: radius * 1.42, tube: .012, color: '#c4b1f1', opacity: .62 },
  { r: radius * 1.68, tube: .008, color: '#7889e8', opacity: .3 }
]) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(ring.r, ring.tube, 6, 220),
    new THREE.MeshBasicMaterial({ color: ring.color, transparent: true, opacity: ring.opacity, depthWrite: false })
  );
  ringGroup.add(mesh);
}

// One small moon follows a calm, elliptical orbit around the planet.
const moonOrbit = new THREE.Group();
moonOrbit.rotation.set(.82, .22, -.38);
planet.add(moonOrbit);
const moonPath = new THREE.Mesh(
  new THREE.TorusGeometry(radius * 1.9, .006, 4, 180),
  new THREE.MeshBasicMaterial({ color: '#a9a0d8', transparent: true, opacity: .24, depthWrite: false })
);
moonOrbit.add(moonPath);
const moon = new THREE.Mesh(
  new THREE.SphereGeometry(.19, 28, 22),
  new THREE.MeshStandardMaterial({ color: '#d7b6df', roughness: .82, emissive: '#4d315f', emissiveIntensity: .2 })
);
moon.position.set(radius * 1.9, 0, 0);
moonOrbit.add(moon);
glow(moon, '#c69bdc', .8, .36);

// Fine particles near the orbit add depth without introducing other destinations or vehicles.
const dustCount = small ? 90 : 150;
const dustPositions = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  const angle = Math.random() * Math.PI * 2;
  const r = radius * (1.25 + Math.random() * .95);
  dustPositions.set([
    Math.cos(angle) * r,
    (Math.random() - .5) * radius * .75,
    Math.sin(angle) * r
  ], i * 3);
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
  color: '#c9b9f1', size: .025, transparent: true, opacity: .62, depthWrite: false
}));
planet.add(dust);

let frame = 0;
let last = 0;
let yaw = 0, pitch = .08, distance = small ? 13.8 : 12.2;
let targetYaw = yaw, targetPitch = pitch, targetDistance = distance;
let dragging = false, lastX = 0, lastY = 0;
let elapsed = 0;
let needsRender = true;
let lastRenderAt = 0;
const renderSamples: number[] = [];
const renderCosts: number[] = [];
(window as Window & { __portfolioRenderSamples?: number[] }).__portfolioRenderSamples = renderSamples;
(window as Window & { __portfolioRenderCosts?: number[] }).__portfolioRenderCosts = renderCosts;

function updateCamera(dt: number): boolean {
  const ease = 1 - Math.exp(-dt * 5);
  yaw += (targetYaw - yaw) * ease; pitch += (targetPitch - pitch) * ease; distance += (targetDistance - distance) * ease;
  const horizontal = Math.cos(pitch) * distance;
  camera.position.set(Math.sin(yaw) * horizontal, Math.sin(pitch) * distance, Math.cos(yaw) * horizontal);
  camera.lookAt(0, 0, 0);
  return Math.abs(yaw-targetYaw)>.0005 || Math.abs(pitch-targetPitch)>.0005 || Math.abs(distance-targetDistance)>.001;
}

function tick(now: number): void {
  frame = 0;
  if (document.hidden) return;
  const dt = Math.min(.04, last ? (now - last) / 1000 : .016);
  last = now;
  if (!reduced) elapsed += dt;
  const cameraMoving = updateCamera(dt);

  if (!reduced) {
    body.rotation.y += dt * .035;
    ringGroup.rotation.y += dt * .012;
    moonOrbit.rotation.y += dt * .105;
    dust.rotation.y -= dt * .018;
    atmosphere.rotation.y -= dt * .012;
  }

  if (needsRender || !reduced) {
    const start = performance.now();
    renderer.render(scene, camera);
    const cost = performance.now() - start;
    renderCosts.push(cost);
    if (renderCosts.length > 180) renderCosts.shift();
    if (lastRenderAt) renderSamples.push(start - lastRenderAt);
    lastRenderAt = start;
    if (renderSamples.length > 180) renderSamples.shift();
    needsRender = false;
  }
  if (!reduced || cameraMoving) frame = requestAnimationFrame(tick);
}

function resize(): void {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth < 760 ? 48 : 42;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? .95 : 1.25));
  renderer.setSize(innerWidth, innerHeight, false);
  needsRender = true;
  if (!frame) frame = requestAnimationFrame(tick);
}
addEventListener('resize', resize, { passive: true });
canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  dragging = true; lastX = event.clientX; lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId); canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', event => {
  if (!dragging) return;
  const dx = event.clientX - lastX, dy = event.clientY - lastY;
  lastX = event.clientX; lastY = event.clientY;
  targetYaw -= dx * .004;
  targetPitch = THREE.MathUtils.clamp(targetPitch + dy * .003, -.9, .9);
  if (!frame) frame = requestAnimationFrame(tick);
});
function endDrag(event: PointerEvent): void {
  if (!dragging) return;
  dragging = false;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  canvas.style.cursor = 'grab';
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', event => {
  event.preventDefault();
  targetDistance = THREE.MathUtils.clamp(targetDistance + event.deltaY * .012, radius * 2.25, 27);
  if (!frame) frame = requestAnimationFrame(tick);
}, { passive: false });
canvas.style.cursor = 'grab';
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    last = 0;
    needsRender = true;
    if (!frame) frame = requestAnimationFrame(tick);
  } else if (frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
});
addEventListener('pagehide', () => {
  if (frame) cancelAnimationFrame(frame);
  renderer.dispose();
}, { once: true });

if (reduced) {
  renderer.render(scene, camera);
  needsRender = false;
} else {
  frame = requestAnimationFrame(tick);
}
