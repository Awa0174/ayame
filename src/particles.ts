import * as THREE from 'three';
import { config } from './config';
import { rippleShader, type Ripples } from './ripples';

export function createParticles(pulses: Ripples['uniform']) {
  const count = config.particles.count;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3), seeds = new Float32Array(count);
  // Seeded generation keeps the composition stable across reloads.
  let seed = 112;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < count; i++) {
    // Store path phase, ribbon width and one of two intertwined streams.
    positions[i * 3] = random();
    positions[i * 3 + 1] = (random() - 0.5) * 0.16;
    positions[i * 3 + 2] = i % 2;
    seeds[i] = random();
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, opacity: { value: 0 }, size: { value: config.particles.size }, beat: { value: 0 },
      pointer: { value: new THREE.Vector3(100, 100, 100) }, pulses,
      pixelRatio: { value: Math.min(devicePixelRatio, config.renderer.maxPixelRatio) } },
    vertexShader: `
      uniform float time, size, pixelRatio, beat;
      uniform vec3 pointer;
      attribute float seed;
      varying float brightness, shimmer;
      ${rippleShader}
      void main() {
        float life = fract(position.x + time * 0.025);
        float angle = life * 8.5 + position.z * 3.14159 + time * 0.12;
        float radius = 0.48 + sin(life * 3.14159) * 1.65 + position.y;
        vec3 p = vec3(cos(angle) * radius, -2.6 + life * 5.7, sin(angle) * radius);
        vec3 away = p - pointer;
        float influence = exp(-dot(away, away) * 1.8);
        shimmer = lightWave(p);
        p += normalize(away + vec3(0.001)) * influence * 0.65;
        p.xz *= 1.0 + shimmer * 0.23 + beat * 0.095;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(size * pixelRatio * (0.5 + seed) / -mv.z, 1.0, 7.0);
        brightness = sin(life * 3.14159) * (0.25 + 0.75 * pow(seed, 3.0)) * (1.0 + 1.5 * shimmer + influence + beat * 1.4);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying float brightness, shimmer;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float glow = exp(-d * d * 5.0) * (1.0 - smoothstep(0.65, 1.0, d));
        gl_FragColor = vec4(vec3(0.67, 0.40, 1.0) + vec3(0.9, 0.28, 0.43) * shimmer, glow * opacity * brightness);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; // Positions are generated along paths in the shader.
  return points;
}
