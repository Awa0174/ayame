/** Artistic controls. Linear HDR highlights above 1 feed the bloom pass. */
export const config = {
  colors: { deep: '#20083e', violet: '#8540ce', highlight: '#e5ccff', stem: '#41305c' },
  particles: { count: 1800, size: 18, opacity: 0.65 },
  bloom: { strength: 0.38, radius: 0.38, threshold: 0.9 },
  animation: { revealSeconds: 3.8, sway: 0.025, respectReducedMotion: false },
  renderer: { maxPixelRatio: 1.75 },
};
