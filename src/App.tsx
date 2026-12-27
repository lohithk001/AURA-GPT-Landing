import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FilmGrain } from './components/FilmGrain';
import { Header } from './components/Header';
import { Preloader } from './components/Preloader';
import { Hero } from './components/Hero';
import { TeaserSequence } from './components/TeaserSequence';
import { Newsletter } from './components/Newsletter';
import { Footer } from './components/Footer';
import { getPrefersReducedMotion, useReducedMotion } from './hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

export function App() {
  const reducedMotion = useReducedMotion();
  const [introDone, setIntroDone] = useState<boolean>(() =>
    getPrefersReducedMotion()
  );

  // Sync if user toggles reduced motion on while preloader is running
  useEffect(() => {
    if (reducedMotion && !introDone) {
      setIntroDone(true);
    }
  }, [reducedMotion, introDone]);

  // Lenis smooth scrolling wired cleanly to GSAP ScrollTrigger ticker
  useEffect(() => {
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.18,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Handle hash anchor links through Lenis for smooth cinematic jumps
    const handleAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const destination = document.querySelector<HTMLElement>(href);
      if (!destination) return;
      event.preventDefault();
      lenis.scrollTo(destination, { duration: 1.2 });
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, [reducedMotion]);

  // Refresh ScrollTrigger measurements once preloader settles
  useEffect(() => {
    if (!introDone) return;
    const id = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, [introDone]);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[100svh] w-full bg-[#050505] text-white">
        <a href="#main-content" className="visually-hidden skip-link">
          Skip to main content
        </a>

        <FilmGrain />

        {!introDone && !reducedMotion && (
          <Preloader onComplete={handleIntroComplete} />
        )}

        <Header visible={introDone} />

        <main id="main-content" className="relative w-full">
          <Hero ready={introDone} />
          <TeaserSequence />
          <Newsletter />
        </main>

        <Footer />
      </div>
    </MotionConfig>
  );
}

export default App;
