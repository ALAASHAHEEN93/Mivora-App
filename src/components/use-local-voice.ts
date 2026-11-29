"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Text-to-speech with a voice installed on the device only (`localService`). Online voices
 * (e.g. some browser cloud voices) would send the text to a third party, so they are never used.
 * Returns null when there is no local voice for the language: the page then just shows text.
 */
export function useLocalVoice(lang: string): ((text: string) => void) | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const pick = () => {
      const base = lang.toLowerCase().split("-")[0]!;
      const local = window.speechSynthesis.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith(base));
      setVoice(local.find((v) => v.lang.toLowerCase().startsWith(`${base}-${base}`)) ?? local[0] ?? null);
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
      window.speechSynthesis.cancel();
    };
  }, [lang]);

  const speak = useCallback(
    (text: string) => {
      if (!voice) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    },
    [voice],
  );

  return voice ? speak : null;
}
