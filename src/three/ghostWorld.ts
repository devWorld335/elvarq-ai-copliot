import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * A night of drifting fog. The camera sinks through it as the page scrolls, ghost lights rise past,
 * torn veils sway in the dark, and the Elvarq ghost leads the way. Red identity flecks that drift
 * near the ghost are stripped: they turn to mint and dissolve. The fog parts around the cursor.
 */
export type GhostWorld = { setProgress(p: number): void; dispose(): void };

const BG = new THREE.Color(0x05070a);
const MINT = new THREE.Color(0x7dfbd8);
const TEAL = new THREE.Color(0x1c7270);
const EMBER = new THREE.Color(0xff8a70);
const DEPTH = 170;
const SPAN = 60;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOISE = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = r * p * 2.02;
      a *= 0.5;
    }
    return v;
  }
`;

const FOG_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uDepth;
  uniform float uProg;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  uniform vec3 uBg;
  uniform vec3 uMint;
  uniform vec3 uTeal;
  ${NOISE}
  void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    float t = uTime;
    float md = length(p - uMouse);
    float clear = smoothstep(0.05, 0.42, md);

    float fog = 0.0;
    float glow = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float s = 1.1 + fi * 0.8;
      vec2 q = p * s + vec2(t * 0.012 * (1.0 + fi), uDepth * (0.045 + fi * 0.03) + t * 0.01);
      // Fog is pushed outward around the cursor, like breath on cold air.
      q += (p - uMouse) / (md + 0.001) * (1.0 - clear) * 0.22 * s;
      vec2 w = vec2(fbm(q + vec2(0.0, t * 0.03)), fbm(q + vec2(5.2, 1.3) - t * 0.025));
      float f = fbm(q + 2.2 * w);
      float layer = smoothstep(0.4, 0.95, f) * (0.95 - fi * 0.25);
      fog += layer;
      glow += layer * smoothstep(0.55, 0.85, w.x);
    }
    fog *= mix(0.3, 1.0, clear);

    vec3 col = mix(uBg, uBg * 1.6 + vec3(0.0, 0.025, 0.03), uv.y);
    col += uTeal * fog * 0.5;
    col += uMint * glow * (0.13 + uProg * 0.04);
    // A faint lantern where the cursor is.
    col += uMint * exp(-md * md * 26.0) * 0.045;
    // Vignette and grain keep the gradients from banding.
    col *= 1.0 - smoothstep(0.55, 1.25, length((uv - 0.5) * vec2(1.3, 1.0))) * 0.55;
    col += (hash(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * 0.012;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const RISE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uCamY;
  uniform float uPixel;
  uniform float uSpan;
  uniform float uDir;
  uniform vec3 uSpirit;
  attribute vec3 aBase;
  attribute vec4 aSeed;
  varying float vAlpha;
  varying float vStrip;
  void main() {
    float t = uTime;
    float bottom = uCamY - uSpan * 0.5;
    float y = bottom + mod(aBase.y + uDir * t * aSeed.x - bottom, uSpan);
    vec3 p = vec3(
      aBase.x + sin(t * 0.35 * aSeed.x + aSeed.y) * 1.6 + sin(t * 0.13 + aSeed.y * 3.0) * 2.0,
      y,
      aBase.z + cos(t * 0.3 + aSeed.y) * 1.2
    );
    float k = (y - bottom) / uSpan;
    float edge = smoothstep(0.0, 0.12, k) * smoothstep(1.0, 0.85, k);
    vStrip = 1.0 - smoothstep(3.0, 9.0, distance(p.xy, uSpirit.xy));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vAlpha = (0.55 + 0.45 * sin(t * aSeed.w + aSeed.y * 6.0)) * edge;
    gl_PointSize = aSeed.z * uPixel * (60.0 / -mv.z);
  }
`;

const WISP_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  varying float vStrip;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.1, 0.0, r);
    float halo = exp(-r * r * 22.0) * 0.6;
    float a = (core + halo) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.6), a);
  }
`;

const FLECK_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uMint;
  varying float vAlpha;
  varying float vStrip;
  void main() {
    vec2 c = abs(gl_PointCoord - 0.5);
    float box = max(c.x, c.y);
    // A small square identity chip that crumbles into mint dust as it is stripped.
    float edge = 1.0 - smoothstep(0.02, 0.06, abs(box - 0.28));
    float fill = (1.0 - step(0.28, box)) * 0.25;
    float shape = max(edge, fill);
    vec3 col = mix(uColor, uMint, vStrip);
    float dust = mix(1.0, smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * 0.8, vStrip);
    float a = mix(shape, dust, vStrip) * vAlpha * (1.0 - vStrip * 0.75) * 0.5;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
  }
`;

const VEIL_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float t = uTime;
    float hang = 1.0 - uv.y;
    p.z += (sin(p.y * 0.35 + t * 0.8 + uPhase) * 0.9 + sin(p.x * 0.5 + t * 0.6 + uPhase) * 0.5) * (0.3 + hang);
    p.x += sin(p.y * 0.2 + t * 0.5 + uPhase) * 0.8 * hang;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const VEIL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uMint;
  uniform float uOpacity;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    float t = uTime;
    float streak = fbm(vec2(vUv.x * 7.0 + uPhase, vUv.y * 1.4 - t * 0.04));
    float a = smoothstep(0.35, 0.85, streak);
    a *= smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    // A torn, ragged hem at the bottom and a soft fade at the top.
    float hem = 0.22 + 0.12 * sin(vUv.x * 23.0 + uPhase) + 0.08 * sin(vUv.x * 57.0 - t * 0.7);
    a *= smoothstep(hem - 0.08, hem + 0.1, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
    gl_FragColor = vec4(uMint, a * uOpacity);
  }
`;

const HALO_FRAG = /* glsl */ `
  uniform vec3 uMint;
  varying vec2 vUv;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    gl_FragColor = vec4(uMint, exp(-r * r * 5.0) * 0.32 * (1.0 - smoothstep(0.8, 1.0, r)));
  }
`;

type Track = <T extends { dispose(): void }>(x: T) => T;

type GhostPose = {
  t: number;
  dt: number;
  /** 0 at rest, 1 at full speed. */
  excite: number;
  /** Smoothed velocity in world space and in the ghost's own frame, units per second. */
  vel: THREE.Vector3;
  local: THREE.Vector3;
  /** Where the face should turn, -1..1 on each axis. */
  look: THREE.Vector2;
};

const clamp1 = (v: number) => THREE.MathUtils.clamp(v, -1, 1);
const damp = THREE.MathUtils.damp;

/** A soft, glossy sheet ghost: a domed body with a rippling hem, stubby arms, big sparkly eyes, rosy cheeks and a small smile. */
function buildGhost(track: Track) {
  const group = new THREE.Group();
  // `body` carries squash, stretch and the hover bob so the outer group can keep its scale and heading.
  const body = new THREE.Group();
  group.add(body);
  const uPhase = { value: 0 };
  const uAgit = { value: 0 };
  const uSway = { value: new THREE.Vector3() };
  const gloss = { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.6, sheenColor: MINT, emissive: new THREE.Color(0xdffdf6), emissiveIntensity: 0.45, envMapIntensity: 0.9 };

  // A big round head on a short, soft body reads as cute; a tall narrow sheet reads as spooky.
  const profile = [
    [0, 1.5],
    [0.3, 1.45],
    [0.55, 1.3],
    [0.72, 1.08],
    [0.8, 0.8],
    [0.82, 0.45],
    [0.82, 0.1],
    [0.84, -0.2],
    [0.9, -0.45],
    [0.98, -0.62],
    [1.02, -0.72],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const bodyGeo = track(new THREE.LatheGeometry(profile, 80));
  // White at the top, cooling to mint and then a hint of lavender at the hem.
  const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const white = new THREE.Color(0xffffff);
  const mint = new THREE.Color(0xbdf6ea);
  const lavender = new THREE.Color(0xc9bcff);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    c.copy(white).lerp(mint, THREE.MathUtils.smoothstep(-y, -0.6, 0.72) * 0.85);
    c.lerp(lavender, THREE.MathUtils.smoothstep(-y, 0.45, 0.72) * 0.55);
    c.toArray(colors, i * 3);
  }
  bodyGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const bodyMat = track(new THREE.MeshPhysicalMaterial({ ...gloss, color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }));
  // The hem ripples like cloth in a draft, flutters harder with speed, and streams out behind the motion.
  bodyMat.onBeforeCompile = (shader) => {
    shader.uniforms.uPhase = uPhase;
    shader.uniforms.uAgit = uAgit;
    shader.uniforms.uSway = uSway;
    shader.vertexShader = shader.vertexShader.replace("void main() {", "uniform float uPhase;\nuniform float uAgit;\nuniform vec3 uSway;\nvoid main() {").replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float hemK = smoothstep(-0.1, -0.72, position.y);
      float ang = atan(position.z, position.x);
      float amp = 1.0 + uAgit * 1.3;
      transformed.y += sin(ang * 6.0 + uPhase * 2.2) * 0.1 * amp * hemK;
      transformed.xz *= 1.0 + sin(ang * 3.0 - uPhase * 1.6) * 0.05 * amp * hemK + uAgit * 0.07 * hemK;
      transformed += uSway * hemK * hemK;`,
    );
  };
  body.add(new THREE.Mesh(bodyGeo, bodyMat));

  const sphere = track(new THREE.SphereGeometry(1, 28, 18));
  const armMat = track(new THREE.MeshPhysicalMaterial({ ...gloss, color: 0xf6fffc }));
  const arms = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.74, 0.25, 0);
    const arm = new THREE.Mesh(sphere, armMat);
    arm.scale.set(0.3, 0.17, 0.17);
    arm.position.x = side * 0.24;
    pivot.add(arm);
    body.add(pivot);
    return pivot;
  });

  // The face sits in its own group and turns around the body's axis, so it slides over the dome like a head turning.
  const face = new THREE.Group();
  body.add(face);
  const faceMat = track(new THREE.MeshPhysicalMaterial({ color: 0x0b0a12, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }));
  // Big glossy eyes with two catchlights each. The catchlights are children, so they close with the blink.
  const sparkleMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Mesh(sphere, faceMat);
    eye.position.set(side * 0.25, 0.95, 0.68);
    eye.rotation.y = side * 0.33;
    const big = new THREE.Mesh(sphere, sparkleMat);
    big.position.set(-0.32, 0.38, 0.8);
    big.scale.set(0.3, 0.22, 0.3);
    const small = new THREE.Mesh(sphere, sparkleMat);
    small.position.set(0.3, -0.3, 0.88);
    small.scale.set(0.15, 0.11, 0.15);
    eye.add(big, small);
    face.add(eye);
    return eye;
  });

  // Rosy cheeks just below and outside the eyes.
  const blushMat = track(new THREE.MeshBasicMaterial({ color: 0xff9fbf, transparent: true, opacity: 0.5, depthWrite: false }));
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(sphere, blushMat);
    cheek.position.set(side * 0.46, 0.76, 0.62);
    cheek.rotation.y = side * 0.62;
    cheek.scale.set(0.12, 0.065, 0.03);
    face.add(cheek);
  });

  // A small smile at rest; it becomes a little "o" of surprise when the ghost moves fast.
  const smile = new THREE.Mesh(track(new THREE.TorusGeometry(0.065, 0.017, 8, 24, Math.PI)), faceMat);
  smile.position.set(0, 0.8, 0.77);
  smile.rotation.set(-0.2, 0, Math.PI);
  const mouth = new THREE.Mesh(sphere, faceMat);
  mouth.position.set(0, 0.76, 0.76);
  face.add(smile, mouth);

  const lift = [-0.25, -0.25];
  const sweep = [0, 0];
  let faceYaw = 0;
  let facePitch = 0;
  let blinkAt = -1;
  let nextBlink = 1.5;

  return {
    group,
    update({ t, dt, excite: ex, vel, local, look }: GhostPose) {
      uPhase.value += dt * (1 + ex * 1.8);
      uAgit.value = ex;
      uSway.value.copy(local).multiplyScalar(-0.035).clampLength(0, 0.5);

      // Stretch along the motion when moving fast, breathe gently when still. Volume stays roughly the same.
      const sy = 1 + ex * 0.14 + Math.sin(t * 1.6) * 0.025 * (1 - ex);
      const sxz = 1 / Math.sqrt(sy);
      body.scale.set(sxz, sy, sxz);
      body.position.y = Math.sin(t * 1.6 + 0.6) * 0.07 * (1 - ex * 0.7);

      // Arms hang and drift at rest. Sinking lifts them, rising lets them trail, and sideways motion
      // reaches the leading arm forward while the other streams back.
      const sinking = clamp1(-vel.y / 10);
      const sideways = clamp1(local.x / 10);
      arms.forEach((pivot, i) => {
        const side = i ? 1 : -1;
        const lead = side * sideways;
        const targetLift = -0.25 + Math.sin(t * 1.7 + i * 1.3) * 0.12 * (1 - ex) + sinking * 0.75 + lead * 0.35 + Math.sin(t * 8 + i * 2) * 0.07 * ex;
        lift[i] = damp(lift[i], targetLift, 6, dt);
        sweep[i] = damp(sweep[i], ex * 0.85 - lead * 0.45, 5, dt);
        pivot.rotation.set(0, side * sweep[i], side * lift[i]);
      });

      faceYaw = damp(faceYaw, look.x * 0.5, 5, dt);
      facePitch = damp(facePitch, -look.y * 0.18, 5, dt);
      face.rotation.set(facePitch, faceYaw, 0, "YXZ");

      // Blinks come at uneven intervals, sometimes twice in a row. Eyes narrow a little at speed.
      if (t >= nextBlink) {
        blinkAt = t;
        nextBlink = t + (Math.random() < 0.2 ? 0.3 : 2.2 + Math.random() * 3.8);
      }
      const b = (t - blinkAt) / 0.16;
      const lid = b >= 0 && b < 1 ? 1 - Math.sin(b * Math.PI) * 0.9 : 1;
      eyes.forEach((eye) => eye.scale.set(0.17, 0.23 * lid * (1 - ex * 0.15), 0.09));
      const surprised = THREE.MathUtils.smoothstep(ex, 0.35, 0.6);
      smile.scale.setScalar(Math.max(0.001, 1 - surprised));
      mouth.scale.set(0.06 * surprised + 0.001, 0.08 * surprised + 0.001, 0.04);
    },
  };
}

export function createGhostWorld(canvas: HTMLCanvasElement): GhostWorld {
  const small = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const pixel = Math.min(window.devicePixelRatio || 1, small ? 1 : 1.25);
  renderer.setPixelRatio(pixel);
  renderer.setClearColor(BG, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const rand = rng(11);

  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => {
    disposables.push(x);
    return x;
  };
  const time = { value: 0 };
  const camY = { value: 0 };
  const spiritPos = { value: new THREE.Vector3() };

  // Fog: one full-screen pass drawn behind everything.
  const fogU = {
    uTime: time,
    uDepth: { value: 0 },
    uProg: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uMouse: { value: new THREE.Vector2(9, 9) },
    uBg: { value: BG },
    uMint: { value: MINT },
    uTeal: { value: TEAL },
  };
  const fog = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2, 2)),
    track(
      new THREE.ShaderMaterial({
        vertexShader: "void main() { gl_Position = vec4(position.xy, 0.9999, 1.0); }",
        fragmentShader: FOG_FRAG,
        uniforms: fogU,
        depthWrite: false,
        depthTest: false,
      }),
    ),
  );
  fog.frustumCulled = false;
  fog.renderOrder = -10;
  scene.add(fog);

  // Veils: torn ghost sheets hanging in the dark at different depths.
  const veils: THREE.ShaderMaterial[] = [];
  const veilGeo = track(new THREE.PlaneGeometry(16, 26, 20, 30));
  for (let i = 0; i < 9; i++) {
    const mat = track(
      new THREE.ShaderMaterial({
        vertexShader: VEIL_VERT,
        fragmentShader: VEIL_FRAG,
        uniforms: { uTime: time, uPhase: { value: rand() * 20 }, uMint: { value: MINT }, uOpacity: { value: 0.11 + rand() * 0.07 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    const veil = new THREE.Mesh(veilGeo, mat);
    const side = i % 2 ? 1 : -1;
    veil.position.set(side * (9 + rand() * 9), -6 - i * (DEPTH / 9) - rand() * 6, -12 - rand() * 14);
    veil.rotation.y = -side * (0.25 + rand() * 0.3);
    veil.scale.setScalar(0.8 + rand() * 0.6);
    scene.add(veil);
    veils.push(mat);
  }

  const pointsMat = (frag: string, color: THREE.Color, dir: number) =>
    track(
      new THREE.ShaderMaterial({
        vertexShader: RISE_VERT,
        fragmentShader: frag,
        uniforms: {
          uTime: time,
          uCamY: camY,
          uPixel: { value: pixel },
          uSpan: { value: SPAN },
          uDir: { value: dir },
          uSpirit: spiritPos,
          uColor: { value: color },
          uMint: { value: MINT },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );

  const cloud = (count: number, spreadX: number, zFrom: number, zTo: number, speed: [number, number], size: [number, number]) => {
    const base = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      base.set([(rand() * 2 - 1) * spreadX, rand() * SPAN, zFrom + rand() * (zTo - zFrom)], i * 3);
      seed.set([speed[0] + rand() * (speed[1] - speed[0]), rand() * 6.28, size[0] + rand() * (size[1] - size[0]), 0.6 + rand() * 2.2], i * 4);
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute("aBase", new THREE.BufferAttribute(base, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return geo;
  };

  // Ghost lights rising slowly through the fog.
  const wisps = new THREE.Points(cloud(small ? 90 : 190, 34, -30, 14, [0.5, 1.4], [3, 11]), pointsMat(WISP_FRAG, MINT, 1));
  // Identity flecks drifting down. Near the spirit they are stripped.
  const flecks = new THREE.Points(cloud(small ? 12 : 24, 18, -6, 8, [0.4, 0.9], [5, 8]), pointsMat(FLECK_FRAG, EMBER, -1));
  wisps.frustumCulled = false;
  flecks.frustumCulled = false;
  scene.add(wisps, flecks);

  // The ghost: soft studio reflections, a cool key light, a mint rim from behind and a faint aura.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = track(pmrem.fromScene(room, 0.04).texture);
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xe6fffa, 0x0a1a1c, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(-4, 6, 8);
  scene.add(key);
  const rim = new THREE.PointLight(MINT, 40, 14, 1.6);
  scene.add(rim);

  const ghost = buildGhost(track);
  ghost.group.scale.setScalar(1.4);
  scene.add(ghost.group);
  const halo = new THREE.Mesh(
    track(new THREE.PlaneGeometry(9, 9)),
    track(
      new THREE.ShaderMaterial({
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: HALO_FRAG,
        uniforms: { uMint: { value: MINT } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  scene.add(halo);

  const TRAIL = 40;
  const trailPos = new Float32Array(TRAIL * 3);
  const trailSeed = new Float32Array(TRAIL);
  for (let i = 0; i < TRAIL; i++) trailSeed[i] = i / TRAIL;
  const trailGeo = track(new THREE.BufferGeometry());
  trailGeo.setAttribute("position", new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute("aAge", new THREE.BufferAttribute(trailSeed, 1));
  const trail = new THREE.Points(
    trailGeo,
    track(
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          uniform float uPixel;
          uniform float uTime;
          attribute float aAge;
          varying float vAlpha;
          varying float vStrip;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position + vec3(sin(uTime * 2.0 + aAge * 30.0) * aAge * 0.5, 0.0, 0.0), 1.0);
            gl_Position = projectionMatrix * mv;
            vAlpha = (1.0 - aAge) * 0.5;
            vStrip = 0.0;
            gl_PointSize = (1.0 - aAge * 0.7) * 9.0 * uPixel * (60.0 / -mv.z);
          }
        `,
        fragmentShader: WISP_FRAG,
        uniforms: { uPixel: { value: pixel }, uTime: time, uColor: { value: MINT } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  trail.frustumCulled = false;
  scene.add(trail);

  let target = 0;
  let progress = 0;
  let raf = 0;
  let visible = true;
  let mouseOn = false;
  const mouse = new THREE.Vector2();
  const smoothMouse = new THREE.Vector2();
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clock = new THREE.Clock();
  const pos = new THREE.Vector3(8, 0, 6);
  const vel = new THREE.Vector3();
  const acc = new THREE.Vector3();
  const smoothVel = new THREE.Vector3();
  const localVel = new THREE.Vector3();
  const invQ = new THREE.Quaternion();
  const goal = new THREE.Vector3();
  const chase = new THREE.Vector3();
  const cursor = new THREE.Vector3();
  const ray = new THREE.Vector3();
  const look = new THREE.Vector2();
  const glance = new THREE.Vector2();
  const history: THREE.Vector3[] = Array.from({ length: TRAIL }, () => pos.clone());
  let lastSample = 0;
  let lastNow = 0;
  let lastMove = -10;
  let follow = 0;
  let excite = 0;
  let yaw = 0;
  let pitch = 0;
  let roll = 0;
  let nextGlance = 3;

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fogU.uRes.value.set(w * pixel, h * pixel);
  };

  const onPointer = (e: PointerEvent) => {
    mouseOn = true;
    lastMove = clock.elapsedTime;
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };
  const onLeave = () => (mouseOn = false);

  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!visible) return;
    const now = clock.getElapsedTime();
    const dt = THREE.MathUtils.clamp(now - lastNow, 1 / 240, 1 / 30);
    lastNow = now;
    const t = still ? 0 : now;
    time.value = t;
    progress = damp(progress, target, 4.2, dt);
    smoothMouse.lerp(mouse, 1 - Math.exp(-5 * dt));

    const y = -progress * DEPTH;
    camY.value = y;
    camera.position.set(smoothMouse.x * 1.2, y + smoothMouse.y * 0.6, 30);
    camera.lookAt(0, y - 1, 0);
    camera.updateMatrixWorld();

    fogU.uDepth.value = progress * DEPTH;
    fogU.uProg.value = progress;
    if (mouseOn) fogU.uMouse.value.set(smoothMouse.x * 0.5 * camera.aspect, smoothMouse.y * 0.5);
    else fogU.uMouse.value.set(9, 9);

    // Where the cursor sits on the ghost's plane (z = 6).
    ray.set(mouse.x, mouse.y, 0.5).unproject(camera).sub(camera.position).normalize();
    cursor.copy(camera.position).addScaledVector(ray, (6 - camera.position.z) / ray.z);

    // While the cursor moves, the ghost drifts over to keep it company, settling a little off to one side
    // instead of sitting under it. A few seconds after the cursor stops, it goes back to its own path.
    const moving = mouseOn && !still ? 1 - THREE.MathUtils.smoothstep(now - lastMove, 1.5, 4) : 0;
    follow = damp(follow, moving, 2.5, dt);

    const halfH = Math.tan((camera.fov * Math.PI) / 360) * 24;
    const halfW = halfH * camera.aspect;
    const lane = Math.min(halfW * 0.7, 14);
    // No idle wandering: with nothing scrolling and the cursor still, the goal holds and the ghost comes to rest.
    goal.set(Math.sin(progress * Math.PI * 2.4 + 1.3) * lane, y - 0.5, 6);
    chase.copy(pos).sub(cursor).setZ(0);
    chase.multiplyScalar(2.8 / (chase.length() || 1)).add(cursor);
    chase.y -= 0.6;
    goal.lerp(chase, follow * 0.8);
    goal.x = THREE.MathUtils.clamp(goal.x, -halfW * 0.85, halfW * 0.85);
    goal.y = THREE.MathUtils.clamp(goal.y, y - 1 - halfH * 0.75, y - 1 + halfH * 0.75);

    // A slightly under-damped spring, so it floats in, overshoots a touch and settles like something weightless.
    acc.copy(goal).sub(pos).multiplyScalar(7).addScaledVector(vel, -4.2);
    vel.addScaledVector(acc, dt).clampLength(0, 26);
    pos.addScaledVector(vel, dt);
    smoothVel.lerp(vel, 1 - Math.exp(-8 * dt));
    excite = damp(excite, THREE.MathUtils.smoothstep(smoothVel.length(), 0.5, 14), 4, dt);
    spiritPos.value.copy(pos);

    // At rest it stands upright and faces the viewer, turning only about its vertical axis.
    // In motion it leans its head into the direction of travel: sideways it banks and turns that way,
    // going down it tips forward, going up it leans back. Slow drift below the threshold leaves it upright.
    const moveK = THREE.MathUtils.smoothstep(smoothVel.length(), 0.6, 4);
    const hx = clamp1(smoothVel.x / 10) * moveK;
    const hy = clamp1(smoothVel.y / 10) * moveK;
    const camYaw = Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z);
    yaw = damp(yaw, camYaw + hx * 0.6, 4, dt);
    pitch = damp(pitch, -hy * 0.35, 4, dt);
    roll = damp(roll, -hx * 0.55, 4, dt);
    ghost.group.position.copy(pos);
    ghost.group.rotation.set(pitch, yaw, roll, "YXZ");

    // Eyes follow the cursor while it's moving, look where it's going in flight, and glance around when idle.
    if (t >= nextGlance) {
      nextGlance = t + 2.5 + Math.random() * 3.5;
      glance.set((Math.random() * 2 - 1) * 0.8, (Math.random() * 2 - 1) * 0.4);
    }
    if (follow > 0.3) look.set(clamp1((cursor.x - pos.x) / 5), clamp1((cursor.y - pos.y) / 5));
    else if (excite > 0.2) look.set(hx * 0.6, hy * 0.6);
    else look.copy(glance);

    localVel.copy(smoothVel).applyQuaternion(invQ.copy(ghost.group.quaternion).invert());
    ghost.update({ t, dt, excite, vel: smoothVel, local: localVel, look });
    halo.position.set(pos.x, pos.y + 0.2, pos.z - 1.5);
    halo.quaternion.copy(camera.quaternion);
    rim.position.set(pos.x + 1.5, pos.y + 0.5, pos.z - 2.5);

    if (t - lastSample > 0.03 || still) {
      lastSample = t;
      const tail = history.pop()!;
      tail.set(pos.x, pos.y - 1.1, pos.z - 0.4);
      history.unshift(tail);
      history.forEach((h, i) => {
        h.y += still ? 0 : 0.012 * (i / TRAIL);
        trailPos.set([h.x, h.y, h.z], i * 3);
      });
      trailGeo.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
  };

  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  raf = requestAnimationFrame(frame);

  return {
    setProgress(p) {
      target = Math.min(1, Math.max(0, p));
    },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerleave", onLeave);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
