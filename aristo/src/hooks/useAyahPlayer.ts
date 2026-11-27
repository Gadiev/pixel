import { useCallback, useEffect, useRef, useState } from "react";
import { ayahAudioUrl } from "../lib/quran";

/**
 * Воспроизведение аятов суры. Чтец — Мишари Рашид аль-Афаси, источник файлов — EveryAyah.com.
 * Режим «вся сура» играет аяты подряд.
 */
export function useAyahPlayer(surahId: number, total: number, onStart?: () => void) {
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [queue, setQueue] = useState(false);
  const [error, setError] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const live = useRef({ queue: false });
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  const reset = useCallback(() => {
    live.current.queue = false;
    setCurrent(null);
    setPlaying(false);
    setQueue(false);
  }, []);

  const start = useCallback(
    (ayah: number, asQueue: boolean) => {
      let audio = audioRef.current;
      if (!audio) {
        audio = new Audio();
        audio.preload = "auto";
        audio.onended = () => {
          const el = audioRef.current;
          const cur = Number(el?.dataset.ayah ?? 0);
          if (live.current.queue && cur < total) {
            const next = cur + 1;
            setCurrent(next);
            if (el) {
              el.dataset.ayah = String(next);
              el.src = ayahAudioUrl(surahId, next);
              el.play().catch(() => reset());
            }
          } else {
            reset();
          }
        };
        audio.onerror = () => {
          setError(true);
          reset();
        };
        audioRef.current = audio;
      }
      setError(false);
      live.current.queue = asQueue;
      audio.dataset.ayah = String(ayah);
      audio.src = ayahAudioUrl(surahId, ayah);
      setCurrent(ayah);
      setQueue(asQueue);
      onStartRef.current?.();
      audio
        .play()
        .then(() => setPlaying(true))
        .catch((e: unknown) => {
          if (e instanceof DOMException && e.name === "AbortError") return;
          setError(true);
          reset();
        });
    },
    [surahId, total, reset],
  );

  const toggleVerse = useCallback(
    (ayah: number) => {
      const audio = audioRef.current;
      if (audio && current === ayah && !queue) {
        if (playing) {
          audio.pause();
          setPlaying(false);
        } else {
          audio.play().then(() => setPlaying(true)).catch(() => reset());
        }
        return;
      }
      start(ayah, false);
    },
    [current, queue, playing, start, reset],
  );

  const toggleSurah = useCallback(() => {
    const audio = audioRef.current;
    if (audio && queue && current !== null) {
      if (playing) {
        audio.pause();
        setPlaying(false);
      } else {
        audio.play().then(() => setPlaying(true)).catch(() => reset());
      }
      return;
    }
    start(1, true);
  }, [queue, current, playing, start, reset]);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    reset();
  }, [reset]);

  useEffect(
    () => () => {
      const a = audioRef.current;
      if (a) {
        a.onended = null;
        a.onerror = null;
        a.pause();
        a.src = "";
      }
    },
    [],
  );

  return { current, playing, queue, error, toggleVerse, toggleSurah, stop };
}
