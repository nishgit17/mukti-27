import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { reports } from "./colony";

// Only play on request. Keep the transcript available on devices without
// installed English voices and never send a player's data to a speech service.
export function useRadio() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  const [playing, setPlaying] = useState<number>();
  const active = useRef<SpeechSynthesisUtterance>();
  const stop = useCallback(() => {
    if (!active.current) return;
    active.current = undefined;
    window.speechSynthesis.cancel();
    setPlaying(undefined);
  }, []);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) return;
    const refresh = () =>
      setVoice(
        synth
          .getVoices()
          .find((v) => v.localService && /^en(-|$)/i.test(v.lang)),
      );
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    document.addEventListener("visibilitychange", stop);
    return () => {
      synth.removeEventListener("voiceschanged", refresh);
      document.removeEventListener("visibilitychange", stop);
      stop();
    };
  }, [stop]);
  function replay(id: number) {
    if (!voice || !reports[id]) return null;
    function toggle() {
      stop();
      if (playing === id || !voice) return;
      const line = new SpeechSynthesisUtterance(reports[id]);
      line.voice = voice;
      line.lang = voice.lang;
      line.rate = 0.94;
      line.onend = line.onerror = () => {
        if (active.current === line) {
          active.current = undefined;
          setPlaying(undefined);
        }
      };
      active.current = line;
      setPlaying(id);
      window.speechSynthesis.speak(line);
    }
    return (
      <button
        className="v-radio"
        onClick={toggle}
        aria-pressed={playing === id}
      >
        {playing === id ? (
          <>
            <Square size={13} />
            Stop playback
          </>
        ) : (
          <>
            <Volume2 size={14} />
            Play transmission
          </>
        )}
      </button>
    );
  }
  return { stop, replay };
}
