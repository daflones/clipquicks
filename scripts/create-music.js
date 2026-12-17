const fs = require('node:fs');
const path = require('node:path');

const sampleRate = 48000;
const duration = 15.02;
const total = Math.floor(sampleRate * duration);
const left = new Float32Array(total);
const right = new Float32Array(total);
const bpm = 120;
const beat = 60 / bpm;

function addStereo(time, durationSec, fn, gain = 1, pan = 0) {
  const start = Math.max(0, Math.floor(time * sampleRate));
  const end = Math.min(total, Math.floor((time + durationSec) * sampleRate));
  const panL = Math.cos((pan + 1) * Math.PI / 4);
  const panR = Math.sin((pan + 1) * Math.PI / 4);
  for (let i = start; i < end; i += 1) {
    const t = (i - start) / sampleRate;
    const sample = fn(t, i / sampleRate) * gain;
    left[i] += sample * panL;
    right[i] += sample * panR;
  }
}

function noise(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

function kick(time, accent = 1) {
  addStereo(time, 0.34, (t) => {
    const phase = (42 * t) + (88 * (1 - Math.exp(-t * 18)) / 18);
    const body = Math.sin(Math.PI * 2 * phase) * Math.exp(-t * 8.4);
    const click = noise(Math.floor(t * sampleRate) + 9) * Math.exp(-t * 120) * 0.22;
    return (body + click) * accent;
  }, 0.78, 0);
}

function hat(time, open = false, accent = 1) {
  const length = open ? 0.16 : 0.055;
  addStereo(time, length, (t, absolute) => {
    const n = noise(Math.floor(absolute * sampleRate * 0.7));
    const hp = n - noise(Math.floor(absolute * sampleRate * 0.7) - 1) * 0.55;
    return hp * Math.exp(-t * (open ? 28 : 82)) * accent;
  }, open ? 0.16 : 0.115, open ? 0.22 : -0.16);
}

function clap(time) {
  addStereo(time, 0.24, (t, absolute) => {
    const n = noise(Math.floor(absolute * sampleRate * 0.83) + 31);
    const tone = Math.sin(Math.PI * 2 * 190 * t) * 0.18;
    return (n * 0.8 + tone) * Math.exp(-t * 22) * (0.55 + 0.45 * Math.sin(t * 170));
  }, 0.24, 0.1);
}

function bassNote(time, freq, length, accent = 1) {
  addStereo(time, length, (t) => {
    const sidechain = 0.42 + 0.58 * Math.min(1, t / 0.19);
    const attack = Math.min(1, t / 0.018);
    const release = Math.min(1, (length - t) / 0.09);
    const wave = Math.sin(Math.PI * 2 * freq * t) + Math.sin(Math.PI * 2 * freq * 2.01 * t) * 0.43 + Math.sin(Math.PI * 2 * freq * 0.5 * t) * 0.45;
    return wave * attack * release * sidechain * accent * 0.42;
  }, 0.42, 0);
}

function padChord(time, freqs, length) {
  freqs.forEach((freq, index) => {
    addStereo(time, length, (t) => {
      const attack = Math.min(1, t / 1.1);
      const release = Math.min(1, (length - t) / 1.4);
      const slow = 0.76 + 0.24 * Math.sin(Math.PI * 2 * 0.22 * t + index);
      const wave = Math.sin(Math.PI * 2 * freq * t) * 0.58 + Math.sin(Math.PI * 2 * freq * 1.005 * t) * 0.3 + Math.sin(Math.PI * 2 * freq * 2 * t) * 0.12;
      return wave * attack * release * slow;
    }, 0.055, index % 2 ? 0.45 : -0.45);
  });
}

function pluck(time, freq, pan) {
  addStereo(time, 0.42, (t) => {
    const attack = Math.min(1, t / 0.006);
    const wave = Math.sin(Math.PI * 2 * freq * t) + Math.sin(Math.PI * 2 * freq * 2.003 * t) * 0.28 + Math.sin(Math.PI * 2 * freq * 3.01 * t) * 0.08;
    return wave * attack * Math.exp(-t * 11);
  }, 0.155, pan);
}

function impact(time) {
  addStereo(time, 0.82, (t) => {
    const phase = 31 * t + 24 * (1 - Math.exp(-t * 5)) / 5;
    return Math.sin(Math.PI * 2 * phase) * Math.exp(-t * 4.8) * (0.7 + 0.3 * Math.sin(t * 22));
  }, 0.38, 0);
}

function riser(time, length) {
  addStereo(time, length, (t, absolute) => {
    const progress = t / length;
    const n = noise(Math.floor(absolute * sampleRate * 0.61) + 77) * 0.18;
    const tone = Math.sin(Math.PI * 2 * (240 + progress * 520) * t) * 0.2;
    return (n + tone) * Math.pow(progress, 1.8) * Math.min(1, (length - t) / 0.08);
  }, 0.15, 0.15);
}

const chordRoots = [55, 43.65, 65.41, 49];
const chordNotes = [
  [110, 130.81, 164.81, 220],
  [87.31, 130.81, 174.61, 220],
  [130.81, 164.81, 196, 261.63],
  [98, 146.83, 196, 246.94]
];
for (let bar = 0; bar < 8; bar += 1) {
  const start = bar * beat * 4;
  if (start >= duration) break;
  padChord(start, chordNotes[bar % chordNotes.length], Math.min(4.2, duration - start));
}
for (let i = 0; i < 30; i += 1) {
  const time = i * beat;
  if (time >= duration) break;
  kick(time, i % 4 === 0 ? 1.05 : 0.94);
  const root = chordRoots[Math.floor(i / 4) % chordRoots.length];
  bassNote(time, root, beat * 0.82, i % 4 === 0 ? 1 : 0.86);
  if (i % 4 === 1 || i % 4 === 3) clap(time + beat * 0.02);
}
for (let i = 0; i < 60; i += 1) {
  const time = i * beat * 0.5 + beat * 0.25;
  if (time >= duration) break;
  hat(time, i % 8 === 7, i % 2 ? 0.72 : 1);
}
const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
for (let i = 0; i < 42; i += 1) {
  const time = 2.8 + i * beat * 0.5;
  if (time >= 13.2) break;
  const note = scale[[0, 2, 4, 6, 3, 5, 7, 4][i % 8]];
  pluck(time, note, i % 2 ? 0.42 : -0.34);
}
[3, 6, 9, 12].forEach((time, index) => {
  impact(time - 0.04);
  if (index < 3) riser(time - 0.72, 0.68);
});

let peak = 0;
for (let i = 0; i < total; i += 1) {
  const fadeIn = Math.min(1, i / (sampleRate * 0.08));
  const fadeOut = Math.min(1, (total - i) / (sampleRate * 0.45));
  left[i] = Math.tanh(left[i] * 1.15) * fadeIn * fadeOut;
  right[i] = Math.tanh(right[i] * 1.15) * fadeIn * fadeOut;
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
}
const normalize = peak > 0 ? 0.82 / peak : 1;
const dataSize = total * 4;
const buffer = Buffer.alloc(44 + dataSize);
buffer.write('RIFF', 0);
buffer.writeUInt32LE(36 + dataSize, 4);
buffer.write('WAVE', 8);
buffer.write('fmt ', 12);
buffer.writeUInt32LE(16, 16);
buffer.writeUInt16LE(1, 20);
buffer.writeUInt16LE(2, 22);
buffer.writeUInt32LE(sampleRate, 24);
buffer.writeUInt32LE(sampleRate * 4, 28);
buffer.writeUInt16LE(4, 32);
buffer.writeUInt16LE(16, 34);
buffer.write('data', 36);
buffer.writeUInt32LE(dataSize, 40);
for (let i = 0; i < total; i += 1) {
  buffer.writeInt16LE(Math.max(-1, Math.min(1, left[i] * normalize)) * 32767, 44 + i * 4);
  buffer.writeInt16LE(Math.max(-1, Math.min(1, right[i] * normalize)) * 32767, 46 + i * 4);
}
const out = path.resolve(__dirname, '..', 'public', 'music', 'pulso.wav');
fs.mkdirSync(path.dirname(out), {recursive: true});
fs.writeFileSync(out, buffer);
console.log(`${out} · ${duration}s · peak ${(20 * Math.log10(peak * normalize)).toFixed(1)} dBFS`);
