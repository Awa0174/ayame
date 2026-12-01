import { MathUtils } from 'three';
import type { Flower } from './flower';
import type { createParticles } from './particles';
import { config } from './config';

export function animateScene(flower: Flower, particles: ReturnType<typeof createParticles>, time: number, reducedMotion: boolean, beat: number, particleOpacity: number) {
  const progress = reducedMotion ? 1.2 : time / config.animation.revealSeconds;
  const motionTime = reducedMotion ? 0 : time;
  flower.group.rotation.z = Math.sin(motionTime * 0.34) * config.animation.sway;
  flower.group.rotation.y = -0.18 + Math.sin(motionTime * 0.19) * 0.1;
  flower.group.position.y = Math.sin(motionTime * 0.42) * 0.035;
  flower.foliage.growth.value = MathUtils.smoothstep(progress, 0.05, 0.64);
  flower.foliage.beat.value = beat;
  for (const petal of flower.petals) {
    const phase = progress - petal.delay;
    const open = MathUtils.smootherstep(phase, 0.05, 0.94);
    // Keep a readable silhouette while the leaves tilt and unfurl in depth.
    petal.pivot.scale.set(0.82 + open * 0.18, 0.94 + open * 0.06, 0.70 + open * 0.30);
    petal.pivot.rotation.x = (1 - open) * (petal.upright ? -0.22 : -0.52);
    const uniforms = petal.material.uniforms;
    uniforms.reveal.value = MathUtils.smootherstep(phase, 0.015, 0.58);
    uniforms.detail.value = MathUtils.smoothstep(phase, 0.27, 0.9);
    uniforms.dustOpacity.value = particleOpacity;
    uniforms.time.value = motionTime;
    uniforms.beat.value = beat;
  }
  particles.material.uniforms.time.value = motionTime;
  particles.material.uniforms.beat.value = beat;
  particles.material.uniforms.opacity.value = MathUtils.smoothstep(progress, 0.18, 0.98) * config.particles.opacity * particleOpacity;
}
