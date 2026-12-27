interface HorizonFlareProps {
  className?: string;
  /** Render slightly softer intensity for ambient section dividers */
  intensity?: 'hero' | 'subtle' | 'cinematic';
}

/**
 * Pure CSS/compositor anamorphic silver-white horizon light flare.
 * Razor-sharp at every display density, blends seamlessly onto #000000 / #050505.
 */
export function HorizonFlare({
  className = '',
  intensity = 'cinematic',
}: HorizonFlareProps) {
  const bloomOpacity =
    intensity === 'cinematic'
      ? 'opacity-90'
      : intensity === 'hero'
        ? 'opacity-65'
        : 'opacity-40';

  const coreHeight =
    intensity === 'cinematic'
      ? 'h-[1.5px]'
      : 'h-px';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative w-full select-none ${bloomOpacity} ${className}`}
    >
      {/* Wide atmospheric elliptical silver-blue-grey falloff */}
      <span
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-28 w-[72%] max-w-[760px] rounded-full blur-[22px]"
        style={{
          background:
            'radial-gradient(ellipse 50% 42% at 50% 50%, rgba(206, 218, 236, 0.22) 0%, rgba(164, 178, 200, 0.08) 42%, rgba(0, 0, 0, 0) 76%)',
        }}
      />

      {/* Mid anamorphic horizontal streak */}
      <span
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[6px] w-[86%] max-w-[920px] blur-[3px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(185,198,218,0.12) 22%, rgba(235,241,250,0.62) 50%, rgba(185,198,218,0.12) 78%, rgba(255,255,255,0) 100%)',
        }}
      />

      {/* Razor-thin primary horizon filament */}
      <span
        className={`absolute inset-x-0 top-1/2 -translate-y-1/2 ${coreHeight}`}
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(200,210,224,0.18) 18%, rgba(244,248,255,0.96) 50%, rgba(200,210,224,0.18) 82%, rgba(255,255,255,0) 100%)',
        }}
      />

      {/* Pinpoint bright white-silver lens center */}
      <span
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[2px] w-20 md:w-28 blur-[0.5px]"
        style={{
          background:
            'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255, 255, 255, 1) 0%, rgba(226, 234, 246, 0.72) 45%, rgba(255, 255, 255, 0) 100%)',
        }}
      />
    </div>
  );
}
