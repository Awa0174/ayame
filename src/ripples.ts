import * as THREE from 'three';

const rippleCount = 4;
const lifetime = 2.4;

export function createRipples() {
  // xyz is the impact point and w is the elapsed time. Negative ages are unused.
  const slots = Array.from({ length: rippleCount }, () => new THREE.Vector4(0, 0, 0, -1));
  let next = 0;
  return {
    uniform: { value: slots },
    trigger(point: THREE.Vector3) {
      slots[next].set(point.x, point.y, point.z, 0);
      next = (next + 1) % rippleCount;
    },
    update(delta: number) {
      for (const pulse of slots) {
        if (pulse.w >= 0) pulse.w = pulse.w + delta < lifetime ? pulse.w + delta : -1;
      }
    },
  };
}

export const rippleShader = `
  uniform vec4 pulses[${rippleCount}];
  float lightWave(vec3 p) {
    float light = 0.0;
    for (int i = 0; i < ${rippleCount}; i++) {
      vec4 pulse = pulses[i];
      if (pulse.w < 0.0) continue;
      float d = distance(p, pulse.xyz) - pulse.w * 2.8;
      float front = exp(-d * d * 42.0);
      float echo = exp(-pow(abs(d + 0.33), 2.0) * 24.0) * 0.28;
      light += (front + echo) * exp(-pulse.w * 1.2);
    }
    return min(light, 1.4);
  }
`;

export type Ripples = ReturnType<typeof createRipples>;

export function createSparks(pulses: Ripples['uniform']) {
  const count = rippleCount * 96;
  const data = new Float32Array(count * 3);
  let seed = 120;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < count; i++) {
    data.set([random(), random(), Math.floor(i / 96)], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(data, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { pulses, opacity: { value: 1 }, pixelRatio: { value: Math.min(devicePixelRatio, 1.75) } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform vec4 pulses[${rippleCount}];
      uniform float pixelRatio;
      varying float glow;
      varying float tint;
      void main() {
        vec4 pulse = pulses[int(position.z)];
        float noise = fract(position.x * 91.834 + position.y * 19.37);
        float age = pulse.w - position.y * 0.12;
        glow = 0.0;
        tint = noise;
        gl_PointSize = 1.0;
        if (age < 0.0 || age > 1.6) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float a = position.x * 6.28318 + age * (noise - 0.5) * 1.8;
        float y = position.y * 2.0 - 1.0;
        float circle = sqrt(max(1.0 - y * y, 0.0));
        vec3 direction = vec3(cos(a) * circle, y, sin(a) * circle);
        float radius = (0.25 + pow(noise, 1.5) * 1.5) * (1.0 - exp(-age * 3.3));
        vec3 p = pulse.xyz + direction * radius + vec3(0.0, age * age * 0.36, 0.0);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((18.0 + 26.0 * noise) * pixelRatio / -mv.z, 1.0, 9.0);
        glow = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.21, 1.55, age)) * (0.5 + noise * 0.5);
      }`,
    fragmentShader: `
      uniform float opacity;
      varying float glow, tint;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float soft = exp(-d * d * 5.0) * (1.0 - smoothstep(0.65, 1.0, d));
        vec3 color = mix(vec3(0.81, 0.32, 1.45), vec3(2.3, 1.32, 1.65), tint);
        gl_FragColor = vec4(color, glow * soft * opacity);
      }`,
  });
  const sparks = new THREE.Points(geometry, material);
  sparks.frustumCulled = false;
  return sparks;
}
