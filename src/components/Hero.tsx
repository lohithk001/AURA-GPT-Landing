import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AuraLogo } from './AuraLogo';
import { AuraWordmark } from './AuraWordmark';
import { HorizonFlare } from './HorizonFlare';
import { SITE_CONFIG } from '../config/site';
import { MOTION } from '../animations/motionConfig';
import { useAuraAudio } from '../audio/AudioContext';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface HeroProps {
  ready: boolean;
}

export function Hero({ ready }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const { engine } = useAuraAudio();

  // Entrance choreography synchronized with preloader handoff
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (reducedMotion) {
      gsap.set(section.querySelectorAll('[data-hero-reveal]'), {
        yPercent: 0,
        y: 0,
        opacity: 1,
      });
      return;
    }

    const ctx = gsap.context(() => {
      const lockup = section.querySelector<HTMLElement>('[data-hero="lockup"]');
      const lines = gsap.utils.toArray<HTMLElement>('[data-hero="line"]');
      const sub = section.querySelector<HTMLElement>('[data-hero="sub"]');
      const sweep = section.querySelector<HTMLElement>('[data-hero="sweep"]');
      const rails = gsap.utils.toArray<HTMLElement>('[data-hero="rail"]');

      if (!ready) {
        gsap.set(lockup, { opacity: 0, y: 12 });
        gsap.set(lines, { yPercent: 108, opacity: 0 });
        gsap.set(sub, { opacity: 0, y: 14 });
        gsap.set(rails, { scaleX: 0, opacity: 0 });
        gsap.set(sweep, { xPercent: -120, opacity: 0 });
        return;
      }

      const tl = gsap.timeline({
        defaults: { ease: MOTION.gsapEditorial },
      });

      // Gentle air swell & stereo horizon sweep locked to the Hero entrance
      tl.call(() => engine.playWordmarkLift(0), undefined, 0.16)
        .call(
          () => engine.playSpatialWhoosh(0, 1.25, 'ltr', 0.068),
          undefined,
          0.62
        );

      tl.to(
        rails,
        {
          scaleX: 1,
          opacity: 1,
          duration: 1.15,
          ease: MOTION.gsapSweep,
          stagger: 0.08,
        },
        0
      )
        .to(
          lockup,
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
          },
          0.08
        )
        .to(
          lines,
          {
            yPercent: 0,
            opacity: 1,
            duration: 1.08,
            stagger: 0.11,
          },
          0.16
        )
        .to(
          sub,
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
          },
          0.56
        )
        .to(
          sweep,
          {
            opacity: 0.85,
            duration: 0.25,
          },
          0.62
        )
        .to(
          sweep,
          {
            xPercent: 120,
            duration: 1.25,
            ease: MOTION.gsapSweep,
          },
          0.62
        )
        .to(
          sweep,
          {
            opacity: 0,
            duration: 0.3,
          },
          1.55
        );
    }, section);

    return () => ctx.revert();
  }, [engine, ready, reducedMotion]);

  // Scroll-linked parallax exit
  useEffect(() => {
    const section = sectionRef.current;
    const content = contentRef.current;
    if (!section || !content || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.to(content, {
        y: 88,
        opacity: 0.15,
        scale: 0.97,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
        },
      });
    }, section);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="top"
      ref={sectionRef}
      data-chapter="01"
      aria-labelledby="hero-heading"
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-[#050505] px-6 pt-20 pb-16 md:px-12 md:pt-24"
    >
      {/* Quiet overhead radial illumination */}
      <div
        aria-hidden="true"
        className="studio-vignette pointer-events-none absolute inset-0"
      />

      {/* Subtle architectural edge frame hairlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-[5.5rem] md:inset-x-12 md:top-28 flex justify-between"
      >
        <span
          data-hero="rail"
          className="h-px w-8 md:w-14 origin-left bg-white/20"
        />
        <span
          data-hero="rail"
          className="h-px w-8 md:w-14 origin-right bg-white/20"
        />
      </div>

      {/* Central composition */}
      <div
        ref={contentRef}
        className="relative z-10 flex w-full max-w-[1400px] flex-col items-center text-center will-change-transform"
      >
        {/* Official brand lockup */}
        <div
          data-hero="lockup"
          data-hero-reveal
          className="mb-10 md:mb-14 flex flex-col items-center gap-3.5"
        >
          <AuraLogo className="h-11 w-11 md:h-14 md:w-14 text-white" />
          <AuraWordmark
            className="h-3 md:h-[14px] w-auto text-[#E5E5E5]"
            label={SITE_CONFIG.brandName}
          />
        </div>

        {/* Monumental headline */}
        <h1
          id="hero-heading"
          className="font-display text-[clamp(2.55rem,8.4vw,8.25rem)] font-normal leading-[0.94] tracking-[-0.038em] text-white uppercase select-none"
        >
          <span className="block overflow-hidden pb-[0.04em]">
            <span data-hero="line" data-hero-reveal className="block">
              The Next Chapter
            </span>
          </span>
          <span className="block overflow-hidden pb-[0.04em]">
            <span
              data-hero="line"
              data-hero-reveal
              className="block text-silver-sheen"
            >
              Is Taking Shape.
            </span>
          </span>
        </h1>

        {/* Anamorphic silver horizon flare + horizontal light sweep */}
        <div
          aria-hidden="true"
          className="relative my-8 md:my-10 flex w-full max-w-xl items-center justify-center h-6"
        >
          <HorizonFlare intensity="hero" />
          <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px overflow-hidden">
            <span
              data-hero="sweep"
              className="light-sweep absolute inset-y-0 w-2/3 h-px"
            />
          </div>
        </div>

        {/* Primary status line */}
        <p
          data-hero="sub"
          data-hero-reveal
          className="font-mono text-xs sm:text-[13px] md:text-sm tracking-[0.38em] uppercase text-[#B5B5B5] pl-[0.38em]"
        >
          {SITE_CONFIG.status}
        </p>
      </div>
    </section>
  );
}
