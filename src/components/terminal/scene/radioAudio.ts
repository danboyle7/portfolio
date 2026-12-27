// The original mono recording opens with a switch click and a sweep through
// static. Loop only the 32-bar broadcast, leaving a little MP3 padding beyond it.
const sweep = 1.8;
const loopEnd = sweep + 76.8;

export function radioPlayer(invalidate: () => void) {
  const controller = new AbortController();
  let audio: AudioContext | undefined;
  let output: GainNode | undefined;
  let enabled = false;
  let recording: Promise<AudioBuffer> | undefined;
  let playback:
    | { source: AudioBufferSourceNode; volume: GainNode; start: number }
    | undefined;
  let powered = false;

  async function tune(context: AudioContext) {
    const response = await fetch("/workstation/airwaves.mp3", {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Radio audio: ${response.status}`);
    return context.decodeAudioData(await response.arrayBuffer());
  }

  async function powerOn() {
    try {
      const context = (audio ??= new AudioContext({ sampleRate: 24000 }));
      recording ??= tune(context);
      const [buffer] = await Promise.all([recording, context.resume()]);
      if (!powered || playback || controller.signal.aborted) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = sweep;
      source.loopEnd = loopEnd;
      const volume = context.createGain();
      volume.gain.value = 0.58;
      // Keep the dial and broadcast in sync while muting the entire radio,
      // including its switch and any in-progress fade.
      if (!output) {
        output = context.createGain();
        output.connect(context.destination);
      }
      output.gain.value = enabled ? 1 : 0;
      source.connect(volume).connect(output);
      playback = { source, volume, start: context.currentTime };
      source.start();
      invalidate();
    } catch (error) {
      if (controller.signal.aborted) return;
      console.warn("Radio unavailable", error);
      recording = undefined;
      powered = false;
      invalidate();
    }
  }

  function powerOff() {
    if (!audio || !playback || !output) return;
    const { source, volume } = playback;
    playback = undefined;
    const now = audio.currentTime;
    volume.gain.setValueAtTime(volume.gain.value, now);
    volume.gain.linearRampToValueAtTime(0, now + 0.025);
    source.stop(now + 0.03);
    // Reuse just the dry switch detent, before the hiss comes in.
    const click = audio.createBufferSource();
    click.buffer = source.buffer;
    click.connect(output);
    click.onended = () => {
      if (!powered && !controller.signal.aborted) void audio?.suspend();
    };
    click.start(now, 0, 0.036);
  }

  return {
    setEnabled(next: boolean) {
      enabled = next;
      if (output) output.gain.value = enabled && powered ? 1 : 0;
    },
    toggle() {
      powered = !powered;
      if (powered) void powerOn();
      else powerOff();
      invalidate();
    },
    get powered() {
      return powered;
    },
    get progress() {
      if (!playback || !audio) return 0;
      return Math.min(1, (audio.currentTime - playback.start) / sweep);
    },
    visibilityChanged: () => {
      if (!audio) return;
      if (document.hidden) void audio.suspend();
      else if (powered) void audio.resume();
    },
    dispose() {
      controller.abort();
      void audio?.close();
    },
  };
}
