'use strict';
/* === 05-scene.js - Scena, luci e ciclo === */
/* ==========================================================================
   4. SCENE, LIGHTING & CYCLE SETUP
   ========================================================================== */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x526b8c);
scene.fog = new THREE.FogExp2(0x526b8c, 0.015);

const camera = new THREE.PerspectiveCamera(82, window.innerWidth / window.innerHeight, 0.2, 140);
scene.add(camera);

const ambientLight = new THREE.AmbientLight(0x8899bb, 0.78);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffe6b3, 1.35);
sunLight.position.set(30, 50, 20);
scene.add(sunLight);

const moonLight = new THREE.DirectionalLight(0x4b6396, 0.0);
moonLight.position.set(-25, 42, -20);
scene.add(moonLight);
