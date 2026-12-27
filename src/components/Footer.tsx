import { ArrowUpRight } from 'lucide-react';
import { AuraLogo } from './AuraLogo';
import { AuraWordmark } from './AuraWordmark';
import { SITE_CONFIG, type SocialLinkConfig } from '../config/site';

function SocialItem({ config }: { config: SocialLinkConfig }) {
  if (config.url) {
    return (
      <a
        href={config.url}
        target="_blank"
        rel="noopener noreferrer"
        className="editorial-link font-mono text-[10px] md:text-[11px] tracking-[0.22em] uppercase text-[#B5B5B5] transition-colors duration-300 hover:text-white"
      >
        <span>{config.label}</span>
        <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
      </a>
    );
  }

  return (
    <span
      aria-disabled="true"
      title={`${config.label} URL not configured`}
      className="font-mono text-[10px] md:text-[11px] tracking-[0.22em] uppercase text-[#7A7A7A] cursor-default select-none"
    >
      {config.label}
    </span>
  );
}

export function Footer() {
  return (
    <footer className="w-full border-t border-white/[0.08] bg-[#050505]">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col items-center justify-between gap-6 px-6 py-8 md:flex-row md:px-12 md:py-10">
        {/* Official wordmark */}
        <a
          href="#top"
          className="flex items-center gap-2.5 text-white transition-opacity duration-300 hover:opacity-75"
          aria-label="AURA GPT — back to top"
        >
          <AuraLogo className="h-[18px] w-[18px] text-white" />
          <AuraWordmark className="h-[9px] w-auto text-white" />
        </a>

        {/* Copyright */}
        <p className="font-mono text-[10px] md:text-[11px] tracking-[0.2em] uppercase text-[#8A8A8A]">
          &copy; {SITE_CONFIG.year} {SITE_CONFIG.brandName}
        </p>

        {/* Configurable Social Links */}
        <nav aria-label="Social links" className="flex items-center gap-7">
          <SocialItem config={SITE_CONFIG.socials.linkedin} />
          <SocialItem config={SITE_CONFIG.socials.github} />
        </nav>
      </div>
    </footer>
  );
}
