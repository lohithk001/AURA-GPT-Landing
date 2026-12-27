import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AuraLogo } from './AuraLogo';
import { AuraWordmark } from './AuraWordmark';
import { SoundToggle } from './SoundToggle';
import { MOTION } from '../animations/motionConfig';

interface HeaderProps {
  visible: boolean;
}

export function Header({ visible }: HeaderProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState('01');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
      setScrollProgress(progress);
      setScrolled(scrollTop > 40);

      const sections = Array.from(
        document.querySelectorAll<HTMLElement>('[data-chapter]')
      );
      const probe = window.innerHeight * 0.42;
      let current = '01';
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= probe) {
          current = section.dataset.chapter ?? current;
        }
      }
      setActiveIndex(current);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <motion.header
      initial={false}
      animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : -10 }}
      transition={{ duration: 0.75, ease: MOTION.easeEditorial }}
      className="fixed inset-x-0 top-0 z-40 pointer-events-none"
      aria-label="Primary navigation"
    >
      {/* Pure matte gradient scrim so scrolled emblems never collide visually with nav text */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#050505] via-[#050505]/85 to-transparent transition-opacity duration-500 ${
          scrolled ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="relative mx-auto flex h-16 md:h-20 w-full max-w-[1600px] items-center justify-between px-6 md:px-12">
        <a
          href="#top"
          className="pointer-events-auto group flex items-center gap-3 text-white transition-opacity duration-300 hover:opacity-80"
          aria-label="AURA GPT — back to top"
        >
          <AuraLogo className="h-[22px] w-[22px] md:h-6 md:w-6 text-white" />
          <AuraWordmark className="h-[10px] md:h-[11px] w-auto text-white" />
        </a>

        <div className="pointer-events-auto flex items-center gap-4 sm:gap-6 md:gap-8">
          <span
            className="hidden sm:inline-block font-mono text-[10px] tracking-[0.22em] text-[#8A8A8A] tabular-nums"
            aria-hidden="true"
          >
            {activeIndex} / 05
          </span>

          <SoundToggle variant="header" />

          <a
            href="#notify"
            className="editorial-link font-mono text-[10px] md:text-[11px] tracking-[0.22em] uppercase text-white"
          >
            Notify
          </a>
        </div>
      </div>

      {/* Ultra-fine 1px scroll progress datum hairline */}
      <div
        className="absolute inset-x-0 bottom-0 h-px bg-white/[0.06]"
        aria-hidden="true"
      >
        <div
          className="h-full origin-left bg-white/45 will-change-transform"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>
    </motion.header>
  );
}
