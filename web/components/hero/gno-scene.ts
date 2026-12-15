// The hero scene: a small market island floating over Gno.land.
//
// In the middle of the square stands the owner's cash tin, the book, with a
// brass ring around it that is today's float. A staff card flies out of the
// tin to the listed stalls and pays, and the ring shrinks by what it paid.
// One stall at the edge is not on the list: a fence of light stands around
// it, and when the card tries to pay there the fence lights up and sends it
// back. At the end of the day the ring fills again.
//
// Plain three.js, no loaders and no textures: every shape is built here from
// primitives, flat shaded, so the scene weighs a few kilobytes and draws the
// same on any device. Day and night are lighting changes on the same scene.
//
// The scene calls onEvent for each payment and refusal so the page can write
// the same moment into the record card beside it.

import * as THREE from "three";

export type SceneMode = "day" | "night";
export type TagKey = "book" | "s0" | "s1" | "s2" | "x";

export type SceneEvent =
  | { kind: "pay"; stall: 0 | 1 | 2; amount: number; left: number }
  | { kind: "refuse"; amount: number; left: number }
  | { kind: "reset"; left: number };

export type SceneOptions = {
  canvas: HTMLCanvasElement;
  mode: SceneMode;
  /** draw one frame and never animate (reduced motion) */
  still: boolean;
  tags: Partial<Record<TagKey, HTMLElement | null>>;
  onEvent?: (e: SceneEvent) => void;
  onFirstFrame?: () => void;
};

export type SceneHandle = {
  setMode(m: SceneMode): void;
  /** pointer in -1..1 over the stage, or null when it leaves */
  setPointer(p: { x: number; y: number } | null): void;
  dispose(): void;
};

export const FLOAT = 5;

/** The day's story: three listed stalls and one that is not on the list. */
const TRIPS: { to: "s0" | "s1" | "s2" | "x"; amount: number }[] = [
  { to: "s0", amount: 0.8 },
  { to: "s1", amount: 1.2 },
  { to: "x", amount: 2.0 },
  { to: "s2", amount: 1.5 },
];
const GO = 1.6;
const ACT = 0.8;
const BACK = 1.3;
const TRIP = GO + ACT + BACK;
const REST = 1.4;
const LOOP = TRIPS.length * TRIP + REST;

/* ------------------------------------------------------------------ */
/* palette                                                              */
/* ------------------------------------------------------------------ */

const C = {
  grass: ["#86ad62", "#7aa358", "#93b86c", "#8bb265"],
  path: "#eadcbf",
  plaza: "#f1e7d1",
  soil: "#7c5b3f",
  rock: "#8b6d50",
  rockDark: "#5f4732",
  wood: "#7a5839",
  woodLight: "#a07a52",
  cream: "#fbf5e6",
  navy: "#2c4a7c",
  navyDeep: "#1b2c4a",
  brass: "#c99a36",
  roof: "#9e3f2e",
  wall: "#f3e9d4",
  tree: ["#3e7a4e", "#4c8a56", "#356d46"],
  hat: ["#b5372a", "#2c4a7c", "#c99a36", "#3e7a4e"],
  coat: ["#3c5d8f", "#7a5839", "#5d7a46", "#8b3a3a"],
  skin: "#efc8a0",
  beard: "#f6f1e6",
  refused: "#c2402f",
  awnings: ["#c2402f", "#2f7a57", "#2c4a7c"],
};

const LIGHT = {
  day: { sky: "#fff3da", ground: "#6f805a", hemi: 1.15, sun: "#fff0d2", sunI: 2.4, sunPos: [7, 11, 6], window: 0.12, lantern: 0, tin: 0.9, fog: "#f3eee3" },
  night: { sky: "#4a5f97", ground: "#141b2e", hemi: 0.55, sun: "#b9c9ff", sunI: 0.75, sunPos: [-6, 10, 5], window: 2.2, lantern: 2.4, tin: 3.2, fog: "#0d1528" },
} as const;

/* ------------------------------------------------------------------ */
/* helpers                                                              */
/* ------------------------------------------------------------------ */

const SQRT3 = Math.sqrt(3);
const hexToWorld = (q: number, r: number) => new THREE.Vector3(1.5 * q, 0, SQRT3 * (r + q / 2));
const key = (q: number, r: number) => `${q},${r}`;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function mat(color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0, ...opts });
}

function mesh(geo: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/* ------------------------------------------------------------------ */
/* builders                                                             */
/* ------------------------------------------------------------------ */

function gnome(hat: string, coat: string, rnd: () => number) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.34, 9), mat(coat), 0, 0.17, 0));
  g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(C.skin), 0, 0.42, 0));
  const beard = mesh(new THREE.ConeGeometry(0.1, 0.2, 9), mat(C.beard), 0, 0.31, 0.05);
  beard.rotation.x = Math.PI;
  g.add(beard);
  g.add(mesh(new THREE.SphereGeometry(0.03, 6, 5), mat("#e0a07a"), 0, 0.42, 0.1));
  const cap = mesh(new THREE.ConeGeometry(0.115, 0.36, 10), mat(hat), 0, 0.64, 0);
  cap.rotation.z = (rnd() - 0.5) * 0.35;
  g.add(cap);
  return g;
}

function tree(rnd: () => number) {
  const g = new THREE.Group();
  const trunk = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 6), mat(C.wood), 0, 0.15, 0);
  g.add(trunk);
  const shade = C.tree[Math.floor(rnd() * C.tree.length)];
  const tiers = 2 + Math.floor(rnd() * 2);
  for (let i = 0; i < tiers; i++) {
    const r = 0.46 - i * 0.12;
    const c = mesh(new THREE.ConeGeometry(r, 0.62 - i * 0.08, 7), mat(shade), 0, 0.5 + i * 0.32, 0);
    c.rotation.y = rnd() * Math.PI;
    g.add(c);
  }
  // the tip bends over like a gnome's hat
  const tip = mesh(new THREE.ConeGeometry(0.09, 0.32, 6), mat(shade), 0.06, 0.62 + tiers * 0.32, 0);
  tip.rotation.z = -0.55;
  g.add(tip);
  const s = 0.8 + rnd() * 0.45;
  g.scale.setScalar(s);
  return g;
}

function stall(awning: string, goods: "peppers" | "meat" | "gas" | "cloth", listed: boolean) {
  const g = new THREE.Group();
  const wood = mat(listed ? C.wood : "#6d6458");
  for (const [x, z] of [[-0.48, -0.3], [0.48, -0.3], [-0.48, 0.3], [0.48, 0.3]] as const) {
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6), wood, x, 0.52, z));
  }
  g.add(mesh(new THREE.BoxGeometry(1.06, 0.42, 0.62), mat(listed ? C.woodLight : "#8a8273"), 0, 0.21, 0));
  g.add(mesh(new THREE.BoxGeometry(1.14, 0.06, 0.7), mat(C.cream), 0, 0.45, 0));
  // striped awning
  const aw = new THREE.Group();
  const stripes = 6;
  for (let i = 0; i < stripes; i++) {
    const c = i % 2 === 0 ? awning : C.cream;
    aw.add(mesh(new THREE.BoxGeometry(1.24 / stripes, 0.045, 0.86), mat(c), -0.62 + (i + 0.5) * (1.24 / stripes), 0, 0));
  }
  aw.position.set(0, 1.07, 0.02);
  aw.rotation.x = -0.28;
  g.add(aw);
  // goods on the counter
  if (goods === "peppers") {
    const cols = ["#c2402f", "#d9692e", "#e3a33a", "#b5372a"];
    for (let i = 0; i < 7; i++) {
      g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), mat(cols[i % cols.length]), -0.36 + (i % 4) * 0.18, 0.53, -0.1 + Math.floor(i / 4) * 0.16));
    }
  } else if (goods === "meat") {
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.12, 0.22), mat("#c96f6a"), -0.2, 0.54, 0));
    g.add(mesh(new THREE.BoxGeometry(0.22, 0.1, 0.18), mat("#b85a55"), 0.2, 0.53, 0.05));
    g.add(mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), mat("#9aa3b0", { metalness: 0.6, roughness: 0.4 }), 0.42, 0.68, -0.25));
  } else if (goods === "gas") {
    for (const x of [-0.24, 0.02, 0.28]) {
      g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.32, 12), mat("#2f7a7a", { roughness: 0.5 }), x, 0.64, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 8), mat("#9aa3b0", { metalness: 0.6 }), x, 0.83, 0));
    }
  } else {
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.1, 0.4), mat("#8a7fa8"), 0, 0.53, 0));
  }
  return g;
}

function tavern() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.7, 1.1, 1.3), mat(C.wall), 0, 0.55, 0));
  // timber frame
  const beam = mat(C.wood);
  for (const x of [-0.85, 0.85]) g.add(mesh(new THREE.BoxGeometry(0.08, 1.1, 1.34), beam, x, 0.55, 0));
  g.add(mesh(new THREE.BoxGeometry(1.74, 0.08, 1.34), beam, 0, 1.08, 0));
  const roof = mesh(new THREE.ConeGeometry(1.42, 1.15, 4), mat(C.roof), 0, 1.66, 0);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, 0.85);
  g.add(roof);
  g.add(mesh(new THREE.BoxGeometry(0.22, 0.6, 0.22), mat("#6f6a63"), 0.45, 1.95, -0.15));
  g.add(mesh(new THREE.BoxGeometry(0.34, 0.6, 0.06), mat(C.wood), 0, 0.3, 0.66));
  // windows glow at night
  const glass = new THREE.MeshStandardMaterial({ color: "#3a3220", emissive: "#ffcf73", emissiveIntensity: 0.12, flatShading: true });
  for (const x of [-0.5, 0.5]) g.add(mesh(new THREE.BoxGeometry(0.28, 0.26, 0.04), glass, x, 0.68, 0.66));
  g.add(mesh(new THREE.BoxGeometry(0.04, 0.26, 0.28), glass, 0.86, 0.68, 0.1));
  // hanging sign: a brass coin
  const arm = mesh(new THREE.BoxGeometry(0.5, 0.04, 0.04), beam, 0.95, 0.98, 0.5);
  g.add(arm);
  const sign = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 20), mat(C.brass, { metalness: 0.7, roughness: 0.35 }), 1.12, 0.74, 0.5);
  sign.rotation.x = Math.PI / 2;
  g.add(sign);
  return { group: g, glass };
}

function cashTin() {
  const g = new THREE.Group();
  const navy = mat(C.navy, { roughness: 0.45, metalness: 0.35 });
  const brass = mat(C.brass, { roughness: 0.3, metalness: 0.85 });
  g.add(mesh(new THREE.BoxGeometry(1.3, 0.62, 0.9), navy, 0, 0.31, 0));
  g.add(mesh(new THREE.BoxGeometry(1.33, 0.07, 0.93), brass, 0, 0.5, 0));
  g.add(mesh(new THREE.BoxGeometry(1.34, 0.05, 0.94), brass, 0, 0.03, 0));
  // the inside, lined in cream, holding stacks of coin
  g.add(mesh(new THREE.BoxGeometry(1.18, 0.02, 0.78), mat(C.cream), 0, 0.6, 0));
  const coin = new THREE.CylinderGeometry(0.11, 0.11, 0.035, 18);
  const coinMat = mat(C.brass, { roughness: 0.3, metalness: 0.9, emissive: "#6b4b10", emissiveIntensity: 0.25 });
  const stacks = [[-0.38, -0.18, 5], [-0.12, -0.2, 7], [0.14, -0.16, 4], [0.38, -0.2, 6], [-0.28, 0.16, 3], [0.02, 0.14, 6], [0.3, 0.16, 4]];
  for (const [x, z, n] of stacks) for (let i = 0; i < n; i++) g.add(mesh(coin, coinMat, x + (i % 2) * 0.01, 0.63 + i * 0.036, z));
  // the lid, open on its back hinge
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.62, -0.45);
  const lid = mesh(new THREE.BoxGeometry(1.32, 0.09, 0.92), navy, 0, 0.045, 0.46);
  hinge.add(lid);
  hinge.add(mesh(new THREE.BoxGeometry(1.34, 0.025, 0.06), brass, 0, 0.09, 0.9));
  hinge.rotation.x = -1.95;
  g.add(hinge);
  // clasp
  g.add(mesh(new THREE.BoxGeometry(0.2, 0.16, 0.04), brass, 0, 0.42, 0.47));
  g.add(mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), mat(C.navyDeep), 0, 0.42, 0.495));
  return g;
}

function card() {
  const g = new THREE.Group();
  const body = new THREE.ExtrudeGeometry(roundedRect(0.9, 0.56, 0.07), { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6 });
  body.center();
  g.add(mesh(body, new THREE.MeshStandardMaterial({ color: C.navy, roughness: 0.35, metalness: 0.4 })));
  const brass = new THREE.MeshStandardMaterial({ color: C.brass, roughness: 0.3, metalness: 0.9 });
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.07, 0.006), brass, 0, 0.12, 0.03));
  g.add(mesh(new THREE.BoxGeometry(0.14, 0.11, 0.01), brass, -0.27, -0.06, 0.03));
  g.add(mesh(new THREE.BoxGeometry(0.32, 0.03, 0.006), new THREE.MeshStandardMaterial({ color: C.cream }), 0.18, -0.13, 0.03));
  return g;
}

function cloud(rnd: () => number) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", flatShading: true, roughness: 1, transparent: true, opacity: 0.92 });
  const n = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + rnd() * 0.35, 0), m);
    s.position.set(i * 0.45 - n * 0.22, rnd() * 0.2, (rnd() - 0.5) * 0.4);
    g.add(s);
  }
  return { group: g, material: m };
}

function islet(rnd: () => number, withTree: boolean) {
  const g = new THREE.Group();
  const top = new THREE.CylinderGeometry(0.97, 0.97, 0.4, 6);
  top.rotateY(Math.PI / 6);
  g.add(mesh(top, mat(C.grass[1]), 0, -0.2, 0));
  const rock = new THREE.ConeGeometry(0.95, 1.5, 6);
  rock.rotateX(Math.PI);
  rock.rotateY(Math.PI / 6);
  g.add(mesh(rock, mat(C.rock), 0, -1.15, 0));
  if (withTree) g.add(tree(rnd));
  return g;
}

/* ------------------------------------------------------------------ */
/* the scene                                                            */
/* ------------------------------------------------------------------ */

export function createGnoScene(opts: SceneOptions): SceneHandle {
  const { canvas, still } = opts;
  const rnd = mulberry32(1729);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(LIGHT[opts.mode].fog, 26, 46);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  /* lights */
  const hemi = new THREE.HemisphereLight(LIGHT.day.sky, LIGHT.day.ground, LIGHT.day.hemi);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(LIGHT.day.sun, LIGHT.day.sunI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const world = new THREE.Group();
  scene.add(world);

  /* the island: three rings of hex tiles */
  const stalls = { s0: [2, 0], s1: [-2, 0], s2: [0, -2], x: [-2, 3] } as const;
  const tavernAt = [2, -3] as const;
  const path = new Set<string>([key(0, 0), key(1, 0), key(-1, 0), key(0, -1)]);
  const taken = new Set<string>([...path, ...Object.values(stalls).map(([q, r]) => key(q, r)), key(...tavernAt)]);

  const tileGeo = new THREE.CylinderGeometry(0.96, 0.96, 0.6, 6);
  tileGeo.rotateY(Math.PI / 6);
  tileGeo.translate(0, -0.3, 0);
  const grassMats = C.grass.map((c) => mat(c));
  const pathMat = mat(C.path);
  const plazaMat = mat(C.plaza);
  const heightAt = new Map<string, number>();

  for (let q = -3; q <= 3; q++) {
    for (let r = -3; r <= 3; r++) {
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > 3) continue;
      const k = key(q, r);
      const p = hexToWorld(q, r);
      const isPath = path.has(k);
      const h = isPath ? -0.02 : taken.has(k) ? 0.02 : rnd() * 0.14;
      heightAt.set(k, h);
      const tile = new THREE.Mesh(tileGeo, k === key(0, 0) ? plazaMat : isPath ? pathMat : grassMats[Math.floor(rnd() * grassMats.length)]);
      tile.position.set(p.x, h, p.z);
      tile.receiveShadow = true;
      world.add(tile);
    }
  }

  // soil slab under the tiles and the rock below, so the island floats
  const slab = new THREE.CylinderGeometry(5.75, 5.4, 0.5, 6);
  slab.rotateY(Math.PI / 6);
  world.add(mesh(slab, mat(C.soil), 0, -0.62, 0));
  const rock = new THREE.ConeGeometry(5.4, 3.8, 6);
  rock.rotateX(Math.PI);
  rock.rotateY(Math.PI / 6);
  world.add(mesh(rock, mat(C.rock), 0, -2.75, 0));
  const rock2 = new THREE.ConeGeometry(2.6, 2.4, 5);
  rock2.rotateX(Math.PI);
  world.add(mesh(rock2, mat(C.rockDark), 1.4, -4.2, 0.8));

  const at = (q: number, r: number, lift = 0) => {
    const p = hexToWorld(q, r);
    p.y = (heightAt.get(key(q, r)) ?? 0) + lift;
    return p;
  };

  /* the book: the owner's tin in the square */
  const tin = cashTin();
  tin.position.copy(at(0, 0));
  tin.rotation.y = 0.35;
  world.add(tin);
  const tinLight = new THREE.PointLight("#ffcf6b", LIGHT.day.tin, 4.5, 1.6);
  tinLight.position.set(0, 1.1, 0.1);
  world.add(tinLight);

  // the owner stands beside the book
  const owner = gnome(C.hat[0], C.coat[0], rnd);
  owner.position.copy(at(0, 0)).add(new THREE.Vector3(0.9, 0, 0.55));
  owner.rotation.y = -0.6;
  world.add(owner);

  /* today's float: a brass ring round the tin that shrinks as it is spent */
  const ringY = 0.04;
  const ringR = 1.25;
  const track = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.025, 6, 96), new THREE.MeshBasicMaterial({ color: C.navy, transparent: true, opacity: 0.22 }));
  track.rotation.x = -Math.PI / 2;
  track.position.y = ringY;
  world.add(track);
  const ringMat = new THREE.MeshStandardMaterial({ color: C.brass, emissive: "#d9a94a", emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 });
  let ring: THREE.Mesh | null = null;
  let ringShown = -1;
  const setRing = (left: number) => {
    const v = Math.round(clamp01(left / FLOAT) * 400) / 400;
    if (v === ringShown) return;
    ringShown = v;
    if (ring) {
      world.remove(ring);
      ring.geometry.dispose();
    }
    if (v <= 0) {
      ring = null;
      return;
    }
    ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.05, 8, 120, v * Math.PI * 2), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = Math.PI / 2;
    ring.position.y = ringY;
    world.add(ring);
  };

  /* the stalls */
  const goods = { s0: "peppers", s1: "meat", s2: "gas", x: "cloth" } as const;
  const lanterns: THREE.PointLight[] = [];
  const lanternMat = new THREE.MeshStandardMaterial({ color: "#ffe2a6", emissive: "#ffb85c", emissiveIntensity: 0.2 });
  const stallPos: Record<"s0" | "s1" | "s2" | "x", THREE.Vector3> = {} as never;
  (Object.keys(stalls) as (keyof typeof stalls)[]).forEach((k, i) => {
    const [q, r] = stalls[k];
    const p = at(q, r);
    stallPos[k] = p.clone();
    const listed = k !== "x";
    const s = stall(listed ? C.awnings[i % 3] : "#7f7a8f", goods[k], listed);
    s.position.copy(p);
    s.lookAt(new THREE.Vector3(0, p.y, 0));
    world.add(s);
    const v = gnome(C.hat[(i + 1) % C.hat.length], C.coat[(i + 1) % C.coat.length], rnd);
    const behind = new THREE.Vector3().subVectors(p, new THREE.Vector3(0, p.y, 0)).normalize().multiplyScalar(0.62);
    v.position.copy(p).add(behind);
    v.lookAt(new THREE.Vector3(0, p.y, 0));
    world.add(v);
    if (listed) {
      const lamp = mesh(new THREE.SphereGeometry(0.06, 8, 6), lanternMat);
      lamp.position.set(0.48, 1.0, 0.3);
      s.add(lamp);
      const l = new THREE.PointLight("#ffb85c", 0, 2.6, 1.8);
      l.position.set(0.48, 1.0, 0.45);
      s.add(l);
      lanterns.push(l);
    }
  });

  // the fence of light round the stall that is not on the list
  const fenceMat = new THREE.MeshBasicMaterial({ color: C.refused, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false });
  const fence = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.7, 40, 1, true), fenceMat);
  fence.position.copy(stallPos.x).add(new THREE.Vector3(0, 0.85, 0));
  world.add(fence);
  const fenceRingMat = new THREE.MeshBasicMaterial({ color: C.refused, transparent: true, opacity: 0.55 });
  const fenceRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.02, 6, 80), fenceRingMat);
  fenceRing.rotation.x = -Math.PI / 2;
  fenceRing.position.copy(stallPos.x).add(new THREE.Vector3(0, 0.04, 0));
  world.add(fenceRing);

  /* the tavern at the back */
  const tav = tavern();
  tav.group.position.copy(at(...tavernAt));
  tav.group.lookAt(new THREE.Vector3(0, tav.group.position.y, 0));
  world.add(tav.group);

  /* trees on the free edge tiles */
  for (let q = -3; q <= 3; q++) {
    for (let r = -3; r <= 3; r++) {
      const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
      if (ring < 2 || ring > 3 || taken.has(key(q, r))) continue;
      // keep the near edge open so the square stays in view
      const p = hexToWorld(q, r);
      if (p.z > 2.4 && p.x > -2) continue;
      if (rnd() < (ring === 3 ? 0.62 : 0.22)) {
        const t = tree(rnd);
        t.position.copy(at(q, r)).add(new THREE.Vector3((rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4));
        world.add(t);
      }
    }
  }
  // small rocks and flowers for texture
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2;
    const d = 1.8 + rnd() * 3;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const flower = rnd() > 0.5;
    const m = flower
      ? mesh(new THREE.SphereGeometry(0.05, 6, 4), mat(["#f2d15b", "#f4f0e6", "#d9692e"][i % 3]), x, 0.12, z)
      : mesh(new THREE.DodecahedronGeometry(0.09 + rnd() * 0.06, 0), mat("#a89a86"), x, 0.1, z);
    world.add(m);
  }

  /* islets that float near the island */
  const islets = [
    { g: islet(rnd, true), base: new THREE.Vector3(-6.6, 0.1, -1.6), ph: 0 },
    { g: islet(rnd, false), base: new THREE.Vector3(6.3, -0.7, -2.6), ph: 1.7 },
    { g: islet(rnd, true), base: new THREE.Vector3(3.8, 0.3, -6.2), ph: 3.1 },
  ];
  for (const i of islets) {
    i.g.position.copy(i.base);
    i.g.scale.setScalar(0.85);
    scene.add(i.g);
  }

  /* clouds */
  const clouds = [0, 1, 2, 3].map((i) => {
    const c = cloud(rnd);
    c.group.position.set(-9 + i * 6, 3.2 + rnd() * 1.6, -6 - rnd() * 4);
    c.group.scale.setScalar(1 + rnd() * 0.6);
    scene.add(c.group);
    return { ...c, speed: 0.12 + rnd() * 0.12 };
  });

  /* stars, seen only at night */
  const starGeo = new THREE.BufferGeometry();
  const starPos: number[] = [];
  for (let i = 0; i < 220; i++) starPos.push((rnd() - 0.5) * 60, 4 + rnd() * 18, -12 - rnd() * 16);
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: "#f3ead2", size: 0.09, transparent: true, opacity: 0, depthWrite: false });
  scene.add(new THREE.Points(starGeo, starMat));

  /* the card and the coin it pays with */
  const theCard = card();
  world.add(theCard);
  const coin = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 20), new THREE.MeshStandardMaterial({ color: C.brass, metalness: 0.9, roughness: 0.25, emissive: "#6b4b10", emissiveIntensity: 0.4 }));
  coin.visible = false;
  world.add(coin);
  const cardLight = new THREE.PointLight("#9fc3ff", 0.6, 2.2, 2);
  world.add(cardLight);

  const HOME = new THREE.Vector3(0, 1.75, 0);
  const targetOf = (to: "s0" | "s1" | "s2" | "x") => {
    const p = stallPos[to];
    if (to !== "x") return new THREE.Vector3(p.x, 1.55, p.z);
    // stop at the fence, on the side facing the tin
    const dir = new THREE.Vector3(p.x, 0, p.z).normalize();
    return new THREE.Vector3(p.x, 1.35, p.z).sub(dir.multiplyScalar(1.15));
  };
  const bezier = (a: THREE.Vector3, b: THREE.Vector3, t: number, out: THREE.Vector3) => {
    const c = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    c.y += 1.3;
    const u = 1 - t;
    out.set(
      u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      u * u * a.y + 2 * u * t * c.y + t * t * b.y,
      u * u * a.z + 2 * u * t * c.z + t * t * b.z,
    );
    return out;
  };

  /* mode: lights lerp toward their targets */
  let mode: SceneMode = opts.mode;
  const col = (c: string) => new THREE.Color(c);
  const cur = {
    sky: col(LIGHT[mode].sky),
    ground: col(LIGHT[mode].ground),
    hemi: LIGHT[mode].hemi,
    sun: col(LIGHT[mode].sun),
    sunI: LIGHT[mode].sunI,
    sunPos: new THREE.Vector3(...LIGHT[mode].sunPos),
    window: LIGHT[mode].window,
    lantern: LIGHT[mode].lantern,
    tin: LIGHT[mode].tin,
    fog: col(LIGHT[mode].fog),
    star: mode === "night" ? 0.9 : 0,
    cloud: mode === "night" ? 0.18 : 0.92,
  };
  const applyLights = (k: number) => {
    const t = LIGHT[mode];
    cur.sky.lerp(col(t.sky), k);
    cur.ground.lerp(col(t.ground), k);
    cur.sun.lerp(col(t.sun), k);
    cur.fog.lerp(col(t.fog), k);
    cur.sunPos.lerp(new THREE.Vector3(...t.sunPos), k);
    cur.hemi += (t.hemi - cur.hemi) * k;
    cur.sunI += (t.sunI - cur.sunI) * k;
    cur.window += (t.window - cur.window) * k;
    cur.lantern += (t.lantern - cur.lantern) * k;
    cur.tin += (t.tin - cur.tin) * k;
    cur.star += ((mode === "night" ? 0.9 : 0) - cur.star) * k;
    cur.cloud += ((mode === "night" ? 0.18 : 0.92) - cur.cloud) * k;
    hemi.color.copy(cur.sky);
    hemi.groundColor.copy(cur.ground);
    hemi.intensity = cur.hemi;
    sun.color.copy(cur.sun);
    sun.intensity = cur.sunI;
    sun.position.copy(cur.sunPos);
    (scene.fog as THREE.Fog).color.copy(cur.fog);
    tav.glass.emissiveIntensity = cur.window;
    lanternMat.emissiveIntensity = 0.2 + cur.lantern * 0.8;
    for (const l of lanterns) l.intensity = cur.lantern;
    tinLight.intensity = cur.tin;
    starMat.opacity = cur.star;
    for (const c of clouds) c.material.opacity = cur.cloud;
  };
  applyLights(1);

  /* camera framing */
  let width = 1;
  let height = 1;
  let baseDist = 20;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(r.width));
    height = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, navigator.webdriver ? 1 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    const halfH = Math.atan(Math.tan(half) * camera.aspect);
    baseDist = Math.max(6.9 / Math.tan(halfH), 5.2 / Math.tan(half));
    camera.updateProjectionMatrix();
  };
  resize();

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const LOOK = new THREE.Vector3(0, 0.2, 0);
  const placeCamera = (t: number) => {
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    const az = 0.62 + Math.sin(t * 0.11) * 0.16 + pointer.x * 0.16;
    const el = 0.56 + pointer.y * 0.05;
    camera.position.set(Math.sin(az) * Math.cos(el) * baseDist, Math.sin(el) * baseDist + 0.2, Math.cos(az) * Math.cos(el) * baseDist);
    camera.lookAt(LOOK);
  };

  /* tags: HTML labels pinned to points in the scene */
  const tagAnchors: Record<TagKey, THREE.Vector3> = {
    book: new THREE.Vector3(0, 1.05, 0),
    s0: stallPos.s0.clone().add(new THREE.Vector3(0, 1.55, 0)),
    s1: stallPos.s1.clone().add(new THREE.Vector3(0, 1.55, 0)),
    s2: stallPos.s2.clone().add(new THREE.Vector3(0, 1.55, 0)),
    x: stallPos.x.clone().add(new THREE.Vector3(0, 1.95, 0)),
  };
  const v = new THREE.Vector3();
  const placeTags = () => {
    world.updateMatrixWorld();
    for (const k of Object.keys(tagAnchors) as TagKey[]) {
      const el = opts.tags[k];
      if (!el) continue;
      v.copy(tagAnchors[k]).applyMatrix4(world.matrixWorld).project(camera);
      const x = (v.x * 0.5 + 0.5) * width;
      const y = (-v.y * 0.5 + 0.5) * height;
      const off = v.z > 1 || x < 0 || x > width || y < 0 || y > height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = off ? "0" : "";
    }
  };

  /* the story */
  let lastTrip = -1;
  let reset = false;
  const floatAt = (tripIndex: number, includeThis: boolean) => {
    let left = FLOAT;
    for (let i = 0; i < TRIPS.length; i++) {
      if (i > tripIndex || (i === tripIndex && !includeThis)) break;
      if (TRIPS[i].to !== "x") left -= TRIPS[i].amount;
    }
    return Math.round(left * 100) / 100;
  };

  const pos = new THREE.Vector3();
  let ringValue = FLOAT;
  const story = (time: number, emit: boolean) => {
    const t = ((time % LOOP) + LOOP) % LOOP;
    const i = Math.floor(t / TRIP);
    let target = ringValue;
    fenceMat.opacity = 0.06;
    fenceRingMat.opacity = 0.55;
    coin.visible = false;
    theCard.rotation.set(-0.35, 0.35, 0.08);

    if (i >= TRIPS.length) {
      // end of the day: back in the tin, the float refills
      const k = clamp01((t - TRIPS.length * TRIP) / REST);
      pos.copy(HOME);
      pos.y -= Math.sin(k * Math.PI) * 0.45;
      target = floatAt(TRIPS.length - 1, true) + (FLOAT - floatAt(TRIPS.length - 1, true)) * easeInOut(clamp01((k - 0.4) / 0.6));
      if (emit && !reset && k > 0.5) {
        reset = true;
        lastTrip = -1;
        opts.onEvent?.({ kind: "reset", left: FLOAT });
      }
    } else {
      reset = false;
      const trip = TRIPS[i];
      const local = t - i * TRIP;
      const dest = targetOf(trip.to);
      if (local < GO) {
        bezier(HOME, dest, easeInOut(local / GO), pos);
        theCard.rotation.y += local * 1.2;
        target = floatAt(i, false);
      } else if (local < GO + ACT) {
        const k = (local - GO) / ACT;
        pos.copy(dest);
        if (emit && lastTrip !== i) {
          lastTrip = i;
          if (trip.to === "x") opts.onEvent?.({ kind: "refuse", amount: trip.amount, left: floatAt(i, true) });
          else opts.onEvent?.({ kind: "pay", stall: Number(trip.to.slice(1)) as 0 | 1 | 2, amount: trip.amount, left: floatAt(i, true) });
        }
        if (trip.to === "x") {
          // refused: the fence lights, the card shakes and holds its coin
          const pulse = Math.sin(k * Math.PI);
          fenceMat.opacity = 0.06 + pulse * 0.4;
          fenceRingMat.opacity = 0.55 + pulse * 0.45;
          pos.x += Math.sin(k * Math.PI * 9) * 0.07 * (1 - k);
          target = floatAt(i, true);
        } else {
          // paid: a coin drops onto the counter
          coin.visible = k < 0.92;
          const s = stallPos[trip.to];
          coin.position.set(s.x + (pos.x - s.x) * (1 - k), pos.y + (0.52 - pos.y) * easeInOut(k), s.z + (pos.z - s.z) * (1 - k));
          coin.rotation.set(k * 6, 0, Math.PI / 2 * (1 - k));
          target = floatAt(i, true);
        }
      } else {
        bezier(dest, HOME, easeInOut((local - GO - ACT) / BACK), pos);
        target = floatAt(i, true);
      }
    }
    theCard.position.copy(pos);
    cardLight.position.copy(pos).add(new THREE.Vector3(0, 0.3, 0.3));
    return target;
  };

  /* drive */
  let raf = 0;
  let running = false;
  let visible = true;
  let firstFrame = false;
  const clock = new THREE.Clock();
  let t0 = 0;

  const draw = (time: number, dt: number) => {
    const target = story(time, !still);
    ringValue += (target - ringValue) * (still ? 1 : Math.min(1, dt * 4));
    setRing(ringValue);
    world.position.y = still ? 0 : Math.sin(time * 0.6) * 0.07;
    owner.position.y = (heightAt.get(key(0, 0)) ?? 0) + (still ? 0 : Math.abs(Math.sin(time * 1.6)) * 0.02);
    for (const i of islets) {
      i.g.position.y = i.base.y + (still ? 0 : Math.sin(time * 0.5 + i.ph) * 0.18);
      i.g.rotation.y = still ? 0 : time * 0.04;
    }
    for (const c of clouds) {
      if (!still) {
        c.group.position.x += c.speed * dt;
        if (c.group.position.x > 13) c.group.position.x = -13;
      }
    }
    placeCamera(time);
    placeTags();
    renderer.render(scene, camera);
    if (!firstFrame) {
      firstFrame = true;
      opts.onFirstFrame?.();
    }
  };

  const loop = () => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    t0 += dt;
    if (mode) applyLights(Math.min(1, dt * 2.5));
    draw(t0, dt);
  };

  const start = () => {
    if (still || running || !visible || document.hidden) return;
    running = true;
    clock.getDelta();
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  const renderStill = () => {
    // the refusal moment: two payments made, the card stopped at the fence
    const time = 2 * TRIP + GO + ACT * 0.45;
    pointer.x = pointer.tx;
    pointer.y = pointer.ty;
    ringValue = floatAt(2, true);
    applyLights(1);
    draw(time, 0);
  };

  if (still) {
    renderStill();
    opts.onEvent?.({ kind: "pay", stall: 0, amount: TRIPS[0].amount, left: floatAt(0, true) });
    opts.onEvent?.({ kind: "pay", stall: 1, amount: TRIPS[1].amount, left: floatAt(1, true) });
    opts.onEvent?.({ kind: "refuse", amount: TRIPS[2].amount, left: floatAt(2, true) });
  } else {
    start();
  }

  const ro = new ResizeObserver(() => {
    resize();
    if (still) renderStill();
  });
  ro.observe(canvas);
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) start();
    else stop();
  });
  io.observe(canvas);
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVis);

  return {
    setMode(m) {
      mode = m;
      if (still) renderStill();
    },
    setPointer(p) {
      pointer.tx = p ? p.x : 0;
      pointer.ty = p ? p.y : 0;
    },
    dispose() {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mm = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mm)) mm.forEach((x) => x.dispose());
        else mm?.dispose();
      });
      renderer.dispose();
    },
  };
}
