import * as THREE from 'three';
import { config } from './config';

const burstCount = 5;
const particlesPerBurst = 270;
const lifetime = 1.65;

export function createBeatParticles() {
  const bursts = Array.from({ length: burstCount }, () => new THREE.Vector2(-1, 0));
  const seeds = new Float32Array(burstCount * particlesPerBurst * 3);
  let seed = 724, next = 0;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < seeds.length / 3; i++) {
    seeds.set([random(), random(), Math.floor(i / particlesPerBurst)], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      bursts: { value: bursts },
      opacity: { value: 1 },
      pixelRatio: { value: Math.min(devicePixelRatio, config.renderer.maxPixelRatio) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform vec2 bursts[${burstCount}];
      uniform float pixelRatio;
      varying float glow, tint;
      void main() {
        vec2 burst = bursts[int(position.z)];
        float dispersion = fract(position.x * 47.31 + position.y * 28.7);
        float age = burst.x - 0.13 * dispersion;
        tint = position.y;
        glow = 0.0;
        gl_PointSize = 1.0;
        if (age < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float peak = smoothstep(0.85, 2.1, burst.y);
        float spread = 1.0 - exp(-age * 2.1);
        // Two opposed ribbons sweep away from the bloom in the camera's background plane.
        float side = step(0.5, position.x) * 3.14159;
        float turn = side + position.z * 1.19 + position.y * 1.5 + spread * 0.92;
        float radius = 0.55 + spread * (2.1 + dispersion * 1.3 + peak * 0.9) + position.y * 0.45;
        vec4 mv = viewMatrix * vec4(0.0, 0.6, 0.0, 1.0);
        mv.xyz += vec3(cos(turn) * radius * 1.27, sin(turn) * radius * 0.67 + age * 0.28, -1.65 - dispersion * 0.7);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((12.0 + pow(dispersion, 4.0) * 34.0) * (1.0 + peak * 0.52) * pixelRatio / -mv.z, 1.0, 8.0);
        glow = burst.y * smoothstep(0.0, 0.11, age) * (1.0 - smoothstep(0.18 + peak * 0.2, 1.55, age)) * (0.32 + dispersion * 0.68);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying float glow, tint;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float falloff = exp(-d * d * 4.0) * (1.0 - smoothstep(0.64, 1.0, d));
        vec3 color = mix(vec3(0.62, 0.20, 1.38), vec3(1.7, 0.79, 1.42), tint);
        gl_FragColor = vec4(color, glow * falloff * opacity);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -1;

  return {
    points,
    update(delta: number, strength: number, chorusHit: boolean, opacity: number) {
      material.uniforms.opacity.value = opacity;
      for (const burst of bursts) {
        if (burst.x < 0) continue;
        burst.x += delta;
        if (burst.x > lifetime) burst.x = -1;
      }
      const launches = chorusHit ? 3 : Number(strength > 0);
      for (let i = 0; i < launches; i++) {
        bursts[next].set(0, chorusHit ? 2.1 - i * 0.17 : strength);
        next = (next + 1) % burstCount;
      }
    },
  };
}
