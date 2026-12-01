import * as THREE from 'three';
import { config } from './config';

export function createScene(container: HTMLElement) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, config.renderer.maxPixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.append(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Sanft schwebende, lavendelfarbene Iris mit leuchtenden Blütenadern');
  function resize() {
    const width = container.clientWidth, height = container.clientHeight;
    camera.aspect = width / height;
    // Keep the entire silhouette in frame on portrait screens too.
    const distance = Math.max(10.6, 6.4 / camera.aspect);
    camera.position.set(distance * 0.18, 2.25, distance * 0.983);
    camera.lookAt(0, 0.25, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }
  resize();
  return { scene, camera, renderer, resize };
}
