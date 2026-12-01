import { MathUtils } from 'three';
import { config } from './config';

const firstChorus = 63.97;
// The final lyric trails for another 0.6 seconds after its cue ends.
const lastLineEnd = 267.1;

export function createDirection() {
  let previousPosition = 0;

  return (elapsed: number, position: number, playing: boolean, still: boolean) => {
    const chorusHit = playing && previousPosition < firstChorus
      && position >= firstChorus && position < firstChorus + 0.8;
    previousPosition = position;

    const approach = MathUtils.smootherstep(position, firstChorus - 3.2, firstChorus + 2.4);
    const release = MathUtils.smootherstep(position, firstChorus + 9.5, firstChorus + 15.5);
    const outro = MathUtils.smootherstep(position, lastLineEnd, lastLineEnd + 5.2);
    const turn = MathUtils.smoothstep(elapsed, config.animation.revealSeconds, config.animation.revealSeconds + 1.7);

    return {
      rotation: still ? 0 : turn * (1 - outro),
      zoom: still ? 1 : 1 + 0.17 * approach * (1 - release),
      particles: 1 - outro,
      chorusHit: !still && chorusHit,
    };
  };
}
