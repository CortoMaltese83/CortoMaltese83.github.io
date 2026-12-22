'use strict';
/* === 04-postfx.js - Effetti PS1/PS2: jitter e dithering === */
/* ==========================================================================
   3. PS1/PS2 VERTEX JITTER & 15-BIT BAYER DITHER POST-PROCESSING
   ========================================================================== */
function applyPS1Shader(material, jitterScale = 140.0) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uJitter = { value: jitterScale };
    shader.vertexShader = 'uniform float uJitter;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      #include <project_vertex>
      vec4 snapped = gl_Position;
      snapped.xyz = gl_Position.xyz / gl_Position.w;
      snapped.xy = floor(uJitter * snapped.xy + 0.5) / uJitter;
      snapped.xyz *= gl_Position.w;
      gl_Position = snapped;
      `
    );
  };
  return material;
}

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1);

const RENDER_SCALE = 0.42;
function createRenderTarget() {
  const w = Math.max(320, Math.floor(window.innerWidth * RENDER_SCALE));
  const h = Math.max(200, Math.floor(window.innerHeight * RENDER_SCALE));
  return new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat
  });
}
let renderTarget = createRenderTarget();

const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMaterial = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: renderTarget.texture },
    uResolution: { value: new THREE.Vector2(renderTarget.width, renderTarget.height) }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    varying vec2 vUv;

    float bayer4x4(vec2 pos) {
      int x = int(mod(pos.x, 4.0));
      int y = int(mod(pos.y, 4.0));
      int index = y * 4 + x;
      if (index == 0) return 0.0/16.0;
      if (index == 1) return 8.0/16.0;
      if (index == 2) return 2.0/16.0;
      if (index == 3) return 10.0/16.0;
      if (index == 4) return 12.0/16.0;
      if (index == 5) return 4.0/16.0;
      if (index == 6) return 14.0/16.0;
      if (index == 7) return 6.0/16.0;
      if (index == 8) return 3.0/16.0;
      if (index == 9) return 11.0/16.0;
      if (index == 10) return 1.0/16.0;
      if (index == 11) return 9.0/16.0;
      if (index == 12) return 15.0/16.0;
      if (index == 13) return 7.0/16.0;
      if (index == 14) return 13.0/16.0;
      return 5.0/16.0;
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 pixelCoord = floor(vUv * uResolution);
      float dither = (bayer4x4(pixelCoord) - 0.5) * (1.0 / 28.0);
      vec3 col = clamp(texel.rgb + dither, 0.0, 1.0);
      col = floor(col * 31.0 + 0.5) / 31.0;
      gl_FragColor = vec4(col, 1.0);
    }
  `
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMaterial));
