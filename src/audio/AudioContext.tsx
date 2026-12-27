import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AuraAudioEngine, type AudioCueMode } from './auraAudioEngine';
import { useReducedMotion } from '../hooks/useReducedMotion';

const SESSION_PREF_KEY = 'aura-sound-preference';

type SoundPref = 'on' | 'off';

function readSessionPref(): SoundPref | null {
  try {
    const val = window.sessionStorage.getItem(SESSION_PREF_KEY);
    return val === 'on' || val === 'off' ? val : null;
  } catch {
    return null;
  }
}

function writeSessionPref(pref: SoundPref): void {
  try {
    window.sessionStorage.setItem(SESSION_PREF_KEY, pref);
  } catch {
    // Ignore storage restriction (e.g. private browsing)
  }
}

function usePrefersReducedAudio(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-audio: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-audio: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      setReduced(event.matches);
    };
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export interface AuraAudioContextValue {
  /** True when sound is actively playing (AudioContext running). */
  isSoundOn: boolean;
  /** True when sound is defaulted/saved ON but waiting for first browser gesture to unlock. */
  isSessionArmed: boolean;
  /** 'calm' under prefers-reduced-motion or prefers-reduced-audio. */
  mode: AudioCueMode;
  /** Whether the browser supports Web Audio API. */
  isSupported: boolean;
  /** True when the Preloader opening timeline is currently active. */
  isPreloaderActive: boolean;
  /** Toggle sound on/off from an explicit visitor action. */
  toggleSound: () => Promise<void>;
  /** Direct access to the engine for GSAP timeline callbacks. */
  engine: AuraAudioEngine;
  /** Register/unregister current live Preloader timeline elapsed getter for mid-intro sync. */
  registerPreloaderElapsed: (getter: (() => number) | null) => void;
}

const AuraAudioContext = createContext<AuraAudioContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const reducedAudio = usePrefersReducedAudio();
  const mode: AudioCueMode = reducedMotion || reducedAudio ? 'calm' : 'full';

  const engineRef = useRef<AuraAudioEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new AuraAudioEngine();
  }
  const engine = engineRef.current;

  const isSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
    );
  }, []);

  // Default ON unless the visitor explicitly muted sound during this session.
  const [isSoundOn, setIsSoundOn] = useState(false);
  const [isSessionArmed, setIsSessionArmed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return readSessionPref() !== 'off';
  });
  const [isPreloaderActive, setIsPreloaderActive] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const preloaderElapsedRef = useRef<(() => number) | null>(null);
  const isSoundOnRef = useRef(false);
  const isSessionArmedRef = useRef(isSessionArmed);
  isSoundOnRef.current = isSoundOn;
  isSessionArmedRef.current = isSessionArmed;

  // Keep engine mode synchronized with reduced-motion / reduced-audio preferences
  useEffect(() => {
    engine.setMode(mode);
  }, [engine, mode]);

  // Sync React state if the browser promotes AudioContext to running automatically
  useEffect(() => {
    engine.setStateChangeListener((running) => {
      if (running && isSessionArmedRef.current) {
        setIsSoundOn(true);
        setIsSessionArmed(false);
        const getter = preloaderElapsedRef.current;
        if (getter) {
          engine.syncPreloaderMidpoint(getter());
        }
      }
    });
    return () => engine.setStateChangeListener(null);
  }, [engine]);

  // Attempt to start sound immediately on page load when permitted by browser policy.
  useEffect(() => {
    if (!isSupported || !isSessionArmedRef.current || isSoundOnRef.current) return;

    let cancelled = false;
    void engine.enable({ playWelcome: false }).then((ok) => {
      if (cancelled || !isSessionArmedRef.current) return;
      if (ok) {
        setIsSoundOn(true);
        setIsSessionArmed(false);
        const getter = preloaderElapsedRef.current;
        if (getter) {
          engine.syncPreloaderMidpoint(getter());
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [engine, isSupported]);

  // If autoplay policy suspended AudioContext on initial load, unlock seamlessly
  // on the visitor's first valid activation gesture (including iOS touchend/click).
  useEffect(() => {
    if (!isSessionArmed || isSoundOn || !isSupported) return;

    const events = ['pointerdown', 'click', 'touchend', 'keydown'] as const;

    const removeListeners = () => {
      for (const evt of events) {
        window.removeEventListener(evt, unlockOnGesture, { capture: true });
      }
    };

    const unlockOnGesture = async (event: Event) => {
      const target = event.target as Element | null;
      // Let direct clicks on the Sound toggle or Skip button handle themselves cleanly.
      if (
        target?.closest?.('[data-sound-state]') ||
        target?.closest?.('[data-beat="skip"]')
      ) {
        return;
      }

      const ok = await engine.enable({ playWelcome: false });
      if (ok && isSessionArmedRef.current) {
        removeListeners();
        setIsSoundOn(true);
        setIsSessionArmed(false);
        const getter = preloaderElapsedRef.current;
        if (getter) {
          engine.syncPreloaderMidpoint(getter());
        }
      }
    };

    const opts = { capture: true, passive: true } as const;
    for (const evt of events) {
      window.addEventListener(evt, unlockOnGesture, opts);
    }

    return removeListeners;
  }, [engine, isSessionArmed, isSoundOn, isSupported]);

  // Smooth fade-down on tab hide, smooth restore on return, clean fade on pagehide
  useEffect(() => {
    const onVisibility = () => {
      if (!isSoundOnRef.current) return;
      engine.setDucked(document.hidden);
    };

    const onPageHide = () => {
      if (isSoundOnRef.current) {
        engine.disable(0.35);
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [engine]);

  // Dispose AudioContext on unmount
  useEffect(() => {
    return () => {
      engine.dispose();
    };
  }, [engine]);

  const registerPreloaderElapsed = useCallback(
    (getter: (() => number) | null) => {
      preloaderElapsedRef.current = getter;
      setIsPreloaderActive(Boolean(getter));
    },
    []
  );

  const toggleSound = useCallback(async () => {
    if (!isSupported) return;

    // If sound is currently on OR defaulted on awaiting first gesture, mute cleanly.
    if (isSoundOnRef.current || isSessionArmedRef.current) {
      engine.disable();
      setIsSoundOn(false);
      setIsSessionArmed(false);
      writeSessionPref('off');
      setAnnouncement('Sound muted.');
      return;
    }

    const inPreloader = Boolean(preloaderElapsedRef.current);
    const ok = await engine.enable({ playWelcome: !inPreloader });
    if (ok) {
      setIsSoundOn(true);
      setIsSessionArmed(false);
      writeSessionPref('on');

      if (preloaderElapsedRef.current) {
        engine.syncPreloaderMidpoint(preloaderElapsedRef.current());
      }

      setAnnouncement(
        mode === 'calm'
          ? 'Sound enabled in calm ambient mode.'
          : 'Sound enabled.'
      );
    } else {
      setIsSoundOn(false);
      setAnnouncement('Sound could not be started.');
    }
  }, [engine, isSupported, mode]);

  const value = useMemo<AuraAudioContextValue>(
    () => ({
      isSoundOn,
      isSessionArmed,
      mode,
      isSupported,
      isPreloaderActive,
      toggleSound,
      engine,
      registerPreloaderElapsed,
    }),
    [
      isSoundOn,
      isSessionArmed,
      mode,
      isSupported,
      isPreloaderActive,
      toggleSound,
      engine,
      registerPreloaderElapsed,
    ]
  );

  return (
    <AuraAudioContext.Provider value={value}>
      {children}
      {/* Single centralized polite live region for audio state announcements */}
      <span className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </AuraAudioContext.Provider>
  );
}

export function useAuraAudio(): AuraAudioContextValue {
  const ctx = useContext(AuraAudioContext);
  if (!ctx) {
    throw new Error('useAuraAudio must be used within an AudioProvider');
  }
  return ctx;
}
