export function createMusic(button: HTMLButtonElement, audio: HTMLAudioElement, hint: HTMLElement) {
  const icon = button.querySelector<HTMLElement>('.music-notes')!;
  const events = new AbortController();
  let context: AudioContext | undefined;
  let analyser: AnalyserNode | undefined;
  let spectrum: Uint8Array<ArrayBuffer> | undefined;
  let objectUrl: string | undefined;
  let latestAttempt = 0;
  let playing = false;
  let awaitingGesture = true;
  let disposed = false;
  let analysisReady = false;
  let lastHit = -1;
  let bassRest = 0;
  let previousBass = 0;
  const beat = { level: 0, burst: 0 };

  function prepare() {
    const source = audio.dataset.src!;
    if (source.startsWith('data:audio/mpeg;base64,')) {
      // Same-origin Blob URL lets the offline audio feed the Web Audio analyser.
      const binary = atob(source.slice(source.indexOf(',') + 1));
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      objectUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
    }
    audio.volume = 0.72;
    audio.src = objectUrl ?? source;
  }

  async function enableAnalysis() {
    if (analysisReady || disposed || typeof AudioContext === 'undefined') return;
    try {
      context ??= new AudioContext();
      // Attach only after resume succeeds so playback still works if audio analysis is blocked.
      await context.resume();
      if (analysisReady || disposed) return;
      analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.minDecibels = -72;
      analyser.maxDecibels = -12;
      analyser.smoothingTimeConstant = 0.18;
      spectrum = new Uint8Array(analyser.frequencyBinCount);
      context.createMediaElementSource(audio).connect(analyser).connect(context.destination);
      analysisReady = true;
    } catch (error) {
      if (!disposed) console.warn('Die Musik läuft ohne Bassanalyse.', error);
    }
  }

  function syncButton() {
    button.setAttribute('aria-pressed', String(playing));
    button.title = playing ? 'My Love pausieren' : 'My Love abspielen · Justin Timberlake feat. T.I.';
    icon.textContent = playing ? 'Ⅱ' : '▷';
  }

  async function start(fromGesture: boolean) {
    if (disposed) return;
    // A real tap may arrive while the automatic attempt is still pending.
    const attempt = ++latestAttempt;
    try {
      if (!audio.hasAttribute('src')) prepare();
      if (fromGesture) void enableAnalysis();
      await audio.play();
      if (!disposed && attempt === latestAttempt && !fromGesture) void enableAnalysis();
    } catch (error) {
      if (disposed || attempt !== latestAttempt) return;
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        awaitingGesture = true;
        button.classList.add('awaiting-gesture');
        button.title = 'My Love starten · Klicke hier oder in die Szene';
        hint.classList.add('visible');
        hint.setAttribute('aria-hidden', 'false');
      } else {
        button.title = 'Wiedergabe fehlgeschlagen. Klicke, um es erneut zu versuchen.';
        console.warn('My Love konnte nicht gestartet werden.', error);
      }
    }
  }

  function onGesture(event: Event) {
    if (event.target instanceof Node && button.contains(event.target)) return;
    if (awaitingGesture && audio.paused) void start(true);
    else if (!audio.paused && !analysisReady) void enableAnalysis();
  }

  const eventOptions = { signal: events.signal };
  const capture = { ...eventOptions, capture: true };
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button === 0) onGesture(event);
  }, capture);
  document.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'mouse' && event.isPrimary) onGesture(event);
  }, capture);
  document.addEventListener('click', onGesture, capture);
  document.addEventListener('keydown', (event) => {
    if (!event.repeat && (event.key === 'Enter' || event.code === 'Space')) onGesture(event);
  }, capture);
  button.addEventListener('click', () => {
    if (audio.paused) void start(true);
    else {
      latestAttempt++;
      awaitingGesture = false;
      audio.pause();
    }
  }, eventOptions);
  audio.addEventListener('playing', () => {
    playing = true;
    awaitingGesture = false;
    button.classList.remove('awaiting-gesture');
    hint.classList.remove('visible');
    hint.setAttribute('aria-hidden', 'true');
    syncButton();
  }, eventOptions);
  audio.addEventListener('pause', () => { playing = false; syncButton(); }, eventOptions);
  audio.addEventListener('ended', () => { playing = false; syncButton(); }, eventOptions);
  syncButton();

  return {
    get time() { return playing ? audio.currentTime : null; },
    get position() { return audio.currentTime; },
    autoplay() { void start(false); },
    update(delta: number) {
      beat.burst = 0;
      beat.level *= Math.exp(-delta * 7);
      if (!playing || !analysisReady || !analyser || !spectrum || !context) {
        bassRest = 0;
        previousBass = 0;
        return beat;
      }
      analyser.getByteFrequencyData(spectrum);
      const binWidth = context.sampleRate / analyser.fftSize;
      let sum = 0, bins = 0;
      for (let bin = Math.ceil(38 / binWidth); bin * binWidth <= 145; bin++) {
        sum += spectrum[bin];
        bins++;
      }
      const bass = sum / (bins * 255);
      const attack = bass - bassRest;
      const rise = bass - previousBass;
      previousBass = bass;
      bassRest += attack * (1 - Math.exp(-delta * 3));
      beat.level = Math.max(beat.level, Math.min(1, Math.max(0, attack - 0.025) * 3.8));
      const time = audio.currentTime;
      if (time < lastHit) lastHit = -1;
      if (bass > 0.28 && (attack > 0.105 || rise > 0.07) && time - lastHit > 0.32) {
        beat.burst = Math.min(1, 0.35 + attack * 2.4 + rise * 1.4);
        beat.level = Math.max(beat.level, beat.burst);
        lastHit = time;
      }
      return beat;
    },
    dispose() {
      disposed = true;
      events.abort();
      audio.pause();
      if (context) void context.close().catch(() => undefined);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    },
  };
}
