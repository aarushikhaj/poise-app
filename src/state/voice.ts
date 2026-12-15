import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { app } from './app';
import { Store } from './emitter';

/** The latest spoken line, shown as an on-screen caption on the hands-free screens. */
export const caption = new Store<{ text: string; key: number } | null>(null);
let key = 0;

/** Speak one instruction (if voice guidance is on) and caption it either way. */
export function say(text: string) {
  caption.set({ text, key: ++key });
  if (!app.get().voiceOn) return;
  try {
    Speech.stop();
    Speech.speak(text, { language: 'en-US', rate: Platform.OS === 'web' ? 1 : 0.95 });
  } catch {
    // Speech can be unavailable (some browsers, sandboxed frames). Captions still show.
  }
}

export function hush() {
  try {
    Speech.stop();
  } catch {}
  caption.set(null);
}
