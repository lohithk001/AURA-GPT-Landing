import type { SVGProps } from 'react';

interface AuraLogoProps extends SVGProps<SVGSVGElement> {
  /** Render solid monolith, crisp wireframe outline, or dual-layer animated mark */
  variant?: 'solid' | 'wireframe' | 'layered';
  /** Accessible label; omit or leave empty for decorative use */
  label?: string;
}

/**
 * Official AURA GPT geometric "A" emblem derived from the brand identity sheet:
 * Rounded-apex bold chevron arch with a nested solid equilateral triangle
 * seated flush on the baseline, separated by a uniform negative-space channel.
 */
export const AURA_LOGO_PATHS = {
  arch: 'M11 80L45.4 23.2Q50 16.2 54.6 23.2L89 80H74.5L50 39.2L25.5 80H11Z',
  core: 'M50 61.5L60.8 80H39.2L50 61.5Z',
} as const;

export function AuraLogo({
  variant = 'solid',
  label,
  className = '',
  ...props
}: AuraLogoProps) {
  const isDecorative = !label;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role={isDecorative ? undefined : 'img'}
      aria-label={isDecorative ? undefined : label}
      aria-hidden={isDecorative ? true : undefined}
      {...props}
    >
      {variant === 'solid' && (
        <>
          <path d={AURA_LOGO_PATHS.arch} fill="currentColor" />
          <path d={AURA_LOGO_PATHS.core} fill="currentColor" />
        </>
      )}

      {variant === 'wireframe' && (
        <>
          <path
            d={AURA_LOGO_PATHS.arch}
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d={AURA_LOGO_PATHS.core}
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="miter"
          />
        </>
      )}

      {variant === 'layered' && (
        <>
          <path
            data-part="stroke-arch"
            d={AURA_LOGO_PATHS.arch}
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            data-part="stroke-core"
            d={AURA_LOGO_PATHS.core}
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinejoin="miter"
            fill="none"
          />
          <path
            data-part="fill-arch"
            d={AURA_LOGO_PATHS.arch}
            fill="currentColor"
          />
          <path
            data-part="fill-core"
            d={AURA_LOGO_PATHS.core}
            fill="currentColor"
          />
        </>
      )}
    </svg>
  );
}
