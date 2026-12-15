// @ts-nocheck
import * as THREE from 'three';

const canvas = document.querySelector<HTMLCanvasElement>('#world');
if (!canvas) throw new Error('Missing #world canvas');

const small = matchMedia('(max-width:760px)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#070a20');
scene.fog = new THREE.FogExp2('#070a20', .006);

const camera = new THREE.PerspectiveCamera(small ? 46 : 39, innerWidth / innerHeight, .1, 220);
camera.position.set(0, .35, small ? 13.4 : 11.6);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? .9 : 1.15));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const sceneRoot = new THREE.Group();
scene.add(sceneRoot);
scene.add(new THREE.HemisphereLight('#b8d5ff', '#080b22', 1.12));

const keyLight = new THREE.DirectionalLight('#e4e6ff', 3.1);
keyLight.position.set(-7, 5, 9);
scene.add(keyLight);
const rimLight = new THREE.PointLight('#728cff', 34, 42);
rimLight.position.set(7, -3, -7);
scene.add(rimLight);
const warmFill = new THREE.PointLight('#b48be9', 10, 32);
warmFill.position.set(-8, -5, 4);
scene.add(warmFill);

function makeGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(207,220,255,.62)');
  g.addColorStop(.24, 'rgba(132,157,255,.25)');
  g.addColorStop(.62, 'rgba(74,94,200,.06)');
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

// Lightweight deterministic value-noise used to paint the planet and its cloud layer.
function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + 74.7) * 43758.5453;
  return n - Math.floor(n);
}
function smooth(t: number): number { return t * t * (3 - 2 * t); }
function noise(x: number, y: number, scale: number): number {
  const px = x * scale, py = y * scale;
  const ix = Math.floor(px), iy = Math.floor(py);
  const fx = smooth(px - ix), fy = smooth(py - iy);
  const a = hash(ix, iy), b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, fx), THREE.MathUtils.lerp(c, d, fx), fy);
}
function fbm(x: number, y: number, scales: number[]): number {
  let total = 0, weight = 0, amplitude = .56;
  for (const scale of scales) {
    total += noise(x, y, scale) * amplitude;
    weight += amplitude;
    amplitude *= .5;
  }
  return total / weight;
}

function makeSurfaceTexture(): THREE.CanvasTexture {
  const width = 1536, height = 768;
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const image = ctx.createImageData(width, height);
  const colors = [
    [5, 19, 53], [9, 43, 91], [13, 75, 126],
    [28, 103, 151], [55, 119, 158], [91, 128, 169]
  ];
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const broad = fbm(u, v, [3, 6, 12, 24, 48]);
      const detail = fbm(u + 1.7, v - 2.4, [18, 36, 72]);
      const ridges = Math.sin((v * 8 + broad * 2.7 + detail * .55) * Math.PI) * .5 + .5;
      const field = broad * .74 + detail * .13 + ridges * .13;
      const band = Math.max(0, Math.min(1, (field - .27) / .55)) * (colors.length - 1);
      const index = Math.min(colors.length - 2, Math.floor(band));
      const blend = smooth(band - index);
      const shade = .76 + broad * .34 + detail * .1;
      const i = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        image.data[i + channel] = Math.min(255, THREE.MathUtils.lerp(colors[index][channel], colors[index + 1][channel], blend) * shade);
      }
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  // Long, soft planetary streaks add visible structure without looking like flat stripes.
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 13; i++) {
    const y = (i / 13) * height + Math.sin(i * 2.1) * 28;
    const gradient = ctx.createLinearGradient(0, y - 45, 0, y + 45);
    gradient.addColorStop(0, 'rgba(130,190,224,0)');
    gradient.addColorStop(.5, 'rgba(130,190,224,.12)');
    gradient.addColorStop(1, 'rgba(130,190,224,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, y - 45, width, 90);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function makeCloudTexture(): THREE.CanvasTexture {
  const width = 1536, height = 768;
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const image = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const large = fbm(u + 4.1, v + 1.8, [4, 8, 16, 32, 64]);
      const wisps = fbm(u - 2.3, v + 5.2, [22, 44, 88]);
      const pattern = large * .78 + wisps * .22;
      const edge = THREE.MathUtils.smoothstep(pattern, .52, .69);
      const alpha = Math.pow(edge, 1.45) * 176;
      const i = (y * width + x) * 4;
      image.data[i] = 190 + wisps * 55;
      image.data[i + 1] = 210 + wisps * 35;
      image.data[i + 2] = 255;
      image.data[i + 3] = alpha;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

// Distant star field and soft nebula: keep the world quiet around the much larger planet.
const starCount = small ? 520 : 900;
const starPositions = new Float32Array(starCount * 3);
const starColors = new Float32Array(starCount * 3);
const palette = ['#e8e7e2', '#d7a3d8', '#9a8af0', '#7186ff', '#9bd8ed'].map(c => new THREE.Color(c));
for (let i = 0; i < starCount; i++) {
  const distance = 25 + Math.random() * 58;
  const azimuth = Math.random() * Math.PI * 2;
  const vertical = Math.random() * 2 - 1;
  const horizontal = Math.sqrt(1 - vertical * vertical);
  starPositions.set([
    Math.cos(azimuth) * horizontal * distance,
    vertical * distance * .72,
    Math.sin(azimuth) * horizontal * distance
  ], i * 3);
  const color = palette[Math.floor(Math.random() * palette.length)]!;
  starColors.set([color.r, color.g, color.b], i * 3);
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({
  size: .07, vertexColors: true, transparent: true, opacity: .84, depthWrite: false
})));

for (const layer of [
  { x: -12, y: 7, z: -24, w: 25, h: 17, color: '#5962c9', opacity: .24 },
  { x: 13, y: -7, z: -27, w: 27, h: 18, color: '#8c5eae', opacity: .18 },
  { x: 0, y: 13, z: -32, w: 30, h: 17, color: '#3e5bba', opacity: .14 }
]) {
  const nebula = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color: layer.color, transparent: true,
    opacity: layer.opacity, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  nebula.position.set(layer.x, layer.y, layer.z);
  nebula.scale.set(layer.w, layer.h, 1);
  scene.add(nebula);
}

// A single monumental world: textured oceanic surface, visible cloud bands and atmospheric depth.
const planet = new THREE.Group();
sceneRoot.add(planet);
const radius = small ? 4.05 : 4.35;
const bodyGeometry = new THREE.SphereGeometry(radius, 128, 96);
const bodyMaterial = new THREE.MeshStandardMaterial({
  map: makeSurfaceTexture(),
  roughness: .94,
  metalness: .015,
  emissive: '#071a3a',
  emissiveIntensity: .12
});
const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
planet.add(body);

const cloudTexture = makeCloudTexture();
const cloudLayer = new THREE.Mesh(
  new THREE.SphereGeometry(radius * 1.009, 112, 80),
  new THREE.MeshStandardMaterial({
    map: cloudTexture,
    transparent: true,
    opacity: .72,
    roughness: 1,
    metalness: 0,
    depthWrite: false,
    blending: THREE.NormalBlending
  })
);
planet.add(cloudLayer);

const highClouds = new THREE.Mesh(
  new THREE.SphereGeometry(radius * 1.014, 96, 72),
  new THREE.MeshBasicMaterial({
    map: cloudTexture,
    color: '#a9c5ff',
    transparent: true,
    opacity: .16,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
);
highClouds.rotation.set(.18, 1.7, -.12);
planet.add(highClouds);

const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(radius * 1.065, 96, 72),
  new THREE.MeshBasicMaterial({
    color: '#789dff', transparent: true, opacity: .12,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false
  })
);
planet.add(atmosphere);
const outerAtmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(radius * 1.12, 72, 56),
  new THREE.MeshBasicMaterial({
    color: '#5964d7', transparent: true, opacity: .045,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false
  })
);
planet.add(outerAtmosphere);
glow(planet, '#657dff', radius * 4.5, .48);

// Static multi-band ring system. No moon, moon path or orbiting companion.
// A single lightweight radial texture creates many fine dust/ice bands without
// adding dozens of independently rendered meshes.
function makeRingTexture(): THREE.CanvasTexture {
  const width = 8, height = 768;
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d')!;
  const bands = [
    { at: 0.00, color: [91, 112, 166], alpha: .20 },
    { at: 0.08, color: [179, 190, 218], alpha: .48 },
    { at: 0.16, color: [222, 218, 226], alpha: .78 },
    { at: 0.25, color: [112, 126, 166], alpha: .30 },
    { at: 0.34, color: [225, 222, 231], alpha: .84 },
    { at: 0.43, color: [64, 77, 116], alpha: .24 },
    { at: 0.51, color: [176, 184, 209], alpha: .56 },
    { at: 0.60, color: [231, 222, 210], alpha: .72 },
    { at: 0.70, color: [87, 105, 151], alpha: .28 },
    { at: 0.79, color: [194, 198, 215], alpha: .56 },
    { at: 0.89, color: [106, 119, 153], alpha: .32 },
    { at: 0.96, color: [205, 211, 226], alpha: .46 }
  ];
  for (let y = 0; y < height; y++) {
    const t = y / height;
    const band = bands.reduce((best, item) => Math.abs(item.at - t) < Math.abs(best.at - t) ? item : best);
    const fine = .82 + hash(y * .17, 3) * .28;
    const alpha = band.alpha * fine;
    ctx.fillStyle = `rgba(${band.color[0]},${band.color[1]},${band.color[2]},${alpha})`;
    ctx.fillRect(0, y, width, 1);
    if (y % 29 === 0 || y % 47 === 0) {
      ctx.fillStyle = 'rgba(9,16,39,.32)';
      ctx.fillRect(0, y, width, 1);
    }
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return texture;
}
const ringGroup = new THREE.Group();
ringGroup.rotation.set(1.13, -.18, -.24);
planet.add(ringGroup);

const mainRing = new THREE.Mesh(
  new THREE.RingGeometry(radius * 1.24, radius * 2.02, 384),
  new THREE.MeshBasicMaterial({
    map: makeRingTexture(),
    color: '#dce4ff',
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    opacity: .9
  })
);
ringGroup.add(mainRing);

// A separated outer dust band and fine orbital accents give the silhouette depth.
const outerBand = new THREE.Mesh(
  new THREE.RingGeometry(radius * 2.08, radius * 2.20, 384),
  new THREE.MeshBasicMaterial({
    color: '#8fa4e5',
    transparent: true,
    opacity: .19,
    side: THREE.DoubleSide,
    depthWrite: false
  })
);
ringGroup.add(outerBand);

for (const ring of [
  { r: radius * 1.23, tube: .012, color: '#d9d9f0', opacity: .62 },
  { r: radius * 1.38, tube: .008, color: '#8298df', opacity: .34 },
  { r: radius * 1.57, tube: .009, color: '#e2e2f0', opacity: .48 },
  { r: radius * 1.79, tube: .007, color: '#9eacd9', opacity: .32 },
  { r: radius * 2.03, tube: .012, color: '#c8cde4', opacity: .44 },
  { r: radius * 2.21, tube: .008, color: '#778acb', opacity: .25 }
]) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(ring.r, ring.tube, 5, 384),
    new THREE.MeshBasicMaterial({
      color: ring.color,
      transparent: true,
      opacity: ring.opacity,
      depthWrite: false
    })
  );
  ringGroup.add(mesh);
}

let frame = 0;
let last = 0;
let lastRenderAt = 0;
const renderSamples: number[] = [];
const renderCosts: number[] = [];
(window as Window & { __portfolioRenderSamples?: number[] }).__portfolioRenderSamples = renderSamples;
(window as Window & { __portfolioRenderCosts?: number[] }).__portfolioRenderCosts = renderCosts;

function tick(now: number): void {
  frame = 0;
  if (document.hidden) return;
  const dt = Math.min(.04, last ? (now - last) / 1000 : .016);
  last = now;
  if (!reduced) {
    // Slow independent drift gives the world life without any user interaction.
    body.rotation.y += dt * .018;
    cloudLayer.rotation.y += dt * .023;
    cloudLayer.rotation.x = Math.sin(now * .000035) * .012;
    highClouds.rotation.y -= dt * .009;
  }
  const start = performance.now();
  renderer.render(scene, camera);
  const cost = performance.now() - start;
  renderCosts.push(cost);
  if (renderCosts.length > 180) renderCosts.shift();
  if (lastRenderAt) renderSamples.push(start - lastRenderAt);
  lastRenderAt = start;
  if (renderSamples.length > 180) renderSamples.shift();
  if (!reduced) frame = requestAnimationFrame(tick);
}

function resize(): void {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth < 760 ? 46 : 39;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? .9 : 1.15));
  renderer.setSize(innerWidth, innerHeight, false);
  if (!frame) frame = requestAnimationFrame(tick);
}
addEventListener('resize', resize, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    last = 0;
    if (!frame) frame = requestAnimationFrame(tick);
  } else if (frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
});
addEventListener('pagehide', () => {
  if (frame) cancelAnimationFrame(frame);
  renderer.dispose();
  bodyGeometry.dispose();
  bodyMaterial.map?.dispose();
  bodyMaterial.dispose();
  cloudLayer.geometry.dispose();
  cloudLayer.material.map?.dispose();
  cloudLayer.material.dispose();
  highClouds.geometry.dispose();
  highClouds.material.map?.dispose();
  highClouds.material.dispose();
  atmosphere.geometry.dispose();
  atmosphere.material.dispose();
  outerAtmosphere.geometry.dispose();
  outerAtmosphere.material.dispose();
}, { once: true });

if (reduced) {
  renderer.render(scene, camera);
} else {
  frame = requestAnimationFrame(tick);
}
