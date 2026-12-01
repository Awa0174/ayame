import './style.css';
import { createScene } from './scene';
import { createFlower } from './flower';
import { createParticles } from './particles';
import { createPostprocessing } from './postprocessing';
import { animateScene } from './animation';
import { config } from './config';
import { createInteraction } from './interaction';
import { createRipples, createSparks } from './ripples';
import { createMusic } from './music';
import { createLyrics } from './lyrics';
import { createBeatParticles } from './beat-particles';
import { createDirection } from './direction';
import { MathUtils } from 'three';

const container = document.querySelector<HTMLElement>('#app')!;
try {
  const { scene, camera, renderer, resize } = createScene(container);
  const ripples = createRipples();
  const flower = createFlower(ripples.uniform);
  const particles = createParticles(ripples.uniform);
  const beatParticles = createBeatParticles();
  const sparks = createSparks(ripples.uniform);
  scene.add(flower.group, particles, sparks, beatParticles.points);
  const composer = createPostprocessing(renderer, scene, camera);
  const musicButton = document.querySelector<HTMLButtonElement>('.music')!;
  const soundtrack = document.querySelector<HTMLAudioElement>('#soundtrack')!;
  const music = createMusic(musicButton, soundtrack, document.querySelector<HTMLElement>('.music-hint')!);
  const showLyrics = createLyrics(document.querySelector<HTMLElement>('.lyrics')!, camera);
  const direct = createDirection();
  const interaction = createInteraction(camera, renderer.domElement, flower.surfaces, ripples.trigger);
  musicButton.hidden = false;
  music.autoplay();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const onResize = () => { resize(); composer.setSize(container.clientWidth, container.clientHeight); };
  window.addEventListener('resize', onResize);
  onResize();
  let elapsed = 0, previous = performance.now();
  renderer.setAnimationLoop((now) => {
    // Clamp deltas so returning to a backgrounded tab never skips the reveal.
    const delta = MathUtils.clamp((now - previous) / 1000, 0, 0.05);
    previous = now;
    if (document.hidden) return;
    elapsed += delta;
    const reducedMotion = config.animation.respectReducedMotion && motion.matches;
    const time = music.time;
    const shot = direct(elapsed, music.position, time !== null, reducedMotion);
    const beat = music.update(delta);
    const level = reducedMotion ? 0 : beat.level * shot.particles;
    if (camera.zoom !== shot.zoom) {
      camera.zoom = shot.zoom;
      camera.updateProjectionMatrix();
    }
    animateScene(flower, particles, elapsed, reducedMotion, level, shot.particles);
    interaction.update(delta, shot.rotation);
    showLyrics(time, level, reducedMotion);
    const burst = reducedMotion || elapsed < 0.6 ? 0 : 0.63 * beat.burst * shot.particles;
    beatParticles.update(delta, burst, shot.chorusHit, shot.particles);
    sparks.material.uniforms.opacity.value = shot.particles;
    ripples.update(delta);
    particles.material.uniforms.pointer.value.copy(interaction.pointer);
    for (const petal of flower.petals) {
      petal.material.uniforms.pointer.value.copy(interaction.pointer);
    }
    composer.render();
  });
  window.addEventListener('pagehide', (event) => {
    // A cached page resumes its existing loop when restored with Back/Forward.
    if (event.persisted) return;
    renderer.setAnimationLoop(null);
    interaction.dispose();
    music.dispose();
    window.removeEventListener('resize', onResize);
    scene.traverse((object) => {
      const mesh = object as import('three').Mesh;
      mesh.geometry?.dispose();
      if (mesh.material) for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.dispose();
    });
    for (const pass of composer.passes) pass.dispose();
    composer.dispose();
    renderer.dispose();
  });
} catch (error) {
  console.error(error);
  container.innerHTML = '<p class="error">Die Blume konnte nicht dargestellt werden. Bitte öffne diese Seite in einem Browser mit aktivierter WebGL-2-Unterstützung und Hardwarebeschleunigung.</p>';
}
