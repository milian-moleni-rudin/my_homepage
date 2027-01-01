import assert from 'node:assert/strict';
import { Renderer } from '../site/src/core/Renderer.js';
import { readFile } from 'node:fs/promises';

const calls = { arrays: 0, elements: 0, deleted: 0, uploaded: [], shaders: [], uniforms: [] };
let nextId = 0;
const gl = {
  ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, STATIC_DRAW: 35044, FLOAT: 5126,
  VERTEX_SHADER: 35633, FRAGMENT_SHADER: 35632, COMPILE_STATUS: 35713, LINK_STATUS: 35714,
  DEPTH_TEST: 2929, LEQUAL: 515, BLEND: 3042, SRC_ALPHA: 770, ONE_MINUS_SRC_ALPHA: 771, ONE: 1,
  FRAMEBUFFER: 36160, COLOR_BUFFER_BIT: 16384, DEPTH_BUFFER_BIT: 256, TRIANGLES: 4, POINTS: 0,
  UNSIGNED_SHORT: 5123, UNSIGNED_INT: 5125, UNSIGNED_BYTE:5121, TEXTURE0:33984, TEXTURE1:33985, TEXTURE2:33986, TEXTURE_2D:3553, MAX_TEXTURE_SIZE:3379, SRGB8_ALPHA8:35907, RGBA8:32856, RGBA:6408, UNPACK_FLIP_Y_WEBGL:37440, TEXTURE_WRAP_S:10242, TEXTURE_WRAP_T:10243, TEXTURE_MIN_FILTER:10241, TEXTURE_MAG_FILTER:10240, LINEAR_MIPMAP_LINEAR:9987, LINEAR:9729, REPEAT:10497, CLAMP_TO_EDGE:33071, MIRRORED_REPEAT:33648,
  createShader: () => ({ id: ++nextId }), shaderSource(shader, source) { calls.shaders.push(source); }, compileShader() {}, getShaderParameter: () => true,
  getShaderInfoLog: () => '', createProgram: () => ({ id: ++nextId }), attachShader() {}, linkProgram() {},
  deleteShader() {}, getProgramParameter: () => true, getProgramInfoLog: () => '',
  createVertexArray: () => ({ id: ++nextId }), createBuffer: () => ({ id: ++nextId }), createTexture:()=>({id:++nextId}), getParameter:()=>4096, pixelStorei(){}, texImage2D(){}, generateMipmap(){}, texParameteri(){},
  bindVertexArray() {}, bindBuffer() {}, bufferData(_target, data) { calls.uploaded.push(data.byteLength); },
  enableVertexAttribArray() {}, vertexAttribPointer() {}, enable() {}, disable() {}, depthFunc() {}, blendFunc() {},
  getUniformLocation: (_program, name) => ({ name }), viewport() {}, clearColor() {}, clear() {},
  bindFramebuffer() {}, useProgram() {}, finish() { calls.finished = (calls.finished || 0) + 1; }, uniform2f() {}, uniform1f(location, value) { calls.uniforms.push({ name: location?.name, value }); }, uniformMatrix4fv() {}, uniform3f() {}, uniform4fv() {}, uniform1i() {}, activeTexture() {}, bindTexture() {},
  drawArrays() { calls.arrays++; }, drawElements() { calls.elements++; }, depthMask() {},
  deleteProgram() { calls.deleted++; }, deleteBuffer() { calls.deleted++; }, deleteVertexArray() { calls.deleted++; }, deleteTexture(){calls.deleted++;}
};

globalThis.window = { devicePixelRatio: 2 };
const shipBytes=await readFile(new URL('../site/assets/spaceship.glb',import.meta.url));
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>shipBytes.buffer.slice(shipBytes.byteOffset,shipBytes.byteOffset+shipBytes.byteLength)});
globalThis.createImageBitmap=async()=>({width:4096,height:4096,close(){}});
const canvas = { width: 0, height: 0, ownerDocument:{}, getContext: () => gl };
const renderer = new Renderer(canvas);
assert.equal(renderer.shipLoadStarted,false,'the large spacecraft GLB must not upload during the opening planet sequence');
assert.equal(renderer.shipLoadPromise,null,'spacecraft loading should remain idle until the ship chapter begins');
assert.equal(calls.elements,5,'all planet, atmosphere, cloud and ring pipelines should be drawn once during the hidden startup warm-up');
assert.equal(calls.arrays,2,'the startup warm-up should also compile the background and star pipelines');
assert.equal(calls.finished,1,'startup warm-up GPU work should complete before the loading screen is dismissed');
renderer.render(.5,{rotation:0,pointerX:0,pointerY:0,dragRotationX:0,planetVisibility:0,shipProgress:.02});
assert.equal(renderer.shipLoadStarted,true,'spacecraft loading should begin as soon as the user enters the ship chapter');
await renderer.shipLoadPromise;
assert.equal(renderer.shipLoaded,true,'the full GLB model should load before rendering');
assert.ok(renderer.ship,'the imported GLB must be the only spacecraft geometry');
assert.equal(renderer.ship.count,1756800,'the imported spacecraft should retain all 585,600 triangles');
assert.equal(renderer.ship.indexType,gl.UNSIGNED_INT,'the GLB 32-bit index buffer should be uploaded without truncation');
assert.ok(renderer.shipMaterial?.baseColorTexture&&renderer.shipMaterial?.normalTexture&&renderer.shipMaterial?.metalRoughTexture,'all three embedded PBR textures should be uploaded');
const atmosphereShader=calls.shaders.find(source=>source.includes('uniform vec2 uPointer'));
assert.ok(atmosphereShader?.includes('float aspect=uResolution.x/uResolution.y;'), 'the atmosphere fragment shader must declare aspect before using pointer coordinates');
renderer.resize(1440, 900);
assert.equal(canvas.width, 2304, 'desktop DPR should be capped at 1.6');
assert.equal(canvas.height, 1440);
const topBefore=renderer.getPlanetTopAnchor();
assert.ok(topBefore.x>0&&topBefore.x<1440,'projected top anchor should remain inside the viewport horizontally');
assert.ok(topBefore.y>0&&topBefore.y<900,'projected top anchor should remain inside the viewport vertically');
const initialElementDraws=calls.elements; // includes the hidden startup shader warm-up
const initialArrayDraws=calls.arrays;
renderer.render(1.25, { rotation: 0.1, pointerX: 0.2, pointerY: -0.1, dragRotationX: .55 });
const topAfter=renderer.getPlanetTopAnchor();
assert.ok(Math.abs(topAfter.x-topBefore.x)<1e-6&&Math.abs(topAfter.y-topBefore.y)<1e-6,'top silhouette anchor must not drift when the planet rotates or tilts');
assert.equal(calls.arrays, initialArrayDraws+2, 'background and star field should each use one draw call');
assert.equal(calls.elements, initialElementDraws+4, 'planet, atmosphere, cloud shell and rings should each use one draw call after the startup warm-up');
renderer.render(1.35, { rotation: 0.1, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 0 });
assert.equal(calls.elements, initialElementDraws+4, 'the planet, atmosphere, clouds and rings must not render during the title-only intro');
assert.equal(calls.arrays, initialArrayDraws+4, 'the same background and starfield must continue rendering during the intro');
renderer.render(1.45, { rotation: 0.1, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 1 });
const normalPlanetMarble=calls.uniforms.filter(entry=>entry.name==='uMarbleAmount').at(-1);
assert.equal(normalPlanetMarble?.value,1,'the planet marble texture should remain fully visible in its normal exploration state');
assert.equal(calls.elements, initialElementDraws+8, 'all four original planet meshes should return after the intro');

renderer.render(1.50, { rotation: 0.1, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 1, atmosphereProgress: .6 });
const enteringAboutMarble=calls.uniforms.filter(entry=>entry.name==='uMarbleAmount').at(-1);
assert.equal(enteringAboutMarble?.value,0,'the marble texture should be fully hidden during the About atmosphere animation');
assert.equal(calls.arrays, initialArrayDraws+8, 'the entering atmosphere should render its background and fog without drawing the distant starfield');
assert.equal(calls.elements, initialElementDraws+10, 'the planet and rings should remain visible until the camera reaches the atmosphere');
renderer.render(1.55, { rotation: 0.1, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 1, atmosphereProgress: 1 });
assert.equal(calls.arrays, initialArrayDraws+10, 'the atmospheric interior should use the existing fullscreen triangle twice, without a new canvas');
assert.equal(calls.elements, initialElementDraws+10, 'the fully entered fog view should skip all planet meshes');

renderer.render(1.6, { rotation: 0, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 0, shipProgress: .7 });
assert.equal(calls.elements, initialElementDraws+11, 'the spacecraft should render during its approach without activating the engine trails');
renderer.render(1.65, { rotation: 0, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 0, shipProgress: .86 });
assert.equal(calls.elements, initialElementDraws+15, 'engine flames should already be visible near the end of the camera approach, without waiting for the final scroll position');
renderer.render(1.7, { rotation: 0, pointerX: 0, pointerY: 0, dragRotationX: 0, planetVisibility: 0, shipProgress: 1 });
assert.equal(calls.elements, initialElementDraws+19, 'the fully zoomed ship should render its hull plus three attached engine flame layers');
assert.equal(calls.arrays, initialArrayDraws+16, 'ship approach and final close-up should preserve the shared background and starfield draw calls');
assert.equal(calls.uploaded.length, 17, 'expected GLB buffers, four scene meshes, stars, and three engine flame meshes; no procedural ship fallback');
assert.ok(calls.uploaded.every(size => size > 0));
assert.ok(calls.shaders.some(source=>source.includes('uBaseColorMap')&&source.includes('uNormalMap')&&source.includes('uMetalRoughMap')),'the replacement ship shader should use the uploaded GLB base-colour, normal and metallic-roughness textures');
assert.ok(calls.shaders.some(source=>source.includes('distributionGGX')),'the replacement ship shader should use metallic-roughness lighting');
assert.ok(calls.shaders.some(source=>source.includes('uIgnition')&&source.includes('uLayer')&&source.includes('surfaceShade')&&source.includes('flameShade')),'the animated engine flame should use directional surface shading');
assert.ok(calls.shaders.some(source=>source.includes('alpha*=.25')&&source.includes('alpha*=.48')&&source.includes('alpha*=.68')&&source.includes('strength=.52')),'the layered engine flame should use reduced opacity and restrained luminous intensity');
assert.ok(calls.shaders.some(source=>source.includes('float amplitude=mix(.035,.072'))&&calls.shaders.some(source=>source.includes('float tailFade=1.0-smoothstep(.66,1.0,t)')),'the plume silhouette should have softer turbulence and a longer feathered tail fade');

renderer.dispose();
assert.ok(calls.deleted >= 21, 'GPU meshes, programs and all three GLB textures should be released');
console.log('renderer-smoke: PASS');
const fogShader=calls.shaders.find(source=>source.includes('uniform vec2 uClick'));
assert.ok(fogShader?.includes('uClickAge')&&fogShader.includes('float vapor=wisps'), 'fog shader should expose click pulses and fine vapor wisps');
