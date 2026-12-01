import * as THREE from 'three';
import { config } from './config';
import { rippleShader, type Ripples } from './ripples';
import { createFoliage } from './foliage';

export interface Petal { pivot: THREE.Group; material: THREE.ShaderMaterial; delay: number; upright: boolean; }
type PetalKind = 'fall' | 'standard' | 'style';

// u follows the midrib. v crosses a fluted surface from one margin to the other.
function petalPoint(u: number, v: number, kind: PetalKind, seed: number) {
  const arch = Math.sin(Math.PI * u);
  const flare = THREE.MathUtils.smoothstep(u, 0.12, 0.57);
  const edge = Math.abs(v) ** 2.7;
  const tip = 1 - THREE.MathUtils.smoothstep(u, 0.84, 1);
  const fold = (Math.sin(u * 19 + v * 5 + seed) * 0.082 + Math.sin(u * 34 - v * 8 + seed) * 0.025)
    * edge * u ** 0.8 * tip;
  const lean = Math.sin(seed * 2.1) * 0.18 * u ** 1.5;
  if (kind === 'fall') {
    const width = arch ** 0.47 * (0.34 + 0.62 * flare);
    const cup = v * v * arch;
    return new THREE.Vector3(
      lean + v * width * (1 + 0.14 * v * Math.sin(seed)),
      0.31 * Math.sin(u * 3.8) - 0.70 * u ** 2.5 - 0.21 * cup + fold,
      2.22 * u - 0.16 * u * u - 0.14 * cup + fold * v * 0.75,
    );
  }
  if (kind === 'style') {
    const fork = edge * THREE.MathUtils.smoothstep(u, 0.70, 0.93);
    return new THREE.Vector3(
      v * arch ** 0.57 * (0.12 + 0.15 * flare),
      0.51 * Math.sin(u * 2.45) + 0.13 * fork * tip + fold * 0.7,
      0.99 * u - 0.08 * fork * tip,
    );
  }
  return new THREE.Vector3(
    lean + v * arch ** 0.57 * (0.29 + 0.29 * flare),
    1.75 * u - 0.26 * u ** 3 + v * v * arch * 0.11 + fold * 0.76,
    0.99 * Math.sin(u * 2.45) - v * v * arch * 0.29 + fold,
  );
}

function petalGeometry(kind: PetalKind, seed: number) {
  const geometry = new THREE.PlaneGeometry(1, 1, 44, 64);
  const positions = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < positions.count; i++) {
    const p = petalPoint(uv.getY(i), uv.getX(i) * 2 - 1, kind, seed);
    positions.setXYZ(i, p.x, p.y, p.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Share the deformation so motes stay close to the silk as the margins move.
const petalMotion = `
  vec3 bendPetal(vec3 p) {
    float swing = sin(uv.y * 6.0 + time * 0.78 + uv.x * 2.4 + seed);
    p.z += swing * 0.035 * uv.y * uv.y;
    p.y += swing * (0.018 + beat * 0.031) * uv.y * uv.y;
    return p;
  }
`;

// The final row collapses to a point. Its zero-length normals must stay finite.
const safeNormal = `
  vec3 unitNormal(vec3 n) { return n * inversesqrt(max(dot(n, n), 0.000001)); }
`;

function petalMaterial(kind: PetalKind, seed: number, pulses: Ripples['uniform']) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    uniforms: {
      time: { value: 0 }, reveal: { value: 0 }, detail: { value: 0 }, beat: { value: 0 }, seed: { value: seed }, dustOpacity: { value: 1 },
      fall: { value: Number(kind === 'fall') }, styleArm: { value: Number(kind === 'style') },
      pointer: { value: new THREE.Vector3(100, 100, 100) }, pulses,
      deep: { value: new THREE.Color(config.colors.deep) },
      violet: { value: new THREE.Color(config.colors.violet) },
      highlight: { value: new THREE.Color(config.colors.highlight) },
    },
    vertexShader: `
      uniform float time, seed, beat;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vWorld;
      ${petalMotion}
      ${safeNormal}
      void main() {
        vUv = uv;
        vec3 p = bendPetal(position);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vWorld = (modelMatrix * vec4(p, 1.0)).xyz;
        vNormal = unitNormal(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float reveal, detail, beat, fall, styleArm, seed;
      uniform vec3 deep, violet, highlight;
      varying vec2 vUv;
      varying vec3 vNormal, vView, vWorld;
      ${rippleShader}
      ${safeNormal}
      void main() {
        float u = vUv.y;
        float side = vUv.x * 2.0 - 1.0;
        float across = abs(side);
        vec3 n = unitNormal(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 view = normalize(vView);
        vec3 key = normalize(vec3(-0.54, 0.76, 0.8));
        float light = dot(n, key) * 0.5 + 0.5;
        float rim = pow(max(1.0 - abs(dot(n, view)), 0.0), 3.0);
        float satin = pow(max(dot(n, normalize(key + view)), 0.0), 10.0);
        float margin = smoothstep(0.81, 1.0, across) * smoothstep(0.05, 0.30, u);

        // Veins fan out from the throat and fork into finer, softer lines.
        float fan = side * (13.0 + 17.0 * u) + sin(u * 8.5 + side * 6.0) * 0.46;
        float vein = pow(0.5 + 0.5 * cos(fan), 9.0);
        float forks = pow(0.5 + 0.5 * cos(fan * 2.6 + sin(u * 18.0) * side * 1.2), 13.0);
        float ribs = (vein + forks * 0.29) * (0.28 + 0.72 * sin(u * 3.0)) * detail;
        float marbling = sin(side * 7.0 + u * 10.0 + seed) * 0.085;
        float silk = sin(side * 164.0 + 1.8 * sin(u * 22.0 + side * 11.0)) * 0.018 * detail;
        vec3 color = mix(deep, violet, clamp(0.34 + 0.35 * u + marbling, 0.0, 1.0));
        color += vec3(0.15, 0.032, 0.16) * sin(u * 2.8);
        color *= 0.47 + light * 0.83 + silk;
        color += highlight * (0.12 * satin + 0.105 * rim + 0.22 * margin + 0.085 * ribs + styleArm * 0.095);

        // Each fall has a small warm signal, tapering into the purple veins.
        vec2 signalShape = vec2((u - 0.36) * 5.2, across * (2.5 + 4.0 * u));
        vec2 goldShape = vec2((u - 0.25) * 8.5, across * 5.6);
        float signal = exp(-dot(signalShape, signalShape));
        float gold = exp(-dot(goldShape, goldShape));
        color = mix(color, highlight * (0.71 - vein * 0.32), signal * fall * 0.73);
        color += vec3(1.18, 0.44, 0.04) * gold * fall * 0.52;
        color += vec3(1.7, 0.62, 1.1) * lightWave(vWorld) * (0.20 + ribs * 0.72 + margin * 0.42);
        color += vec3(0.8, 0.26, 0.66) * beat * (margin * 0.65 + ribs * 0.68 + rim * 0.50);
        float alpha = (0.72 + rim * 0.10 + margin * 0.10) * reveal;
        alpha *= smoothstep(0.0, 0.035, u) * (1.0 - smoothstep(0.996, 1.0, u));
        gl_FragColor = vec4(color, alpha);
      }`,
  });
}

/** Surface-bound light grains reveal the form and react to the same force field. */
function createPetalDust(kind: PetalKind, variation: number, surface: THREE.ShaderMaterial) {
  const count = kind === 'style' ? 110 : 850;
  const positions = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  let seed = Math.floor(variation * 1000) + 112;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < count; i++) {
    const u = 0.045 + random() * 0.945, v = random() * 2 - 1;
    const p = petalPoint(u, v, kind, variation);
    p.z += (random() - 0.5) * 0.018;
    p.toArray(positions, i * 3);
    uv[i * 2] = (v + 1) / 2;
    uv[i * 2 + 1] = u;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const material = new THREE.ShaderMaterial({
    uniforms: surface.uniforms, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, reveal, detail, beat, seed;
      uniform vec3 pointer;
      varying float brightness, shimmer;
      ${rippleShader}
      ${petalMotion}
      void main() {
        vec3 p = bendPetal(position);
        vec4 world = modelMatrix * vec4(p, 1.0);
        vec3 away = world.xyz - pointer;
        float force = exp(-dot(away, away) * 3.0);
        shimmer = lightWave(world.xyz);
        world.xyz += normalize(away + vec3(0.001)) * force * 0.24;
        world.xyz += normalize(world.xyz - (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz + 0.001) * shimmer * 0.16;
        vec4 mv = viewMatrix * world;
        gl_Position = projectionMatrix * mv;
        float grain = fract(sin(dot(uv, vec2(127.1, 311.7))) * 43758.5453);
        gl_PointSize = clamp((9.0 + grain * 16.0) / -mv.z, 1.0, 4.0);
        brightness = (0.13 + pow(grain, 3.0) * 0.64) * (1.0 + force + shimmer * 2.2 + beat * 1.05);
        // Stagger the light grains without clipping off any part of the leaf.
        brightness *= reveal * smoothstep(grain * 0.35, grain * 0.35 + 0.55, detail);
      }`,
    fragmentShader: `
      uniform vec3 highlight;
      uniform float dustOpacity;
      varying float brightness, shimmer;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float alpha = (1.0 - smoothstep(0.0, 1.0, d)) * brightness;
        gl_FragColor = vec4(highlight * 1.25 + vec3(1.2, 0.45, 0.69) * shimmer, alpha * 0.6 * dustOpacity);
      }`,
  });
  return new THREE.Points(geometry, material);
}

export function createFlower(pulses: Ripples['uniform']) {
  const group = new THREE.Group();
  const petals: Petal[] = [];
  const surfaces: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
  for (const kind of ['fall', 'standard', 'style'] as const) {
    const upright = kind !== 'fall';
    for (let i = 0; i < 3; i++) {
      const variation = i * 1.67 + (kind === 'standard' ? 1.13 : 0.42);
      const pivot = new THREE.Group();
      pivot.position.y = kind === 'style' ? 0.87 : 0.8;
      pivot.rotation.y = i * Math.PI * 2 / 3 + (kind === 'standard' ? Math.PI / 3 : 0);
      pivot.rotation.z = Math.sin(variation) * 0.075;
      const material = petalMaterial(kind, variation, pulses);
      const surface = new THREE.Mesh(petalGeometry(kind, variation), material);
      surfaces.push(surface);
      pivot.add(surface);
      pivot.add(createPetalDust(kind, variation, material));
      group.add(pivot);
      petals.push({ pivot, material, upright, delay: (upright ? 0.055 : 0) + i * 0.018 });
    }
  }
  const foliage = createFoliage();
  group.add(foliage.group);
  return { group, petals, surfaces, foliage };
}
export type Flower = ReturnType<typeof createFlower>;
