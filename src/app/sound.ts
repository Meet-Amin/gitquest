let audio: AudioContext | undefined;
let music: number | undefined;
function notes(pitches: number[], interval: number, volume: number) {
  const ctx = audio;
  if (!ctx || music === undefined) return;
  pitches.forEach((f, i) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + i * interval;
    osc.type = "triangle";
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + interval * 1.9);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + interval * 2);
  });
}
export function playSuccess() {
  notes([523, 659, 784], 0.1, 0.075);
}
export function sound(on: boolean) {
  if (!on) {
    window.clearInterval(music);
    music = undefined;
    void audio?.suspend();
    return;
  }
  audio ??= new AudioContext();
  void audio.resume();
  const phrase = () =>
    notes([261.6, 392, 493.9, 587.3, 329.6, 392, 523, 493.9], 0.68, 0.025);
  music = window.setInterval(phrase, 7200);
  phrase();
}
