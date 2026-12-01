import { Vector2, type WebGLRenderer, type Scene, type Camera } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { config } from './config';

export function createPostprocessing(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const { strength, radius, threshold } = config.bloom;
  composer.addPass(new UnrealBloomPass(new Vector2(1, 1), strength, radius, threshold));
  composer.addPass(new OutputPass());
  return composer;
}
