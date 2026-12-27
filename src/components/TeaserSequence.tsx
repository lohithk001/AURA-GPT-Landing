import { useEffect, useRef, type PointerEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AuraLogo } from './AuraLogo';
import { AuraWordmark } from './AuraWordmark';
import { HorizonFlare } from './HorizonFlare';
import { LogoReveal } from './LogoReveal';
import { SITE_CONFIG } from '../config/site';
import { MOTION } from '../animations/motionConfig';
import { useAuraAudio } from '../audio/AudioContext';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const ANTICIPATION_WORDS = [
  'THE',
  'NEXT',
  'CHAPTER',
  'IS',
  'TAKING',
  'SHAPE.',
] as const;

export function TeaserSequence() {
  const rootRef = useRef<HTMLDivElement>(null);
  const identityMarkRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const { engine } = useAuraAudio();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || reducedMotion) return;

    const ctx = gsap.context(() => {
      // Composition A — Identity: architectural mark emergence + subtle ring calibration
      const compA = root.querySelector<HTMLElement>('[data-comp="a"]');
      if (compA) {
        const mark = compA.querySelector<HTMLElement>('[data-a="mark"]');
        const ring = compA.querySelector<HTMLElement>('[data-a="ring"]');
        const crosshairs = gsap.utils.toArray<HTMLElement>('[data-a="axis"]', compA);
        const caption = compA.querySelector<HTMLElement>('[data-a="caption"]');

        gsap.set(mark, { scale: 0.88, opacity: 0 });
        gsap.set(ring, { scale: 0.9, opacity: 0, rotate: -14 });
        gsap.set(crosshairs, { opacity: 0, scaleX: 0 });
        gsap.set(caption, { opacity: 0, y: 16 });

        const tlA = gsap.timeline({
          scrollTrigger: {
            trigger: compA,
            start: 'top 72%',
            end: 'bottom 35%',
            scrub: 0.65,
            onEnter: () => engine.playChapterCue('identity'),
          },
        });

        tlA
          .to(
            ring,
            { opacity: 1, scale: 1, rotate: 0, duration: 0.45, ease: 'none' },
            0
          )
          .to(
            crosshairs,
            { opacity: 1, scaleX: 1, duration: 0.35, ease: 'none' },
            0.05
          )
          .to(
            mark,
            { opacity: 1, scale: 1, duration: 0.45, ease: 'none' },
            0.08
          )
          .to(
            caption,
            { opacity: 1, y: 0, duration: 0.3, ease: 'none' },
            0.22
          )
          .to(
            ring,
            { rotate: 18, scale: 1.05, opacity: 0.35, duration: 0.45, ease: 'none' },
            0.65
          )
          .to(
            mark,
            { scale: 1.04, opacity: 0.4, duration: 0.35, ease: 'none' },
            0.72
          );
      }

      // Composition B — Typography: opposing monumental horizontal tracks
      const compB = root.querySelector<HTMLElement>('[data-comp="b"]');
      if (compB) {
        const lineTop = compB.querySelector<HTMLElement>('[data-b="top"]');
        const lineBottom = compB.querySelector<HTMLElement>('[data-b="bottom"]');
        const divider = compB.querySelector<HTMLElement>('[data-b="divider"]');
        const meta = compB.querySelector<HTMLElement>('[data-b="meta"]');

        gsap.set(divider, { scaleX: 0, opacity: 0 });
        gsap.set(meta, { opacity: 0, y: 12 });

        const mm = gsap.matchMedia();
        mm.add('(min-width: 768px)', () => {
          gsap.fromTo(
            lineTop,
            { xPercent: -10, opacity: 0.2 },
            {
              xPercent: 4,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: compB,
                start: 'top 90%',
                end: 'bottom 15%',
                scrub: 0.7,
              },
            }
          );

          gsap.fromTo(
            lineBottom,
            { xPercent: 10, opacity: 0.2 },
            {
              xPercent: -4,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: compB,
                start: 'top 90%',
                end: 'bottom 15%',
                scrub: 0.7,
              },
            }
          );
        });

        mm.add('(max-width: 767px)', () => {
          gsap.fromTo(
            lineTop,
            { xPercent: -5, opacity: 0.25 },
            {
              xPercent: 2,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: compB,
                start: 'top 90%',
                end: 'bottom 20%',
                scrub: 0.6,
              },
            }
          );

          gsap.fromTo(
            lineBottom,
            { xPercent: 5, opacity: 0.25 },
            {
              xPercent: -2,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: compB,
                start: 'top 90%',
                end: 'bottom 20%',
                scrub: 0.6,
              },
            }
          );
        });

        gsap.to(divider, {
          scaleX: 1,
          opacity: 1,
          duration: 1.0,
          ease: MOTION.gsapSweep,
          scrollTrigger: {
            trigger: compB,
            start: 'top 68%',
            once: true,
            onEnter: () => engine.playChapterCue('wordmark'),
          },
        });

        gsap.to(meta, {
          opacity: 1,
          y: 0,
          duration: 0.85,
          ease: MOTION.gsapEditorial,
          scrollTrigger: {
            trigger: compB,
            start: 'top 58%',
            once: true,
          },
        });
      }

      // Composition C — Anticipation: word-by-word scroll illumination
      const compC = root.querySelector<HTMLElement>('[data-comp="c"]');
      if (compC) {
        const words = gsap.utils.toArray<HTMLElement>('[data-c="word"]', compC);
        const rules = gsap.utils.toArray<HTMLElement>('[data-c="rule"]', compC);

        gsap.set(words, { opacity: 0.14, y: 18 });
        gsap.set(rules, { scaleX: 0, opacity: 0.3 });

        const tlC = gsap.timeline({
          scrollTrigger: {
            trigger: compC,
            start: 'top 72%',
            end: 'center 42%',
            scrub: 0.65,
            onEnter: () => engine.playChapterCue('anticipation'),
          },
        });

        tlC
          .to(
            rules,
            {
              scaleX: 1,
              opacity: 1,
              duration: 0.6,
              ease: 'none',
            },
            0
          )
          .to(
            words,
            {
              opacity: 1,
              y: 0,
              stagger: 0.18,
              duration: 0.42,
              ease: 'none',
            },
            0.08
          );
      }

      // Composition D — Final Reveal: COMING SOON headline + sweep
      const compD = root.querySelector<HTMLElement>('[data-comp="d"]');
      if (compD) {
        const title = compD.querySelector<HTMLElement>('[data-d="title"]');
        const sweep = compD.querySelector<HTMLElement>('[data-d="sweep"]');

        gsap.set(title, { yPercent: 108, opacity: 0 });
        gsap.set(sweep, { xPercent: -120, opacity: 0 });

        const tlD = gsap.timeline({
          scrollTrigger: {
            trigger: compD,
            start: 'top 72%',
            once: true,
          },
        });

        tlD
          .call(() => engine.playReverseSwell(0, 0.56, 0.1), undefined, 0)
          .to(
            title,
            {
              yPercent: 0,
              opacity: 1,
              duration: 1.05,
              ease: MOTION.gsapEditorial,
            },
            0
          )
          .call(() => engine.playCinematicImpact(0, 0.58), undefined, 0.46)
          .call(
            () => engine.playSpatialWhoosh(0, 1.2, 'ltr', 0.072),
            undefined,
            0.6
          )
          .to(sweep, { opacity: 0.9, duration: 0.2 }, 0.6)
          .to(
            sweep,
            { xPercent: 120, duration: 1.2, ease: MOTION.gsapSweep },
            0.6
          )
          .to(sweep, { opacity: 0, duration: 0.3 }, 1.55);
      }
    }, root);

    return () => ctx.revert();
  }, [engine, reducedMotion]);

  // Whisper-subtle desktop pointer depth response on Composition A mark
  const handleIdentityMove = (event: PointerEvent<HTMLElement>) => {
    if (reducedMotion || event.pointerType !== 'mouse') return;
    const mark = identityMarkRef.current;
    if (!mark) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;

    gsap.to(mark, {
      x: nx * 16,
      y: ny * 12,
      rotateY: nx * 6,
      rotateX: -ny * 5,
      duration: 0.9,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  const handleIdentityLeave = () => {
    if (reducedMotion) return;
    const mark = identityMarkRef.current;
    if (!mark) return;
    gsap.to(mark, {
      x: 0,
      y: 0,
      rotateX: 0,
      rotateY: 0,
      duration: 1.1,
      ease: MOTION.gsapEditorial,
      overwrite: 'auto',
    });
  };

  return (
    <div ref={rootRef} className="relative w-full bg-[#050505]">
      {/* COMPOSITION A — IDENTITY */}
      <section
        data-comp="a"
        data-chapter="02"
        aria-label="AURA GPT geometric identity"
        onPointerMove={handleIdentityMove}
        onPointerLeave={handleIdentityLeave}
        className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden px-6 py-28 md:px-12"
        style={{ perspective: '1000px' }}
      >
        <div
          aria-hidden="true"
          className="studio-vignette pointer-events-none absolute inset-0"
        />

        {/* Quiet architectural index */}
        <div className="pointer-events-none absolute top-14 md:top-20 inset-x-6 md:inset-x-12 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#7A7A7A]">
            02
          </span>
          <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#7A7A7A]">
            Identity
          </span>
        </div>

        {/* Suspended geometric A inside precision calibration frame */}
        <div className="relative flex items-center justify-center h-[min(78vw,460px)] w-[min(78vw,460px)]">
          {/* Hairline calibration circle */}
          <svg
            data-a="ring"
            viewBox="0 0 400 400"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full text-white"
          >
            <circle
              cx="200"
              cy="200"
              r="188"
              stroke="currentColor"
              strokeOpacity="0.11"
              strokeWidth="0.75"
            />
            <circle
              cx="200"
              cy="200"
              r="142"
              stroke="currentColor"
              strokeOpacity="0.06"
              strokeWidth="0.75"
              strokeDasharray="2 8"
            />
            {/* Cardinal tick marks */}
            <line x1="200" y1="2" x2="200" y2="18" stroke="currentColor" strokeOpacity="0.28" strokeWidth="0.75" />
            <line x1="200" y1="382" x2="200" y2="398" stroke="currentColor" strokeOpacity="0.28" strokeWidth="0.75" />
            <line x1="2" y1="200" x2="18" y2="200" stroke="currentColor" strokeOpacity="0.28" strokeWidth="0.75" />
            <line x1="382" y1="200" x2="398" y2="200" stroke="currentColor" strokeOpacity="0.28" strokeWidth="0.75" />
          </svg>

          {/* Horizontal datum axes */}
          <span
            data-a="axis"
            aria-hidden="true"
            className="pointer-events-none absolute left-[-18vw] right-[104%] top-1/2 h-px origin-right bg-gradient-to-l from-white/20 to-transparent hidden sm:block"
          />
          <span
            data-a="axis"
            aria-hidden="true"
            className="pointer-events-none absolute left-[104%] right-[-18vw] top-1/2 h-px origin-left bg-gradient-to-r from-white/20 to-transparent hidden sm:block"
          />

          {/* Monumental A mark */}
          <div
            ref={identityMarkRef}
            data-a="mark"
            className="relative flex items-center justify-center w-[58%] h-[58%] will-change-transform"
          >
            <AuraLogo
              className="h-full w-full text-white"
              label="AURA GPT geometric emblem"
            />
          </div>
        </div>

        <p
          data-a="caption"
          className="mt-10 md:mt-14 font-mono text-[10px] md:text-[11px] tracking-[0.34em] uppercase text-[#8A8A8A] pl-[0.34em]"
        >
          Engineered in Rust
        </p>
      </section>

      {/* COMPOSITION B — TYPOGRAPHY */}
      <section
        data-comp="b"
        data-chapter="03"
        aria-label="AURA GPT typographic composition"
        className="relative flex min-h-[92svh] md:min-h-[100svh] w-full flex-col justify-center overflow-x-clip border-y border-white/[0.08] py-28 md:py-36"
      >
        <div className="pointer-events-none absolute top-14 md:top-20 inset-x-6 md:inset-x-12 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#7A7A7A]">
            03
          </span>
          <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#7A7A7A]">
            Wordmark
          </span>
        </div>

        <div className="flex w-full flex-col items-center gap-6 md:gap-9 px-6 md:px-12 select-none">
          <div className="flex w-full justify-center overflow-hidden py-1">
            <div
              data-b="top"
              className="w-full max-w-[1180px] will-change-transform"
            >
              <AuraWordmark
                part="aura"
                variant="solid"
                className="mx-auto block w-[78vw] max-w-[980px] h-auto text-white"
              />
            </div>
          </div>

          <div
            data-b="divider"
            aria-hidden="true"
            className="mx-auto w-[86%] max-w-[1200px] origin-center"
          >
            <HorizonFlare intensity="subtle" className="h-4" />
          </div>

          <div className="flex w-full justify-center overflow-hidden py-1">
            <div
              data-b="bottom"
              className="w-full max-w-[920px] will-change-transform"
            >
              <AuraWordmark
                part="gpt"
                variant="outline"
                outlineWidth={1.2}
                className="mx-auto block w-[56vw] max-w-[680px] h-auto text-white/65"
              />
            </div>
          </div>
        </div>

        <p
          data-b="meta"
          className="mt-12 md:mt-16 text-center font-mono text-[10px] md:text-[11px] tracking-[0.34em] uppercase text-[#8A8A8A] px-6"
        >
          Independent &middot; From Scratch &middot; Rust
        </p>
      </section>

      {/* COMPOSITION C — ANTICIPATION */}
      <section
        data-comp="c"
        data-chapter="04"
        aria-label="Anticipation statement"
        className="relative flex min-h-[100svh] w-full flex-col items-center justify-center px-6 py-28 md:px-12"
      >
        <div className="pointer-events-none absolute top-14 md:top-20 inset-x-6 md:inset-x-12 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#7A7A7A]">
            04
          </span>
          <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#7A7A7A]">
            Anticipation
          </span>
        </div>

        <div className="w-full max-w-[1220px]">
          <div
            data-c="rule"
            aria-hidden="true"
            className="mb-12 md:mb-16 h-px w-full origin-left bg-white/[0.14]"
          />

          <h2 className="font-display text-center text-[clamp(2.25rem,7.2vw,6.8rem)] font-normal leading-[0.98] tracking-[-0.035em] text-white uppercase">
            {ANTICIPATION_WORDS.map((word) => (
              <span
                key={word}
                data-c="word"
                className="inline-block mr-[0.24em] last:mr-0 will-change-transform"
              >
                {word}
              </span>
            ))}
          </h2>

          <div
            data-c="rule"
            aria-hidden="true"
            className="mt-12 md:mt-16 h-px w-full origin-right bg-white/[0.14]"
          />
        </div>
      </section>

      {/* COMPOSITION D — FINAL REVEAL */}
      <section
        data-comp="d"
        data-chapter="05"
        aria-labelledby="final-reveal-heading"
        className="relative flex min-h-[78svh] w-full flex-col items-center justify-center overflow-hidden border-t border-white/[0.08] px-6 pt-28 pb-16 md:px-12 md:pt-36 md:pb-20"
      >
        <div
          aria-hidden="true"
          className="studio-vignette pointer-events-none absolute inset-0"
        />

        <div className="pointer-events-none absolute top-14 md:top-20 inset-x-6 md:inset-x-12 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#7A7A7A]">
            05
          </span>
          <span className="font-mono text-[10px] tracking-[0.28em] uppercase text-[#7A7A7A]">
            Arrival
          </span>
        </div>

        <div className="relative z-10 flex w-full max-w-[1200px] flex-col items-center text-center">
          <div className="overflow-hidden pb-[0.06em]">
            <h2
              id="final-reveal-heading"
              data-d="title"
              className="font-display text-[clamp(2.8rem,9.5vw,9rem)] font-normal leading-[0.9] tracking-[-0.04em] text-white uppercase"
            >
              {SITE_CONFIG.status}
            </h2>
          </div>

          <div
            aria-hidden="true"
            className="relative my-8 md:my-10 flex w-full max-w-xl items-center justify-center h-6"
          >
            <HorizonFlare intensity="hero" />
            <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px overflow-hidden">
              <span
                data-d="sweep"
                className="light-sweep absolute inset-y-0 w-2/3 h-px"
              />
            </div>
          </div>

          <LogoReveal
            sizeClass="w-20 h-20 md:w-24 md:h-24"
            showWordmark
            triggerOnScroll
          />
        </div>
      </section>
    </div>
  );
}
