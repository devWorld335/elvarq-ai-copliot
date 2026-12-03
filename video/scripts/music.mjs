// Synthesises an original ambient bed (soft pad + echoing plucks) to public/audio/bed.wav.
import fs from "node:fs";

const RATE = 44100;
const SECONDS = 96;
const BAR = 8; // seconds per chord
const n = RATE * SECONDS;
const L = new Float32Array(n);
const R = new Float32Array(n);

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
// Am9, Fmaj7, Cmaj7/E, G6sus: slow, airy, minor-leaning.
const CHORDS = [
  [45, 52, 57, 60, 64, 71],
  [41, 48, 57, 60, 64, 67],
  [40, 48, 55, 59, 64, 67],
  [43, 50, 55, 59, 62, 64],
];

// Pad: detuned sine pairs, crossfaded between chords with a raised-cosine envelope.
for (let c = 0; c * BAR < SECONDS + BAR; c++) {
  const chord = CHORDS[c % CHORDS.length];
  const start = c * BAR - 2;
  for (const note of chord) {
    const f = hz(note);
    const gain = (note < 50 ? 0.05 : 0.032) / Math.sqrt(chord.length / 4);
    const s0 = Math.max(0, Math.floor(start * RATE));
    const s1 = Math.min(n, Math.floor((start + BAR + 4) * RATE));
    for (let i = s0; i < s1; i++) {
      const t = i / RATE;
      const local = (t - start) / (BAR + 4);
      const env = Math.sin(Math.PI * Math.min(1, Math.max(0, local))) ** 1.6;
      const wob = 1 + 0.0009 * Math.sin(t * 0.7 + note);
      const a = Math.sin(2 * Math.PI * f * 0.9985 * wob * t);
      const b = Math.sin(2 * Math.PI * f * 1.0015 * wob * t);
      const h = 0.18 * Math.sin(2 * Math.PI * f * 2 * t);
      L[i] += gain * env * (a + h);
      R[i] += gain * env * (b + h);
    }
  }
}

// Plucks: a quiet arpeggio over the chord tones, two octaves up, with a ping-pong echo.
const BEAT = 60 / 84 / 2;
const pluckL = new Float32Array(n);
const pluckR = new Float32Array(n);
const pattern = [3, 4, 5, 4, 2, 4, 5, 3];
for (let k = 0; k * BEAT < SECONDS; k++) {
  if (k * BEAT < 4) continue;
  if (k % 16 > 12) continue;
  const t0 = k * BEAT;
  const chord = CHORDS[Math.floor(t0 / BAR) % CHORDS.length];
  const f = hz(chord[pattern[k % pattern.length]] + 12);
  const s0 = Math.floor(t0 * RATE);
  const len = Math.floor(1.6 * RATE);
  const pan = 0.5 + 0.35 * Math.sin(k * 1.7);
  for (let j = 0; j < len && s0 + j < n; j++) {
    const t = j / RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 3.2);
    const v = 0.03 * env * (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * f * 3 * t) * Math.exp(-t * 6));
    pluckL[s0 + j] += v * (1 - pan);
    pluckR[s0 + j] += v * pan;
  }
}
const D = Math.floor(BEAT * 1.5 * RATE);
for (let i = 0; i < n; i++) {
  const fromL = i >= D ? pluckR[i - D] * 0.42 : 0;
  const fromR = i >= D ? pluckL[i - D] * 0.42 : 0;
  pluckL[i] += fromL;
  pluckR[i] += fromR;
  L[i] += pluckL[i];
  R[i] += pluckR[i];
}

// Gentle low-pass and master fade.
let lp = 0;
let rp = 0;
let peak = 0;
for (let i = 0; i < n; i++) {
  lp += 0.22 * (L[i] - lp);
  rp += 0.22 * (R[i] - rp);
  L[i] = lp;
  R[i] = rp;
  peak = Math.max(peak, Math.abs(lp), Math.abs(rp));
}
const norm = 0.5 / peak;
const buf = Buffer.alloc(44 + n * 4);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + n * 4, 4);
buf.write("WAVEfmt ", 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(RATE, 24);
buf.writeUInt32LE(RATE * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(n * 4, 40);
for (let i = 0; i < n; i++) {
  const fade = Math.min(1, i / (RATE * 2));
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm * fade)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm * fade)) * 32767), 46 + i * 4);
}
fs.mkdirSync(new URL("../public/audio/", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../public/audio/bed.wav", import.meta.url), buf);
console.log(`bed.wav: ${SECONDS}s`);
