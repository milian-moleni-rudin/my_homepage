import * as THREE from 'three';

const byId = (id) => {
  const node = document.getElementById(id);
  if (!node) throw new Error('Missing element #' + id);
  return node;
};

const canvas = byId('world');
const loading = byId('loading');
const errorMessage = byId('errorMessage');
const motionButton = byId('motionToggle');
const motionState = motionButton.querySelector('span');
const small = matchMedia('(max-width: 760px)').matches;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const memory = navigator.deviceMemory;
const lowPower = (navigator.hardwareConcurrency || 4) <= 4 || (memory !== undefined && memory <= 4);
const pixelRatioCap = small ? (lowPower ? .8 : .95) : (lowPower ? .9 : 1.25);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#070a20');
scene.fog = new THREE.FogExp2('#070a20', .012);

const camera = new THREE.PerspectiveCamera(small ? 48 : 42, innerWidth / innerHeight, .1, 180);
camera.position.set(0, .15, small ? 10.8 : 9.6);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pixelRatioCap));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.info.autoReset = true;

const palette = {
  paper: new THREE.Color('#e8e7e2'),
  pink: new THREE.Color('#d7a3d8'),
  violet: new THREE.Color('#9a8af0'),
  blue: new THREE.Color('#7186ff'),
  ice: new THREE.Color('#9bd8ed')
};

function makeGlowTexture() {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 128;
  const context = surface.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(205,190,255,.5)');
  gradient.addColorStop(.24, 'rgba(130,115,235,.22)');
  gradient.addColorStop(.58, 'rgba(75,80,190,.06)');
  gradient.addColorStop(1, 'rgba(40,45,120,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
const glowTexture = makeGlowTexture();

function addGlow(parent, color, size, opacity = .8) {
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color, transparent: true, opacity,
    depthWrite: false, blending: THREE.AdditiveBlending
  }));
  glow.scale.setScalar(size);
  parent.add(glow);
  return glow;
}

function makeStarfield() {
  const count = small ? 340 : 520;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const colorset = [palette.paper, palette.pink, palette.violet, palette.blue, palette.ice];
  for (let i = 0; i < count; i++) {
    const radius = 16 + Math.random() * 48;
    const angle = Math.random() * Math.PI * 2;
    const vertical = Math.random() * 2 - 1;
    const horizontal = Math.sqrt(1 - vertical * vertical);
    positions.set([Math.cos(angle) * horizontal * radius, vertical * radius * .72, Math.sin(angle) * horizontal * radius], i * 3);
    const color = colorset[Math.floor(Math.random() * colorset.length)];
    colors.set([color.r, color.g, color.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({
    size: .065, vertexColors: true, transparent: true, opacity: .8, depthWrite: false
  }));
}

function addNebula() {
  const fields = [
    [-8, 4, -15, 16, 11, '#5962c9', .34],
    [10, -5, -18, 18, 12, '#8c5eae', .25],
    [0, 9, -23, 23, 12, '#3e5bba', .2]
  ];
  for (const [x, y, z, width, height, color, opacity] of fields) {
    const cloud = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, color, transparent: true, opacity, depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    cloud.position.set(x, y, z);
    cloud.scale.set(width, height, 1);
    scene.add(cloud);
  }
}

function makePlanetTexture() {
  const surface = document.createElement('canvas');
  surface.width = 1024;
  surface.height = 512;
  const ctx = surface.getContext('2d');
  if (!ctx) throw new Error('Canvas texture unavailable');

  const ocean = ctx.createLinearGradient(0, 0, 1024, 512);
  ocean.addColorStop(0, '#172b55');
  ocean.addColorStop(.48, '#315a86');
  ocean.addColorStop(1, '#17213f');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft latitude bands give the first planet a calm, readable surface.
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(135,177,202,.045)' : 'rgba(8,19,48,.055)';
    ctx.fillRect(0, i * 30, 1024, 15);
  }

  const continents = [
    [[110,125],[155,80],[225,93],[253,135],[225,178],[191,194],[164,248],[123,222],[92,175]],
    [[330,70],[388,48],[442,79],[454,124],[419,158],[432,203],[395,232],[359,197],[342,145]],
    [[560,116],[612,78],[690,91],[731,131],[714,181],[666,199],[640,252],[594,226],[571,176]],
    [[810,58],[875,76],[914,126],[886,165],[840,151],[798,112]],
    [[745,290],[788,260],[834,282],[853,325],[821,373],[777,360],[751,329]],
    [[250,335],[300,306],[344,329],[355,371],[321,416],[275,402],[245,370]]
  ];
  for (let i = 0; i < continents.length; i++) {
    const points = continents[i];
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    const land = ctx.createLinearGradient(0, 60 + i * 30, 0, 430);
    land.addColorStop(0, '#8bb3a7');
    land.addColorStop(.5, '#648f88');
    land.addColorStop(1, '#3e6b70');
    ctx.fillStyle = land;
    ctx.fill();
    ctx.strokeStyle = 'rgba(192,218,197,.16)';
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  // Polar ice and fine cloud wisps add detail without dominating the silhouette.
  const polar = ctx.createLinearGradient(0, 0, 0, 512);
  polar.addColorStop(0, 'rgba(224,232,231,.78)');
  polar.addColorStop(.12, 'rgba(224,232,231,0)');
  polar.addColorStop(.84, 'rgba(224,232,231,0)');
  polar.addColorStop(1, 'rgba(224,232,231,.7)');
  ctx.fillStyle = polar;
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 44; i++) {
    const x = Math.random() * 1024;
    const y = 45 + Math.random() * 420;
    ctx.beginPath();
    ctx.ellipse(x, y, 18 + Math.random() * 65, 2 + Math.random() * 5, -.15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220,231,233,.09)';
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  return texture;
}

const planet = new THREE.Group();
scene.add(planet);

const planetRadius = small ? 2.05 : 2.35;
const planetGeometry = new THREE.SphereGeometry(planetRadius, 64, 48);
const planetMaterial = new THREE.MeshStandardMaterial({
  map: makePlanetTexture(),
  roughness: .92,
  metalness: .02
});
const globe = new THREE.Mesh(planetGeometry, planetMaterial);
planet.add(globe);

const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(planetRadius * 1.055, 48, 36),
  new THREE.MeshBasicMaterial({
    color: '#8eb8ed', transparent: true, opacity: .105,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false
  })
);
planet.add(atmosphere);
addGlow(planet, palette.blue, planetRadius * 5.2, .24);

// A thin, tilted orbital belt frames the planet without turning into a navigation system.
const orbitalGroup = new THREE.Group();
orbitalGroup.rotation.set(1.13, -.22, -.28);
scene.add(orbitalGroup);

function makeOrbit(radius, tube, color, opacity) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 5, 180),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  );
  orbitalGroup.add(mesh);
  return mesh;
}
makeOrbit(planetRadius * 1.55, .012, palette.ice, .48);
makeOrbit(planetRadius * 1.72, .006, palette.violet, .28);
makeOrbit(planetRadius * 1.9, .004, palette.pink, .2);

const moonOrbit = new THREE.Group();
moonOrbit.rotation.set(1.13, -.22, -.28);
scene.add(moonOrbit);
const moon = new THREE.Mesh(
  new THREE.SphereGeometry(.19, 20, 16),
  new THREE.MeshStandardMaterial({ color: '#c4b5d7', roughness: 1, emissive: '#453a68', emissiveIntensity: .16 })
);
moon.position.set(planetRadius * 1.72, 0, 0);
moonOrbit.add(moon);
addGlow(moon, palette.pink, .72, .55);

const satellite = new THREE.Mesh(
  new THREE.SphereGeometry(.075, 14, 12),
  new THREE.MeshBasicMaterial({ color: '#9bd8ed' })
);
satellite.position.set(-planetRadius * 1.9, 0, 0);
orbitalGroup.add(satellite);
addGlow(satellite, palette.ice, .42, .5);

const ambient = new THREE.HemisphereLight('#b7c3ff', '#080b22', .85);
scene.add(ambient);
const keyLight = new THREE.DirectionalLight('#e2d4ff', 2.1);
keyLight.position.set(-4, 7, 9);
scene.add(keyLight);
const rimLight = new THREE.PointLight('#6f8dff', 8, 22, 2);
rimLight.position.set(5, -2, -4);
scene.add(rimLight);
scene.add(makeStarfield());
addNebula();

const dustCount = small ? 90 : 150;
const dustPositions = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = planetRadius * (1.45 + Math.random() * .85);
  dustPositions.set([Math.cos(angle) * radius, (Math.random() - .5) * 1.3, Math.sin(angle) * radius], i * 3);
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
  color: '#c6c8ed', size: .025, transparent: true, opacity: .62, depthWrite: false
}));
scene.add(dust);

let motionEnabled = !reducedMotion;
let frame = 0;
let last = 0;
let elapsed = 0;
let needsRender = true;
const renderSamples = [];
const renderCosts = [];
window.__portfolioRenderSamples = renderSamples;
window.__portfolioRenderCosts = renderCosts;

function render(now) {
  frame = 0;
  if (document.hidden) return;
  const dt = Math.min(.04, last ? (now - last) / 1000 : .016);
  last = now;
  if (motionEnabled) elapsed += dt;

  if (motionEnabled) {
    globe.rotation.y += dt * .035;
    planet.rotation.y += dt * .006;
    orbitalGroup.rotation.y += dt * .055;
    moonOrbit.rotation.y += dt * .085;
    dust.rotation.y -= dt * .018;
    atmosphere.rotation.y -= dt * .012;
  }

  if (motionEnabled || needsRender) {
    const started = performance.now();
    renderer.render(scene, camera);
    const cost = performance.now() - started;
    renderCosts.push(cost);
    if (renderCosts.length > 180) renderCosts.shift();
    if (lastRenderAt) renderSamples.push(started - lastRenderAt);
    lastRenderAt = started;
    if (renderSamples.length > 180) renderSamples.shift();
    needsRender = false;
  }
  if (motionEnabled) frame = requestAnimationFrame(render);
}
let lastRenderAt = 0;

function requestRender() {
  needsRender = true;
  if (!frame) frame = requestAnimationFrame(render);
}

function setMotion(enabled) {
  motionEnabled = enabled;
  motionButton.setAttribute('aria-pressed', String(enabled));
  if (motionState) motionState.textContent = enabled ? 'ON' : 'OFF';
  if (enabled) requestRender();
  else {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    requestRender();
  }
}

motionButton.addEventListener('click', () => setMotion(!motionEnabled));
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth < 760 ? 48 : 42;
  camera.position.z = innerWidth < 760 ? 10.8 : 9.6;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? (lowPower ? .8 : .95) : (lowPower ? .9 : 1.25)));
  renderer.setSize(innerWidth, innerHeight, false);
  requestRender();
}, { passive: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  } else {
    last = 0;
    requestRender();
  }
});

try {
  setMotion(motionEnabled);
  loading.classList.add('is-done');
  addEventListener('pagehide', () => {
    if (frame) cancelAnimationFrame(frame);
    renderer.dispose();
    planetGeometry.dispose();
    planetMaterial.dispose();
  }, { once: true });
} catch (cause) {
  console.error('Planet scene initialization failed', cause);
  loading.classList.add('is-done');
  errorMessage.hidden = false;
}
