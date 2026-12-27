import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AuraLogo } from './AuraLogo';
import { AuraWordmark } from './AuraWordmark';
import { SITE_CONFIG } from '../config/site';
import { MOTION } from '../animations/motionConfig';
import { useAuraAudio } from '../audio/AudioContext';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface LogoRevealProps {
  className?: string;
  sizeClass?: string;
  showWordmark?: boolean;
  /** Play when scrolled into view rather than immediately on mount */
  triggerOnScroll?: boolean;
}

/**
 * Reusable architectural official AURA GPT emblem reveal.
 * Traces stroke geometry first, then solidifies the arch and inner triangle core.
 */
export function LogoReveal({
  className = '',
  sizeClass = 'w-20 h-20 md:w-28 md:h-28',
  showWordmark = false,
  triggerOnScroll = true,
}: LogoRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const { engine } = useAuraAudio();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      const strokes = gsap.utils.toArray<SVGPathElement>('[data-part^="stroke-"]');
      const fills = gsap.utils.toArray<SVGPathElement>('[data-part^="fill-"]');
      const wordmark = el.querySelector<HTMLElement>('[data-role="wordmark"]');
      const sweep = el.querySelector<HTMLElement>('[data-role="sweep"]');

      strokes.forEach((path) => {
        const len = path.getTotalLength();
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len,
          opacity: 0.92,
        });
      });

      gsap.set(fills, {
        clipPath: 'inset(100% 0% 0% 0%)',
        opacity: 1,
      });

      if (wordmark) {
        gsap.set(wordmark, { yPercent: 115, opacity: 0 });
      }
      if (sweep) {
        gsap.set(sweep, { xPercent: -120, opacity: 0 });
      }

      const tl = gsap.timeline({
        defaults: { ease: MOTION.gsapEditorial },
        scrollTrigger: triggerOnScroll
          ? {
              trigger: el,
              start: 'top 84%',
              once: true,
            }
          : undefined,
      });

      tl.to(strokes, {
        strokeDashoffset: 0,
        duration: 0.95,
        stagger: 0.1,
        ease: 'power2.inOut',
      })
        .to(
          fills,
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.85,
            stagger: 0.1,
            onStart: () => engine.playLogoResonance(0, 0.72),
          },
          '-=0.45'
        )
        .to(
          strokes,
          {
            opacity: 0,
            duration: 0.35,
            ease: 'power2.out',
          },
          '-=0.35'
        );

      if (wordmark) {
        tl.to(
          wordmark,
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
          },
          '-=0.52'
        );
      }

      if (sweep) {
        tl.to(
          sweep,
          {
            opacity: 0.9,
            duration: 0.2,
            onStart: () => engine.playSpatialWhoosh(0, 1.0, 'ltr', 0.056),
          },
          '-=0.35'
        )
          .to(
            sweep,
            {
              xPercent: 120,
              duration: 1.0,
              ease: MOTION.gsapSweep,
            },
            '<'
          )
          .to(sweep, { opacity: 0, duration: 0.25 }, '-=0.25');
      }
    }, el);

    return () => ctx.revert();
  }, [engine, reducedMotion, triggerOnScroll]);

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col items-center gap-5 overflow-hidden ${className}`}
    >
      <div className="relative flex items-center justify-center">
        <AuraLogo
          variant={reducedMotion ? 'solid' : 'layered'}
          className={`${sizeClass} text-white`}
          label={SITE_CONFIG.brandName}
        />
        <span
          data-role="sweep"
          aria-hidden="true"
          className="light-sweep pointer-events-none absolute -inset-x-[45%] w-[190%] h-px top-1/2 -translate-y-1/2 opacity-0"
        />
      </div>

      {showWordmark && (
        <div className="overflow-hidden py-0.5">
          <div data-role="wordmark">
            <AuraWordmark
              className="h-3 md:h-3.5 w-auto text-white"
              label={SITE_CONFIG.brandName}
            />
          </div>
        </div>
      )}
    </div>
  );
}
