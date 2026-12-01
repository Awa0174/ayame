import * as THREE from 'three';
import { config } from './config';

const stemCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.02, -2.57, 0.07),
  new THREE.Vector3(0.13, -1.94, 0.02),
  new THREE.Vector3(-0.13, -1.12, -0.07),
  new THREE.Vector3(-0.21, -0.40, 0.07),
  new THREE.Vector3(-0.09, 0.24, 0.02),
  new THREE.Vector3(0, 0.88, 0),
]);

function taperedStem() {
  const segments = 72;
  const sides = 12;
  const geometry = new THREE.TubeGeometry(stemCurve, segments, 1, sides);
  const { position, uv } = geometry.attributes;
  const point = new THREE.Vector3();
  for (let ring = 0; ring <= segments; ring++) {
    const u = ring / segments;
    const center = stemCurve.getPointAt(u);
    const taper = THREE.MathUtils.smoothstep(u, 0.0, 0.12);
    const radius = (0.052 - u * 0.022) * (0.4 + taper * 0.6)
      + THREE.MathUtils.smoothstep(u, 0.80, 0.99) * 0.081;
    for (let face = 0; face <= sides; face++) {
      const index = ring * (sides + 1) + face;
      point.fromBufferAttribute(position, index).sub(center).multiplyScalar(radius).add(center);
      position.setXYZ(index, point.x, point.y, point.z);
      uv.setXY(index, face / sides, u);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

function blade(base: number, angle: number, height: number, spread: number, width: number, twist: number) {
  const geometry = new THREE.PlaneGeometry(1, 1, 20, 56);
  const { position, uv } = geometry.attributes;
  const origin = stemCurve.getPointAt(base);
  const outwardX = Math.cos(angle), outwardZ = Math.sin(angle);
  for (let i = 0; i < position.count; i++) {
    const u = uv.getY(i), v = uv.getX(i) * 2 - 1;
    const profile = Math.sin(Math.PI * u ** 0.73) ** 0.91;
    const reach = spread * (0.15 * u + 0.85 * u ** 1.65);
    const keel = 0.39 * width * profile * (1 - Math.abs(v) ** 1.6);
    const bend = Math.sin(Math.PI * u) * height * 0.11;
    const edge = v * width * profile;
    const roll = twist * u + 0.12 * Math.sin(u * 7);
    const cross = edge * Math.cos(roll) + twist * Math.sin(Math.PI * u) * 0.08;
    const radial = reach + keel + edge * Math.sin(roll);
    position.setXYZ(i,
      origin.x + radial * outwardX - cross * outwardZ,
      origin.y + u * height + bend + edge * Math.sin(roll) * 0.54,
      origin.z + radial * outwardZ + cross * outwardX,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createFoliage() {
  const group = new THREE.Group();
  const growth = { value: 0 };
  const beat = { value: 0 };
  const baseColor = { value: new THREE.Color(config.colors.stem) };
  function makeMaterial(stem: boolean, husk = false) {
    return new THREE.ShaderMaterial({
      uniforms: { growth, beat, baseColor, stem: { value: Number(stem) }, husk: { value: Number(husk) } },
      side: stem ? THREE.FrontSide : THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal, vView;
        void main() {
          vUv = uv;
          vNormal = normalMatrix * normal;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float growth, stem, husk, beat;
        uniform vec3 baseColor;
        varying vec2 vUv;
        varying vec3 vNormal, vView;
        void main() {
          float u = vUv.y;
          float cross = abs(vUv.x * 2.0 - 1.0);
          vec3 n = vNormal * inversesqrt(max(dot(vNormal, vNormal), 0.000001));
          n *= gl_FrontFacing ? 1.0 : -1.0;
          vec3 view = normalize(vView);
          vec3 key = normalize(vec3(-0.48, 0.55, 0.85));
          float light = dot(n, key) * 0.5 + 0.5;
          float satin = pow(max(dot(n, normalize(key + view)), 0.0), 13.0);
          float rim = pow(max(1.0 - abs(dot(n, view)), 0.0), 3.0);
          float rib = exp(-cross * cross * 140.0) * (1.0 - stem);
          float margins = smoothstep(0.85, 1.0, cross) * (1.0 - stem);
          float fibers = pow(abs(cos(vUv.x * 38.0 + u * 0.7)), 9.0) * (1.0 - stem);
          vec3 cool = mix(baseColor, vec3(0.024, 0.062, 0.087), 0.35 + light * 0.25);
          vec3 color = cool * (0.52 + light * 0.98);
          vec3 lilac = vec3(0.46, 0.24, 0.63);
          color += lilac * (satin * 0.27 + rib * 0.18 + margins * 0.07 + fibers * 0.025 + rim * 0.09);
          color += vec3(0.16, 0.07, 0.19) * (husk * 0.52 + beat * rib * 0.15);
          float opacity = mix(smoothstep(0.0, 0.14, u), 1.0, husk) * growth;
          gl_FragColor = vec4(color, opacity * 0.91);
        }`,
    });
  }

  const stem = new THREE.Mesh(taperedStem(), makeMaterial(true));
  group.add(stem);
  const leafMaterial = makeMaterial(false);
  const leaves = [
    blade(0.065, 2.76, 2.30, 0.92, 0.125, -0.96),
    blade(0.115, 5.94, 1.62, 1.18, 0.145, 0.89),
    blade(0.17, 1.2, 1.90, 0.64, 0.094, -1.14),
    blade(0.094, 3.95, 1.18, 0.83, 0.10, 0.78),
  ];
  for (const leaf of leaves) group.add(new THREE.Mesh(leaf, leafMaterial));

  const huskMaterial = makeMaterial(false, true);
  group.add(
    new THREE.Mesh(blade(0.86, 2.1, 0.49, 0.22, 0.105, 0.70), huskMaterial),
    new THREE.Mesh(blade(0.9, 5.5, 0.36, 0.20, 0.087, -0.62), huskMaterial),
  );
  return { group, growth, beat };
}
