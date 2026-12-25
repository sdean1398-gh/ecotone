import { useCallback, useMemo, useRef, useState } from 'react';

export interface AudioFoley {
  muted: boolean;
  toggleMute: () => void;
  lift: () => void;
  snap: () => void;
  lock: () => void;
  reject: () => void;
  mature: () => void;
  spike: () => void;
  drop: () => void;
  win: () => void;
}

export function useAudioFoley(): AudioFoley {
  const [muted, setMuted] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const ensureAudio = useCallback((): AudioContext | null => {
    if (mutedRef.current || typeof window === 'undefined') return null;
    try {
      if (!ctxRef.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        ctxRef.current = new AC();
      }
      if (ctxRef.current.state === 'suspended') {
        void ctxRef.current.resume().catch(() => {});
      }
      return ctxRef.current;
    } catch {
      return null;
    }
  }, []);

  const playTone = useCallback(
    (freq: number, dur: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) => {
      const ctx = ensureAudio();
      if (!ctx) return;
      try {
        const t = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(gainVal, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      } catch {
        // Ignore audio scheduling errors in restricted headless environments
      }
    },
    [ensureAudio],
  );

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  return useMemo(
    () => ({
      muted,
      toggleMute,
      lift: () => playTone(320, 0.06, 'triangle', 0.05),
      snap: () => {
        playTone(190, 0.09, 'triangle', 0.11);
        playTone(410, 0.05, 'sine', 0.05, 0.02);
      },
      lock: () => {
        playTone(523, 0.08, 'sine', 0.08);
        playTone(659, 0.12, 'sine', 0.09, 0.06);
      },
      reject: () => {
        playTone(140, 0.08, 'sawtooth', 0.06);
        playTone(115, 0.09, 'sawtooth', 0.06, 0.07);
      },
      mature: () => {
        [392, 494, 587, 784].forEach((f, i) => playTone(f, 0.14, 'sine', 0.06, i * 0.055));
      },
      spike: () => {
        playTone(620, 0.07, 'triangle', 0.07);
        playTone(740, 0.09, 'triangle', 0.07, 0.06);
      },
      drop: () => {
        playTone(520, 0.08, 'sine', 0.06);
        playTone(380, 0.12, 'sine', 0.06, 0.06);
      },
      win: () => {
        [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.22, 'triangle', 0.09, i * 0.09));
      },
    }),
    [muted, playTone, toggleMute],
  );
}
