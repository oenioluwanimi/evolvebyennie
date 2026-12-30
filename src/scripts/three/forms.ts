/**
 * The signature sculpture's forms, and a tube that can be rebuilt between them.
 *
 * The brand story (homepage hero), each drawn as ONE continuous stroke of the same metal:
 *   letter    — the monogram's lowercase "e": crossbar, soft fillet, open bowl (~325°). Identity.
 *   cube      — all twelve edges of a cube in a single path. Structure, engineering, foundations.
 *   heart     — a chrome ribbon looping a heart one and a third times in depth, so it reads as
 *               sculpture rather than a symbol. Empathy, the people behind every business.
 *   butterfly — four wing loops from one body, with beating wings. Metamorphosis.
 * Lab-only forms: ribbon (a twisting band) and knot (an open trefoil).
 *
 * Every form is resampled to the same number of points by arc length, so blending between
 * them is a blend of two smooth centrelines. The tube around the centreline is recomputed
 * with rotation-minimising frames each time, which keeps the cross-section from pinching
 * or flipping mid-morph (the failure mode of naive vertex morph targets).
 */
import { BufferAttribute, BufferGeometry, CubicBezierCurve3, Curve, CurvePath, LineCurve3, Vector3 } from 'three';

export const SAMPLES = 360;
export const RADIAL = 36;
export const RADIUS = 0.165;

export type FormName = 'letter' | 'cube' | 'heart' | 'butterfly' | 'ribbon' | 'knot';

export interface Form {
  points: Float32Array;
  /** Tube radius multiplier: the cube and butterfly are drawn finer than the letter. */
  thick: number;
  /** Cross-section aspect: 1 = round; <1 = a flat band whose broad face turns towards the viewer. */
  aspect: number;
  /** Total twist of the cross-section along the stroke, in radians. */
  twist: number;
  /** Taper lengths at the start and end, as fractions of the stroke. 0 = none. */
  taper: [number, number];
}

class ArcCurve extends Curve<Vector3> {
  constructor(private from: number, private to: number, private lift = 0.1) {
    super();
  }
  override getPoint(t: number, target = new Vector3()) {
    const a = this.from + (this.to - this.from) * t;
    return target.set(Math.cos(a), Math.sin(a), Math.sin(t * Math.PI) * this.lift);
  }
}

class FnCurve extends Curve<Vector3> {
  constructor(private fn: (t: number, out: Vector3) => Vector3) {
    super();
  }
  override getPoint(t: number, target = new Vector3()) {
    return this.fn(t, target);
  }
}

function letterCurve(): Curve<Vector3> {
  const start = 0.2;
  const end = (325 / 180) * Math.PI;
  const p3 = new Vector3(Math.cos(start), Math.sin(start), 0);
  const tangent = new Vector3(-Math.sin(start), Math.cos(start), 0);
  const path = new CurvePath<Vector3>();
  path.add(new LineCurve3(new Vector3(-0.93, 0, 0), new Vector3(0.74, 0, 0)));
  path.add(new CubicBezierCurve3(new Vector3(0.74, 0, 0), new Vector3(0.9, 0, 0), p3.clone().addScaledVector(tangent, -0.13), p3));
  path.add(new ArcCurve(start, end));
  return path;
}

const ribbonCurve = new FnCurve((s, o) => {
  // A loose S of metal: one full wave, rising towards the viewer through the middle.
  const x = -1.25 + 2.5 * s;
  const env = 0.6 + 0.4 * Math.sin(Math.PI * s);
  return o.set(x, 0.62 * Math.sin(Math.PI * 2 * s + 0.35) * env, 0.5 * Math.sin(Math.PI * s) - 0.15);
});

const knotCurve = new FnCurve((s, o) => {
  const t = 0.12 + s * (Math.PI * 2 - 0.42);
  const k = 0.36;
  return o.set((Math.sin(t) + 2 * Math.sin(2 * t)) * k, (Math.cos(t) - 2 * Math.cos(2 * t)) * k + 0.08, -Math.sin(3 * t) * 0.46);
});

/**
 * Resample a dense polyline to SAMPLES points evenly spaced by arc length, so every form has
 * the same number of points and point i sits the same fraction along each stroke.
 */
function resample(dense: Vector3[]): Float32Array {
  const len = [0];
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1]! + dense[i]!.distanceTo(dense[i - 1]!));
  const total = len[len.length - 1]!;
  const out = new Float32Array(SAMPLES * 3);
  let j = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const d = (i / (SAMPLES - 1)) * total;
    while (j < dense.length - 2 && len[j + 1]! < d) j++;
    const seg = len[j + 1]! - len[j]! || 1;
    const k = Math.min(1, Math.max(0, (d - len[j]!) / seg));
    P.copy(dense[j]!).lerp(dense[j + 1]!, k).toArray(out, i * 3);
  }
  return out;
}

/** A polyline with every corner rounded by a small quadratic fillet. */
function filleted(corners: Vector3[], r: number, steps = 10): Vector3[] {
  const out: Vector3[] = [corners[0]!.clone()];
  for (let i = 1; i < corners.length - 1; i++) {
    const a = corners[i - 1]!;
    const v = corners[i]!;
    const b = corners[i + 1]!;
    const pIn = v.clone().addScaledVector(a.clone().sub(v).normalize(), Math.min(r, a.distanceTo(v) / 2));
    const pOut = v.clone().addScaledVector(b.clone().sub(v).normalize(), Math.min(r, b.distanceTo(v) / 2));
    out.push(pIn);
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      // Quadratic Bézier pIn → v → pOut.
      out.push(pIn.clone().multiplyScalar((1 - t) ** 2).addScaledVector(v, 2 * (1 - t) * t).addScaledVector(pOut, t * t));
    }
    out.push(pOut);
  }
  out.push(corners[corners.length - 1]!.clone());
  // Densify the straight runs so arc-length resampling has plenty to work with.
  const dense: Vector3[] = [];
  for (let i = 0; i < out.length - 1; i++) {
    const n = Math.max(1, Math.ceil(out[i]!.distanceTo(out[i + 1]!) / 0.01));
    for (let k = 0; k < n; k++) dense.push(out[i]!.clone().lerp(out[i + 1]!, k / n));
  }
  dense.push(out[out.length - 1]!);
  return dense;
}

/**
 * Cube: a cube's eight corners all have three edges, so no single path can draw each edge once.
 * This one draws all twelve and re-runs three back edges a hair inside the first pass
 * (never coincident, so no shimmering), then turns the whole to a three-quarter view.
 */
function cubePoints(): Float32Array {
  const h = 0.62;
  const v = {
    A: [-h, -h, -h], B: [h, -h, -h], C: [h, -h, h], D: [-h, -h, h],
    E: [-h, h, -h], F: [h, h, -h], G: [h, h, h], H: [-h, h, h],
  } as Record<string, [number, number, number]>;
  const route = 'ABCDAEFGHEFBCGHD'.split('');
  const corners = route.map((k, i) => {
    const p = new Vector3(...v[k]!);
    // The second pass over E–F, B–C and G–H runs a little inside the first.
    if (i >= 10 && i <= 14) p.multiplyScalar(0.955);
    return p;
  });
  const dense = filleted(corners, 0.1);
  const rx = -0.42;
  const ry = 0.62;
  for (const p of dense) {
    p.applyAxisAngle(new Vector3(0, 1, 0), ry).applyAxisAngle(new Vector3(1, 0, 0), rx);
    p.y += 0.02;
  }
  return resample(dense);
}

/** Heart: one ribbon of chrome tracing a heart and carrying on inside itself, in depth. */
function heartPoints(): Float32Array {
  const dense: Vector3[] = [];
  const turns = 1.34;
  const n = 1400;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const th = u * turns * Math.PI * 2;
    const k = 1 - 0.3 * u; // each pass a little smaller, so the second sits inside the first
    const x = 16 * Math.sin(th) ** 3;
    const y = 13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th);
    const p = new Vector3((x / 17) * k * 1.06, (y / 17) * k * 1.06 + 0.16, 0.42 * Math.sin(th * 0.5) * (0.6 + 0.4 * u) - 0.1);
    p.applyAxisAngle(new Vector3(0, 1, 0), -0.32);
    dense.push(p);
  }
  return resample(dense);
}

/**
 * Butterfly, flat. One stroke: from the tip of the left antenna down to the head, along the
 * abdomen and back, then the four wings (each leaves the thorax and returns to it), and out to
 * the tip of the right antenna. Broad forewings, smaller swept hindwings, as in a real
 * butterfly. Wings get their depth and their beat at runtime.
 */
function butterflyPoints(): Float32Array {
  const dense: Vector3[] = [];
  const push = (x: number, y: number) => dense.push(new Vector3(x, y, 0));
  const line = (x0: number, y0: number, x1: number, y1: number, n = 60) => {
    for (let i = 1; i <= n; i++) push(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n);
  };
  // dir: where the wing points; spread: its width; len: its reach; p < 1 makes it fuller.
  const wing = (cx: number, cy: number, dir: number, spread: number, len: number, p: number) => {
    const n = 320;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const a = ((dir + (u - 0.5) * spread) * Math.PI) / 180;
      const r = len * Math.sin(Math.PI * u) ** p;
      // A slight scallop on the outer margin, as real wings have.
      const scallop = 1 + 0.04 * Math.sin(u * Math.PI * 7) * Math.sin(Math.PI * u) ** 2;
      push(cx + Math.cos(a) * r * scallop, cy + Math.sin(a) * r * scallop);
    }
  };
  /** An antenna between the head and its clubbed, curled tip. `side` is -1 (left) or 1. */
  const antenna = (side: number, outward: boolean) => {
    const n = 110;
    for (let i = 0; i <= n; i++) {
      const u = outward ? i / n : 1 - i / n;
      const curl = Math.max(0, (u - 0.8) / 0.2);
      push(side * (0.03 + u * 0.3 + Math.sin(curl * Math.PI) * 0.045), 0.26 + u * 0.5 - curl * curl * 0.05);
    }
  };
  antenna(-1, false); // left tip → head
  line(-0.03, 0.26, 0, 0.18, 12);
  line(0, 0.18, 0, -0.82, 100); // abdomen, down
  line(0, -0.82, 0.035, 0.02, 100); // and back up, just beside the first pass
  wing(0.035, 0.04, 55, 98, 1.28, 0.62); // forewing, right
  wing(0.035, -0.03, -58, 62, 0.86, 0.78); // hindwing, right
  wing(-0.035, -0.03, 238, 62, 0.86, 0.78); // hindwing, left
  wing(-0.035, 0.04, 125, 98, 1.28, 0.62); // forewing, left
  line(-0.035, 0.04, 0, 0.18, 14);
  line(0, 0.18, 0.03, 0.26, 12);
  antenna(1, true); // head → right tip
  for (const p of dense) p.y -= 0.02;
  return resample(dense);
}

/**
 * Give the butterfly its wing beat: each wing turns about the body (the y axis) by `beat`
 * radians, on top of a resting dihedral, so the wings lift towards the viewer and fall back.
 */
export function flap(flat: Float32Array, beat: number, out: Float32Array) {
  const c = Math.cos(beat);
  const s = Math.sin(beat);
  for (let i = 0; i < flat.length; i += 3) {
    const x = flat[i]!;
    const ax = Math.abs(x);
    out[i] = x * c;
    out[i + 1] = flat[i + 1]!;
    out[i + 2] = flat[i + 2]! + ax * s + ax * 0.18;
  }
  return out;
}

function sample(curve: Curve<Vector3>): Float32Array {
  // getSpacedPoints walks the curve by arc length: even spacing on every form.
  curve.arcLengthDivisions = 1600;
  const pts = curve.getSpacedPoints(SAMPLES - 1);
  const out = new Float32Array(SAMPLES * 3);
  pts.forEach((p, i) => p.toArray(out, i * 3));
  return out;
}

export function createForms(): Record<FormName, Form> {
  return {
    letter: { points: sample(letterCurve()), thick: 1, aspect: 1, twist: 0, taper: [0, 0.07] },
    cube: { points: cubePoints(), thick: 0.58, aspect: 1, twist: 0, taper: [0.03, 0.03] },
    heart: { points: heartPoints(), thick: 0.86, aspect: 0.46, twist: Math.PI * 1.5, taper: [0.1, 0.16] },
    butterfly: { points: butterflyPoints(), thick: 0.5, aspect: 0.9, twist: 0, taper: [0.06, 0.12] },
    ribbon: { points: sample(ribbonCurve), thick: 1, aspect: 0.42, twist: Math.PI * 1.25, taper: [0.12, 0.12] },
    knot: { points: sample(knotCurve), thick: 1, aspect: 0.85, twist: Math.PI * 2, taper: [0.08, 0.08] },
  };
}

/** Blend two forms into `out` (reused buffers, no allocation per frame). */
export function blendForms(a: Form, b: Form, m: number, out: Form): Form {
  const pa = a.points;
  const pb = b.points;
  const po = out.points;
  for (let i = 0; i < po.length; i++) po[i] = pa[i]! + (pb[i]! - pa[i]!) * m;
  out.thick = a.thick + (b.thick - a.thick) * m;
  out.aspect = a.aspect + (b.aspect - a.aspect) * m;
  out.twist = a.twist + (b.twist - a.twist) * m;
  out.taper = [a.taper[0] + (b.taper[0] - a.taper[0]) * m, a.taper[1] + (b.taper[1] - a.taper[1]) * m];
  return out;
}

export function createTubeGeometry(): BufferGeometry {
  const geo = new BufferGeometry();
  const count = SAMPLES * (RADIAL + 1);
  geo.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(count * 3), 3));
  // The centreline point of each vertex: lets shaders thin the tube to a thread, or scatter it.
  geo.setAttribute('aSpine', new BufferAttribute(new Float32Array(count * 3), 3));
  const index: number[] = [];
  for (let i = 0; i < SAMPLES - 1; i++) {
    for (let j = 0; j < RADIAL; j++) {
      const a = i * (RADIAL + 1) + j;
      const b = (i + 1) * (RADIAL + 1) + j;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geo.setIndex(index);
  return geo;
}

const T = new Vector3();
const N = new Vector3();
const B = new Vector3();
const P = new Vector3();
const Q = new Vector3();
const REF = new Vector3(0, 0, 1);

/** Write a tube around `form` into `geo` using rotation-minimising (parallel transport) frames. */
export function writeTube(geo: BufferGeometry, form: Form) {
  const pos = geo.getAttribute('position') as BufferAttribute;
  const nor = geo.getAttribute('normal') as BufferAttribute;
  const spine = geo.getAttribute('aSpine') as BufferAttribute | undefined;
  const p = form.points;
  const rx = RADIUS * form.thick * Math.sqrt(form.aspect);
  const ry = (RADIUS * form.thick) / Math.sqrt(form.aspect);
  const [t0, t1] = form.taper;

  for (let i = 0; i < SAMPLES; i++) {
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(SAMPLES - 1, i + 1);
    T.set(p[i1 * 3]! - p[i0 * 3]!, p[i1 * 3 + 1]! - p[i0 * 3 + 1]!, p[i1 * 3 + 2]! - p[i0 * 3 + 2]!).normalize();
    if (i === 0) {
      // Initial normal: perpendicular to the tangent, anchored to a fixed reference.
      N.copy(REF).addScaledVector(T, -REF.dot(T));
      if (N.lengthSq() < 1e-6) N.set(0, 1, 0).addScaledVector(T, -T.y);
      N.normalize();
    } else {
      N.addScaledVector(T, -N.dot(T)).normalize();
    }
    B.crossVectors(T, N);

    const s = i / (SAMPLES - 1);
    let k = 1;
    if (t0 > 0.001 && s < t0) k = Math.min(k, Math.sin(((s / t0) * Math.PI) / 2));
    if (t1 > 0.001 && 1 - s < t1) k = Math.min(k, Math.sin((((1 - s) / t1) * Math.PI) / 2));
    k = 0.06 + k * 0.94;

    const twist = form.twist * s;
    P.set(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!);
    for (let j = 0; j <= RADIAL; j++) {
      const a = (j / RADIAL) * Math.PI * 2 + twist;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const idx = i * (RADIAL + 1) + j;
      Q.copy(P).addScaledVector(N, c * rx * k).addScaledVector(B, sn * ry * k);
      pos.setXYZ(idx, Q.x, Q.y, Q.z);
      spine?.setXYZ(idx, P.x, P.y, P.z);
      Q.set(0, 0, 0).addScaledVector(N, c / rx).addScaledVector(B, sn / ry).normalize();
      nor.setXYZ(idx, Q.x, Q.y, Q.z);
    }
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  if (spine) spine.needsUpdate = true;
}
