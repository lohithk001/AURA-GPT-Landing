import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { AuraLogo } from './AuraLogo';
import { AuraWordmark } from './AuraWordmark';
import { HorizonFlare } from './HorizonFlare';

interface PreloaderProps {
  onComplete: () => void;
}

/**
 * Six-beat cinematic opening sequence inspired by the official brand assets:
 * 1. Pure absolute black canvas (#000000)
 * 2. Pinpoint silver-white origin ignites and stretches into an anamorphic horizon flare
 * 3. Official geometric A emblem traces its strokes and solidifies upward
 * 4. Custom AURA GPT vector wordmark rises cleanly out of the horizon line
 * 5. A restrained silver light sweep glides horizontally across the horizon
 * 6. Seamless optical transition into the main Hero composition
 */
export function Preloader({ onComplete }: PreloaderProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const finish = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  }, [onComplete]);

  const handleSkip = useCallback(() => {
    const el = overlayRef.current;
    tlRef.current?.kill();
    if (!el) {
      finish();
      return;
    }
    gsap.to(el, {
      opacity: 0,
      duration: 0.35,
      ease: 'power2.out',
      onComplete: finish,
    });
  }, [finish]);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const ctx = gsap.context(() => {
      const stage = el.querySelector<HTMLElement>('[data-beat="stage"]');
      const flare = el.querySelector<HTMLElement>('[data-beat="flare"]');
      const originNode = el.querySelector<HTMLElement>('[data-beat="node"]');
      const strokes = gsap.utils.toArray<SVGPathElement>(
        '[data-part^="stroke-"]',
        el
      );
      const fills = gsap.utils.toArray<SVGPathElement>(
        '[data-part^="fill-"]',
        el
      );
      const wordmark = el.querySelector<HTMLElement>('[data-beat="wordmark"]');
      const sweep = el.querySelector<HTMLElement>('[data-beat="sweep"]');
      const skipBtn = el.querySelector<HTMLElement>('[data-beat="skip"]');

      strokes.forEach((path) => {
        const len = path.getTotalLength();
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len,
          opacity: 0.92,
        });
      });

      gsap.set(fills, { clipPath: 'inset(100% 0% 0% 0%)', opacity: 1 });
      gsap.set(originNode, { scale: 0, opacity: 0 });
      gsap.set(flare, { scaleX: 0.04, scaleY: 0.6, opacity: 0 });
      gsap.set(wordmark, { yPercent: 120, opacity: 0, scale: 0.97 });
      gsap.set(sweep, { xPercent: -130, opacity: 0 });
      gsap.set(skipBtn, { opacity: 0 });

      const tl = gsap.timeline({
        onComplete: finish,
      });
      tlRef.current = tl;

      tl.to(skipBtn, { opacity: 1, duration: 0.45, ease: 'power2.out' }, 0.4);

      // Beat 2: pure black → pinpoint light node → anamorphic silver horizon flare
      tl.to(
        originNode,
        { scale: 1, opacity: 1, duration: 0.42, ease: 'expo.out' },
        0.2
      )
        .to(
          flare,
          {
            scaleX: 1,
            scaleY: 1,
            opacity: 1,
            duration: 1.05,
            ease: 'expo.out',
          },
          0.32
        )
        .to(
          originNode,
          { opacity: 0, scale: 0.4, duration: 0.4, ease: 'power2.out' },
          0.72
        )

        // Beat 3: official geometric A emblem traces and solidifies above the flare
        .to(
          strokes,
          {
            strokeDashoffset: 0,
            duration: 0.88,
            stagger: 0.1,
            ease: 'power2.inOut',
          },
          0.7
        )
        .to(
          fills,
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.8,
            stagger: 0.1,
            ease: 'expo.out',
          },
          1.18
        )
        .to(
          strokes,
          { opacity: 0, duration: 0.36, ease: 'power2.out' },
          1.55
        )

        // Beat 4: custom AURA GPT vector wordmark rises cleanly from the horizon
        .to(
          wordmark,
          {
            yPercent: 0,
            opacity: 1,
            scale: 1,
            duration: 0.88,
            ease: 'expo.out',
          },
          1.45
        )

        // Beat 5: crisp horizontal silver sweep glides across the illuminated horizon
        .to(sweep, { opacity: 0.9, duration: 0.18, ease: 'power2.out' }, 1.92)
        .to(
          sweep,
          { xPercent: 130, duration: 0.95, ease: 'power4.inOut' },
          1.92
        )
        .to(sweep, { opacity: 0, duration: 0.32, ease: 'power2.out' }, 2.52)

        // Beat 6: dissolve into the live Hero canvas
        .to(
          stage,
          {
            scale: 0.97,
            y: -12,
            opacity: 0,
            duration: 0.65,
            ease: 'power3.inOut',
          },
          2.82
        )
        .to(
          el,
          {
            opacity: 0,
            duration: 0.72,
            ease: 'power3.inOut',
          },
          2.9
        );
    }, el);

    return () => {
      document.body.style.overflow = prevOverflow;
      ctx.revert();
    };
  }, [finish]);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black"
      role="presentation"
      aria-label="AURA GPT opening sequence"
    >
      <div
        data-beat="stage"
        className="relative flex w-full max-w-4xl flex-col items-center justify-center px-6"
      >
        {/* Official Geometric A Mark above the horizon */}
        <div
          aria-hidden="true"
          className="relative z-10 flex items-center justify-center h-28 w-28 sm:h-32 sm:w-32 md:h-36 md:w-36"
        >
          <AuraLogo
            variant="layered"
            className="h-full w-full text-white"
          />
        </div>

        {/* Anamorphic silver-white horizon light flare */}
        <div className="relative flex w-full items-center justify-center h-10 my-1">
          <span
            data-beat="node"
            aria-hidden="true"
            className="absolute z-10 h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_24px_6px_rgba(220,232,248,0.85)]"
          />
          <div
            data-beat="flare"
            className="w-full will-change-transform"
          >
            <HorizonFlare intensity="cinematic" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px overflow-hidden"
          >
            <span
              data-beat="sweep"
              className="light-sweep absolute inset-y-0 w-1/2 h-px"
            />
          </div>
        </div>

        {/* Official custom vector wordmark reveal mask */}
        <div className="relative z-10 overflow-hidden py-1.5 mt-1">
          <div data-beat="wordmark">
            <AuraWordmark className="h-4 sm:h-[19px] md:h-6 w-auto text-white" />
          </div>
        </div>
      </div>

      {/* Discreet keyboard-accessible skip control */}
      <button
        type="button"
        data-beat="skip"
        onClick={handleSkip}
        className="fixed bottom-7 right-6 md:bottom-10 md:right-12 font-mono text-[10px] tracking-[0.26em] uppercase text-[#8A8A8A] transition-colors duration-300 hover:text-white cursor-pointer"
        aria-label="Skip opening animation"
      >
        Skip
      </button>
    </div>
  );
}
