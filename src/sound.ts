import { keep, read } from './quiz';

let on = read('localStorage', 'dq-sound') !== 'off';
let audio: AudioContext | null = null;

export const soundIsOn = () => on;
export function setSound(next: boolean) {
  on = next;
  keep('localStorage', 'dq-sound', on ? 'on' : 'off');
}

function tone(audio: AudioContext, type: OscillatorType, pitch: number, start: number, long: number, loud: number) {
  const wave = audio.createOscillator();
  const volume = audio.createGain();
  const at = audio.currentTime + start;
  wave.type = type;
  wave.frequency.value = pitch;
  volume.gain.setValueAtTime(0, at);
  volume.gain.linearRampToValueAtTime(loud, at + 0.01);
  volume.gain.setValueAtTime(loud, at + long * 0.6);
  volume.gain.linearRampToValueAtTime(0, at + long);
  wave.connect(volume).connect(audio.destination);
  wave.start(at);
  wave.stop(at + long);
}

// A short happy sound or a buzz. Android phones shake a little too
export function buzz(right: boolean) {
  navigator.vibrate?.(right ? 30 : [70, 50, 70]);
  if (!on || !('AudioContext' in window)) return;
  try {
    audio ??= new AudioContext();
    void audio.resume();
    if (right) {
      tone(audio, 'sine', 660, 0, 0.1, 0.08);
      tone(audio, 'sine', 880, 0.09, 0.16, 0.08);
    } else {
      tone(audio, 'sawtooth', 130, 0, 0.13, 0.05);
      tone(audio, 'sawtooth', 110, 0.17, 0.2, 0.05);
    }
  } catch {
    // No sound on this device. The colors still say it
  }
}
