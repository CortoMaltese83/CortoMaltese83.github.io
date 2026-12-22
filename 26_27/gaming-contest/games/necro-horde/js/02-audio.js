'use strict';
/* === 02-audio.js - Sintetizzatore sonoro procedurale === */
/* ==========================================================================
   1. PROCEDURAL RETRO SOUND SYNTHESIZER
   ========================================================================== */
class RetroAudio {
  constructor() {
    this.ctx = null;
  }
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  playTone(freq, endFreq, duration, type = 'sawtooth', vol = 0.15) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }
  playNoise(duration, filterFreq = 900, vol = 0.2) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }
  swing(heavy = false) {
    this.playNoise(heavy ? 0.26 : 0.14, heavy ? 520 : 1100, heavy ? 0.28 : 0.18);
    this.playTone(heavy ? 240 : 380, 70, heavy ? 0.24 : 0.12, 'triangle', 0.15);
  }
  bowShoot() {
    this.playTone(420, 180, 0.12, 'triangle', 0.14);
    this.playNoise(0.08, 1900, 0.12);
  }
  deflectArrow() {
    this.playTone(920, 1480, 0.11, 'square', 0.18);
  }
  hitBone(kill = false) {
    this.playTone(kill ? 520 : 320, 90, 0.14, 'square', 0.2);
    this.playNoise(0.12, 1800, 0.22);
  }
  dash() {
    this.playNoise(0.16, 1600, 0.2);
    this.playTone(280, 680, 0.14, 'sine', 0.14);
  }
  slam() {
    this.playTone(150, 32, 0.35, 'sawtooth', 0.32);
    this.playNoise(0.3, 300, 0.3);
  }
  jump() {
    this.playTone(180, 360, 0.12, 'square', 0.1);
  }
  pickup() {
    this.playTone(620, 980, 0.1, 'square', 0.12);
  }
  eat() {
    this.playNoise(0.18, 700, 0.18);
    this.playTone(320, 540, 0.14, 'triangle', 0.14);
  }
  switchWeapon() {
    this.playTone(500, 740, 0.07, 'square', 0.11);
  }
  hurt() {
    this.playTone(160, 55, 0.24, 'sawtooth', 0.26);
  }
  buy() {
    this.playTone(440, 660, 0.09, 'square', 0.14);
    setTimeout(() => this.playTone(660, 880, 0.12, 'square', 0.14), 80);
  }
}
const sfx = new RetroAudio();
