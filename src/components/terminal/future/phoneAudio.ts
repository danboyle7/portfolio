// Never require Web Audio for a visual alert or for text entry.
function openAudio() {
  if (typeof AudioContext === "undefined") return;
  try {
    return new AudioContext();
  } catch {
    return;
  }
}

export function alertTone(volume: number) {
  if (!(volume > 0)) return;
  const context = openAudio();
  if (!context) return;
  const output = context.createGain();
  output.connect(context.destination);
  const setVolume = (level: number) => {
    output.gain.value = Math.max(0, Math.min(1, level));
  };
  setVolume(volume);
  const stop = () => {
    if (context.state === "closed") return;
    output.disconnect();
    void context.close();
  };
  // Two short pairs of pulses. The last release also frees the audio device
  // if the banner stays visible until the visitor returns.
  for (const delay of [0, 0.24, 1.4, 1.64]) {
    const tone = context.createOscillator();
    const envelope = context.createGain();
    const start = context.currentTime + delay;
    tone.frequency.value = 880;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(0.13, start + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
    tone.connect(envelope).connect(output);
    if (delay === 1.64) tone.onended = stop;
    tone.start(start);
    tone.stop(start + 0.36);
  }
  return { stop, setVolume };
}

export function previewAlert(volume: number): () => void {
  const preview = alertTone(volume);
  return () => preview?.stop();
}

// A damped tap with a brief noisy attack. Generate it only once per
// keyboard session, then play slightly lower on the heavier keys.
export function keyClicks() {
  const context = openAudio();
  if (!context) return;
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * 0.027), rate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const attack = (Math.random() - 0.5) * Math.exp(-1200 * t);
    const body = Math.sin(2 * Math.PI * 710 * t) * Math.exp(-255 * t);
    samples[i] = 0.075 * (attack + body);
  }
  return {
    play(heavy: boolean) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = heavy ? 0.8 : 1;
      source.connect(context.destination);
      source.start();
    },
    close: () => {
      void context.close();
    },
  };
}
