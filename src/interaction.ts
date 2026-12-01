import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/** Camera gestures and a world-space force field shared by all particle layers. */
export function createInteraction(
  camera: THREE.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  surfaces: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[],
  onTouch: (point: THREE.Vector3) => void,
) {
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.25, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.autoRotate = false;
  let rotationAllowed = true;
  controls.minPolarAngle = Math.PI * 0.22;
  controls.maxPolarAngle = Math.PI * 0.77;
  controls.minDistance = 5.5;
  controls.maxDistance = 23;
  const pointer = new THREE.Vector3(100, 100, 100);
  const ndc = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const normal = new THREE.Vector3();
  const contactPlane = new THREE.Vector3(0, 0.8, 0);
  let active = false;
  const contacts = new Map<number, THREE.Vector2>();
  let dragged = false;
  const abort = new AbortController();
  const options = { signal: abort.signal };
  canvas.tabIndex = 0;
  canvas.title = 'Ziehen: drehen · Mausrad / zwei Finger: Zoom · Klicken: Lichtwelle · Leertaste: Drehung pausieren';
  canvas.setAttribute('aria-label', canvas.title);
  function aim(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    ndc.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
  }
  function cast() {
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc, camera);
    camera.getWorldDirection(normal);
    plane.setFromNormalAndCoplanarPoint(normal, contactPlane);
  }
  function touch() {
    cast();
    const hit = ray.intersectObjects(surfaces).find(({ object }) =>
      (object as typeof surfaces[number]).material.uniforms.reveal.value > 0.15);
    onTouch(hit?.point ?? ray.ray.intersectPlane(plane, new THREE.Vector3()) ?? contactPlane);
  }
  canvas.addEventListener('pointermove', (event) => {
    aim(event);
    active = true;
    const start = contacts.get(event.pointerId);
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 7) dragged = true;
  }, options);
  canvas.addEventListener('pointerleave', () => { active = false; pointer.set(100, 100, 100); }, options);
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    dragged = contacts.size > 0;
    contacts.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY));
  }, options);
  canvas.addEventListener('pointerup', (event) => {
    const start = contacts.get(event.pointerId);
    contacts.delete(event.pointerId);
    if (start && !dragged && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 7) {
      aim(event);
      touch();
    }
    if (event.pointerType === 'touch') active = false;
  }, options);
  canvas.addEventListener('pointercancel', (event) => {
    contacts.delete(event.pointerId);
    active = false;
  }, options);
  canvas.addEventListener('keydown', (event) => {
    if (event.code === 'Space') { event.preventDefault(); if (!event.repeat) rotationAllowed = !rotationAllowed; }
    if (event.key === 'ArrowLeft') controls.object.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.1);
    if (event.key === 'ArrowRight') controls.object.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.1);
    if (event.key === 'Enter' && !event.repeat) onTouch(contactPlane);
  }, options);
  return {
    pointer,
    update(delta: number, rotation: number) {
      controls.autoRotate = rotationAllowed && rotation > 0;
      controls.autoRotateSpeed = 1.1 * rotation;
      controls.update(delta);
      camera.updateMatrixWorld();
      if (active) {
        cast();
        ray.ray.intersectPlane(plane, pointer);
      } else pointer.set(100, 100, 100);
    },
    dispose() { abort.abort(); controls.dispose(); },
  };
}
