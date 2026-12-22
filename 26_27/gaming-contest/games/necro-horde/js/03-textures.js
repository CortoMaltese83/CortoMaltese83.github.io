'use strict';
/* === 03-textures.js - Texture pixel-art procedurali === */
/* ==========================================================================
   2. PROCEDURAL PIXEL-ART TEXTURES (PS1/PS2 LOW-RES NEAREST FILTER)
   ========================================================================== */
function makePixelTexture(size, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const textures = {
  grass: makePixelTexture(32, (ctx, s) => {
    ctx.fillStyle = '#22361c';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        const r = Math.random();
        ctx.fillStyle = r < 0.28 ? '#182614' : (r > 0.78 ? '#2f4a27' : '#22361c');
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }, 42, 42),

  cobble: makePixelTexture(32, (ctx, s) => {
    ctx.fillStyle = '#2a2730';
    ctx.fillRect(0, 0, s, s);
    const stones = [
      [2,2,12,10,'#4a4554'], [16,3,13,9,'#3c3845'],
      [3,14,10,14,'#393542'], [15,15,14,13,'#504b5c']
    ];
    for (const [x,y,w,h,col] of stones) {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#665f75';
      ctx.fillRect(x, y, w, 2);
    }
  }, 3, 28),

  wood: makePixelTexture(32, (ctx, s) => {
    ctx.fillStyle = '#3d2817';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? '#4a311c' : '#332012';
      ctx.fillRect(0, y, s, 7);
      ctx.fillStyle = '#1c1008';
      ctx.fillRect(0, y + 7, s, 1);
      ctx.fillStyle = '#25331d';
      if (y === 24) ctx.fillRect(4, y + 2, 10, 5);
      ctx.fillStyle = '#1a1715';
      ctx.fillRect(3, y + 3, 2, 2);
      ctx.fillRect(s - 5, y + 3, 2, 2);
    }
  }, 2, 2),

  roof: makePixelTexture(32, (ctx, s) => {
    ctx.fillStyle = '#221a26';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 8) {
      for (let x = 0; x < s; x += 8) {
        const off = (y / 8) % 2 === 0 ? 0 : 4;
        ctx.fillStyle = ((x + y) % 16 === 0) ? '#322538' : '#281d2d';
        ctx.fillRect((x + off) % s, y, 7, 7);
        if ((x + y) % 24 === 0) {
          ctx.fillStyle = '#24361d';
          ctx.fillRect((x + off) % s, y + 4, 5, 3);
        }
      }
    }
  }, 4, 4),

  stone: makePixelTexture(32, (ctx, s) => {
    ctx.fillStyle = '#53515c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? '#666370' : '#3e3c45';
      ctx.fillRect(Math.floor(Math.random()*30), Math.floor(Math.random()*30), 2, 2);
    }
    ctx.fillStyle = '#2b3d25';
    ctx.fillRect(4, 24, 12, 6);
  }, 1, 1),

  bark: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#2e2017';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? '#3d2b1f' : '#21160f';
      ctx.fillRect(x, 0, 2, s);
    }
  }, 1, 3),

  birchBark: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#d6d2c9';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#292622';
    ctx.fillRect(2, 3, 6, 2);
    ctx.fillRect(9, 8, 5, 2);
    ctx.fillRect(3, 13, 7, 2);
  }, 1, 3),

  foliage: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#192b1a';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = Math.random() > 0.4 ? '#233d24' : '#111f12';
      ctx.fillRect(Math.floor(Math.random()*14), Math.floor(Math.random()*14), 2, 2);
    }
  }, 1, 1),

  autumnFoliage: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#733418';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = Math.random() > 0.45 ? '#9c4c1e' : '#4d200d';
      ctx.fillRect(Math.floor(Math.random()*14), Math.floor(Math.random()*14), 2, 2);
    }
  }, 1, 1),

  pineFoliage: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#12241c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = Math.random() > 0.45 ? '#1b362a' : '#0b1712';
      ctx.fillRect(Math.floor(Math.random()*14), Math.floor(Math.random()*14), 2, 2);
    }
  }, 1, 1),

  bone: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#dfd6be';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#bfb499';
    ctx.fillRect(0, 12, s, 4);
    ctx.fillStyle = '#f5eedc';
    ctx.fillRect(0, 0, s, 3);
  }, 1, 1),

  metal: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#9aa8b8';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#d3e3f5';
    ctx.fillRect(2, 0, 4, s);
    ctx.fillStyle = '#5a6573';
    ctx.fillRect(12, 0, 4, s);
  }, 1, 1),

  crimsonMetal: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#8c1d24';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#d93843';
    ctx.fillRect(2, 0, 4, s);
    ctx.fillStyle = '#470b0f';
    ctx.fillRect(12, 0, 4, s);
  }, 1, 1),

  baguette: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#c98a36';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#e3a852';
    ctx.fillRect(2, 0, 10, s);
    ctx.fillStyle = '#8a5519';
    ctx.fillRect(3, 2, 8, 2);
    ctx.fillRect(3, 7, 8, 2);
    ctx.fillRect(3, 12, 8, 2);
  }, 1, 2),

  armor: makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = '#55606e';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#788696';
    ctx.fillRect(2, 2, 10, 4);
    ctx.fillStyle = '#363d47';
    ctx.fillRect(0, 12, s, 4);
  }, 1, 1)
};
