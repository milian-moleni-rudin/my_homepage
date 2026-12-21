import assert from 'node:assert/strict';
import { Renderer } from '../site/src/core/Renderer.js';

const calls = { arrays: 0, elements: 0, deleted: 0, uploaded: [], shaders: [], uniforms: [] };
let nextId = 0;
const gl = {
  ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, STATIC_DRAW: 35044, FLOAT: 5126,
  VERTEX_SHADER: 35633, FRAGMENT_SHADER: 35632, COMPILE_STATUS: 35713, LINK_STATUS: 35714,
  DEPTH_TEST: 2929, LEQUAL: 515, BLEND: 3042, SRC_ALPHA: 770, ONE_MINUS_SRC_ALPHA: 771,
  FRAMEBUFFER: 36160, COLOR_BUFFER_BIT: 16384, DEPTH_BUFFER_BIT: 256, TRIANGLES: 4, POINTS: 0,
  UNSIGNED_SHORT: 5123, UNSIGNED_INT: 5125, TEXTURE0:33984, TEXTURE1:33985, TEXTURE2:33986, TEXTURE_2D:3553,
  createShader: () => ({ id: ++nextId }), shaderSource(shader, source) { calls.shaders.push(source); }, compileShader() {}, getShaderParameter: () => true,
  getShaderInfoLog: () => '', createProgram: () => ({ id: ++nextId }), attachShader() {}, linkProgram() {},
  deleteShader() {}, getProgramParameter: () => true, getProgramInfoLog: () => '',
  createVertexArray: () => ({ id: ++nextId }), createBuffer: () => ({ id: ++nextId }),
  bindVertexArray() {}, bindBuffer() {}, bufferData(_target, data) { calls.uploaded.push(data.byteLength); },
  enableVertexAttribArray() {}, vertexAttribPointer() {}, enable() {}, disable() {}, depthFunc() {}, blendFunc() {},
  getUniformLocation: (_program, name) => ({ name }), viewport() {}, clearColor() {}, clear() {},
  bindFramebuffer() {}, useProgram() {}, uniform2f() {}, uniform1f(location, value) { calls.uniforms.push({ name: location?.name, value }); }, uniformMatrix4fv() {}, uniform3f() {}, uniform4fv() {}, uniform1i() {}, activeTexture() {}, bindTexture() {},
  drawArrays() { calls.arrays++; }, drawElements() { calls.elements++; }, depthMask() {},
  deleteProgram() { calls.deleted++; }, deleteBuffer() { calls.deleted++; }, deleteVertexArray() { calls.deleted++; }
};

globalThis.window = { devicePixelRatio: 2 };
const canvas = { width: 0, height: 0, getContext: () => gl };
const renderer = new Renderer(canvas);
const atmosphereShader=calls.shaders.find(source=>source.includes('uniform vec2 uPointer'));
assert.ok(atmosphereShader?.includes('float aspect=uResolution.x/uResolution.y;'), 'the atmosphere fragment shader must declare aspect before using pointer coordinates');
renderer.resize(1440, 900);
assert.equal(canvas.width, 2304, 'desktop DPR should be capped at 1.6');
assert.equal(canvas.height, 1440);
const topBefore=renderer.getPlanetTopAnchor();
assert.ok(topBefore.x>0&&topBefore.x<1440,'projected top anchor should remain inside the viewport horizontally');
assert.ok(topBefore.y>0&&topBefore.y<900,'projected top anchor should remain inside the viewport vertically');
renderer.render(1.25, { rotation: 0.1, pointerX: 0.2, pointerY: -0.1, dragRotationX: .55 });
const topAfter=renderer.getPlanetTopAnchor();
assert.ok(Math.abs(topAfter.x-topBefore.x)<1e-6&&Math.abs(topAfter.y-topBefore.y)<1e-6,'top silhouette anchor must not drift when the planet rotates or tilts');
assert.equal(calls.arrays, 2, 'background and star field should each use one draw call');
assert.equal(calls.elements, 4, 'planet, atmosphere, cloud shell and rings should each use one draw call');
renderer.render(1.35, { rotation: 0.1, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 0 });
assert.equal(calls.elements, 4, 'the planet, atmosphere, clouds and rings must not render during the title-only intro');
assert.equal(calls.arrays, 4, 'the same background and starfield must continue rendering during the intro');
renderer.render(1.45, { rotation: 0.1, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 1 });
const normalPlanetMarble=calls.uniforms.filter(entry=>entry.name==='uMarbleAmount').at(-1);
assert.equal(normalPlanetMarble?.value,1,'the planet marble texture should remain fully visible in its normal exploration state');
assert.equal(calls.elements, 8, 'all four original planet meshes should return after the intro');

renderer.render(1.50, { rotation: 0.1, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 1, atmosphereProgress: .6 });
const enteringAboutMarble=calls.uniforms.filter(entry=>entry.name==='uMarbleAmount').at(-1);
assert.equal(enteringAboutMarble?.value,0,'the marble texture should be fully hidden during the About atmosphere animation');
assert.equal(calls.arrays, 8, 'the entering atmosphere should render its background and fog without drawing the distant starfield');
assert.equal(calls.elements, 10, 'the planet and rings should remain visible until the camera reaches the atmosphere');
renderer.render(1.55, { rotation: 0.1, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 1, atmosphereProgress: 1 });
assert.equal(calls.arrays, 10, 'the atmospheric interior should use the existing fullscreen triangle twice, without a new canvas');
assert.equal(calls.elements, 10, 'the fully entered fog view should skip all planet meshes');

renderer.render(1.6, { rotation: 0, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 0, shipProgress: 1 });
assert.equal(calls.elements, 12, 'the ship chapter should render the spacecraft and its animated exhaust without the planet meshes');
assert.equal(calls.arrays, 12, 'the ship chapter should preserve the shared background and starfield draw calls');
assert.equal(calls.uploaded.length, 13, 'expected six indexed meshes including exhaust and one star buffer');
assert.ok(calls.uploaded.every(size => size > 0));
assert.ok(calls.shaders.some(source=>source.includes('uBaseColorMap')&&source.includes('uNormalMap')&&source.includes('uMetalRoughMap')),'the replacement ship shader should use the uploaded GLB base-colour, normal and metallic-roughness textures');
assert.ok(calls.shaders.some(source=>source.includes('distributionGGX')),'the replacement ship shader should use metallic-roughness lighting');
assert.ok(calls.shaders.some(source=>source.includes('vIntensity')&&source.includes('vec3(1.0,.72,.34)')),'the existing warm animated thruster trails should remain in the ship chapter');

renderer.dispose();
assert.ok(calls.deleted >= 10, 'GPU resources should be released');
console.log('renderer-smoke: PASS');
const fogShader=calls.shaders.find(source=>source.includes('uniform vec2 uClick'));
assert.ok(fogShader?.includes('uClickAge')&&fogShader.includes('float vapor=wisps'), 'fog shader should expose click pulses and fine vapor wisps');
