import { useAuraAudio } from '../audio/AudioContext';

interface SoundToggleProps {
  variant?: 'header' | 'preloader';
  className?: string;
}

/**
 * Minimal monochrome sound toggle with a compositor-only 3-bar hairline signal
 * indicator. Uses clear changing text labels (without conflicting aria-pressed)
 * so assistive technology announces state unambiguously.
 */
export function SoundToggle({
  variant = 'header',
  className = '',
}: SoundToggleProps) {
  const { isSoundOn, isSessionArmed, mode, isSupported, toggleSound } =
    useAuraAudio();

  if (!isSupported) return null;

  const isHeader = variant === 'header';
  const isVisualOn = isSoundOn || isSessionArmed;
  const labelText = isVisualOn ? 'Sound On' : 'Sound Off';
  const accessibleName = isSoundOn
    ? 'Sound On — mute cinematic audio'
    : isSessionArmed
      ? 'Sound On — audio starts on first interaction, click to mute'
      : mode === 'calm'
        ? 'Sound Off — enable calm ambient audio'
        : 'Sound Off — enable cinematic audio';

  return (
    <button
      type="button"
      onClick={toggleSound}
      aria-label={accessibleName}
      data-sound-state={isSoundOn ? 'on' : isSessionArmed ? 'armed' : 'off'}
      className={`group inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-2 font-mono text-[10px] md:text-[11px] tracking-[0.22em] uppercase transition-colors duration-300 cursor-pointer ${
        isVisualOn
          ? 'text-white'
          : isHeader
            ? 'text-[#8A8A8A] hover:text-white'
            : 'text-[#8A8A8A] hover:text-white'
      } ${className}`}
    >
      {/* Minimal 3-bar architectural signal indicator (static under reduced motion) */}
      <span
        aria-hidden="true"
        className="inline-flex h-[11px] items-end gap-[2px]"
      >
        <span
          className={`w-[1px] origin-bottom transition-all duration-300 ${
            isSoundOn
              ? 'h-[8px] bg-white aura-eq-bar-1'
              : isSessionArmed
                ? 'h-[6px] bg-white/80'
                : 'h-[3px] bg-current opacity-60 group-hover:opacity-100'
          }`}
        />
        <span
          className={`w-[1px] origin-bottom transition-all duration-300 ${
            isSoundOn
              ? 'h-[11px] bg-white aura-eq-bar-2'
              : isSessionArmed
                ? 'h-[9px] bg-white/80'
                : 'h-[3px] bg-current opacity-60 group-hover:opacity-100'
          }`}
        />
        <span
          className={`w-[1px] origin-bottom transition-all duration-300 ${
            isSoundOn
              ? 'h-[7px] bg-white aura-eq-bar-3'
              : isSessionArmed
                ? 'h-[5px] bg-white/80'
                : 'h-[3px] bg-current opacity-60 group-hover:opacity-100'
          }`}
        />
      </span>

      <span className="sm:hidden">{isVisualOn ? 'On' : 'Off'}</span>
      <span className="hidden sm:inline">{labelText}</span>
    </button>
  );
}
